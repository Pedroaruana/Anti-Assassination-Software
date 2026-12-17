import { useMemo, useSyncExternalStore } from 'react'
import en from '../i18n/en.json'
import es from '../i18n/es.json'
import { getSettings, subscribeSettings, type Lang } from './settings'

interface Dict {
  exact: Record<string, string>
  prefix: string[][]
  regex: string[][]
  names: Record<string, string>
  months: Record<string, string>
  floor: string
  roof: string
}

const dicts: Record<Exclude<Lang, 'pt'>, Dict> = { en, es }
const rx = new Map<string, RegExp>()
const misses = new Set<string>()
if (import.meta.env.DEV) (window as unknown as { __i18nMissing: () => string[] }).__i18nMissing = () => [...misses]

const compile = (src: string) => {
  let r = rx.get(src)
  if (!r) {
    r = new RegExp(src)
    rx.set(src, r)
  }
  return r
}

/** Traduz um texto escrito em português. Sem entrada no dicionário, devolve o original. */
export const translate = (lang: Lang, text: string): string => {
  if (lang === 'pt' || !text) return text
  const d = dicts[lang]
  const t = text.replace(/\s+/g, ' ').trim()
  if (Object.prototype.hasOwnProperty.call(d.exact, t)) return d.exact[t] ?? text
  for (const [src = '', out = ''] of d.regex) {
    const r = compile(src)
    if (r.test(t)) return t.replace(r, out)
  }
  for (const [pre = '', out = ''] of d.prefix) if (t.startsWith(pre)) return out
  const date = /^(\d{1,2}) (DEZ|NOV|JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT)(?: (.*))?$/.exec(t)
  if (date) {
    const mon = d.months[date[2] ?? ''] ?? date[2]
    return (lang === 'en' ? `${mon} ${date[1]}` : `${date[1]} ${mon}`) + (date[3] ? ` ${date[3]}` : '')
  }
  const fl = /^(.+), (\d+)º andar$/.exec(t)
  if (fl && d.names[fl[1] ?? '']) return `${d.names[fl[1] ?? '']}${d.floor}${fl[2]}`
  const roof = /^(.+), cobertura$/.exec(t)
  if (roof && d.names[roof[1] ?? '']) return `${d.names[roof[1] ?? '']}${d.roof}`
  if (import.meta.env.DEV && /[A-Za-zÀ-ÿ]{3}/.test(t)) misses.add(t)
  return text
}

export type TFn = (s: string) => string

const snap = () => getSettings().lang
const subscribe = (cb: () => void) => subscribeSettings(cb)

export const useLang = (): Lang => useSyncExternalStore(subscribe, snap, snap)

/** Hook de tradução. Os textos-fonte ficam em português e viram a chave. */
export const useT = (): TFn => {
  const lang = useLang()
  return useMemo(() => (s: string) => translate(lang, s), [lang])
}

export const HTML_LANG: Record<Lang, string> = { pt: 'pt-BR', en: 'en', es: 'es' }
