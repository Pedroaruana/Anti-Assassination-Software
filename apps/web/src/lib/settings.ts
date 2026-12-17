import { useSyncExternalStore } from 'react'

export type Lang = 'pt' | 'en' | 'es'
export type Quality = 'baixa' | 'media' | 'alta'

export interface Settings {
  lang: Lang
  intro: boolean
  motion: boolean
  quality: Quality
  labels: boolean
  traffic: boolean
  cams: boolean
  heat: boolean
  rings: boolean
  hour: number
  cookiesPref: boolean
  cookiesMetrics: boolean
  sessionMin: number
  notifyScan: boolean
  notifyCam: boolean
  need2fa: boolean
}

export const DEFAULTS: Settings = {
  lang: 'pt', intro: true, motion: true, quality: 'media', labels: true, traffic: true, cams: true, heat: true, rings: true,
  hour: 21, cookiesPref: true, cookiesMetrics: false, sessionMin: 30, notifyScan: true, notifyCam: true, need2fa: true,
}

const KEY = 'cordon.settings'
const listeners = new Set<() => void>()
let cache: Settings | null = null

const read = (): Settings => {
  try {
    const raw = window.localStorage.getItem(KEY)
    return { ...DEFAULTS, ...(raw ? (JSON.parse(raw) as Partial<Settings>) : {}) }
  } catch {
    return { ...DEFAULTS }
  }
}

export const getSettings = (): Settings => (cache ??= read())

export const setSettings = (patch: Partial<Settings>) => {
  cache = { ...getSettings(), ...patch }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    /* sem storage */
  }
  listeners.forEach((l) => l())
}

export const resetSettings = () => {
  cache = { ...DEFAULTS }
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    /* sem storage */
  }
  listeners.forEach((l) => l())
}

export const subscribeSettings = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useSettings = (): Settings => useSyncExternalStore(subscribeSettings, getSettings, getSettings)
