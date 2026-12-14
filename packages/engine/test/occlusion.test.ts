import { describe, expect, it } from 'vitest'
import { OccluderGrid } from '../src/occlusion'
import { buildWorld } from '../src/world'
import { city, rect } from './helpers'

const gridOf = (bl: ReturnType<typeof rect>[]) => new OccluderGrid({ edges: buildWorld(city(bl)).edges, slabs: [] })

describe('oclusão', () => {
  it('um prédio entre os pontos bloqueia a visada', () => {
    const g = gridOf([rect(20, -10, 30, 10, 40)])
    expect(g.los(0, 1.7, 0, 60, 20, 0)).toBeGreaterThanOrEqual(0)
  })

  it('o raio que passa acima do telhado fica livre', () => {
    const g = gridOf([rect(20, -10, 30, 10, 15)])
    expect(g.los(0, 1.7, 0, 60, 60, 0)).toBe(-1)
  })

  it('o raio que passa ao lado do prédio fica livre', () => {
    const g = gridOf([rect(20, 20, 30, 40, 40)])
    expect(g.los(0, 1.7, 0, 60, 20, 0)).toBe(-1)
  })

  it('a parede do próprio prédio não bloqueia um ponto 0,5 m na frente dela', () => {
    const g = gridOf([rect(40, -10, 50, 10, 40)])
    expect(g.los(0, 1.7, 0, 39.5, 20, 0)).toBe(-1)
  })

  it('devolve o parâmetro t do primeiro bloqueio', () => {
    const g = gridOf([rect(20, -10, 30, 10, 40), rect(50, -10, 60, 10, 40)])
    const t = g.los(0, 10, 0, 100, 10, 0)
    expect(t).toBeCloseTo(0.2, 2)
  })

  it('uma marquise (laje) bloqueia raios que sobem através dela', () => {
    const g = new OccluderGrid({ edges: [], slabs: [{ poly: [[-3, -3], [3, -3], [3, 3], [-3, 3]], y0: 4, y1: 4.4 }] })
    expect(g.los(0, 1.7, 0, 5, 40, 0)).toBeGreaterThanOrEqual(0)
    expect(g.los(0, 1.7, 0, 60, 3, 0)).toBe(-1)
  })
})
