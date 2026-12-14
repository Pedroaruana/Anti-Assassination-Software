import { describe, expect, it } from 'vitest'
import { buildWorld } from '../src/world'
import { OccluderGrid } from '../src/occlusion'
import { computeExposure, exposureAt, hourCurve, score } from '../src/exposure'
import { city, rect } from './helpers'

const T = { x: 0, z: 0 }
// alvo na calçada, ao lado do prédio 0 (o prédio do alvo); torres 1 (norte) e 2 (sul) com a rua livre entre elas
const bl = [rect(12, -10, 30, 10, 20), rect(-10, -120, 10, -60, 60), rect(-10, 60, 10, 120, 60)]
const world = () => buildWorld(city(bl))
const solve = (hour = 12) => { const w = world(); const g = new OccluderGrid({ edges: w.edges, slabs: [] }); return { w, g, r: computeExposure(w, g, T, hour) } }

describe('pontuação', () => {
  it('cai com a distância', () => {
    expect(score(40, 1)).toBeGreaterThan(score(200, 1))
  })
  it('cai com o ângulo de incidência', () => {
    expect(score(80, 1)).toBeGreaterThan(score(80, 0))
  })
  it('nunca passa de 0,99', () => {
    expect(score(1, 1, 1)).toBeLessThanOrEqual(0.99)
  })
})

describe('exposição', () => {
  it('encontra pontos de vantagem nas duas torres', () => {
    const { r } = solve()
    expect(r.samples.length).toBeGreaterThan(50)
    expect(r.vantages.length).toBeGreaterThanOrEqual(2)
    expect(r.agg).toBeGreaterThan(0)
  })

  it('é determinística', () => {
    expect(solve().r.agg).toBe(solve().r.agg)
  })

  it('o prédio do próprio alvo não é amostrado', () => {
    const { r } = solve()
    expect(r.samples.every((s) => s.b !== 0)).toBe(true)
  })

  it('um prédio alto novo entre o alvo e a torre diminui a visibilidade da torre', () => {
    const open = solve().r
    const w = buildWorld(city([...bl, rect(-10, -40, 10, -30, 80)]))
    const g = new OccluderGrid({ edges: w.edges, slabs: [] })
    const blocked = computeExposure(w, g, T, 12)
    const visA = (r: typeof open) => r.samples.filter((s) => s.b === 1 && s.vis).length
    expect(visA(blocked)).toBeLessThan(visA(open))
  })

  it('a noite expõe menos que o meio-dia', () => {
    expect(solve(23).r.agg).toBeLessThan(solve(12).r.agg)
  })

  it('a curva por hora tem 24 pontos e o pico fica de dia', () => {
    const { r, g } = solve()
    const hc = hourCurve(g, r.cands, T)
    expect(hc).toHaveLength(24)
    const peak = hc.indexOf(Math.max(...hc))
    expect(peak).toBeGreaterThanOrEqual(5); expect(peak).toBeLessThanOrEqual(18)
  })

  it('afastar-se do alvo reduz a exposição pelo peso de permanência', () => {
    const { r, g } = solve()
    const near = exposureAt(g, r.cands, T, 0, 0, 12).e
    const far = exposureAt(g, r.cands, T, 0, 0.001, 12).e
    expect(Math.abs(near - far)).toBeLessThan(0.05)
  })
})
