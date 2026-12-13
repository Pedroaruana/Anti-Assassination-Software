import type { RoutePath, Vec2, World } from './types'
import { clamp, lerp } from './geometry'

/** Ponto, e tangente, a uma distância s (m) ao longo de uma polilinha. */
export function pathAt(p: [number, number][], s: number): [number, number, number, number] {
  let acc = 0
  for (let k = 1; k < p.length; k++) {
    const l = Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])
    if (s <= acc + l || k === p.length - 1) {
      const u = l ? clamp((s - acc) / l, 0, 1) : 0
      const tl = l || 1
      return [lerp(p[k - 1][0], p[k][0], u), lerp(p[k - 1][1], p[k][1], u), (p[k][0] - p[k - 1][0]) / tl, (p[k][1] - p[k - 1][1]) / tl]
    }
    acc += l
  }
  return [0, 0, 1, 0]
}

function finish(pts: [number, number][], T: Vec2): RoutePath {
  const L = [0]
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  let k = 0, best = Infinity
  pts.forEach((q, i) => { const d = Math.hypot(q[0] - T.x, q[1] - T.z); if (d < best) { best = d; k = i } })
  const len = Math.max(L[L.length - 1], 1)
  return { pts, k, L, len, B: L[k] / len }
}

/**
 * Rota que passa pelo alvo, seguindo a via mais próxima (classe 2 ou 3): 110 m antes e 70 m depois,
 * mantendo o afastamento lateral do alvo em relação ao eixo da via. Sem via perto, usa a rota de reserva.
 */
export function buildRoute(world: World, T: Vec2, fallback: [number, number][] = []): RoutePath {
  let best: { d: number; road: World['roads'][number]; s: number; lat: number } | null = null
  for (const r of world.roads) {
    if (r.cls < 2 || r.len < 40) continue
    let acc = 0
    for (let k = 1; k < r.p.length; k++) {
      const a = r.p[k - 1], b = r.p[k]
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1
      const t = clamp(((T.x - a[0]) * dx + (T.z - a[1]) * dz) / (l * l), 0, 1)
      const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(T.x - px, T.z - pz)
      if (!best || d < best.d) best = { d, road: r, s: acc + t * l, lat: (T.x - px) * (-dz / l) + (T.z - pz) * (dx / l) }
      acc += l
    }
  }
  if (!best || best.d > 60) return finish(fallback.length >= 2 ? fallback.slice() : [[T.x - 40, T.z], [T.x, T.z], [T.x + 40, T.z]], T)
  const pts: [number, number][] = []
  for (let s0 = best.s - 110; s0 <= best.s + 70; s0 += 8) {
    const q = pathAt(best.road.p, clamp(s0, 0, best.road.len))
    const o = s0 < best.s - 90 ? best.lat * 0.45 : best.lat
    const pt: [number, number] = [q[0] - q[3] * o, q[1] + q[2] * o]
    const last = pts[pts.length - 1]
    if (!last || Math.hypot(last[0] - pt[0], last[1] - pt[1]) > 1) pts.push(pt)
  }
  if (pts.length < 3) {
    const q = pathAt(best.road.p, clamp(best.s, 0, best.road.len))
    return finish([[q[0] - 40 * q[2], q[1] - 40 * q[3]], [T.x, T.z], [q[0] + 40 * q[2], q[1] + 40 * q[3]]], T)
  }
  return finish(pts, T)
}

/** Posição ao longo da rota, com s de 0 a 1. */
export function routeAt(r: RoutePath, s: number): [number, number] {
  const d = clamp(s, 0, 1) * r.len
  for (let i = 1; i < r.pts.length; i++) {
    if (d <= r.L[i] || i === r.pts.length - 1) {
      const l = r.L[i] - r.L[i - 1] || 1
      const u = clamp((d - r.L[i - 1]) / l, 0, 1)
      return [lerp(r.pts[i - 1][0], r.pts[i][0], u), lerp(r.pts[i - 1][1], r.pts[i][1], u)]
    }
  }
  return r.pts[0]
}
