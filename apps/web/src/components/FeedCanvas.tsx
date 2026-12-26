import { useEffect, useRef } from 'react'
import { Cordon } from '../engine/renderer'

/** Quadro de câmera simulada, renderizado pelo mesmo motor 3D no formato do feed real. */
export const FeedCanvas = ({ camId, label, width = 400, height = 225, offline = false, className = 'block size-full' }: { camId: string; label: string; width?: number; height?: number; offline?: boolean; className?: string }) => {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const e = Cordon.create(el, { mode: 'feed', camId, fw: width, fh: height, offline })
    return () => e.destroy()
  }, [camId, width, height, offline])
  return <canvas ref={ref} aria-label={label} className={className} />
}
