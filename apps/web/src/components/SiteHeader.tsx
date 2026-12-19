import { A } from './Fx'
import { Brand } from './Brand'
import { BtnLink } from './ui'
import { useT } from '../lib/i18n'

/** Cabeçalho das páginas de documento (Engenharia, Legal). */
export const SiteHeader = ({ current, cta, ctaTo }: { current: '/engenharia' | '/legal'; cta: string; ctaTo: string }) => {
  const t = useT()
  const link = (to: string, label: string) => (
    <A to={to} className={to === current ? '!text-white' : ''} aria-current={to === current ? 'page' : undefined}>
      {t(label)}
    </A>
  )
  return (
    <header className="mx-auto flex min-h-[72px] max-w-[1360px] flex-wrap items-center justify-between gap-x-6 gap-y-2.5 border-b border-line px-[18px] max-md:py-2.5 sm:px-10">
      <Brand />
      <nav aria-label="Principal" className="nav m flex flex-wrap gap-x-7 gap-y-2 text-xs uppercase tracking-[.06em] max-md:gap-x-[18px]">
        {link('/', 'Produto')}
        {link('/engenharia', 'Engenharia')}
        {link('/legal', 'Legal')}
        {link('/auditoria', 'Custódia')}
      </nav>
      <BtnLink to={ctaTo} small>
        {t(cta)}
      </BtnLink>
    </header>
  )
}
