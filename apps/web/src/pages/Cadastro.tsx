import { useMemo, useState } from 'react'
import { A } from '../components/Fx'
import { Brand } from '../components/Brand'
import { Btn, BtnLink } from '../components/ui'
import { Field } from '../components/Field'
import { useT } from '../lib/i18n'

const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const STEPS: [string, string][] = [
  ['Identidade', 'Quem é você'],
  ['Organização', 'Quem responde pela conta'],
  ['Finalidade', 'Para que e com que autorização'],
  ['Segundo fator', 'Autenticador e recuperação'],
]
const TITLES = ['Quem é você', 'Sua organização', 'Finalidade e comprovação', 'Segundo fator', 'Pronto']
const ROLES = ['Analista de proteção executiva', 'Coordenador de segurança', 'Revisor técnico', 'Pesquisador']
const SECTORS = ['Segurança privada', 'Segurança corporativa', 'Órgão público', 'Pesquisa acadêmica']
const PURPOSES = ['Proteção executiva', 'Avanço de evento', 'Treinamento e pesquisa']

const mix = (a: number, b: number) => {
  let x = (a * 374761393 + b * 668265263) >>> 0
  x = ((x ^ (x >>> 13)) * 1274126177) >>> 0
  return (x ^ (x >>> 16)) >>> 0
}

const qr = (() => {
  const out: boolean[] = []
  for (let y = 0; y < 21; y++)
    for (let x = 0; x < 21; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13)
      let on = mix(x, y) % 100 < 46
      if (finder) {
        const lx = (x % 14) % 7
        const ly = (y % 14) % 7
        on = lx === 0 || ly === 0 || lx === 6 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4)
      }
      if ((x === 7 || y === 7) && x < 8 && y < 8) on = false
      out.push(on)
    }
  return out
})()

const codes = Array.from({ length: 8 }, (_, i) => `${(mix(i, 7).toString(36) + '0000').slice(0, 4).toUpperCase()}-${(mix(i, 9).toString(36) + '0000').slice(0, 4).toUpperCase()}`)

type Form = Record<'n1' | 'n2' | 'n4' | 'o1' | 'o2' | 'o3' | 'f2', string>
const INITIAL: Form = {
  n1: 'Mariana Teixeira',
  n2: 'm.teixeira@contratante.exemplo',
  n4: '+55 11 90000-0000',
  o1: '[ORGANIZAÇÃO] Ltda.',
  o2: '00.000.000/0001-00',
  o3: '[NOME DO RESPONSÁVEL]',
  f2: 'Avanço de segurança de eventos corporativos em São Paulo, com análise de exposição de entradas e rotas.',
}

