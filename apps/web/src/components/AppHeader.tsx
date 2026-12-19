import type { ReactNode } from 'react'
import { A } from './Fx'
import { Brand } from './Brand'
import { GearLink } from './ui'
import { useT } from '../lib/i18n'

export type AppTab = 'scan' | 'fontes' | 'auditoria' | 'laudo'

const TABS: [AppTab, string, string][] = [
  ['scan', '/scan', 'Cena 3D'],
  ['fontes', '/fontes', 'Câmeras e fontes'],
  ['auditoria', '/auditoria', 'Custódia'],
  ['laudo', '/laudo', 'Laudo'],
]

/** Cabeçalho das telas de um caso: caminho, abas e ações à direita. */
export const AppHeader = ({ current, crumb, right, extraTab = false }: { current: AppTab; crumb: string; right?: ReactNode; extraTab?: boolean }) => {
  const t = useT()
  return (
    <header className="flex min-h-[54px] flex-none flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line bg-ink-880 px-4">
      <div className="flex flex-wrap items-center gap-x-[26px] gap-y-1">
        <Brand size={30} text={20} />
        <nav aria-label={t('Caminho')} className="m flex flex-wrap gap-2.5 text-xs text-muted">
          <A to="/casos" className="!text-muted">
            {t('Casos')}
          </A>
          <span aria-hidden="true">/</span>
          <span className="text-fg">CDN-2026-0417</span>
          <span aria-hidden="true">/</span>
          <span className="text-cyan-2">{t(crumb)}</span>
        </nav>
      </div>
      <nav aria-label="Telas do caso" className="flex flex-wrap">
        {TABS.map(([key, to, label]) =>
          key === current ? (
            <span key={key} aria-current="page" className="tab" style={{ color: '#4FD8FF', boxShadow: 'inset 0 -2px 0 #4FD8FF' }}>
              {t(label)}
            </span>
          ) : (
            <A key={key} to={to} className="tab">
              {t(label)}
            </A>
          ),
        )}
        {extraTab && (
          <A to="/config" className="tab">
            {t('Config.')}
          </A>
        )}
      </nav>
      <div className="m flex items-center gap-4 text-xs text-muted">
        {right}
        <GearLink />
        <A to="/conta" className="border border-edge px-2.5 py-1.5 text-fg">
          {t('ANALISTA · M.T.')}
        </A>
      </div>
    </header>
  )
}

/** Linha com texto e LED que liga e desliga. */
export const LedRow = ({ label, on, onClick, color = '#7FE6FF', glow = '0 0 8px #4FD8FF', border = false, compact = false }: { label: string; on: boolean; onClick: () => void; color?: string; glow?: string; border?: boolean; compact?: boolean }) => (
  <button
    type="button"
    aria-pressed={on}
    onClick={onClick}
    className={`row-hover flex w-full items-center justify-between gap-3 px-1.5 ${compact ? 'min-h-[42px] border-b border-[#0c1b28]' : 'min-h-11'} ${border ? 'border border-line-2 px-2' : ''}`}
  >
    <span className="text-sm">{label}</span>
    <span className="flex items-center gap-2" aria-hidden="true">
      <span className="m text-[10px] tracking-[.1em]" style={{ color: on ? color : '#6C8DA3' }}>
        {on ? 'ON' : 'OFF'}
      </span>
      <span className="led" style={{ background: on ? color : '#6C8DA3', boxShadow: on ? glow : 'none' }} />
    </span>
  </button>
)
