import type { Building, CityData, Edge, Road, World } from './types'
import { FH, hash1, signedArea } from './geometry'

const TAGNAME: Record<string, string> = {
  apartments: 'Edifício residencial', residential: 'Edifício residencial', house: 'Casa', detached: 'Casa',
  commercial: 'Edifício comercial', office: 'Edifício de escritórios', retail: 'Loja', hotel: 'Hotel',
  parking: 'Edifício-garagem', garage: 'Garagem', hospital: 'Hospital', school: 'Escola', university: 'Universidade',
  church: 'Igreja', religious: 'Templo', industrial: 'Galpão', warehouse: 'Galpão', civic: 'Edifício público',
  public: 'Edifício público', service: 'Subestação', roof: 'Cobertura',
}
const HW_CLASS: Record<string, number> = {
  primary: 3, secondary: 3, tertiary: 3, trunk: 3, motorway: 3, residential: 2, unclassified: 2, living_street: 2,
  service: 1, footway: 0, pedestrian: 0, cycleway: 0, steps: 0, platform: 0,
}

function pairs(flat: number[]): [number, number][] {
  const out: [number, number][] = []
  for (let k = 0; k < flat.length; k += 2) out.push([flat[k], flat[k + 1]])
  return out
}

export function buildingName(tag: string, h: number, seed: number): string {
  return TAGNAME[tag] ?? (h > 70 ? (seed < 0.5 ? 'Torre comercial' : 'Torre corporativa') : h > 34 ? (seed < 0.5 ? 'Edifício comercial' : 'Edifício residencial') : h > 14 ? 'Edifício' : 'Loja')
}

/** Constrói o mundo de oclusão a partir dos dados de cidade. Normaliza o sentido dos polígonos e gera as paredes. */
export function buildWorld(city: CityData): World {
  const buildings: Building[] = []
  const edges: Edge[] = []
  city.bldgs.forEach((b, i) => {
    const p = pairs(b.p)
    if (signedArea(p) < 0) p.reverse()
    let cx = 0, cz = 0
    for (const q of p) { cx += q[0] / p.length; cz += q[1] / p.length }
    const seed = hash1(i + 3.1)
    const h = b.h, y0 = b.y0 || 0
    const glassTag = b.t === 'office' || b.t === 'commercial' || b.t === 'hotel' || b.t === 'yes'
    const glass = glassTag && h > 30 ? Math.min(1, 0.3 + h / 130) : h > 60 ? 0.7 : 0.05
    buildings.push({
      id: i, poly: p, h, y0, floors: Math.max(1, Math.round((h - y0) / FH)), name: buildingName(b.t, h, seed),
      glass, seed, cx, cz, area: Math.abs(signedArea(p)), tag: b.t,
    })
    for (let k = 0; k < p.length; k++) {
      const a = p[k], c = p[(k + 1) % p.length]
      const dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz)
      if (l < 0.2) continue
      edges.push({ x1: a[0], z1: a[1], x2: c[0], z2: c[1], y0, y1: h, b: i, nx: dz / l, nz: -dx / l, len: l })
    }
  })
  const roads: Road[] = city.roads.map((r) => {
    const p = pairs(r.p)
    const L = [0]
    for (let k = 1; k < p.length; k++) L.push(L[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]))
    return { c: r.c, w: r.w, n: r.n, p, L, len: L[L.length - 1], cls: HW_CLASS[r.c] ?? 0, ow: r.ow }
  })
  return { buildings, edges, roads, radius: city.R }
}
