import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeWindow } from './storage'

const load = () => import('../src/lib/settings')

describe('settings', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.unstubAllGlobals()
  })

  it('starts with the defaults, night scene included', async () => {
    fakeWindow()
    const { getSettings } = await load()
    expect(getSettings()).toMatchObject({ lang: 'pt', hour: 21, cookiesMetrics: false })
  })

  it('saves a change and keeps the rest', async () => {
    const data = fakeWindow()
    const { getSettings, setSettings } = await load()
    setSettings({ lang: 'en' })
    expect(getSettings()).toMatchObject({ lang: 'en', hour: 21 })
    expect(JSON.parse(data.get('cordon.settings') ?? '{}').lang).toBe('en')
  })

  it('falls back to the defaults when the stored value is broken', async () => {
    fakeWindow({ 'cordon.settings': '{not json' })
    const { getSettings } = await load()
    expect(getSettings().lang).toBe('pt')
  })

  it('reset removes what was saved', async () => {
    const data = fakeWindow({ 'cordon.settings': '{"lang":"es"}' })
    const { getSettings, resetSettings } = await load()
    expect(getSettings().lang).toBe('es')
    resetSettings()
    expect(getSettings().lang).toBe('pt')
    expect(data.has('cordon.settings')).toBe(false)
  })
})
