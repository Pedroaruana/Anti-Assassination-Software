export type LayerKey = 'rays' | 'heat' | 'route' | 'rings' | 'labels' | 'cams' | 'traffic'
export type MitigId = 'screen' | 'canopy' | 'vehicle'

export interface Vantage { i: number; id: string; loc: string; dist: number; alt: number; los: number; p: number; color: [number, number, number] }
export interface Sun { elevation: number; azimuth: number }

export interface Snapshot {
  ready: boolean
  busy: boolean
  scanning: boolean
  scanP: number
  agg: number
  baseAgg: number | null
  sel: number
  routeOn: boolean
  routeS: number
  routeE: number
  vantages: Vantage[]
  curve: number[]
  peak: { s: number; e: number }
  hours: number[]
  sunEl: number[]
  sun: Sun
  hour: number
  compare: boolean
  comparePos: number
  cmp: { before: number; after: number } | null
  loading: boolean
  error: string
  mode: string
  mitig: Record<MitigId, boolean>
  stats: { buildings: number; samples: number; visible: number; candidates: number; boxes: number; ms: number }
  det: { cars: number; peds: number }
  cam: string
  fps: number
  T: { x: number; z: number }
  yaw: number
  pitch: number
  dist: number
  time: number
  routeB: number
  routeLen: number
  place: string
}

export interface Pin { x: number; z: number; id: string; tag: string; color: [number, number, number] }

export type Evaluation = Record<'base' | 'screen' | 'canopy' | 'vehicle' | 'all', number>

export interface CordonOptions {
  auto?: boolean
  wheel?: boolean
  pick?: boolean
  drag?: boolean
  loop?: boolean
  labels?: boolean
  hud?: boolean
  dpr?: number
  ss?: number
  yaw?: number
  pitch?: number
  dist?: number
  tx?: number
  tz?: number
  hour?: number
  fov?: number
  time?: number
  manual?: boolean
  preScanned?: boolean
  offline?: boolean
  camId?: string
  noWorker?: boolean
  mode?: 'feed'
  fw?: number
  fh?: number
  shiftX?: number
  shiftY?: number
  routeDur?: number
  onUpdate?: (s: Snapshot) => void
}

export interface CordonEngine {
  version: string
  snapshot: () => Snapshot
  setLayer: (k: LayerKey, v: boolean) => void
  layer: (k: LayerKey) => boolean
  select: (i: number) => void
  setHour: (h: number) => void
  setCompare: (on: boolean) => void
  setComparePos: (p: number) => void
  setCam: (o: Partial<{ yaw: number; pitch: number; dist: number; tx: number; tz: number }>) => void
  scan: () => void
  route: () => void
  stopRoute: () => void
  setRouteS: (s: number) => void
  setTarget: (x: number, z: number) => void
  setMitig: (id: MitigId, on: boolean) => void
  evaluateMitigations: () => Promise<Partial<Evaluation>>
  setPins: (pins: Pin[], sel?: number) => void
  setFeedCam: (id: string) => void
  destroy: () => void
  cams: { id: string; name: string; src: string; x: number; z: number }[]
}

export const Cordon: { create: (canvas: HTMLCanvasElement, opts?: CordonOptions) => CordonEngine; version: string }
