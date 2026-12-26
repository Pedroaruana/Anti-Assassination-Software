import city from '../data/city.json'

export const CITY = city

const [LAT0, LON0] = CITY.center as [number, number]
const M_LAT = 110574
const M_LON = 111320 * Math.cos((LAT0 * Math.PI) / 180)

/** Metros (x leste, z sul) para latitude e longitude. */
export const toLatLon = (x: number, z: number) => ({ lat: LAT0 - z / M_LAT, lon: LON0 + x / M_LON })

/** Latitude e longitude para metros no plano do modelo. */
export const fromLatLon = (lat: number, lon: number) => ({ x: (lon - LON0) * M_LON, z: (LAT0 - lat) * M_LAT })

/** Ponto na calçada de uma rua do modelo, ou null se a rua não existe. */
export const sidewalkSpot = (name: string, side: 1 | -1): [number, number] | null => {
  const r = CITY.roads.find((x) => x.n === name)
  if (!r) return null
  const k = Math.floor(r.p.length / 4)
  const a = [r.p[k * 2] ?? 0, r.p[k * 2 + 1] ?? 0]
  const b = [r.p[k * 2 + 2] ?? 0, r.p[k * 2 + 3] ?? 0]
  const dx = (b[0] ?? 0) - (a[0] ?? 0)
  const dz = (b[1] ?? 0) - (a[1] ?? 0)
  const l = Math.hypot(dx, dz) || 1
  const off = r.w / 2 + 2.5
  return [(a[0] ?? 0) - (dz / l) * off * side, (a[1] ?? 0) + (dx / l) * off * side]
}

const TARGET_KEY = 'cordon.target'

export const saveTarget = (x: number, z: number) => {
  try {
    window.sessionStorage.setItem(TARGET_KEY, JSON.stringify({ x, z }))
  } catch {
    /* sem storage */
  }
}

export const loadTarget = (): { x: number; z: number } | null => {
  try {
    const raw = window.sessionStorage.getItem(TARGET_KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as { x?: number; z?: number }
    return typeof v.x === 'number' && typeof v.z === 'number' ? { x: v.x, z: v.z } : null
  } catch {
    return null
  }
}

export const riskHex = (v: number) => (v >= 0.7 ? '#FF4D7A' : v >= 0.4 ? '#FFB547' : '#4FD8FF')
