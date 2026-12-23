import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { A } from '../components/Fx'
import { SiteHeader } from '../components/SiteHeader'
import { Btn } from '../components/ui'
import { COOKIES, DOCS } from '../data/legal'
import { useT } from '../lib/i18n'

const RIGHTS = ['Confirmação e acesso', 'Correção', 'Anonimização ou eliminação', 'Portabilidade', 'Revogação do consentimento']

const Legal = () => {
  const t = useT()
  const [params, setParams] = useSearchParams()
  const [sent, setSent] = useState(false)
  const idx = Math.max(0, DOCS.findIndex((d) => d.key === params.get('doc')))
  const doc = DOCS[idx] ?? DOCS[0]
  if (!doc) return null

  const pick = (key: string) => {
    setSent(false)
    setParams({ doc: key }, { replace: true })
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setSent(true)
  }

  return (
    <div className="bg-ink-950">
      <SiteHeader current="/legal" cta="Entrar" ctaTo="/acesso" />
      <main id="conteudo" tabIndex={-1} className="mx-auto flex max-w-[1360px] flex-wrap items-start gap-14 px-[18px] pb-20 pt-11 sm:px-10">
        <nav aria-label={t('Documentos')} className="self-start border border-line-2 bg-ink-900 md:flex-[0_0_280px] max-md:w-full">
          <div className="lbl p-3.5">{t('Documentos')}</div>
          {DOCS.map((d, i) => (
            <button
              key={d.key}
              type="button"
              aria-current={i === idx ? 'page' : undefined}
              onClick={() => pick(d.key)}
              className={`m flex min-h-11 w-full items-center justify-between border-t border-line px-3.5 text-xs uppercase tracking-[.08em] ${i === idx ? 'bg-ink-750 text-white' : 'text-fg-3 hover:text-white'}`}
            >
              <span>{t(d.label)}</span>
              <span className="text-cyan" aria-hidden="true">
                {i === idx ? '●' : ''}
              </span>
            </button>
          ))}
          <div className="m border-t border-line p-3.5 text-[11px] leading-[1.7] text-dim">
            {t('Versão 0.1 · 11 DEZ 2026')}
            <br />
            {t('Rascunho para revisão jurídica. [EMPRESA] e [CNPJ] são marcadores.')}
          </div>
        </nav>

        <article className="flex min-w-0 max-w-[820px] flex-[1_1_560px] flex-col gap-[30px]">
          <div className="flex flex-col gap-3">
            <div className="lbl">{t(doc.kicker)}</div>
            <h1 className="m-0 font-display text-[clamp(32px,4.4vw,64px)] font-extrabold uppercase leading-[.92] text-balance">{t(doc.title)}</h1>
            <p className="m-0 text-[17px] leading-[1.6] text-fg-2 text-pretty">{t(doc.lead)}</p>
          </div>
          {doc.sections.map(([h, p], i) => (
            <section key={h} className="grid grid-cols-[56px_1fr] gap-3 border-t border-line-2 pt-[18px]">
              <span className="m text-xs text-cyan">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h2 className="m-0 mb-2 font-display text-[26px] font-bold uppercase leading-[1.05] tracking-[.04em]">{t(h)}</h2>
                <p className="m-0 text-[15.5px] leading-[1.7] text-[#b5cfdf] text-pretty">{t(p)}</p>
              </div>
            </section>
          ))}

          {doc.key === 'cookies' && (
            <div className="overflow-x-auto border border-line-2 bg-ink-900">
              <div className="min-w-[620px]">
                <div className="m grid grid-cols-[1.2fr_2fr_.8fr_.8fr] border-b border-line-2 bg-[#08121c] px-3.5 py-2.5 text-[10.5px] tracking-[.1em] text-muted">
                  <span>COOKIE</span>
                  <span>{t('FINALIDADE')}</span>
                  <span>{t('PRAZO')}</span>
                  <span className="text-right">{t('TIPO')}</span>
                </div>
                {COOKIES.map((c) => (
                  <div key={c.name} className="m grid grid-cols-[1.2fr_2fr_.8fr_.8fr] items-center border-b border-[#0c1b28] px-3.5 py-3 text-xs text-fg-3">
                    <span className="text-fg">{c.name}</span>
                    <span className="font-sans text-sm">{t(c.purpose)}</span>
                    <span>{t(c.ttl)}</span>
                    <span className="text-right" style={{ color: c.color }}>
                      {t(c.kind)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {doc.key === 'lgpd' && (
            <form onSubmit={submit} className="flex flex-col gap-4 border border-line-2 bg-ink-900 p-[22px]">
              <div className="font-display text-[26px] font-bold uppercase tracking-[.05em]">{t('Registrar pedido do titular')}</div>
              <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(240px,1fr))]">
                <div className="flex flex-col gap-1.5">
                  <label className="lbl" htmlFor="lm">
                    E-mail
                  </label>
                  <input id="lm" type="email" className="field" defaultValue="titular@exemplo.com" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="lbl" htmlFor="lt">
                    {t('Direito (art. 18)')}
                  </label>
                  <select id="lt" className="field">
                    {RIGHTS.map((r) => (
                      <option key={r}>{t(r)}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3.5">
                <Btn variant="p" onClick={() => setSent(true)}>
                  {t('Registrar pedido')}
                </Btn>
                <span role="status" className="m text-xs" style={{ color: sent ? '#5CE0A4' : '#6C8DA3' }}>
                  {t(sent ? 'PEDIDO #LG-0042 REGISTRADO · PRAZO 15 DIAS' : 'NENHUM PEDIDO ENVIADO')}
                </span>
              </div>
            </form>
          )}
          <A to="/" className="m text-xs uppercase tracking-[.06em]">
            ← {t('Voltar ao início')}
          </A>
        </article>
      </main>
    </div>
  )
}

export default Legal
