import { useEffect, useRef, useState } from 'react'
import { A } from '../components/Fx'
import { SideNav } from '../components/SideNav'
import { Btn, BtnLink } from '../components/ui'
import { useT } from '../lib/i18n'
import { resetSettings, setSettings, useSettings, type Lang, type Quality, type Settings } from '../lib/settings'

type BoolKey = 'intro' | 'motion' | 'labels' | 'heat' | 'traffic' | 'cams' | 'rings' | 'cookiesPref' | 'cookiesMetrics' | 'need2fa' | 'notifyScan' | 'notifyCam'

type Row =
  | { kind: 'toggle'; id: string; key: BoolKey; label: string; desc: string }
  | { kind: 'fixed'; id: string; label: string; desc: string; txt: string }
  | { kind: 'lang'; id: string; label: string; desc: string }
  | { kind: 'quality'; id: string; label: string; desc: string }
  | { kind: 'session'; id: string; label: string; desc: string }
  | { kind: 'hour'; id: string; label: string; desc: string }
  | { kind: 'erase'; id: string; label: string; desc: string }
  | { kind: 'link'; id: string; label: string; desc: string; to: string; btn: string }

interface Group {
  id: string
  title: string
  note: string
  rows: Row[]
}

const GROUPS: Group[] = [
  { id: 'idioma', title: 'Idioma e região', note: 'APLICA NA HORA', rows: [{ kind: 'lang', id: 'lang', label: 'Idioma da interface', desc: 'Troca os textos de todas as telas. O que ainda não tem tradução continua em português.' }] },
  {
    id: 'movimento',
    title: 'Animações',
    note: 'VALE NA PRÓXIMA TELA',
    rows: [
      { kind: 'toggle', id: 'intro', key: 'intro', label: 'Abertura com o olho', desc: 'Mostra o olho abrindo uma vez por sessão, quando você entra no site.' },
      { kind: 'toggle', id: 'motion', key: 'motion', label: 'Transição entre telas', desc: 'Persiana de painéis ao trocar de tela. Desligue para navegar sem animação.' },
    ],
  },
  {
    id: 'cena',
    title: 'Cena 3D',
    note: 'VALE AO ABRIR A CENA',
    rows: [
      { kind: 'quality', id: 'quality', label: 'Qualidade gráfica', desc: 'Baixa poupa a placa de vídeo e a bateria. Alta suaviza as bordas, mas pesa em máquinas modestas.' },
      { kind: 'hour', id: 'hour', label: 'Horário padrão do evento', desc: 'Define a iluminação do modelo quando a cena abre. Dá para mudar dentro do console.' },
      { kind: 'toggle', id: 'labels', key: 'labels', label: 'Rótulos no mapa', desc: 'Mostra os nomes dos pontos de vantagem, da entrada e das câmeras.' },
      { kind: 'toggle', id: 'heat', key: 'heat', label: 'Calor nas fachadas', desc: 'Pinta as janelas com linha de visada, do ciano ao vermelho.' },
      { kind: 'toggle', id: 'traffic', key: 'traffic', label: 'Tráfego e pedestres', desc: 'Carros e pessoas em movimento. Desligar melhora o desempenho.' },
      { kind: 'toggle', id: 'cams', key: 'cams', label: 'Câmeras e cones de visão', desc: 'Marca as câmeras próximas e o campo de visão de cada uma.' },
      { kind: 'toggle', id: 'rings', key: 'rings', label: 'Anéis de alcance', desc: 'Círculos de 100, 200 e 300 m ao redor da entrada.' },
    ],
  },
  {
    id: 'privacidade',
    title: 'Privacidade',
    note: 'LGPD',
    rows: [
      { kind: 'fixed', id: 'essenciais', label: 'Cookies essenciais', desc: 'Sessão e segurança. Sempre ativos, o site não funciona sem eles.', txt: 'SEMPRE' },
      { kind: 'toggle', id: 'cookiesPref', key: 'cookiesPref', label: 'Cookies de preferência', desc: 'Guarda estas configurações neste navegador.' },
      { kind: 'toggle', id: 'cookiesMetrics', key: 'cookiesMetrics', label: 'Medição de uso', desc: 'Estatística agregada, sem identificar a pessoa. Fica desligada até você consentir.' },
      { kind: 'erase', id: 'erase', label: 'Apagar dados deste navegador', desc: 'Remove preferências, alvo escolhido e o registro de abertura. Não afeta a conta.' },
      { kind: 'link', id: 'direitos', label: 'Direitos do titular', desc: 'Peça acesso, correção ou eliminação dos seus dados.', to: '/legal?doc=lgpd', btn: 'Abrir pedido' },
    ],
  },
  {
    id: 'seguranca',
    title: 'Segurança e conta',
    note: 'DEPENDE DO BACKEND',
    rows: [
      { kind: 'session', id: 'session', label: 'Encerrar sessão por inatividade', desc: 'Tempo sem uso até pedir o código de novo.' },
      { kind: 'toggle', id: 'need2fa', key: 'need2fa', label: 'Exigir segundo fator para exportar laudo', desc: 'Pede o código do autenticador antes de gerar o PDF assinado.' },
      { kind: 'link', id: 'conta', label: 'Sessões, equipe e chaves', desc: 'Veja dispositivos conectados, papéis e chaves de hardware.', to: '/conta', btn: 'Abrir conta' },
    ],
  },
  {
    id: 'avisos',
    title: 'Avisos',
    note: 'DEPENDE DO BACKEND',
    rows: [
      { kind: 'toggle', id: 'notifyScan', key: 'notifyScan', label: 'Quando um scan terminar', desc: 'Aviso por e-mail com o resumo da exposição.' },
      { kind: 'toggle', id: 'notifyCam', key: 'notifyCam', label: 'Quando uma câmera cair', desc: 'Aviso se um feed ficar sem sinal por mais de 10 minutos.' },
    ],
  },
  { id: 'sobre', title: 'Sobre', note: 'v0.7.0', rows: [{ kind: 'link', id: 'licencas', label: 'Licenças', desc: 'Código sob licença MIT. Dados de mapa dos colaboradores do OpenStreetMap, sob ODbL.', to: '/engenharia', btn: 'Ver engenharia' }] },
]

