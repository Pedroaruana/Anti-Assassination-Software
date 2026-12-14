import type { Edge, MitigationSet, Occluders, RoutePath, Slab, Vec2, World } from './types'
import { routeAt } from './route'

/**
 * Volumes das contramedidas, posicionados em relação ao alvo e ao eixo da via:
 *  - screen: dois painéis opacos de 7 m, 5 m antes e depois da porta, perpendiculares à via
 *  - canopy: marquise de 6 x 5 m, a 4 m de altura, sobre a porta
 *  - vehicle: caminhão-baú de 4,6 m de altura no meio-fio, 3,5 m à frente
 */
export function buildMitigation(world: World, T: Vec2, route: RoutePath, set: MitigationSet): Occluders {
  const edges: Edge[] = []
  const slabs: Slab[] = []
  if (!set.screen && !set.canopy && !set.vehicle) return { edges, slabs }
  const a = routeAt(route, route.B - 0.03), b = routeAt(route, route.B + 0.03)
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1
  const ax = dx / l, az = dz / l
  let sx = 0, sz = 0, best = Infinity
  for (const e of world.edges) {
    const d = Math.hypot((e.x1 + e.x2) / 2 - T.x, (e.z1 + e.z2) / 2 - T.z)
    if (d < best) { best = d; sx = e.nx; sz = e.nz }
  }
  const rect = (cx: number, cz: number, bx: number, bz: number, hw: number, hl: number, y0: number, y1: number, slab = false) => {
    const nx = -bz, nz = bx
    const P: [number, number][] = [
      [cx - bx * hl - nx * hw, cz - bz * hl - nz * hw], [cx + bx * hl - nx * hw, cz + bz * hl - nz * hw],
      [cx + bx * hl + nx * hw, cz + bz * hl + nz * hw], [cx - bx * hl + nx * hw, cz - bz * hl + nz * hw],
    ]
    for (let i = 0; i < 4; i++) {
      const p = P[i], q = P[(i + 1) % 4]
      edges.push({ x1: p[0], z1: p[1], x2: q[0], z2: q[1], y0, y1, b: -1, nx: 0, nz: 0, len: 1 })
    }
    if (slab) slabs.push({ poly: P, y0, y1 })
  }
  if (set.screen) {
    rect(T.x + ax * 5, T.z + az * 5, sx, sz, 0.15, 5, 0, 7)
    rect(T.x - ax * 5, T.z - az * 5, sx, sz, 0.15, 5, 0, 7)
  }
  if (set.canopy) rect(T.x - sx, T.z - sz, ax, az, 2.4, 3, 4.0, 4.4, true)
  if (set.vehicle) rect(T.x + ax * 3.5 + sx * 2.2, T.z + az * 3.5 + sz * 2.2, ax, az, 1.3, 4.5, 0, 4.6)
  return { edges, slabs }
}
