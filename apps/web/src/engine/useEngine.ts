import { useEffect, useRef, useState } from 'react'
import { Cordon, type CordonEngine, type CordonOptions, type Snapshot } from './renderer'

interface Result {
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  engine: CordonEngine | null
  snap: Snapshot | null
}

/** Cria o motor 3D no canvas e entrega o estado (atualizado em ~5 Hz). As opções valem só na criação. */
export const useEngine = (opts: CordonOptions = {}, setup?: (e: CordonEngine) => void): Result => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [engine, setEngine] = useState<CordonEngine | null>(null)
  const [snap, setSnap] = useState<Snapshot | null>(null)
  const optsRef = useRef(opts)
  const setupRef = useRef(setup)

  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    const e = Cordon.create(el, { ...optsRef.current, onUpdate: (s) => setSnap(s) })
    setupRef.current?.(e)
    setEngine(e)
    setSnap(e.snapshot())
    return () => {
      e.destroy()
      setEngine(null)
    }
  }, [])

  return { canvasRef, engine, snap }
}
