/// <reference lib="webworker" />
import { buildWorld } from './world'
import { runCompute, evaluateMitigations } from './compute'
import type { ComputeRequest } from './compute'
import type { CityData, World } from './types'

let world: World | null = null
const ctx = self as unknown as DedicatedWorkerGlobalScope

ctx.onmessage = (e: MessageEvent) => {
  const m = e.data as { type: string; id?: number; city?: CityData; req?: ComputeRequest; target?: { x: number; z: number }; hour?: number; fallbackRoute?: [number, number][] }
  try {
    if (m.type === 'init' && m.city) {
      world = buildWorld(m.city)
      ctx.postMessage({ type: 'ready' })
    } else if (m.type === 'compute' && world && m.req) {
      const res = runCompute(world, m.req)
      const transfer: Transferable[] = [res.heat.buffer as ArrayBuffer, res.sampleData.buffer as ArrayBuffer]
      if (res.cmp) transfer.push(res.cmp.before.heat.buffer as ArrayBuffer, res.cmp.after.heat.buffer as ArrayBuffer)
      ctx.postMessage({ type: 'result', id: m.id, res }, transfer)
    } else if (m.type === 'evaluate' && world && m.target) {
      ctx.postMessage({ type: 'evaluated', id: m.id, res: evaluateMitigations(world, m.target, m.hour ?? 21, m.fallbackRoute ?? []) })
    }
  } catch (err) {
    ctx.postMessage({ type: 'error', id: m.id, message: String((err as Error).message ?? err) })
  }
}
