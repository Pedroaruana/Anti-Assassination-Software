import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  // sem animações; só grava se ainda não houver nada, para o teste de idioma sobreviver ao reload
  await page.addInitScript(() => {
    if (!window.localStorage.getItem('cordon.settings')) window.localStorage.setItem('cordon.settings', JSON.stringify({ intro: false, motion: false, quality: 'baixa' }))
  })
})

test('goes from the landing page to the report', async ({ page }) => {
  // passa por duas cenas 3D desenhadas por software; na máquina do CI cada quadro demora
  test.slow()
  await page.goto('/')
  await page.getByRole('button', { name: 'Aceitar essenciais' }).click()
  await page.getByRole('link', { name: 'Escolher um local' }).click()
  await expect(page).toHaveURL(/\/local$/)
  await page.getByRole('link', { name: 'Iniciar aquisição e scan' }).click()
  await expect(page).toHaveURL(/\/scan$/)
  await page.getByRole('link', { name: 'Gerar laudo' }).click()
  await expect(page).toHaveURL(/\/laudo$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Laudo de exposição')
})

test('shows the 404 page and goes back home', async ({ page }) => {
  await page.goto('/nada-aqui')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sinal perdido.')
  await page.getByRole('link', { name: 'Voltar ao início' }).click()
  await expect(page).toHaveURL(/\/$/)
})

test('switches the language and remembers it', async ({ page }) => {
  await page.goto('/config')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})
