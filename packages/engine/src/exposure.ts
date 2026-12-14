import type { Edge, ExposureResult, RGB, RoutePath, Sample, Vantage, Vec2, World } from './types'
import { FH, clamp, lerp, pointInPolygon } from './geometry'
import { OccluderGrid } from './occlusion'
import { timeFactor } from './sun'
import { routeAt } from './route'

export const TARGET_HEIGHT = 1.7

/** Probabilidade de um ponto de vantagem enxergar o alvo: cai com a distância e com o ângulo de incidência. */
export function score(d: number, cinc: number, tf = 1): number {
  return clamp(0.95 * Math.exp(-d / 170) * (0.6 + 0.4 * cinc) * tf, 0, 0.99)
}

export function riskColor(p: number): RGB {
  return p >= 0.7 ? [255, 77, 122] : p >= 0.4 ? [255, 181, 71] : [79, 216, 255]
}

export interface ExposureAtResult { e: number; vis: [Sample, number][] }

/** Exposição de uma posição, olhando só os candidatos já conhecidos. Peso de permanência maior perto do alvo. */
export function exposureAt(grid: OccluderGrid, cands: Sample[], T: Vec2, px: number, pz: number, hour: number, radius = 400): ExposureAtResult {
  let sum = 0
  const vis: [Sample, number][] = []
  for (const s of cands) {
    const dx = px - s.x, dy = TARGET_HEIGHT - s.y, dz = pz - s.z
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (d < 4 || d > radius) continue
    if (!s.roof && s.nx * dx + s.nz * dz <= 0) continue
    const cinc = s.roof ? 0.8 : clamp((s.nx * dx + s.nz * dz) / Math.hypot(dx, dz), 0, 1)
    if (grid.los(px, TARGET_HEIGHT, pz, s.x, s.y, s.z) >= 0) continue
    const p = score(d, cinc, timeFactor(hour, px - s.x, pz - s.z))
    sum += p * p * 0.2
    vis.push([s, p])
  }
  const dw = 0.4 + 0.6 * Math.exp(-Math.hypot(px - T.x, pz - T.z) / 55)
  return { e: 1 - Math.exp(-sum * dw), vis }
}

/** Exposição ao longo da rota, em 61 pontos. */
export function routeCurve(grid: OccluderGrid, cands: Sample[], T: Vec2, route: RoutePath, hour: number): { curve: number[]; peak: { s: number; e: number } } {
  const curve: number[] = []
  let peak = { s: 0, e: 0 }
  for (let i = 0; i <= 60; i++) {
    const [x, z] = routeAt(route, i / 60)
    const e = exposureAt(grid, cands, T, x, z, hour).e
    curve.push(e)
    if (e > peak.e) peak = { s: i / 60, e }
  }
  return { curve, peak }
}

/** Exposição na entrada para cada hora de 0 a 23. A linha de visada não muda, só a visibilidade do alvo. */
export function hourCurve(grid: OccluderGrid, cands: Sample[], T: Vec2): number[] {
  const out: number[] = []
  for (let h = 0; h < 24; h++) out.push(exposureAt(grid, cands, T, T.x, T.z, h).e)
  return out
}

/**
 * Lança um raio da cabeça do alvo até cada janela e cobertura dos prédios e mede a visibilidade.
 * Amostragem: 5 m de fachada por andar (no máximo 22 andares por parede). Ignora o prédio do próprio alvo e pontos a menos de 30 m.
 */
