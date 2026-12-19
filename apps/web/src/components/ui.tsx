import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { A } from './Fx'
import { useT } from '../lib/i18n'

type Variant = 'p' | 's' | ''

interface BtnBase {
  variant?: Variant
  small?: boolean
  arrow?: string
  className?: string
  children: ReactNode
}

const cls = (v: Variant | undefined, small: boolean | undefined, extra?: string) => ['btn', v === 'p' ? 'p' : '', small ? 'sm' : '', extra ?? ''].filter(Boolean).join(' ')

/** Botão chanfrado que navega. */
export const BtnLink = ({ to, variant, small, arrow = '→', className, children }: BtnBase & { to: string }) => (
  <A to={to} className={cls(variant, small, className)}>
    {children}
    <span className="k" aria-hidden="true">{arrow}</span>
  </A>
)

/** Botão chanfrado que age. */
export const Btn = ({ variant, small, arrow = '→', className, children, ...rest }: BtnBase & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'>) => (
  <button type="button" className={cls(variant, small, className)} {...rest}>
    {children}
    <span className="k" aria-hidden="true">{arrow}</span>
  </button>
)

export const SkipLink = () => {
  const t = useT()
  return (
    <a className="skip" href="#conteudo">
      {t('Ir para o conteúdo')}
    </a>
  )
}

export const Label = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`lbl ${className}`}>{children}</div>

/** Botão de ajustes (ícone) usado nos cabeçalhos. */
export const GearLink = ({ size = 38 }: { size?: number }) => {
  const t = useT()
  return (
    <A to="/config" aria-label={t('Configurações')} title={t('Configurações')} className="flex flex-none items-center justify-center border border-edge text-cyan-2" style={{ width: size, height: size }}>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M3 5h14M3 10h14M3 15h14" />
        <circle cx="7" cy="5" r="2" fill="#050B12" />
        <circle cx="13" cy="10" r="2" fill="#050B12" />
        <circle cx="8" cy="15" r="2" fill="#050B12" />
      </svg>
    </A>
  )
}
