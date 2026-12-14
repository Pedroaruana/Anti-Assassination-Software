import type { Sample, Vec2 } from './types'
import { lerp } from './geometry'

/** Ciano para âmbar para vermelho, em 0 a 1 por canal. */
export function heatColor(p: number): [number, number, number] {
  const a = p < 0.5 ? [0.24, 0.75, 1.0] : [1.0, 0.71, 0.28]
  const b = p < 0.5 ? [1.0, 0.71, 0.28] : [1.0, 0.24, 0.43]
  const t = p < 0.5 ? p / 0.5 : (p - 0.5) / 0.5
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
}

export const HEAT_STRIDE = 9
export const SAMPLE_STRIDE = 9

/** Dois triângulos por janela com linha de visada: posição, uv, cor e distância ao alvo (para a onda de varredura). */
export function buildHeatBuffer(samples: Sample[]): Float32Array {
  const a: number[] = []
  const P = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]
  for (const s of samples) {
    if (!s.vis || s.roof) continue
    const c = heatColor(s.p), w = (s.cw || 5) * 0.46, h = (s.ch || 3.4) * 0.4
    const tx = -s.nz, tz = s.nx, ox = s.nx * 0.35, oz = s.nz * 0.35
    for (const q of P) a.push(s.x - s.nx * 0.5 + ox + tx * q[0] * w, s.y + q[1] * h, s.z - s.nz * 0.5 + oz + tz * q[0] * w, q[0], q[1], c[0], c[1], c[2], s.d)
  }
  return new Float32Array(a)
}

/** x, y, z, visível, p, ponto de bloqueio (3) e distância. Usado para animar a varredura. */
export function packSamples(samples: Sample[], T: Vec2): Float32Array {
  const out = new Float32Array(samples.length * SAMPLE_STRIDE)
  samples.forEach((s, i) => {
    const o = i * SAMPLE_STRIDE
    const hx = s.vis ? s.x : lerp(T.x, s.x, s.hit), hy = s.vis ? s.y : lerp(1.7, s.y, s.hit), hz = s.vis ? s.z : lerp(T.z, s.z, s.hit)
    out[o] = s.x; out[o + 1] = s.y; out[o + 2] = s.z; out[o + 3] = s.vis ? 1 : 0; out[o + 4] = s.p
    out[o + 5] = hx; out[o + 6] = hy; out[o + 7] = hz; out[o + 8] = s.d
  })
  return out
}
