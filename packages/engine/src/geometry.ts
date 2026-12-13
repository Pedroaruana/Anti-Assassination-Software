export const FH = 3.4

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v)
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t
export const hash1 = (n: number): number => {
  const s = Math.sin(n * 127.1 + 4.7) * 43758.5453
  return s - Math.floor(s)
}

/** Ponto dentro de polígono (x, z). */
export function pointInPolygon(x: number, z: number, p: [number, number][]): boolean {
  let c = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const pi = p[i], pj = p[j]
    if ((pi[1] > z) !== (pj[1] > z) && x < ((pj[0] - pi[0]) * (z - pi[1])) / (pj[1] - pi[1]) + pi[0]) c = !c
  }
  return c
}

/** Área com sinal (positiva em sentido anti-horário no plano x,z). */
export function signedArea(p: [number, number][]): number {
  let a = 0
  for (let k = 0; k < p.length; k++) {
    const q = p[(k + 1) % p.length]
    a += p[k][0] * q[1] - q[0] * p[k][1]
  }
  return a / 2
}
