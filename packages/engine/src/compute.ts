import type { ExposureResult, MitigationSet, RoutePath, Sample, Vantage, Vec2, World } from './types'
import { OccluderGrid } from './occlusion'
import { computeExposure, hourCurve, routeCurve } from './exposure'
import { buildMitigation } from './mitigation'
import { buildRoute } from './route'
import { buildHeatBuffer, packSamples } from './heat'

export interface ComputeRequest {
  target: Vec2
  hour: number
  mit: MitigationSet
  /** Também calcula "antes" (sem contramedidas) e "depois" (todas), para o controle deslizante. */
  compare?: boolean
  fallbackRoute?: [number, number][]
}

export interface Pack {
  agg: number
  vantages: Vantage[]
  heat: Float32Array
  hours: number[]
}

export interface ComputeResponse extends Pack {
  target: Vec2
  hour: number
  route: RoutePath
  cands: Sample[]
  curve: number[]
  peak: { s: number; e: number }
  stats: ExposureResult['stats']
  sampleData: Float32Array
  cmp?: { before: Pack; after: Pack }
}

const ALL: MitigationSet = { screen: true, canopy: true, vehicle: true }

function solve(world: World, route: RoutePath, T: Vec2, hour: number, mit: MitigationSet) {
  const m = buildMitigation(world, T, route, mit)
  const grid = new OccluderGrid({ edges: world.edges.concat(m.edges), slabs: m.slabs })
  const res = computeExposure(world, grid, T, hour)
  return { grid, res }
}

const pack = (res: ExposureResult, grid: OccluderGrid, T: Vec2): Pack => ({
  agg: res.agg, vantages: res.vantages, heat: buildHeatBuffer(res.samples), hours: hourCurve(grid, res.cands, T),
})

/** Tudo que a interface precisa, num só passo. Roda igual no Worker, na thread principal e nos testes. */
export function runCompute(world: World, req: ComputeRequest): ComputeResponse {
  const T = req.target
  const route = buildRoute(world, T, req.fallbackRoute ?? [])
  const { grid, res } = solve(world, route, T, req.hour, req.mit)
  const rc = routeCurve(grid, res.cands, T, route, req.hour)
  const out: ComputeResponse = {
    ...pack(res, grid, T), target: T, hour: req.hour, route, cands: res.cands, curve: rc.curve, peak: rc.peak, stats: res.stats,
    sampleData: packSamples(res.samples, T),
  }
  if (req.compare) {
    const a = solve(world, route, T, req.hour, {})
    const b = solve(world, route, T, req.hour, ALL)
    out.cmp = { before: pack(a.res, a.grid, T), after: pack(b.res, b.grid, T) }
  }
  return out
}

/** Exposição base e com cada contramedida, para a tabela do console e do laudo. */
export function evaluateMitigations(world: World, T: Vec2, hour: number, fallbackRoute: [number, number][] = []) {
  const route = buildRoute(world, T, fallbackRoute)
  const sets: Record<string, MitigationSet> = { base: {}, screen: { screen: true }, canopy: { canopy: true }, vehicle: { vehicle: true }, all: ALL }
  const out: Record<string, number> = {}
  for (const k of Object.keys(sets)) out[k] = solve(world, route, T, hour, sets[k]).res.agg
  return out
}