const LANGS: [Lang, string][] = [
  ['pt', 'Português (Brasil)'],
  ['en', 'English'],
  ['es', 'Español'],
]
const QUALITIES: [Quality, string][] = [
  ['baixa', 'Baixa'],
  ['media', 'Média'],
  ['alta', 'Alta'],
]
const SESSIONS = [15, 30, 60]

const Seg = <V extends string | number>({ value, options, onPick, label }: { value: V; options: [V, string][]; onPick: (v: V) => void; label: string }) => (
  <div role="group" aria-label={label} className="flex flex-wrap">
    {options.map(([v, text]) => (
      <button
        key={String(v)}
        type="button"
        aria-pressed={value === v}
        onClick={() => onPick(v)}
        className={`m -ml-px flex min-h-10 items-center border px-4 text-xs tracking-[.06em] ${value === v ? 'relative border-cyan bg-[#0b2233] text-fg-hi' : 'border-line-2 text-fg-3 hover:border-edge hover:text-white'}`}
      >
        {text}
      </button>
    ))}
  </div>
)

const Config = () => {
  const t = useT()
  const s = useSettings()
  const [savedAt, setSavedAt] = useState(0)
  const timer = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const put = (patch: Partial<Settings>) => {
    setSettings(patch)
    setSavedAt(Date.now())
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSavedAt(0), 2200)
  }
  const reset = () => {
    resetSettings()
    setSavedAt(Date.now())
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSavedAt(0), 2200)
  }

  const control = (r: Row) => {
    switch (r.kind) {
      case 'toggle': {
        const on = s[r.key]
        return (
          <button type="button" aria-pressed={on} aria-labelledby={`l-${r.id} s-${r.id}`} onClick={() => put({ [r.key]: !on })} className="flex min-h-11 items-center gap-2.5 px-1.5">
            <span id={`s-${r.id}`} className="m text-[11px] tracking-[.1em]" style={{ color: on ? '#7FE6FF' : '#6C8DA3' }}>
              {on ? 'ON' : 'OFF'}
            </span>
            <span aria-hidden="true" className="led" style={{ background: on ? '#7FE6FF' : '#6C8DA3', boxShadow: on ? '0 0 8px #4FD8FF' : 'none' }} />
          </button>
        )
      }
      case 'fixed':
        return (
          <span className="flex min-h-11 items-center gap-2.5 px-1.5">
            <span id={`s-${r.id}`} className="m text-[11px] tracking-[.1em] text-ok">
              {t(r.txt)}
            </span>
            <span aria-hidden="true" className="led bg-ok shadow-[0_0_8px_#5CE0A4]" />
          </span>
        )
      case 'lang':
        return <Seg value={s.lang} options={LANGS} label={t(r.label)} onPick={(v) => put({ lang: v })} />
      case 'quality':
        return <Seg value={s.quality} options={QUALITIES.map(([v, x]) => [v, t(x)] as [Quality, string])} label={t(r.label)} onPick={(v) => put({ quality: v })} />
      case 'session':
        return <Seg value={s.sessionMin} options={SESSIONS.map((m) => [m, `${m} min`] as [number, string])} label={t(r.label)} onPick={(v) => put({ sessionMin: v })} />
      case 'hour':
        return (
          <div className="flex w-[min(260px,100%)] items-center gap-3.5">
            <input type="range" min={5} max={22} step={1} value={s.hour} aria-label={t(r.label)} onChange={(e) => put({ hour: Number(e.target.value) })} />
            <span className="w-[70px] text-right font-display text-[28px] font-extrabold text-cyan-2">{String(s.hour).padStart(2, '0')}:00</span>
          </div>
        )
      case 'erase':
        return (
          <Btn small arrow="!" onClick={reset}>
            {t('Apagar')}
          </Btn>
        )
      case 'link':
        return (
          <BtnLink small to={r.to}>
            {t(r.btn)}
          </BtnLink>
        )
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-ink-950 md:flex-row">
      <SideNav active="/config" />
      <main id="conteudo" tabIndex={-1} className="flex min-w-0 max-w-[980px] flex-1 flex-col gap-9 px-[clamp(20px,3vw,48px)] pb-[72px] pt-8">
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <div className="lbl">{t('Preferências')}</div>
            <h1 className="m-0 mt-2 font-display text-[clamp(28px,3.9vw,56px)] font-extrabold uppercase leading-[.95]">{t('Configurações')}</h1>
          </div>
          <div className="flex items-center gap-3.5">
            <span role="status" className="m text-xs" style={{ color: savedAt ? '#5CE0A4' : '#6C8DA3' }}>
              {t(savedAt ? 'SALVO NESTE NAVEGADOR' : 'ALTERAÇÕES SALVAS AUTOMATICAMENTE')}
            </span>
            <Btn small arrow="↺" onClick={reset}>
              {t('Restaurar padrões')}
            </Btn>
          </div>
        </header>

        {GROUPS.map((g) => (
          <section key={g.id} id={g.id} aria-labelledby={`h-${g.id}`} className="scroll-mt-5">
            <div className="flex items-baseline justify-between gap-3 border-b border-line-2 pb-2.5">
              <h2 id={`h-${g.id}`} className="m-0 font-display text-[30px] font-extrabold uppercase leading-none tracking-[.04em]">
                {t(g.title)}
              </h2>
              <span className="m text-[11px] tracking-[.06em] text-dim">{t(g.note)}</span>
            </div>
            {g.rows.map((r) => (
              <div key={r.id} className="grid items-center gap-x-7 gap-y-2.5 border-b border-[#0e1f2e] py-4 md:grid-cols-[minmax(0,1fr)_auto]">
                <div>
                  <div id={`l-${r.id}`} className="text-[15.5px] text-fg-hi">
                    {t(r.label)}
                  </div>
                  <div className="mt-[3px] max-w-[520px] text-[13.5px] leading-[1.5] text-[#8fb1c6] text-pretty">{t(r.desc)}</div>
                </div>
                <div className="flex min-w-0 md:justify-end">{control(r)}</div>
              </div>
            ))}
          </section>
        ))}
        <A to="/" className="m text-xs uppercase tracking-[.06em]">
          ← {t('Voltar ao início')}
        </A>
      </main>
    </div>
  )
}

export default Config
