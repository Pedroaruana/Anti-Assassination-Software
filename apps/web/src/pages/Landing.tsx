import { A } from '../components/Fx'
import { Brand } from '../components/Brand'
import { BtnLink, GearLink } from '../components/ui'
import { CookieNotice } from '../components/CookieNotice'
import { SiteFooter } from '../components/SiteFooter'
import { useEngine } from '../engine/useEngine'
import { Cordon } from '../engine/renderer'
import { useEffect, useRef } from 'react'
import { useT } from '../lib/i18n'

const rgb = (c: number[]) => `rgb(${c.map((v) => Math.round(v)).join(',')})`
const riskColor = (v: number) => (v >= 0.7 ? '#FF4D7A' : v >= 0.4 ? '#FFB547' : '#4FD8FF')
const nf = (n: number) => n.toLocaleString('pt-BR')

const TICKER: [string, string, string][] = [
  ['21:42:08', '#5CE0A4', 'SCAN 03 CONCLUÍDO · 31.221 AMOSTRAS · 217 COM VISADA'],
  ['21:41:55', '#FFB547', 'CAM-06 SEM SINAL HÁ 14 MIN'],
  ['21:36:19', '#5CE0A4', 'RECONSTRUÇÃO 3D · 572 EDIFÍCIOS · 7.686 ARESTAS'],
  ['21:34:02', '#4FD8FF', 'OSM v2026.12 · LICENÇA ODbL'],
  ['21:31:40', '#5CE0A4', 'AUTORIZAÇÃO REGISTRADA · LGPD ART. 7 IX'],
]

const METHOD: [string, string, string][] = [
  ['01 / AQUISIÇÃO', 'Dados abertos do entorno', 'Volumes de edificações, alturas e terreno. Cada fonte entra no caso com versão e hash.'],
  ['02 / RECONSTRUÇÃO', 'Modelo 3D por andar', 'Extrusão por andar de 3,4 m, recuos e coberturas, indexados em grade espacial de oclusores.'],
  ['03 / VISADA', 'Raycast por fachada', 'Um raio da porta até cada janela e cobertura. Pontuação por distância, ângulo e permanência.'],
  ['04 / LAUDO', 'Relatório com custódia', 'PDF assinado, trilha de auditoria e SHA-256 de cada etapa, reproduzível por qualquer perito.'],
]

const Feed = ({ camId, label }: { camId: string; label: string }) => {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const e = Cordon.create(el, { mode: 'feed', camId, fw: 560, fh: 315 })
    return () => e.destroy()
  }, [camId])
  return (
    <div className="relative aspect-video bg-ink-950">
      <canvas ref={ref} aria-label={label} className="block h-full w-full" />
    </div>
  )
}

