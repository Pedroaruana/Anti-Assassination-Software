import { useState } from 'react'
import { SideNav } from '../components/SideNav'
import { Btn } from '../components/ui'
import { useT } from '../lib/i18n'

interface Session {
  device: string
  place: string
  when: string
  tag: string
  color: string
  current: boolean
}

const SESSIONS: Session[] = [
  { device: 'Chrome · Windows 11', place: 'São Paulo, BR', when: 'agora', tag: 'ESTA SESSÃO', color: '#5CE0A4', current: true },
  { device: 'Firefox · Linux', place: 'Campinas, BR', when: 'há 3 dias', tag: 'CONHECIDO', color: '#7FA3B8', current: false },
  { device: 'Safari · iPhone', place: 'São Paulo, BR', when: 'há 9 dias', tag: 'CONHECIDO', color: '#7FA3B8', current: false },
]

const TEAM = [
  { n: 'Mariana Teixeira', e: 'm.teixeira@contratante.exemplo', r: 'Analista', c: '4', s: 'ATIVA', k: '#5CE0A4' },
  { n: 'Rafael Nogueira', e: 'r.nogueira@contratante.exemplo', r: 'Revisor', c: '9', s: 'ATIVO', k: '#5CE0A4' },
  { n: 'Helena Prado', e: 'h.prado@contratante.exemplo', r: 'Administradora', c: '0', s: 'ATIVA', k: '#5CE0A4' },
  { n: 'Convite pendente', e: 'novo.analista@contratante.exemplo', r: 'Analista', c: '0', s: 'CONVITE ENVIADO', k: '#FFB547' },
]

const LOG: [string, string, string][] = [
  ['12 DEZ 20:02 · LOGIN · CHROME/WINDOWS · SÃO PAULO', 'OK', '#5CE0A4'],
  ['11 DEZ 21:31 · AUTORIZAÇÃO DO CASO 0417 REGISTRADA', 'OK', '#5CE0A4'],
  ['09 DEZ 08:14 · CÓDIGO 2FA INCORRETO (1 TENTATIVA)', 'ALERTA', '#FFB547'],
  ['05 DEZ 17:40 · LOGIN · FIREFOX/LINUX · CAMPINAS', 'OK', '#5CE0A4'],
]

const COLS = 'grid-cols-[1.4fr_1fr_1fr_110px]'
const COLS_T = 'grid-cols-[1.4fr_1fr_1fr_1fr]'

