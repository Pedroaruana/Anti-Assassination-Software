/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest'

// The tool is defensive on purpose. It computes visibility and mitigation, never ballistics.
// If someone adds weapon, wind or projectile parameters to the engine, this test fails.
const FORBIDDEN = /\b(ballistic\w*|bullet\w*|projectile\w*|caliber|calibre|muzzle|trajectory|windage|wind\w*|rifle|firearm|weapon\w*)\b/i

const sources = import.meta.glob('../src/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

describe('engine stays defensive', () => {
  it('finds the engine sources', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(5)
  })

  it.each(Object.entries(sources))('%s has no weapon, wind or projectile terms', (_file, code) => {
    expect(code.match(FORBIDDEN)).toBeNull()
  })
})
