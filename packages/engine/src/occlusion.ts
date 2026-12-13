import type { Edge, Occluders, Slab } from './types'
import { pointInPolygon } from './geometry'

/**
 * Grade espacial de oclusores. `los` devolve o parâmetro t (0 a 1) do primeiro bloqueio ao longo do segmento,
 * ou -1 se a linha de visada está livre.
 */
// contador compartilhado: duas grades com as mesmas arestas nao podem se confundir
let globalStamp = 1

export class OccluderGrid {
  private cells = new Map<number, Edge[]>()
  private slabs: Slab[]
  readonly count: number

  constructor(occ: Occluders, private readonly cs = 40) {
    this.slabs = occ.slabs
    this.count = occ.edges.length
    for (const e of occ.edges) {
      e.st = 0
      const x0 = Math.min(e.x1, e.x2), x1 = Math.max(e.x1, e.x2), z0 = Math.min(e.z1, e.z2), z1 = Math.max(e.z1, e.z2)
      for (let gx = Math.floor(x0 / cs); gx <= Math.floor(x1 / cs); gx++) {
        for (let gz = Math.floor(z0 / cs); gz <= Math.floor(z1 / cs); gz++) {
          const k = (gx + 100) * 1000 + (gz + 100)
          const l = this.cells.get(k)
          if (l) l.push(e); else this.cells.set(k, [e])
        }
      }
    }
  }

  los(ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
    const dx = bx - ax, dy = by - ay, dz = bz - az
    const cs = this.cs
    const n = Math.ceil(Math.hypot(dx, dz) / (cs * 0.5)) + 1
    const stamp = ++globalStamp
    let best = 2
    for (let i = 0; i <= n; i++) {
      const u = i / n
      const key = (Math.floor((ax + dx * u) / cs) + 100) * 1000 + (Math.floor((az + dz * u) / cs) + 100)
      const list = this.cells.get(key)
      if (!list) continue
      for (let j = 0; j < list.length; j++) {
        const e = list[j]
        if (e.st === stamp) continue
        e.st = stamp
        const qx = e.x2 - e.x1, qz = e.z2 - e.z1
        const den = dx * qz - dz * qx
        if (Math.abs(den) < 1e-9) continue
        const wx = e.x1 - ax, wz = e.z1 - az
        const t = (wx * qz - wz * qx) / den
        const u2 = (wx * dz - wz * dx) / den
        if (t < 0 || t > 1 || u2 < 0 || u2 > 1) continue
        const y = ay + dy * t
        if (y >= e.y0 - 0.01 && y <= e.y1 + 0.01 && t < best) best = t
      }
    }
    if (Math.abs(dy) > 1e-9) {
      for (const sl of this.slabs) {
        for (const ys of [sl.y0, sl.y1]) {
          const tt = (ys - ay) / dy
          if (tt >= 0 && tt <= 1 && tt < best && pointInPolygon(ax + dx * tt, az + dz * tt, sl.poly)) best = tt
        }
      }
    }
    return best > 1 ? -1 : best
  }
}