const Cadastro = () => {
  const t = useT()
  const [step, setStep] = useState(0)
  const [agreed, setAgreed] = useState(false)
  const [form, setForm] = useState<Form>(INITIAL)
  const [errs, setErrs] = useState<Partial<Record<keyof Form | 'ag', string>>>({})
  const set = (k: keyof Form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrs((e) => ({ ...e, [k]: undefined }))
  }

  const next = () => {
    const e: typeof errs = {}
    if (step === 0) {
      if (!(form.n1.trim().length >= 5 && form.n1.trim().includes(' '))) e.n1 = 'Informe nome e sobrenome.'
      if (!MAIL.test(form.n2.trim())) e.n2 = 'Informe um e-mail institucional válido.'
      if (form.n4.replace(/\D/g, '').length < 10) e.n4 = 'Telefone com DDD, no mínimo 10 dígitos.'
    }
    if (step === 1) {
      if (form.o1.trim().length < 3) e.o1 = 'Informe a razão social.'
      if (form.o2.replace(/\D/g, '').length !== 14) e.o2 = 'O CNPJ tem 14 dígitos.'
      if (form.o3.trim().length < 5) e.o3 = 'Informe o responsável pela conta.'
    }
    if (step === 2 && !agreed) e.ag = 'Aceite a declaração de uso defensivo para enviar.'
    setErrs(e)
    if (Object.values(e).some(Boolean)) return
    setStep(step + 1)
  }

  const messages = useMemo(() => Object.values(errs).filter((x): x is string => Boolean(x)), [errs])

  return (
    <div className="flex min-h-screen bg-ink-950 max-md:flex-col md:h-screen md:overflow-hidden">
      <aside className="flex min-h-0 flex-[1_1_360px] flex-col gap-7 overflow-y-auto border-r border-line bg-ink-900 px-9 py-8 max-md:max-w-none max-md:border-b max-md:border-r-0 md:max-w-[460px]">
        <Brand size={38} />
        <div>
          <div className="lbl mb-2.5">{t('Solicitação de acesso')}</div>
          <div className="font-display text-[clamp(28px,3.2vw,46px)] font-extrabold uppercase leading-[.95]">{t('Acesso por convite e verificação.')}</div>
        </div>
        <ol className="m-0 flex list-none flex-col p-0">
          {STEPS.map(([l, d], i) => (
            <li key={l} aria-current={step === i ? 'step' : undefined} className="grid grid-cols-[36px_1fr] gap-3.5 pb-[22px]">
              <span className="m flex size-[34px] items-center justify-center border text-[12.5px]" style={{ borderColor: step >= i ? '#4FD8FF' : '#2A4A5E', color: step >= i ? '#4FD8FF' : '#2A4A5E', background: step === i ? '#0B2233' : 'transparent' }}>
                {step > i ? '✓' : i + 1}
              </span>
              <div>
                <div className="text-[15.5px]" style={{ color: step >= i ? '#E8F7FF' : '#6C8DA3' }}>
                  {t(l)}
                </div>
                <div className="m mt-[3px] text-[11px] leading-[1.6] text-dim">{t(d)}</div>
              </div>
            </li>
          ))}
        </ol>
        <div className="m tl mt-auto text-[11px] leading-[1.7] text-dim">
          {t('Já tem conta?')} <A to="/acesso">{t('Entrar')}</A>
          <br />
          {t('Prazo de verificação: até 48 h úteis.')}
        </div>
      </aside>

      <main id="conteudo" tabIndex={-1} className="flex min-h-0 min-w-0 flex-[1_1_560px] flex-col gap-6 overflow-y-auto px-[clamp(24px,5vw,72px)] py-9">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="m-0 font-display text-[clamp(28px,3.1vw,44px)] font-extrabold uppercase leading-none tracking-[.02em]">{t(TITLES[step] ?? '')}</h1>
          <span className="m text-xs text-muted">
            {t('PASSO')} {Math.min(step + 1, 4)} {t('DE 4')}
          </span>
        </div>

        {step === 0 && (
          <>
            <div className="grid gap-[18px] [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
              <Field id="n1" label={t('Nome completo')} value={form.n1} error={errs.n1 ? t(errs.n1) : undefined} onChange={(e) => set('n1')(e.target.value)} />
              <Field id="n2" type="email" label={t('E-mail institucional')} value={form.n2} error={errs.n2 ? t(errs.n2) : undefined} onChange={(e) => set('n2')(e.target.value)} />
              <div className="flex flex-col gap-1.5">
                <label className="lbl" htmlFor="n3">
                  {t('Função')}
                </label>
                <select id="n3" className="field">
                  {ROLES.map((r) => (
                    <option key={r}>{t(r)}</option>
                  ))}
                </select>
              </div>
              <Field id="n4" label={t('Telefone de contato')} value={form.n4} error={errs.n4 ? t(errs.n4) : undefined} onChange={(e) => set('n4')(e.target.value)} />
            </div>
            <div className="m text-[11.5px] leading-[1.7] text-muted">{t('E-mails pessoais (Gmail, Outlook) não são aceitos. O domínio precisa bater com a organização do próximo passo.')}</div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="grid gap-[18px] [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
              <Field id="o1" label={t('Razão social')} value={form.o1} error={errs.o1 ? t(errs.o1) : undefined} onChange={(e) => set('o1')(e.target.value)} />
              <Field id="o2" label="CNPJ" value={form.o2} error={errs.o2 ? t(errs.o2) : undefined} onChange={(e) => set('o2')(e.target.value)} />
              <Field id="o3" label={t('Responsável pela conta (DPO ou diretoria)')} value={form.o3} error={errs.o3 ? t(errs.o3) : undefined} onChange={(e) => set('o3')(e.target.value)} />
              <div className="flex flex-col gap-1.5">
                <label className="lbl" htmlFor="o4">
                  {t('Setor')}
                </label>
                <select id="o4" className="field">
                  {SECTORS.map((r) => (
                    <option key={r}>{t(r)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="m text-[11.5px] leading-[1.7] text-muted">{t('O CNPJ é conferido na base pública da Receita Federal. Conta sem organização verificável fica limitada ao modo de treinamento.')}</div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="flex flex-col gap-1.5">
              <label className="lbl" htmlFor="f1">
                {t('Finalidade de uso')}
              </label>
              <select id="f1" className="field">
                {PURPOSES.map((r) => (
                  <option key={r}>{t(r)}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="lbl" htmlFor="f2">
                {t('Descreva o contexto, sem dados pessoais do protegido')}
              </label>
              <textarea id="f2" className="field !h-[110px] resize-y !py-3 leading-normal" value={form.f2} onChange={(e) => set('f2')(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="lbl" htmlFor="f3">
                {t('Comprovante de contrato ou autorização (PDF)')}
              </label>
              <input id="f3" type="file" accept=".pdf" className="field !h-auto !py-[11px]" />
            </div>
            <label className="flex min-h-11 items-start gap-3 text-[13.5px] leading-normal text-fg-3">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => {
                  setAgreed(e.target.checked)
                  setErrs((x) => ({ ...x, ag: undefined }))
                }}
                className="mt-0.5 size-5"
              />
              <span>
                {t('Declaro uso exclusivamente defensivo e aceito os')} <A to="/legal">{t('Termos de uso')}</A> {t('e a')} <A to="/legal">{t('Política de privacidade')}</A>
                {t('. Estou ciente de que cada sessão é registrada na cadeia de custódia.')}
              </span>
            </label>
          </>
        )}

        {step === 3 && (
          <div className="grid items-start gap-7 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
            <div className="flex flex-col gap-3">
              <div className="lbl">{t('1. Escaneie no autenticador')}</div>
              <div role="img" aria-label={t('Código QR ilustrativo para configurar o autenticador')} className="grid size-[210px] grid-cols-[repeat(21,1fr)] grid-rows-[repeat(21,1fr)] bg-[#e8f4fa] p-3.5">
                {qr.map((on, i) => (
                  <span key={i} style={{ background: on ? '#04101A' : 'transparent' }} />
                ))}
              </div>
              <div className="m text-[11px] text-dim">{t('ILUSTRATIVO · segredo gerado no servidor na versão real')}</div>
            </div>
            <div className="flex flex-col gap-3">
              <div className="lbl">{t('2. Guarde os códigos de recuperação')}</div>
              <div className="m grid grid-cols-2 gap-x-[18px] gap-y-1.5 border border-line-2 bg-ink-900 px-4 py-3.5 text-[13px] text-[#c3dceb]">
                {codes.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
              <div className="m text-[11px] leading-[1.7] text-dim">{t('Cada código vale uma vez. Uma chave de hardware (FIDO2) pode ser adicionada depois, em Conta.')}</div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="flex flex-col gap-3.5 border border-cyan bg-[#060f18] px-7 py-[26px]">
            <div className="font-display text-[40px] font-extrabold uppercase leading-none text-ok">{t('Solicitação enviada')}</div>
            <div className="m text-[13px] leading-[1.9] text-[#c3dceb]">
              {t('PROTOCOLO')}&nbsp; CDN-REQ-0042
              <br />
              {t('VERIFICAÇÃO')}&nbsp; {t('CNPJ, DOMÍNIO E CONTRATO')}
              <br />
              {t('PRAZO')}&nbsp; {t('ATÉ 48 H ÚTEIS · AVISO POR E-MAIL')}
            </div>
            <div>
              <BtnLink to="/acesso">{t('Ir para o acesso')}</BtnLink>
            </div>
          </div>
        )}

        {step < 4 && (
          <>
            <div role="alert" aria-live="assertive" className={`m border-l-2 border-rose-2 py-0.5 pl-3 text-xs leading-[1.7] text-rose-2 ${messages.length ? '' : 'hidden'}`}>
              {messages.map((m) => t(m)).join(' ')}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-3">
              <Btn arrow="←" disabled={step === 0} onClick={() => { setErrs({}); setStep(Math.max(0, step - 1)) }}>
                {t('Voltar')}
              </Btn>
              <Btn variant="p" onClick={next}>
                {t(step === 3 ? 'Enviar solicitação' : 'Continuar')}
              </Btn>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default Cadastro
