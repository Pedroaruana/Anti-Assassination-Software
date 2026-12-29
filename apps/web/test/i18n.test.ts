import { beforeAll, describe, expect, it } from 'vitest'
import { fakeWindow } from './storage'
import type { translate as Translate } from '../src/lib/i18n'

let translate: typeof Translate

beforeAll(async () => {
  fakeWindow()
  translate = (await import('../src/lib/i18n')).translate
})

describe('translate', () => {
  it('returns portuguese untouched', () => {
    expect(translate('pt', 'Casos')).toBe('Casos')
  })

  it('translates a known text', () => {
    expect(translate('en', 'Casos')).toBe('Cases')
    expect(translate('es', 'Configurações')).toBe('Configuración')
  })

  it('falls back to portuguese when there is no entry', () => {
    expect(translate('en', 'texto que ninguém traduziu')).toBe('texto que ninguém traduziu')
  })

  it('formats dates for each language', () => {
    expect(translate('en', '18 DEZ')).toBe('DEC 18')
    expect(translate('es', '18 DEZ')).toBe('18 DIC')
  })

  it('formats building floors', () => {
    expect(translate('en', 'Edifício residencial, 10º andar')).toBe('Residential building, floor 10')
    expect(translate('es', 'Edifício residencial, 10º andar')).toBe('Edificio residencial, piso 10')
  })

  it('keeps the number in patterns', () => {
    expect(translate('en', 'VARREDURA 40%')).toBe('SWEEP 40%')
  })
})
