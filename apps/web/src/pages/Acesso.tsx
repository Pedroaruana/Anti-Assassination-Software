import { useEffect, useState, type FormEvent } from 'react'
import { A, useGo } from '../components/Fx'
import { Backdrop } from '../components/Backdrop'
import { Eye } from '../components/Eye'
import { Field } from '../components/Field'
import { useT } from '../lib/i18n'

const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

interface Errors {
  em?: string
  tk?: string
  top?: string
  ag?: string
}

const Acesso = () => {
  const t = useT()
  const go = useGo()
  const [email, setEmail] = useState('m.teixeira@contratante.exemplo')
  const [code, setCode] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [err, setErr] = useState<Errors>({})
  const [tries, setTries] = useState(0)
  const [busy, setBusy] = useState(false)
  const [locked, setLocked] = useState(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => (n + 1) % 30), 1000)
    return () => window.clearInterval(id)
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (busy || locked) return
    const next: Errors = {}
    if (!MAIL.test(email.trim())) next.em = 'Informe um e-mail institucional válido.'
    if (code.length !== 6) next.tk = 'O código tem 6 dígitos.'
    if (!agreed) next.ag = 'Aceite os termos e a política de privacidade para entrar.'
    if (Object.keys(next).length) {
      setErr(next)
      return
    }
    setBusy(true)
    setErr({})
    window.setTimeout(() => {
      if (code === '000000') {
        const n = tries + 1
        setTries(n)
        setBusy(false)
        if (n >= 3) {
          setLocked(true)
          setErr({ top: 'Conta bloqueada por 15 min após 3 tentativas. O responsável pela conta foi avisado.' })
        } else setErr({ tk: 'Código recusado.', top: `Autenticação falhou. Tentativa ${n} de 3.` })
        return
      }
      go('/casos')
    }, 900)
  }

  const alert = err.top ?? err.ag
  const pct = (code.length / 6) * 100

  return (
    <div className="flex min-h-screen bg-ink-950 max-md:flex-col md:h-screen md:overflow-hidden">
      <section aria-hidden="true" className="relative min-h-0 flex-[1_1_560px] overflow-hidden border-r border-line max-md:hidden">
        <Backdrop />
        <div className="absolute inset-0 bg-[radial-gradient(520px_520px_at_50%_46%,rgba(3,7,12,.1),rgba(3,7,12,.78))]" />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-[18px]">
          <Eye size={200} />
          <div className="pl-[.34em] font-display text-[clamp(28px,3.1vw,44px)] font-bold leading-none tracking-[.34em]">CORDON</div>
          <div className="m text-[11.5px] tracking-[.2em] text-muted">{t('AUDITADO · RASTREÁVEL · REVERSÍVEL')}</div>
        </div>
        <div className="m absolute bottom-5 left-6 text-[11px] leading-[1.8] tracking-[.06em] text-dim">
          {t('NÓ BR-SP-01 · TLS 1.3 · CHAVE DE SESSÃO')} {'7F3A9C41E1B2'.slice(tick % 6, (tick % 6) + 6)}
        </div>
      </section>

      <main id="conteudo" tabIndex={-1} className="flex min-h-0 max-w-[620px] flex-[1_1_460px] flex-col justify-center gap-[22px] overflow-y-auto px-[clamp(24px,5vw,72px)] py-8 max-md:max-w-none">
        <div className="flex flex-col gap-3">
          <div className="lbl">{t('Acesso restrito')}</div>
          <h1 className="m-0 font-display text-[clamp(28px,3.9vw,56px)] font-extrabold uppercase leading-[.95] tracking-[.01em]">{t('Quem entra deixa rastro.')}</h1>
          <p className="m-0 text-[15px] leading-[1.6] text-fg-3 text-pretty">{t('Cada sessão é gravada na cadeia de custódia, com dispositivo, horário e finalidade declarada. Sem conta compartilhada, sem acesso sem segundo fator.')}</p>
        </div>
        <form onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
          <Field id="em" type="email" autoComplete="off" label={t('E-mail institucional')} value={email} error={err.em ? t(err.em) : undefined} onChange={(e) => { setEmail(e.target.value); setErr((x) => ({ ...x, em: undefined })) }} />
          <div className="relative">
            <Field
              id="tk"
              inputMode="numeric"
              maxLength={6}
              autoComplete="one-time-code"
              label={t('Código do autenticador (6 dígitos)')}
              value={code}
              error={err.tk ? t(err.tk) : undefined}
              hint={`${t('Código atual expira em')} ${30 - tick} ${t('s · chave de hardware aceita')}`}
              className="m !h-14 !pl-[18px] !text-2xl tracking-[.9em]"
              onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setErr((x) => ({ ...x, tk: undefined })) }}
            />
            <div aria-hidden="true" className="absolute left-0 right-0 top-[82px] h-0.5" style={{ background: `linear-gradient(90deg,#4FD8FF ${pct}%,#1F4560 ${pct}%)` }} />
          </div>
          <label className="flex min-h-11 items-start gap-3 text-[13.5px] leading-[1.5] text-fg-3">
            <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setErr((x) => ({ ...x, ag: undefined })) }} className="mt-0.5 size-5" />
            <span>
              {t('Li e aceito os')} <A to="/legal">{t('Termos de uso')}</A> {t('e a')} <A to="/legal">{t('Política de privacidade')}</A>
              {t('. Uso exclusivamente defensivo.')}
            </span>
          </label>
          <div role="alert" aria-live="assertive" className={`m border-l-2 border-rose-2 py-0.5 pl-3 text-xs leading-[1.6] text-rose-2 ${alert ? '' : 'hidden'}`}>
            {alert ? t(alert) : ''}
          </div>
          <div className="flex flex-wrap items-center gap-3.5">
            <button type="submit" className="btn p" disabled={locked}>
              {t(busy ? 'Verificando' : locked ? 'Bloqueado' : 'Entrar')}
              <span className="k" aria-hidden="true">→</span>
            </button>
            <A to="/cadastro" className="m text-xs tracking-[.06em]">
              {t('SOLICITAR ACESSO')}
            </A>
          </div>
        </form>
        <div className="m border-t border-line pt-3.5 text-[11px] leading-[1.8] text-dim">
          {t('Esta é uma tela de demonstração: nenhum código real é verificado: qualquer sequência de 6 dígitos entra e 000000 simula recusa. Tentativas falhas bloqueiam a conta por 15 min e geram alerta ao responsável pela conta (LGPD, art. 46).')}
        </div>
      </main>
    </div>
  )
}

export default Acesso
