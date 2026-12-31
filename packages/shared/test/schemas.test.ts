import { describe, expect, it } from 'vitest'
import { lgpdRequestSchema, newCaseSchema } from '../src'

const valid = {
  address: 'Av. Paulista, São Paulo',
  lat: -23.5614,
  lon: -46.6559,
  eventDate: '2026-12-18',
  radius: 300,
  purpose: 'protecao_executiva',
  legalBasis: 'lgpd_art7_ix',
  codename: 'ALFA-3',
  defensiveUse: true,
}

describe('newCaseSchema', () => {
  it('accepts a complete case', () => {
    expect(newCaseSchema.safeParse(valid).success).toBe(true)
  })

  it('refuses a case without the defensive declaration', () => {
    expect(newCaseSchema.safeParse({ ...valid, defensiveUse: false }).success).toBe(false)
  })

  it('refuses a case without purpose or legal basis', () => {
    expect(newCaseSchema.safeParse({ ...valid, purpose: undefined }).success).toBe(false)
    expect(newCaseSchema.safeParse({ ...valid, legalBasis: undefined }).success).toBe(false)
  })

  it('refuses unknown fields', () => {
    expect(newCaseSchema.safeParse({ ...valid, protectedName: 'x' }).success).toBe(false)
  })
})

describe('lgpdRequestSchema', () => {
  it('needs a valid email', () => {
    expect(lgpdRequestSchema.safeParse({ email: 'titular@exemplo.com', right: 'acesso' }).success).toBe(true)
    expect(lgpdRequestSchema.safeParse({ email: 'titular', right: 'acesso' }).success).toBe(false)
  })
})