export function computeExposure(world: World, grid: OccluderGrid, T: Vec2, hour: number): ExposureResult {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const radius = world.radius
  const samples: Sample[] = []
  let tid = -1, bd = Infinity
  for (const b of world.buildings) for (const q of b.poly) {
    const d = Math.hypot(q[0] - T.x, q[1] - T.z)
    if (d < bd) { bd = d; tid = b.id }
  }
  const push = (b: number, x: number, y: number, z: number, nx: number, nz: number, roof: boolean, cw: number, ch: number) => {
    const dx = T.x - x, dy = TARGET_HEIGHT - y, dz = T.z - z
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
    if (d > radius - 8 || d < 30) return
    const cinc = roof ? 0.8 : clamp((nx * dx + nz * dz) / Math.hypot(dx, dz), 0, 1)
    const hit = grid.los(T.x, TARGET_HEIGHT, T.z, x, y, z)
    const vis = hit < 0
    samples.push({ b, x, y, z, nx, nz, d, roof, vis, p: vis ? score(d, cinc, timeFactor(hour, dx, dz)) : 0, hit, cw, ch, cinc })
  }
  for (const e of world.edges as Edge[]) {
    if (e.b === tid) continue
    const mx = (e.x1 + e.x2) / 2, mz = (e.z1 + e.z2) / 2
    if (e.nx * (T.x - mx) + e.nz * (T.z - mz) <= 0) continue
    if (Math.hypot(T.x - mx, T.z - mz) > radius) continue
    const nu = Math.max(1, Math.round(e.len / 5)), H = e.y1 - e.y0
    const nv = Math.max(1, Math.round(H / FH)), vstep = Math.max(1, Math.ceil(nv / 22))
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j += vstep) {
      const u = (i + 0.5) / nu, y = e.y0 + ((j + 0.5) / nv) * H
      if (y < 6) continue
      push(e.b, lerp(e.x1, e.x2, u) + e.nx * 0.5, y, lerp(e.z1, e.z2, u) + e.nz * 0.5, e.nx, e.nz, false, e.len / nu, FH * vstep)
    }
  }
  for (const b of world.buildings) {
    if (b.id === tid || b.area < 60) continue
    let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity
    for (const q of b.poly) { minx = Math.min(minx, q[0]); maxx = Math.max(maxx, q[0]); minz = Math.min(minz, q[1]); maxz = Math.max(maxz, q[1]) }
    for (let x = minx + 4; x < maxx - 3; x += 14) for (let z = minz + 4; z < maxz - 3; z += 14) {
      if (pointInPolygon(x, z, b.poly)) push(b.id, x, b.h + 1.2, z, 0, 0, true, 0, 0)
    }
  }
  const per = new Map<number, { n: number; vis: number; best: Sample | null }>()
  for (const s of samples) {
    const o = per.get(s.b) ?? { n: 0, vis: 0, best: null }
    o.n++
    if (s.vis) { o.vis++; if (!o.best || s.p > o.best.p) o.best = s }
    per.set(s.b, o)
  }
  const list = [...per.entries()].filter(([, o]) => o.best).map(([id, o]) => ({ b: world.buildings[id], o })).sort((a, b) => b.o.best!.p - a.o.best!.p)
  const picked: typeof list = []
  for (const e of list) {
    if (picked.length >= 7) break
    const s0 = e.o.best!
    if (picked.some((q) => Math.hypot(q.o.best!.x - s0.x, q.o.best!.z - s0.z) < 42)) continue
    picked.push(e)
  }
  const vantages: Vantage[] = picked.map((e, i) => {
    const s = e.o.best!
    const fl = Math.max(1, Math.round(s.y / FH))
    return {
      i, id: 'V-0' + (i + 1), b: e.b.id, name: e.b.name, loc: e.b.name + (s.roof ? ', cobertura' : ', ' + fl + 'º andar'),
      dist: Math.round(s.d), alt: Math.round(s.y), los: Math.round((100 * e.o.vis) / e.o.n), p: s.p, color: riskColor(s.p), s,
    }
  })
  const cands: Sample[] = []
  for (const e of list.slice(0, 30)) {
    samples.filter((s) => s.b === e.b.id && s.vis).sort((a, b) => b.p - a.p).slice(0, 3).forEach((s) => cands.push(s))
  }
  const agg = exposureAt(grid, cands, T, T.x, T.z, hour, radius).e
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now()
  return {
    samples, vantages, cands, agg,
    stats: { buildings: world.buildings.length, samples: samples.length, visible: samples.filter((s) => s.vis).length, candidates: cands.length, boxes: grid.count, ms: Math.round(t1 - t0) },
  }
}