const Conta = () => {
  const t = useT()
  const [gone, setGone] = useState<Record<number, boolean>>({})
  const active = SESSIONS.filter((_, i) => !gone[i]).length

  return (
    <div className="flex min-h-screen flex-col bg-ink-950 md:flex-row md:items-start">
      <SideNav active="/conta" signOut />
      <main id="conteudo" tabIndex={-1} className="flex min-w-0 max-w-[1080px] flex-1 flex-col gap-10 px-[clamp(20px,3vw,44px)] pb-14 pt-8">
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="lbl">{t('Conta')}</div>
            <h1 className="m-0 mt-2 font-display text-[clamp(28px,3.9vw,56px)] font-extrabold uppercase leading-[.95]">Mariana Teixeira</h1>
            <div className="m mt-2 text-xs text-muted">{t('ANALISTA · [ORGANIZAÇÃO] LTDA. · DESDE 02 NOV 2026')}</div>
          </div>
          <div className="m border border-[#1e5a44] px-3 py-2 text-xs text-ok">{t('CONTA VERIFICADA · 2FA ATIVO')}</div>
        </header>

        <section aria-labelledby="h-sess">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="h-sess" className="h2">
              {t('Sessões ativas')}
            </h2>
            <span className="m text-[11.5px] text-muted">
              {active} {t('DISPOSITIVOS')}
            </span>
          </div>
          <div className="overflow-x-auto border border-line-2 bg-ink-900">
            <div className="min-w-[620px]">
              <div className={`m grid ${COLS} border-b border-line-2 bg-[#08121c] px-4 py-2.5 text-[10.5px] tracking-[.1em] text-muted`}>
                <span>{t('DISPOSITIVO')}</span>
                <span>{t('LOCAL')}</span>
                <span>{t('ÚLTIMA ATIVIDADE')}</span>
                <span />
              </div>
              {active === 0 && <div role="status" className="m px-4 py-6 text-[12.5px] text-fg-3">Nenhuma sessão ativa.</div>}
              {SESSIONS.map((s, i) => (
                <div key={s.device} className={`m grid ${COLS} items-center border-b border-[#0c1b28] px-4 py-[13px] text-xs text-fg-3`}>
                  <span className="font-sans text-[14.5px] text-fg">
                    {s.device}
                    <br />
                    <span className="m text-[11px]" style={{ color: gone[i] ? '#FF4D7A' : s.color }}>
                      {t(gone[i] ? 'ENCERRADA' : s.tag)}
                    </span>
                  </span>
                  <span>{t(s.place)}</span>
                  <span>{t(s.when)}</span>
                  <span className="text-right">
                    {!s.current && !gone[i] && (
                      <button type="button" onClick={() => setGone((g) => ({ ...g, [i]: true }))} className="m min-h-9 px-1 text-[11px] tracking-[.08em] text-rose">
                        {t('ENCERRAR')}
                        <span className="sr"> {s.device}</span>
                      </button>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="h-sec">
          <h2 id="h-sec" className="h2 mb-3">
            {t('Segurança')}
          </h2>
          <div className="grid border border-line-2 bg-ink-900 [grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))]">
            <div className="flex flex-col gap-1.5 border-r border-line p-[18px]">
              <div className="lbl">{t('Autenticador (TOTP)')}</div>
              <div className="font-display text-[28px] font-extrabold uppercase text-ok">{t('Ativo')}</div>
              <div className="m text-[11.5px] text-muted">{t('Configurado em 02 NOV 2026')}</div>
            </div>
            <div className="flex flex-col gap-1.5 border-r border-line p-[18px]">
              <div className="lbl">{t('Chave de hardware (FIDO2)')}</div>
              <div className="font-display text-[28px] font-extrabold uppercase text-amber">{t('Não cadastrada')}</div>
              <div>
                <Btn small arrow="+" className="mt-1.5">
                  {t('Cadastrar chave')}
                </Btn>
              </div>
            </div>
            <div className="flex flex-col gap-1.5 p-[18px]">
              <div className="lbl">{t('Códigos de recuperação')}</div>
              <div className="font-display text-[28px] font-extrabold uppercase">{t('6 de 8 restantes')}</div>
              <div className="m text-[11.5px] text-muted">{t('Gerar novos invalida os atuais')}</div>
            </div>
          </div>
        </section>

        <section aria-labelledby="h-team">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="h-team" className="h2">
              {t('Equipe')}
            </h2>
            <Btn variant="p" small arrow="+">
              {t('Convidar')}
            </Btn>
          </div>
          <div className="overflow-x-auto border border-line-2 bg-ink-900">
            <div className="min-w-[620px]">
              <div className={`m grid ${COLS_T} border-b border-line-2 bg-[#08121c] px-4 py-2.5 text-[10.5px] tracking-[.1em] text-muted`}>
                <span>{t('PESSOA')}</span>
                <span>{t('PAPEL')}</span>
                <span>{t('CASOS')}</span>
                <span className="text-right">{t('ESTADO')}</span>
              </div>
              {TEAM.map((p) => (
                <div key={p.e} className={`m grid ${COLS_T} items-center border-b border-[#0c1b28] px-4 py-[13px] text-xs text-fg-3`}>
                  <span className="font-sans text-[14.5px] text-fg">
                    {t(p.n)}
                    <br />
                    <span className="m text-[11px] text-dim">{p.e}</span>
                  </span>
                  <span>{t(p.r)}</span>
                  <span>{p.c}</span>
                  <span className="text-right" style={{ color: p.k }}>
                    {t(p.s)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="m mt-2.5 text-[11.5px] leading-[1.7] text-dim">{t('Analista cria e executa scans. Revisor aprova e assina laudos. Administrador gerencia a equipe e vê a trilha de auditoria, mas não altera resultados.')}</div>
        </section>

        <section aria-labelledby="h-log">
          <h2 id="h-log" className="h2 mb-3">
            {t('Registro de acesso')}
          </h2>
          <div className="m border border-line-2 bg-ink-900 px-4 py-2.5 text-xs leading-[2.1] text-fg-3">
            {LOG.map(([txt, st, c]) => (
              <div key={txt} className="flex flex-wrap justify-between gap-3">
                <span>{t(txt)}</span>
                <span style={{ color: c }}>{t(st)}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default Conta
