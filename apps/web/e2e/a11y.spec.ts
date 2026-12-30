import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const ROUTES = ['/', '/acesso', '/cadastro', '/casos', '/local', '/scan', '/fontes', '/auditoria', '/laudo', '/engenharia', '/legal', '/conta', '/config', '/nada-aqui']

test.beforeEach(async ({ page }) => {
  // sem abertura nem persiana: o axe analisa a tela, não a animação
  await page.addInitScript(() => window.localStorage.setItem('cordon.settings', JSON.stringify({ intro: false, motion: false })))
})

for (const route of ROUTES) {
  test(`${route} has no accessibility violations`, async ({ page }) => {
    await page.goto(route)
    await page.locator('h1').waitFor({ state: 'attached', timeout: 15_000 })
    const result = await new AxeBuilder({ page }).analyze()
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`)).toEqual([])
  })
}
