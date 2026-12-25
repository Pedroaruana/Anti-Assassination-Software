import { useEffect, useRef } from 'react'
import { Cordon, type LayerKey } from '../engine/renderer'

const OFF: LayerKey[] = ['rays', 'route', 'cams', 'rings']

/** Cena 3D decorativa de fundo: gira sozinha, sem interação e fora da árvore de acessibilidade. */
export const Backdrop = ({ yaw = 0.4, pitch = 0.42, dist = 820 }: { yaw?: number; pitch?: number; dist?: number }) => {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const e = Cordon.create(el, { auto: true, drag: false, yaw, pitch, dist, dpr: 1, labels: false })
    OFF.forEach((l) => e.setLayer(l, false))
    return () => e.destroy()
  }, [yaw, pitch, dist])
  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 block h-full w-full" />
}
