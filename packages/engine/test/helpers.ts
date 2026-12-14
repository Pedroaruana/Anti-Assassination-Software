import type { CityData, CityBuilding, CityRoad } from '../src/types'

export const rect = (x0: number, z0: number, x1: number, z1: number, h: number, y0 = 0, t = 'yes'): CityBuilding => ({
  p: [x0, z0, x1, z0, x1, z1, x0, z1], h, y0, t,
})

export const road = (pts: [number, number][], c = 'primary', w = 16): CityRoad => ({ c, w, n: '', ow: 0, p: pts.flat() })

export const city = (bldgs: CityBuilding[], roads: CityRoad[] = []): CityData => ({
  center: [-23.56, -46.66], R: 400, name: 'teste', T: [0, 0], route: [], bldgs, roads, parks: [],
})
