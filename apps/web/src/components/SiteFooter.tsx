import { A } from './Fx'
import { Eye } from './Eye'
import { useT } from '../lib/i18n'

export const SiteFooter = () => {
  const t = useT()
  return (
    <footer className="mx-auto mt-[104px] flex max-w-[1360px] flex-col gap-[18px] border-t border-line px-5 pb-9 pt-7 sm:px-10">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <span className="flex items-center gap-2.5">
          <Eye size={28} />
          <span className="font-display text-xl font-bold tracking-[.26em]">CORDON</span>
        </span>
        <nav aria-label="Legal" className="nav m flex flex-wrap gap-x-[26px] gap-y-2 text-xs">
          <A to="/legal">{t('Termos de uso')}</A>
          <A to="/legal?doc=privacidade">{t('Privacidade')}</A>
          <A to="/legal?doc=cookies">{t('Cookies')}</A>
          <A to="/legal?doc=lgpd">{t('LGPD')}</A>
          <A to="/config">{t('Configurações')}</A>
          <A to="/engenharia">{t('Engenharia')}</A>
        </nav>
      </div>
      <div className="m text-[11.5px] leading-[1.7] text-dim">
        {t('© 2026 Cordon · Licença MIT · Projeto de portfólio. Dados de mapa © colaboradores do OpenStreetMap (ODbL). Câmeras e casos exibidos são fictícios.')}
      </div>
    </footer>
  )
}
