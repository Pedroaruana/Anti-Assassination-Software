import { describe, expect, it } from 'vitest'
import { buildWorld } from '../src/world'
import { buildRoute, pathAt, routeAt } from '../src/route'
import { city, rect, road } from './helpers'

const w = buildWorld(city([rect(20, 10, 40, 30, 20)], [road([[-300, 0], [300, 0]]), road([[0, -300], [0, 300]], 'residential', 8)]))

describe('rota', () => {
  it('passa pelo alvo, seguindo a via mais próxima', () => {
    const T = { x: 50, z: 6 }
    const r = buildRoute(w, T)
    const p = routeAt(r, r.B)
    expect(Math.hypot(p[0] - T.x, p[1] - T.z)).toBeLessThan(10)
    expect(r.len).toBeGreaterThan(100)
  })

  it('começa 110 m antes e termina 70 m depois do alvo', () => {
    const r = buildRoute(w, { x: 100, z: 8 })
    expect(r.pts[0][0]).toBeLessThan(-5)
    expect(r.pts[r.pts.length - 1][0]).toBeGreaterThan(160)
  })

  it('sem via por perto, usa a rota de reserva', () => {
    const r = buildRoute(w, { x: 150, z: 200 }, [[150, 150], [150, 250]])
    expect(r.pts).toHaveLength(2)
  })

  it('routeAt entrega pontos contínuos de 0 a 1', () => {
    const r = buildRoute(w, { x: 100, z: 8 })
    const a = routeAt(r, 0), b = routeAt(r, 1)
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(100)
  })

  it('pathAt devolve a tangente unitária', () => {
    const q = pathAt([[0, 0], [10, 0]], 5)
    expect(q[0]).toBeCloseTo(5); expect(q[2]).toBeCloseTo(1); expect(q[3]).toBeCloseTo(0)
  })
})
