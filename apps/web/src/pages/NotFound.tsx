import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { A } from '../components/Fx'
import { Brand } from '../components/Brand'
import { BtnLink } from '../components/ui'
import { Cordon } from '../engine/renderer'
import { useT } from '../lib/i18n'

const LINKS: [string, string][] = [
  ['/casos', 'Casos'],
  ['/scan', 'Scan'],
  ['/fontes', 'Câmeras'],
  ['/auditoria', 'Custódia'],
  ['/engenharia', 'Engenharia'],
  ['/legal', 'Legal'],
  ['/config', 'Configurações'],
]

const NotFound = () => {
  const t = useT()
  const loc = useLocation()
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const e = Cordon.create(el, { auto: true, drag: false, yaw: 1.1, pitch: 0.5, dist: 900, dpr: 1, labels: false })
    ;(['rays', 'route', 'cams', 'rings'] as const).forEach((l) => e.setLayer(l, false))
    return () => e.destroy()
  }, [])
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-ink-950">
      <canvas ref={ref} aria-hidden="true" className="absolute inset-0 block h-full w-full" />
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(640px_520px_at_50%_46%,rgba(3,7,12,.55),rgba(3,7,12,.93))]" />
      <header className="relative flex items-center justify-between gap-4 px-[clamp(18px,4vw,40px)] py-[18px]">
        <Brand />
        <span className="m text-[11px] tracking-[.14em] text-amber">{t('HTTP 404 · SEM RETORNO')}</span>
      </header>
      <main id="conteudo" tabIndex={-1} className="relative flex flex-1 flex-col items-center justify-center gap-[26px] px-[clamp(18px,4vw,40px)] pb-16 pt-6 text-center">
        <div className="relative flex size-[min(78vw,300px)] items-center justify-center">
          <svg viewBox="0 0 300 300" className="absolute inset-0 size-full" aria-hidden="true">
            <circle cx="150" cy="150" r="146" fill="none" stroke="#1F5F82" strokeDasharray="2 7" />
            <circle cx="150" cy="150" r="118" fill="none" stroke="#12394F" />
            <path d="M150 0v26M150 274v26M0 150h26M274 150h26" stroke="#4FD8FF" strokeWidth="1.4" />
            <path d="M40 40L96 96M260 260L204 204" stroke="#FFB547" opacity=".6" />
          </svg>
          <div className="font-display text-[clamp(96px,26vw,150px)] font-extrabold leading-[.85] tracking-[.02em] text-fg-hi [text-shadow:0_0_26px_rgba(79,216,255,.35)]">404</div>
        </div>
        <div className="flex max-w-[560px] flex-col gap-3">
          <h1 className="m-0 font-display text-[clamp(34px,6vw,58px)] font-extrabold uppercase leading-[.95] tracking-[.01em]">{t('Sinal perdido.')}</h1>
          <p className="m-0 text-[16.5px] leading-[1.55] text-fg-2 text-pretty">{t('Nenhuma tela responde neste endereço. Pode ser um link antigo ou um caminho digitado errado. Nada foi registrado na cadeia de custódia.')}</p>
          <div className="m break-all text-xs tracking-[.04em] text-dim">
            {t('ALVO SOLICITADO:')} <span className="text-amber">{loc.pathname.slice(0, 80)}</span>
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-3.5">
          <BtnLink to="/" variant="p">
            {t('Voltar ao início')}
          </BtnLink>
          <BtnLink to="/local">{t('Escolher um local')}</BtnLink>
        </div>
        <nav aria-label={t('Telas disponíveis')} className="m flex flex-wrap justify-center gap-x-[22px] gap-y-2.5 text-xs uppercase tracking-[.06em] text-muted">
          {LINKS.map(([to, label]) => (
            <A key={to} to={to}>
              {t(label)}
            </A>
          ))}
        </nav>
      </main>
    </div>
  )
}

export default NotFound
