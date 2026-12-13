export interface Vec2 { x: number; z: number }

/** Dados de cidade como saem do OpenStreetMap (já em metros, x leste, z sul). */
export interface CityBuilding { p: number[]; h: number; y0: number; t: string; ar?: number }
export interface CityRoad { c: string; w: number; n: string; ow: number; p: number[] }
export interface CityData {
  center: [number, number]
  R: number
  name: string
  T: [number, number]
  route: [number, number][]
  bldgs: CityBuilding[]
  roads: CityRoad[]
  parks: { p: number[] }[]
}

export interface Building {
  id: number
  poly: [number, number][]
  h: number
  y0: number
  floors: number
  name: string
  glass: number
  seed: number
  cx: number
  cz: number
  area: number
  tag: string
}

/** Parede vertical de um prédio (ou de uma contramedida). nx,nz é a normal para fora. */
export interface Edge {
  x1: number; z1: number; x2: number; z2: number
  y0: number; y1: number
  b: number
  nx: number; nz: number
  len: number
  st?: number
}

/** Laje horizontal (marquise). Bloqueia raios que atravessam o plano em y0 ou y1 dentro do polígono. */
export interface Slab { poly: [number, number][]; y0: number; y1: number }

export interface Occluders { edges: Edge[]; slabs: Slab[] }

export interface Road {
  c: string
  w: number
  n: string
  p: [number, number][]
  L: number[]
  len: number
  cls: number
  ow: number
}

export interface World {
  buildings: Building[]
  edges: Edge[]
  roads: Road[]
  radius: number
}

export interface Sample {
  b: number
  x: number; y: number; z: number
  nx: number; nz: number
  d: number
  roof: boolean
  vis: boolean
  p: number
  hit: number
  cw: number
  ch: number
  cinc: number
}

export type RGB = [number, number, number]

export interface Vantage {
  i: number
  id: string
  b: number
  name: string
  loc: string
  dist: number
  alt: number
  los: number
  p: number
  color: RGB
  s: Sample
}

export interface ExposureResult {
  samples: Sample[]
  vantages: Vantage[]
  cands: Sample[]
  agg: number
  stats: { buildings: number; samples: number; visible: number; candidates: number; boxes: number; ms: number }
}

export interface RoutePath { pts: [number, number][]; k: number; L: number[]; len: number; B: number }
export interface MitigationSet { screen?: boolean; canopy?: boolean; vehicle?: boolean }
