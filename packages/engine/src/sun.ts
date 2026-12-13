import { clamp, lerp } from './geometry'

export interface SunPosition { elevation: number; azimuth: number }

const RAD = Math.PI / 180

/**
 * Posição aproximada do sol. Hora é a hora civil local (UTC-3). Azimute em graus a partir do norte, no sentido horário.
 * Precisão de cerca de 1 grau, suficiente para decidir contraluz e visibilidade.
 */
export function sunPosition(hour: number, latDeg = -23.56, lonDeg = -46.66, dayOfYear = 345, utcOffset = -3): SunPosition {
  const decl = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10))
  const solar = hour + (lonDeg - utcOffset * 15) / 15
  const h = (solar - 12) * 15 * RAD
  const phi = latDeg * RAD, d = decl * RAD
  const sinA = Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(h)
  const alt = Math.asin(clamp(sinA, -1, 1))
  const cosAz = (Math.sin(d) - sinA * Math.sin(phi)) / (Math.cos(alt) * Math.cos(phi) || 1e-9)
  let az = Math.acos(clamp(cosAz, -1, 1)) / RAD
  if (h > 0) az = 360 - az
  return { elevation: alt / RAD, azimuth: az }
}

/** 0 de noite, 1 de dia. Crepúsculo civil: de -6 a +6 graus. */
export function daylight(hour: number): number {
  return clamp((sunPosition(hour).elevation + 6) / 12, 0, 1)
}

/**
 * Fator de visibilidade do alvo (0 a 1) para quem olha na direção (dx, dz) de um ponto de vantagem até o alvo.
 * Noite reduz (a iluminação artificial do local segura parte do efeito) e sol baixo de frente causa contraluz.
 */
export function timeFactor(hour: number, dx: number, dz: number): number {
  const sun = sunPosition(hour)
  const day = daylight(hour)
  let f = lerp(0.62, 1, day)
  if (sun.elevation > 0 && sun.elevation < 28) {
    const look = (Math.atan2(dx, -dz) / RAD + 360) % 360
    let diff = Math.abs(look - sun.azimuth)
    if (diff > 180) diff = 360 - diff
    if (diff < 32) f *= 1 - 0.38 * (1 - diff / 32) * (1 - sun.elevation / 28)
  }
  return f
}
