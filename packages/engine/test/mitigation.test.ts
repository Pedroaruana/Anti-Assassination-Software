import { describe, expect, it } from 'vitest'
import { buildWorld } from '../src/world'
import { evaluateMitigations, runCompute } from '../src/compute'
import { buildMitigation } from '../src/mitigation'
import { buildRoute } from '../src/route'
import { city, rect, road } from './helpers'

// avenida leste-oeste com torres ao norte e ao sul; alvo na calçada norte
const bl = [rect(-12, -40, 12, -14, 8), rect(-40, 14, 40, 90, 70), rect(-40, -140, 40, -80, 70)]
const roads = [road([[-200, 0], [200, 0]], 'primary', 16)]
const W = () => buildWorld(city(bl, roads))
const T = { x: 0, z: -9 }

describe('contramedidas', () => {
  it('sem contramedidas não cria volumes', () => {
    const w = W()
    const m = buildMitigation(w, T, buildRoute(w, T), {})
    expect(m.edges).toHaveLength(0)
    expect(m.slabs).toHaveLength(0)
  })

  it('cada contramedida cria volumes', () => {
    const w = W(), route = buildRoute(w, T)
    expect(buildMitigation(w, T, route, { screen: true }).edges.length).toBe(8)
    expect(buildMitigation(w, T, route, { canopy: true }).slabs.length).toBe(1)
    expect(buildMitigation(w, T, route, { vehicle: true }).edges.length).toBe(4)
  })

  it('a marquise nunca aumenta a exposição', () => {
    const r = evaluateMitigations(W(), T, 12)
    expect(r.canopy).toBeLessThanOrEqual(r.base + 1e-9)
    expect(r.screen).toBeLessThanOrEqual(r.base + 1e-9)
    expect(r.vehicle).toBeLessThanOrEqual(r.base + 1e-9)
  })

  it('as três juntas expõem no máximo o que a melhor sozinha expõe', () => {
    const r = evaluateMitigations(W(), T, 12)
    expect(r.all).toBeLessThanOrEqual(Math.min(r.screen, r.canopy, r.vehicle) + 1e-9)
  })

  it('a marquise bloqueia os raios íngremes que chegam à porta', () => {
    const w = W()
    const a = runCompute(w, { target: T, hour: 12, mit: {} })
    const b = runCompute(w, { target: T, hour: 12, mit: { canopy: true } })
    expect(b.stats.visible).toBeLessThanOrEqual(a.stats.visible)
  })

  it('compare devolve antes e depois, e depois expõe menos', () => {
    const r = runCompute(W(), { target: T, hour: 12, mit: {}, compare: true })
    expect(r.cmp).toBeDefined()
    expect(r.cmp!.after.agg).toBeLessThanOrEqual(r.cmp!.before.agg)
    expect(r.cmp!.before.agg).toBeCloseTo(r.agg, 9)
  })

  it('a resposta traz curvas de rota e de horas', () => {
    const r = runCompute(W(), { target: T, hour: 12, mit: {} })
    expect(r.curve).toHaveLength(61)
    expect(r.hours).toHaveLength(24)
    expect(r.sampleData.length).toBe(r.stats.samples * 9)
  })
})