const Landing = () => {
  const t = useT()
  const { canvasRef, snap } = useEngine({ auto: true, loop: true, drag: false, yaw: 0.8, pitch: 0.5, dist: 1260, shiftX: 0.13, shiftY: 0.02, dpr: 1.25, ss: 1.15 }, (e) => e.scan())
  const agg = snap?.agg ?? 0
  const phase = !snap ? 'CARREGANDO MODELO' : snap.scanning ? `VARREDURA ${Math.round(snap.scanP * 100)}%` : snap.routeOn ? `SIMULANDO ROTA · EXP ${snap.routeE.toFixed(2)}` : 'MODELO ESTÁVEL'
  const scanW = snap ? Math.round((snap.scanning ? snap.scanP : 1) * 120) : 0

  return (
    <div className="overflow-hidden">
      <main id="conteudo" tabIndex={-1}>
        <section className="relative h-[860px] border-b border-line bg-ink-950 max-md:h-auto max-md:pb-16">
          <canvas ref={canvasRef} aria-label={t('Cidade 3D com varredura de visada em tempo real')} className="absolute inset-0 block h-full w-full" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(3,7,12,.96)_0%,rgba(3,7,12,.82)_30%,rgba(3,7,12,0)_58%)] max-md:bg-[linear-gradient(180deg,rgba(3,7,12,.9)_0%,rgba(3,7,12,.78)_55%,rgba(3,7,12,.35)_100%)]" />

          <header className="relative mx-auto flex min-h-[76px] max-w-[1360px] flex-wrap items-center justify-between gap-x-6 gap-y-2.5 px-[18px] max-md:py-3 sm:px-10">
            <Brand size={40} text={24} />
            <nav aria-label="Principal" className="nav m flex flex-wrap gap-x-8 gap-y-2 text-[13px] uppercase tracking-[.06em] max-md:gap-x-[18px] max-md:text-xs">
              <a href="#fontes">{t('Fontes ao vivo')}</a>
              <a href="#metodo">{t('Método')}</a>
              <A to="/engenharia">{t('Engenharia')}</A>
              <A to="/auditoria">{t('Custódia')}</A>
              <A to="/legal">{t('Legal')}</A>
              <A to="/config">{t('Configurações')}</A>
            </nav>
            <div className="flex items-center gap-2.5">
              <GearLink size={42} />
              <BtnLink to="/acesso" small>
                {t('Entrar')}
              </BtnLink>
            </div>
          </header>

          <div className="pointer-events-none relative mx-auto max-w-[1360px] px-[18px] pt-9 sm:px-10 md:pt-16">
            <div className="pointer-events-auto flex max-w-[540px] flex-col gap-[26px]">
              <div className="m flex items-center gap-3 text-xs tracking-[.16em] text-[#6fb8d6]">{t('SOFTWARE ANTI-ASSASSINATO · PROTEÇÃO EXECUTIVA')}</div>
              <h1 className="m-0 font-display text-[clamp(46px,6.4vw,92px)] font-semibold uppercase leading-[.9] tracking-[.01em] text-balance">
                {t('Veja o que o atirador')} <span className="text-cyan">{t('veria.')}</span>
              </h1>
              <p className="m-0 text-lg leading-[1.55] text-fg-2 text-pretty">
                {t('Escolha um endereço. O Cordon reconstrói o entorno em 3D, lança milhares de raios de visada da porta até cada janela e cobertura, e entrega um laudo com a exposição por ponto, por horário e por rota, mais as contramedidas que de fato reduzem o risco.')}
              </p>
              <div className="flex flex-wrap gap-3.5">
                <BtnLink to="/local" variant="p">
                  {t('Escolher um local')}
                </BtnLink>
                <BtnLink to="/laudo">{t('Ver laudo de exemplo')}</BtnLink>
              </div>
            </div>
          </div>

          <div className="pointer-events-none absolute right-11 top-[104px] text-right max-md:hidden">
            <div className="lbl">{t('Exposição na entrada')}</div>
            <div className="font-display text-[clamp(42px,5.8vw,84px)] font-semibold leading-[.95] tracking-[.01em]" style={{ color: riskColor(agg) }}>
              {agg.toFixed(2)}
            </div>
            <div className="m text-xs tracking-[.08em] text-muted">{t(phase)}</div>
          </div>

          <div className="absolute inset-x-0 bottom-0 border-t border-line bg-[rgba(3,8,14,.86)] max-md:static max-md:mt-10">
            <div className="m mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-7 gap-y-2 px-[18px] py-3 text-[11.5px] tracking-[.05em] text-muted sm:px-10">
              <span className="flex items-center gap-2.5">
                <span>{t('VARREDURA')}</span>
                <span className="block h-1 w-[120px] bg-line">
                  <span className="block h-1 bg-cyan" style={{ width: scanW }} />
                </span>
              </span>
              <span>
                {t('AMOSTRAS')} <b className="font-medium text-fg">{nf(snap?.stats.samples ?? 0)}</b>
              </span>
              <span>
                {t('COM VISADA')} <b className="font-medium text-fg">{nf(snap?.stats.visible ?? 0)}</b>
              </span>
              <span>
                {t('OCLUSORES')} <b className="font-medium text-fg">{nf(snap?.stats.boxes ?? 0)}</b>
              </span>
              <span>
                {t('CÁLCULO')} <b className="font-medium text-fg">{snap?.stats.ms ?? 0} ms</b>
              </span>
              <span className="ml-auto text-ok">{t('CUSTÓDIA ÍNTEGRA · SHA-256 7F3A9C…E1B2')}</span>
            </div>
          </div>
        </section>

        <div aria-label={t('Atividade recente')} role="region" className="flex h-10 items-center overflow-hidden border-b border-line bg-ink-880">
          <div className="tk m text-[11.5px] tracking-[.06em] text-muted">
            {[...TICKER, ...TICKER].map(([hh, c, txt], i) => (
              <span key={i}>
                <b className="font-medium" style={{ color: c }}>
                  {hh}
                </b>{' '}
                {t(txt)}
              </span>
            ))}
          </div>
        </div>

        <section id="fontes" className="mx-auto mt-24 max-w-[1360px] px-[18px] sm:px-10">
          <div className="mb-9 grid items-end gap-14 [grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr))]">
            <div className="flex flex-col gap-[18px]">
              <div className="lbl">{t('Dados públicos e câmeras')}</div>
              <h2 className="h2">{t('O mundo real entra no modelo.')}</h2>
            </div>
            <p className="m-0 text-[17px] leading-[1.6] text-fg-2 text-pretty">
              {t('Edificações, relevo, clima e câmeras de tráfego de portais abertos alimentam cada caso, cada um com versão, licença e hash. Os quadros abaixo são feeds simulados com o mesmo motor 3D, no formato que a integração real vai entregar.')}
            </p>
          </div>
          <div className="grid gap-0.5 border border-line bg-line [grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr))]">
            <Feed camId="CAM-01" label={`${t('Câmera simulada')} 1`} />
            <Feed camId="CAM-05" label={`${t('Câmera simulada')} 2`} />
            <Feed camId="CAM-03" label={`${t('Câmera simulada')} 3`} />
          </div>
          <div className="m mt-[18px] flex flex-wrap gap-x-7 gap-y-2 text-xs tracking-[.05em] text-muted">
            <span>OPENSTREETMAP · ODbL</span>
            <span>{t('SRTM v3 · DOMÍNIO PÚBLICO')}</span>
            <span>OPEN-METEO · CC BY 4.0</span>
            <span>{t('CÂMERAS DE TRÁFEGO · LICENÇA POR FONTE')}</span>
            <A to="/fontes">{t('ABRIR PAINEL DE FONTES')}</A>
          </div>
        </section>

        <section id="metodo" className="mx-auto mt-28 max-w-[1360px] px-[18px] sm:px-10">
          <div className="lbl mb-[18px]">{t('Método')}</div>
          <div className="grid border-t border-line-2 [grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))]">
            {METHOD.map(([k, h, p], i) => (
              <div key={k} className={`border-r border-line p-7 ${i === 0 ? 'pl-0' : ''} ${i === METHOD.length - 1 ? 'border-r-0 pr-0' : ''}`}>
                <div className="m text-xs tracking-[.14em] text-cyan">{t(k)}</div>
                <h3 className="mb-2.5 mt-3.5 font-display text-[28px] font-semibold uppercase tracking-[.04em]">{t(h)}</h3>
                <p className="m-0 text-[15px] leading-[1.55] text-fg-3">{t(p)}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-28 grid max-w-[1360px] items-start gap-14 px-[18px] sm:px-10 [grid-template-columns:repeat(auto-fit,minmax(min(440px,100%),1fr))]">
          <div className="flex flex-col gap-5">
            <div className="lbl">{t('O laudo')}</div>
            <h2 className="h2">{t('Não é um mapa bonito. É uma peça técnica.')}</h2>
            <p className="m-0 text-[17px] leading-[1.6] text-fg-2 text-pretty">
              {t('Quem coordena a segurança precisa decidir: trocar a porta, mudar o horário, instalar uma barreira. O laudo ranqueia cada contramedida pela queda de exposição que ela causa, calculada com o mesmo raycast do modelo.')}
            </p>
            <BtnLink to="/laudo" className="self-start">
              {t('Abrir laudo de exemplo')}
            </BtnLink>
          </div>
          <div className="border border-line-2 bg-ink-850">
            <div className="m flex justify-between border-b border-line-2 px-4 py-3 text-[11.5px] tracking-[.08em] text-muted">
              <span>{t('VANTAGENS · CALCULADAS AGORA')}</span>
              <span>{snap?.vantages.length ?? 0} / 7</span>
            </div>
            <div className="m grid grid-cols-[56px_1fr_70px_70px] border-b border-line px-4 py-2.5 text-[11px] tracking-[.08em] text-muted">
              <span>ID</span>
              <span>LOCAL</span>
              <span className="text-right">DIST</span>
              <span className="text-right">P</span>
            </div>
            {(snap?.vantages ?? []).map((v) => (
              <div key={v.id} className="m grid grid-cols-[56px_1fr_70px_70px] items-center border-b border-[#0e1f2e] px-4 py-[13px] text-[12.5px]">
                <span style={{ color: rgb(v.color) }}>{v.id}</span>
                <span className="font-sans text-sm">{t(v.loc)}</span>
                <span className="text-right text-fg-3">{v.dist} m</span>
                <span className="text-right" style={{ color: rgb(v.color) }}>
                  {v.p.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
      <CookieNotice />
    </div>
  )
}

export default Landing
