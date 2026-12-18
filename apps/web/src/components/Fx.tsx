import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, type LinkProps } from 'react-router'
import { getSettings } from '../lib/settings'
import { useT } from '../lib/i18n'
import { titleOf } from '../lib/routes'

type Phase = '' | 'nt cov' | 'cov' | 'rev'

const pol = (r: number, a: number): [number, number] => [120 + r * Math.cos(a), 70 + r * Math.sin(a)]
const blades = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2
  const p = [pol(15, a - 0.3), pol(36, a - 0.05), pol(36, a + 0.38), pol(15, a + 0.2)]
  return 'M' + p.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' L') + ' Z'
})
const ticks = Array.from({ length: 90 }, (_, i) => {
  const a = (i / 90) * Math.PI * 2
  const p1 = pol(43, a)
  const p2 = pol(i % 6 === 0 ? 50 : 46.5, a)
  return `M${p1[0].toFixed(1)} ${p1[1].toFixed(1)}L${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
}).join('')
const LID = 'M8 70 Q120 -20 232 70 Q120 160 8 70 Z'

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const motionOn = () => !reduced() && getSettings().motion !== false

/** Abertura com o olho: roda uma vez por sessão. */
export const Intro = () => {
  const [cls, setCls] = useState('')
  const [gone, setGone] = useState(() => {
    if (!motionOn() || getSettings().intro === false) return true
    try {
      if (window.sessionStorage.getItem('cdx.seen') === '1') return true
      window.sessionStorage.setItem('cdx.seen', '1')
    } catch {
      /* sem storage */
    }
    return false
  })
  useEffect(() => {
    if (gone) return
    const ts = [
      window.setTimeout(() => setCls('open'), 350),
      window.setTimeout(() => setCls('open zoom'), 1900),
      window.setTimeout(() => setCls('out'), 2250),
      window.setTimeout(() => setGone(true), 2950),
    ]
    return () => ts.forEach(window.clearTimeout)
  }, [gone])
  if (gone) return null
  return (
    <div id="cdx" className={cls} aria-hidden="true">
      <div className="eye">
        <svg viewBox="0 0 240 140">
          <defs>
            <clipPath id="cdxc">
              <path d={LID} />
            </clipPath>
            <radialGradient id="cdxi" cx="50%" cy="50%" r="50%">
              <stop offset=".3" stopColor="#0A3A58" />
              <stop offset=".8" stopColor="#1B8FC0" />
              <stop offset="1" stopColor="#6EE6FF" />
            </radialGradient>
            <radialGradient id="cdxp" cx="42%" cy="38%" r="70%">
              <stop offset="0" stopColor="#0E3550" />
              <stop offset=".55" stopColor="#030A12" />
              <stop offset="1" stopColor="#000" />
            </radialGradient>
          </defs>
          <g clipPath="url(#cdxc)">
            <rect x="0" y="0" width="240" height="140" fill="#030A12" />
            <g className="ring">
              <path d={ticks} stroke="#4FD8FF" strokeWidth=".9" fill="none" opacity=".7" />
            </g>
            <g className="iris">
              <circle cx="120" cy="70" r="38" fill="url(#cdxi)" opacity=".6" />
              {blades.map((d, i) => (
                <path key={i} d={d} fill="#0B2C44" stroke="#5FE0FF" strokeWidth="1" strokeLinejoin="round" />
              ))}
            </g>
            <circle className="pupil" cx="120" cy="70" r="14" fill="url(#cdxp)" stroke="#8FEAFF" strokeWidth="1.4" />
            <circle cx="115" cy="65" r="2.8" fill="#CFF7FF" />
            <rect className="lt" x="-20" y="-10" width="280" height="80" fill="#02060A" />
            <rect className="lb" x="-20" y="70" width="280" height="80" fill="#02060A" />
          </g>
          <path d={LID} fill="none" stroke="#4FD8FF" strokeWidth="1.6" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 5px #4FD8FF)' }} />
          <line className="slit" x1="30" y1="70" x2="210" y2="70" stroke="#9AF0FF" strokeWidth="1.6" style={{ filter: 'drop-shadow(0 0 6px #4FD8FF)' }} />
          <g className="ring2" opacity=".9">
            <path d="M120 12A58 58 0 0 1 178 70M62 70A58 58 0 0 1 90 20M150 128A58 58 0 0 1 100 126" fill="none" stroke="#4FD8FF" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        </svg>
      </div>
      <div className="wm">CORDON</div>
      <div className="bar">
        <i />
      </div>
    </div>
  )
}

interface Ctx {
  go: (to: string) => void
}
const FxCtx = createContext<Ctx>({ go: () => undefined })

const SLATS = 9

/** Persiana de painéis entre telas. Diferente da abertura com o olho. */
export const FxProvider = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate()
  const loc = useLocation()
  const t = useT()
  const [phase, setPhase] = useState<Phase>('')
  const [label, setLabel] = useState('')
  const [labelOn, setLabelOn] = useState(false)
  const busy = useRef(false)
  const timers = useRef<number[]>([])
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  useEffect(() => () => timers.current.forEach(window.clearTimeout), [])

  const go = useCallback(
    (to: string) => {
      const path = to.split(/[?#]/)[0] ?? to
      if (path === loc.pathname || busy.current || !motionOn()) {
        navigate(to)
        return
      }
      busy.current = true
      setLabel(titleOf(path))
      setLabelOn(false)
      setPhase('cov')
      const fontsOk = () => {
        try {
          return Array.from(document.fonts).some((f) => f.family.includes('Big Shoulders') && f.status === 'loaded')
        } catch {
          return true
        }
      }
      let tries = 0
      const chk = () => {
        if (fontsOk() || tries++ > 22) setLabelOn(true)
        else later(chk, 40)
      }
      chk()
      later(() => {
        navigate(to)
        window.scrollTo(0, 0)
        setPhase('rev')
      }, 620)
      later(() => {
        setPhase('')
        setLabelOn(false)
        busy.current = false
      }, 1250)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loc.pathname, navigate],
  )

  const value = useMemo(() => ({ go }), [go])
  return (
    <FxCtx.Provider value={value}>
      {children}
      <div id="cdt" className={phase ? `on ${phase}` : ''} aria-hidden="true">
        {Array.from({ length: SLATS }, (_, i) => (
          <div key={i} className="sl" style={{ left: `${((i * 100) / SLATS).toFixed(3)}%`, width: `${(100 / SLATS + 0.2).toFixed(3)}%`, transitionDelay: `${(i * 0.035).toFixed(3)}s` }} />
        ))}
        <div className="lb" style={{ visibility: labelOn ? 'visible' : 'hidden' }}>
          {t('DESTINO')}
          <b>{t(label)}</b>
        </div>
      </div>
    </FxCtx.Provider>
  )
}

/** Link interno com a transição entre telas. */
export const A = ({ to, onClick, ...rest }: LinkProps) => {
  const { go } = useContext(FxCtx)
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (typeof to !== 'string') return
    e.preventDefault()
    go(to)
  }
  return <Link to={to} onClick={handle} {...rest} />
}

export const useGo = () => useContext(FxCtx).go
