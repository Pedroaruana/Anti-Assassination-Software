import { A } from './Fx'
import { Brand } from './Brand'
import { useT } from '../lib/i18n'

const ITEMS: [string, string][] = [
  ['/casos', 'Casos'],
  ['/local', 'Novo local'],
  ['/fontes', 'Câmeras'],
  ['/auditoria', 'Custódia'],
  ['/conta', 'Conta e equipe'],
  ['/config', 'Configurações'],
  ['/legal', 'Legal'],
]

/** Menu lateral das telas de conta e configuração. No celular vira uma faixa no topo. */
export const SideNav = ({ active, signOut = false }: { active: string; signOut?: boolean }) => {
  const t = useT()
  return (
    <aside className="flex flex-col border-b border-line bg-ink-900 md:sticky md:top-0 md:h-screen md:w-[250px] md:flex-none md:self-start md:border-b-0 md:border-r">
      <div className="flex min-h-16 items-center border-b border-line px-[18px]">
        <Brand size={28} text={20} />
      </div>
      <nav aria-label="Principal" className="flex flex-row flex-wrap py-3.5 md:flex-col">
        {ITEMS.map(([to, label]) => (
          <A
            key={to}
            to={to}
            aria-current={active === to ? 'page' : undefined}
            className={`m flex min-h-10 items-center px-[18px] text-xs uppercase tracking-[.06em] md:min-h-[42px] ${active === to ? 'bg-ink-750 text-cyan' : 'text-fg-3 hover:bg-ink-800 hover:text-white'}`}
          >
            {t(label)}
          </A>
        ))}
        {signOut && (
          <A to="/acesso" className="m flex min-h-10 items-center px-[18px] text-xs uppercase tracking-[.06em] text-rose md:mt-3 md:min-h-[42px] md:border-t md:border-line">
            {t('SAIR DA SESSÃO')}
          </A>
        )}
      </nav>
      <div className="m mt-auto hidden border-t border-line px-[18px] py-3.5 text-[11px] leading-[1.7] text-dim md:block">
        {t('Motor v0.7.0')}
        <br />
        {t('Licença MIT · dados ODbL')}
      </div>
    </aside>
  )
}
