import { describe, expect, it } from 'vitest'
import { daylight, sunPosition, timeFactor } from '../src/sun'

describe('sol em São Paulo, dezembro', () => {
  it('ao meio-dia o sol está quase a pino', () => {
    expect(sunPosition(12).elevation).toBeGreaterThan(80)
  })
  it('à meia-noite o sol está abaixo do horizonte', () => {
    expect(sunPosition(0).elevation).toBeLessThan(-30)
  })
  it('de manhã o sol está a leste e à tarde a oeste', () => {
    const am = sunPosition(8).azimuth, pm = sunPosition(17).azimuth
    expect(am).toBeGreaterThan(40); expect(am).toBeLessThan(140)
    expect(pm).toBeGreaterThan(220); expect(pm).toBeLessThan(320)
  })
  it('luz do dia vai de 0 a 1', () => {
    expect(daylight(2)).toBe(0)
    expect(daylight(12)).toBe(1)
  })
})

describe('fator de visibilidade', () => {
  it('a noite enxerga menos que o dia', () => {
    expect(timeFactor(23, 0, 1)).toBeLessThan(timeFactor(12, 0, 1))
  })
  it('sol baixo de frente causa contraluz', () => {
    const sun = sunPosition(17.5)
    const rad = (sun.azimuth * Math.PI) / 180
    const toward = timeFactor(17.5, Math.sin(rad), -Math.cos(rad))
    const away = timeFactor(17.5, -Math.sin(rad), Math.cos(rad))
    expect(toward).toBeLessThan(away)
  })
  it('fica entre 0 e 1', () => {
    for (let h = 0; h < 24; h += 0.5) {
      const f = timeFactor(h, 3, -2)
      expect(f).toBeGreaterThan(0); expect(f).toBeLessThanOrEqual(1)
    }
  })
})
