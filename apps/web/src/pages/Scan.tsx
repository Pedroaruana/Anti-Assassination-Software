import { useEffect, useMemo, useRef, useState } from 'react'
import { A } from '../components/Fx'
import { AppHeader, LedRow } from '../components/AppHeader'
import { Btn } from '../components/ui'
import { FeedCanvas } from '../components/FeedCanvas'
import { useEngine } from '../engine/useEngine'
import type { Evaluation, LayerKey, MitigId } from '../engine/renderer'
import { loadTarget, riskHex } from '../lib/geo'
import { useT } from '../lib/i18n'
import { getSettings } from '../lib/settings'

const rgb = (c: number[]) => `rgb(${c.map((v) => Math.round(v)).join(',')})`
const nf = (n: number) => n.toLocaleString('pt-BR')
const pad = (n: number) => String(n).padStart(2, '0')

const LAYERS: [string, LayerKey][] = [
  ['Linhas de visada', 'rays'],
  ['Calor nas fachadas', 'heat'],
  ['Rota entrada e saída', 'route'],
  ['Anéis de alcance', 'rings'],
  ['Rótulos', 'labels'],
  ['Câmeras e cones', 'cams'],
  ['Tráfego e pedestres', 'traffic'],
]

const MITS: [MitigId, string][] = [
  ['screen', 'Painéis opacos de 7 m nas duas pontas do pórtico'],
  ['canopy', 'Marquise de 6 x 5 m sobre a porta'],
  ['vehicle', 'Caminhão-baú como anteparo no meio-fio'],
]

const sunNote = (h: number) => (h < 8 ? 'Sol baixo a leste: ofusca vantagens voltadas para a entrada.' : h >= 16 && h <= 19 ? 'Sol baixo a oeste: fachadas a oeste em contraluz.' : h > 19 || h < 6 ? 'Noite: a iluminação artificial define a visibilidade do alvo.' : 'Sol alto: sombras curtas, sem ofuscamento relevante.')

const fmtDelta = (d: number) => (d <= -0.005 ? '−' : '') + (Math.abs(d) < 0.005 ? '0.00' : Math.abs(d).toFixed(2))

const Scan = () => {
  const t = useT()
  const st = getSettings()
  const [tab, setTab] = useState<'route' | 'hours'>('route')
  const [hour, setHour] = useState(st.hour)
  const [cmpPos, setCmpPos] = useState(50)
  const [layerOn, setLayerOn] = useState<Record<LayerKey, boolean>>({ rays: true, heat: st.heat, route: true, rings: st.rings, labels: st.labels, cams: st.cams, traffic: st.traffic })
  const [mit, setMit] = useState<Partial<Evaluation> | null>(null)
  const first = useRef(true)
  const lastT = useRef('')
  const evalBusy = useRef(false)

  const target = useMemo(() => loadTarget(), [])
  const { canvasRef, engine, snap } = useEngine({ pick: true, wheel: true, yaw: 0.9, pitch: 0.55, dist: 900, dpr: 1.25, ss: 1.15, tx: target?.x, tz: target?.z })

  useEffect(() => {
    if (!engine || !snap) return
    if (first.current && snap.ready && !snap.busy) {
      first.current = false
      engine.scan()
    }
    const key = `${Math.round(snap.T.x)},${Math.round(snap.T.z)}`
    if (key !== lastT.current && snap.ready && !snap.busy && !evalBusy.current) {
      lastT.current = key
      evalBusy.current = true
      window.setTimeout(() => {
        void engine.evaluateMitigations().then((r) => {
          evalBusy.current = false
          setMit(r)
        })
      }, 60)
    }
  }, [engine, snap])

  const s = snap
  const agg = s?.agg ?? 0
  const sel = s?.sel ?? 0
  const cv = s?.vantages[sel]
  const base = mit?.base ?? agg
  const dAll = mit ? (mit.all ?? 0) - (mit.base ?? 0) : 0
  const hours = s?.hours ?? []
  const peakHour = hours.reduce((best, v, i) => (v > (hours[best] ?? 0) ? i : best), 0)
  const sy = (e: number) => Math.max(0, Math.min(112, 112 - ((e + 30) / 120) * 112))
  const sunPath = s?.sunEl.length ? 'M' + s.sunEl.map((e, i) => `${(((i + 0.5) / 24) * 240).toFixed(1)} ${sy(e).toFixed(1)}`).join(' L') : 'M0 112'
  const pts = (s?.curve ?? []).map((v, i) => [(i / 60) * 760, 96 - ((v - 0.2) / 0.8) * 90] as const)
  const line = pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L') : 'M0 96'
  const phase = !s ? 'INICIANDO' : s.busy ? 'RECALCULANDO' : s.scanning ? `VARREDURA ${Math.round(s.scanP * 100)}%` : s.routeOn ? 'ROTA' : 'ESTÁVEL'
  const chartNote = tab === 'route' ? `PICO ${(s?.peak.e ?? 0).toFixed(2)} EM B · PERMANÊNCIA NA PORTA PESA MAIS` : hours.length && s ? `PICO ÀS ${pad(peakHour)}:00 (${(hours[peakHour] ?? 0).toFixed(2)}) · SOL A ${Math.round(s.sun.elevation)}° ÀS ${pad(hour)}:00` : 'CALCULANDO'
  const loading = !s || (s.loading && !s.error)
  const errorMsg = s?.error === 'webgl' ? 'Seu navegador não liberou o WebGL. Ative a aceleração de hardware e recarregue a página.' : String(s?.error ?? '')
  const srMsg = s?.ready ? `Exposição na entrada ${s.agg.toFixed(2)}. ${s.vantages.length} pontos de vantagem. Horário ${pad(hour)} horas. ${s.scanning ? 'Varredura em andamento.' : 'Varredura concluída.'}` : 'Carregando a cena.'
  const setH = (h: number) => {
    setHour(h)
    engine?.setHour(h)
  }

  return (
    <div className="flex min-h-screen flex-col bg-ink-950 md:h-screen md:overflow-hidden">
      <div className="sr" role="status" aria-live="polite">
        {t(srMsg)}
      </div>
      <AppHeader current="scan" crumb="Scan 03" extraTab right={<span>{s?.fps ?? 0} FPS</span>} />

      <div className="flex min-h-0 flex-1 items-stretch max-md:flex-col">
        <aside aria-label={t('Caso e camadas')} className="order-1 flex min-h-0 min-w-[260px] max-w-[300px] flex-[1_1_280px] flex-col gap-5 overflow-y-auto border-r border-line bg-ink-900 px-4 py-[18px] max-md:order-2 max-md:max-w-none max-md:border-r-0">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="lbl">{t('Caso')}</div>
              <A to="/local" className="m text-[11px] tracking-[.08em] !text-cyan">
                {t('TROCAR LOCAL')}
              </A>
            </div>
            <div className="font-display text-[28px] font-semibold leading-none tracking-[.06em]">CDN-2026-0417</div>
            <div className="text-sm leading-[1.45] text-fg-3">{t('Evento corporativo · entrada norte, Av. Paulista, São Paulo')}</div>
            <div className="m text-[11.5px] leading-[1.75] text-muted">
              {t('ALVO')} {Math.round(s?.T.x ?? 0)} E · {Math.round(-(s?.T.z ?? 0))} N (m)
              <br />
              {t('RAIO 300 m ·')} {s?.stats.buildings ?? 0} {t('edificações')}
              <br />
              {t('PROTEGIDO ALFA-3 (codinome)')}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="lbl">{t('Simulação')}</div>
            <div className="flex gap-2">
              <Btn variant="p" arrow="▶" className="flex-1 !pr-0" onClick={() => engine?.scan()}>
                {t('Varredura')}
              </Btn>
              <Btn arrow="→" className="flex-1 !pr-0" onClick={() => engine?.route()}>
                {t('Rota')}
              </Btn>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="block h-1 flex-1 bg-line">
                <span className="block h-1 bg-cyan" style={{ width: `${s ? Math.round((s.scanning ? s.scanP : 1) * 100) : 0}%` }} />
              </span>
              <span className="m w-24 text-right text-[11px] text-muted">{t(phase)}</span>
            </div>
            <LedRow label={t('Antes e depois')} on={!!s?.compare} onClick={() => engine?.setCompare(!s?.compare)} border />
          </div>

          <div className="flex flex-col">
            <div className="lbl mb-1.5">{t('Camadas')}</div>
            {LAYERS.map(([label, key]) => (
              <LedRow
                key={key}
                compact
                label={t(label)}
                on={layerOn[key]}
                onClick={() => {
                  engine?.setLayer(key, !layerOn[key])
                  setLayerOn((o) => ({ ...o, [key]: !o[key] }))
                }}
              />
            ))}
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between">
              <label className="lbl" htmlFor="hr">
                {t('Horário do evento')}
              </label>
              <span className="font-display text-[22px] font-semibold tracking-[.06em] text-cyan-2">{pad(hour)}:00</span>
            </div>
            <input id="hr" type="range" min={5} max={22} step={1} value={hour} onChange={(e) => setH(Number(e.target.value))} />
            <div className="m text-[11.5px] leading-[1.6] text-muted">{t(sunNote(hour))}</div>
          </div>

          <div className="mt-auto flex flex-col gap-2 border-t border-line pt-3">
            <div className="lbl">{t('Fontes')}</div>
            <div className="m text-[11.5px] leading-[1.9] text-fg-3">
              <span className="text-ok">●</span> {t('OSM · edificações v2026.12')}
              <br />
              <span className="text-ok">●</span> {t('SRTM v3 · relevo 30 m')}
              <br />
              <span className="text-ok">●</span> {t('Open-Meteo · clima')}
              <br />
              <span className="text-amber">●</span> {t('6 câmeras · 5 online')}
            </div>
          </div>
        </aside>

        <main id="conteudo" tabIndex={-1} className="order-2 flex min-h-0 min-w-0 flex-[999_1_560px] flex-col outline-none max-md:order-1">
          <h1 className="sr">{t('Console de scan')}</h1>
          <div className="relative min-h-0 flex-1 overflow-hidden border-b border-line bg-ink-950 max-md:h-[62vh] max-md:min-h-[340px] max-md:flex-none">
            <canvas ref={canvasRef} aria-label={t('Cena 3D interativa: arraste para orbitar, clique no solo para mover o alvo')} className="absolute inset-0 block size-full cursor-grab" />
            <div className="m pointer-events-none absolute left-[18px] top-4 text-[11px] leading-[1.8] tracking-[.06em] text-cyan-2">
              <div>
                {t('SCAN 03 · MOTOR v')}
                <span>0.7.0</span>
              </div>
              <div className="text-muted max-md:hidden">
                AZ {s ? Math.round((((s.yaw * 180) / Math.PI) % 360 + 360) % 360) : 0}° · INCL {s ? Math.round((s.pitch * 180) / Math.PI) : 0}° · DIST {s ? Math.round(s.dist) : 0} m
              </div>
              <div className="text-muted max-md:hidden">{t('ARRASTE PARA ORBITAR · CLIQUE NO SOLO PARA MOVER O ALVO · SCROLL PARA ZOOM')}</div>
            </div>
            <div className="m pointer-events-none absolute bottom-[18px] left-[18px] min-w-[250px] border border-line-2 bg-ink-900/90 px-3.5 py-3">
              <div className="lbl">{t('Selecionado')}</div>
              <div className="font-display text-[26px] font-semibold leading-[1.1] tracking-[.06em]" style={{ color: cv ? rgb(cv.color) : '#4FD8FF' }}>
                {cv?.id ?? 'n/d'} · P {cv ? cv.p.toFixed(2) : '0.00'}
              </div>
              <div className="text-xs leading-[1.7] text-fg">{cv ? t(cv.loc) : t('CALCULANDO').toLowerCase()}</div>
              <div className="text-[11.5px] leading-[1.7] text-muted">
                {cv?.dist ?? 0} m · ALT {cv?.alt ?? 0} m · {t('m · VISADA').replace(/^m · /, '')} {cv?.los ?? 0}%
              </div>
            </div>

            {s?.compare && s.cmp && (
              <div className="absolute bottom-[18px] left-1/2 flex w-[min(380px,40%)] -translate-x-1/2 flex-col gap-1.5 border border-line-2 bg-ink-900/95 px-3.5 py-2.5 max-md:w-[70%]">
                <label className="lbl" htmlFor="cmpr">
                  {t('Arraste para comparar: sem e com as três contramedidas')}
                </label>
                <input
                  id="cmpr"
                  type="range"
                  min={4}
                  max={96}
                  step={1}
                  value={cmpPos}
                  onChange={(e) => {
                    const v = Number(e.target.value)
                    setCmpPos(v)
                    engine?.setComparePos(v / 100)
                  }}
                />
                <div className="m flex justify-between text-[11.5px]">
                  <span className="text-amber">SEM {s.cmp.before.toFixed(2)}</span>
                  <span className="text-ok">COM {s.cmp.after.toFixed(2)}</span>
                </div>
              </div>
            )}

            {loading && (
              <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-3.5 bg-ink-950/80">
                <div className="font-display text-[30px] font-extrabold tracking-[.2em] text-cyan-2">{t('RECONSTRUINDO A CENA')}</div>
                <div className="h-[3px] w-[220px] overflow-hidden bg-[#0f2a3b]">
                  <div className="ld h-[3px] w-2/5 bg-cyan shadow-[0_0_10px_#4fd8ff]" />
                </div>
                <div className="m text-[11px] text-muted">{t('calculando visada no Worker')}</div>
              </div>
            )}
            {!!s?.error && (
              <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-ink-950/90 p-6 text-center">
                <div className="font-display text-[30px] font-extrabold tracking-[.14em] text-amber">{t('NÃO FOI POSSÍVEL CALCULAR')}</div>
                <div className="m max-w-[420px] text-xs leading-[1.7] text-fg-3">{t(errorMsg)}</div>
                <Btn variant="p" arrow="↺" onClick={() => engine?.setHour(hour)}>
                  {t('Tentar de novo')}
                </Btn>
              </div>
            )}

            <div className="absolute bottom-[18px] right-[18px] flex flex-col gap-1.5">
              <button type="button" className="ctl" aria-label={t('Aproximar')} onClick={() => engine?.setCam({ dist: Math.max(260, (s?.dist ?? 900) * 0.8) })}>
                +
              </button>
              <button type="button" className="ctl" aria-label={t('Afastar')} onClick={() => engine?.setCam({ dist: Math.min(1300, (s?.dist ?? 900) * 1.25) })}>
                &#8722;
              </button>
              <button type="button" className="ctl !text-xs" aria-label={t('2D, vista de cima')} onClick={() => engine?.setCam({ pitch: 1.45, yaw: 0 })}>
                2D
              </button>
              <button type="button" className="ctl !text-xs" aria-label={t('3D, vista isométrica')} onClick={() => engine?.setCam({ pitch: 0.55, yaw: 0.9, dist: 900 })}>
                3D
              </button>
            </div>
            <div className="pointer-events-none absolute right-[18px] top-4 text-right">
              <div className="lbl">{t('Exposição na entrada')}</div>
              <div className="font-display text-[clamp(32px,4.4vw,64px)] font-semibold leading-[.95]" style={{ color: riskHex(agg) }}>
                {agg.toFixed(2)}
              </div>
              <div className="m text-[11.5px] text-muted">{t(s && s.baseAgg != null ? `SEM CONTRAMEDIDAS ${s.baseAgg.toFixed(2)}` : s && mit ? `BASE ${base.toFixed(2)}` : 'CALCULANDO')}</div>
            </div>
          </div>

          <section aria-label={t('Gráficos de exposição')} className="flex flex-none flex-col gap-2.5 bg-ink-880 px-5 pb-3.5 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="tablist" aria-label={t('Tipo de gráfico')} className="flex">
                <button type="button" className="tb" role="tab" aria-selected={tab === 'route'} onClick={() => setTab('route')}>
                  {t('Ao longo da rota')}
                </button>
                <button type="button" className="tb" role="tab" aria-selected={tab === 'hours'} onClick={() => setTab('hours')}>
                  {t('Por hora do dia')}
                </button>
              </div>
              <span className="m text-[11.5px] text-muted">{t(chartNote)}</span>
            </div>

            {tab === 'route' && (
              <>
                <div className="relative h-[104px]">
                  <svg viewBox="0 0 760 100" preserveAspectRatio="none" className="absolute left-0 top-0 block h-[86px] w-full" role="img" aria-label={t('Curva de exposição calculada pelo raycast ao longo da rota, de A até C')}>
                    <defs>
                      <linearGradient id="tl" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#FF4D7A" stopOpacity=".6" />
                        <stop offset="1" stopColor="#4FD8FF" stopOpacity=".03" />
                      </linearGradient>
                    </defs>
                    <line x1="0" y1="50" x2="760" y2="50" stroke="#FFB547" strokeWidth="1" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
                    <path d={`${line} L760 100 L0 100 Z`} fill="url(#tl)" />
                    <path d={line} fill="none" stroke="#FF4D7A" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
                    <line x1={(s?.routeS ?? 0) * 760} y1="0" x2={(s?.routeS ?? 0) * 760} y2="100" stroke="#CFF7FF" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                  </svg>
                  <div className="m absolute bottom-0 left-0 text-[11px] text-rose">{t('A EMBARQUE')}</div>
                  <div className="m absolute bottom-0 ml-1.5 text-[11px] text-[#cff7ff]" style={{ left: `${((s?.routeB ?? 0.57) * 100).toFixed(1)}%` }}>
                    {t('B ENTRADA')}
                  </div>
                  <div className="m absolute bottom-0 right-0 text-[11px] text-cyan-2">{t('C SAÍDA')}</div>
                </div>
                <div className="flex items-center gap-4">
                  <label className="lbl" htmlFor="scrub">
                    {t('Cursor')}
                  </label>
                  <input id="scrub" type="range" min={0} max={100} step={1} value={Math.round((s?.routeS ?? 0) * 100)} onChange={(e) => engine?.setRouteS(Number(e.target.value) / 100)} />
                  <span className="m w-[84px] text-right text-xs" style={{ color: riskHex(s?.routeE ?? 0) }}>
                    EXP {(s?.routeE ?? 0).toFixed(2)}
                  </span>
                </div>
              </>
            )}

            {tab === 'hours' && (
              <div className="relative h-[150px]">
                <div className="absolute inset-x-0 top-0 grid h-28 grid-cols-[repeat(24,minmax(0,1fr))] items-stretch gap-[3px]">
                  {hours.map((v, i) => (
                    <button key={i} type="button" aria-label={t(`Exposição às ${pad(i)}:00: ${v.toFixed(2)}`)} aria-pressed={i === hour} onClick={() => setH(i)} className="flex min-w-0 items-end p-0">
                      <span className="block w-full opacity-85" style={{ height: `${Math.max(3, Math.round(v * 100))}%`, background: riskHex(v), outline: i === hour ? '2px solid #CFF7FF' : 'none' }} />
                    </button>
                  ))}
                </div>
                <svg viewBox="0 0 240 112" preserveAspectRatio="none" className="pointer-events-none absolute left-0 top-0 h-28 w-full" aria-hidden="true">
                  <path d={sunPath} fill="none" stroke="#FFE0A0" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
                  <line x1="0" y1={sy(0).toFixed(1)} x2="240" y2={sy(0).toFixed(1)} stroke="#FFE0A0" strokeWidth="1" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" opacity=".5" />
                </svg>
                <div className="m absolute inset-x-0 top-[118px] flex justify-between text-[10.5px] text-muted">
                  <span>00h</span>
                  <span>06h</span>
                  <span>12h</span>
                  <span>18h</span>
                  <span>23h</span>
                </div>
                <div className="m absolute bottom-0 left-0 text-[10.5px] text-muted">{t('BARRAS: EXPOSIÇÃO NA ENTRADA · LINHA AMARELA: ELEVAÇÃO DO SOL · CLIQUE NUMA BARRA PARA MUDAR O HORÁRIO')}</div>
              </div>
            )}
          </section>
        </main>

        <aside aria-label={t('Resultado da análise')} className="order-3 flex min-h-0 min-w-[300px] max-w-[360px] flex-[1_1_330px] flex-col overflow-y-auto border-l border-line bg-ink-900 max-md:min-w-0 max-md:max-w-none max-md:border-l-0">
          <div className="px-4 pb-1.5 pt-4">
            <span className="lbl">{t('Pontos de vantagem · raycast')}</span>
          </div>
          <div className="m grid grid-cols-[44px_1fr_50px_40px] border-b border-line px-4 py-1.5 text-[10.5px] tracking-[.08em] text-muted">
            <span>ID</span>
            <span>LOCAL</span>
            <span className="text-right">DIST</span>
            <span className="text-right">P</span>
          </div>
          {(s?.vantages ?? []).map((v, i) => (
            <button key={v.id} type="button" onClick={() => engine?.select(i)} className={`row-hover m grid min-h-11 grid-cols-[44px_1fr_50px_40px] items-center border-b border-[#0c1b28] px-4 text-xs ${i === sel ? 'bg-[#0f2536]' : ''}`}>
              <span className="font-semibold" style={{ color: rgb(v.color) }}>
                {v.id}
              </span>
              <span className="pr-1.5 font-sans text-[13px] leading-tight text-fg">{t(v.loc)}</span>
              <span className="text-right text-fg-3">{v.dist}</span>
              <span className="text-right font-semibold" style={{ color: rgb(v.color) }}>
                {v.p.toFixed(2)}
              </span>
            </button>
          ))}

          <div className="flex items-baseline justify-between px-4 pb-1.5 pt-4">
            <span className="lbl">{t('Contramedidas · efeito calculado')}</span>
            <span className="m text-[11px]" style={{ color: dAll <= -0.005 ? '#5CE0A4' : '#7FA3B8' }}>
              {t(`TODAS ${fmtDelta(dAll)}`)}
            </span>
          </div>
          <div className="flex flex-col px-4">
            {MITS.map(([id, label]) => {
              const on = !!s?.mitig[id]
              const d = mit ? (mit[id] ?? 0) - (mit.base ?? 0) : 0
              return (
                <button key={id} type="button" aria-pressed={on} onClick={() => engine?.setMitig(id, !on)} className="row-hover grid min-h-11 grid-cols-[44px_1fr_52px] items-center gap-2.5 border-b border-[#0c1b28] py-[11px]">
                  <span className="flex items-center gap-2" aria-hidden="true">
                    <span className="m text-[10px] tracking-[.1em]" style={{ color: on ? '#5CE0A4' : '#6C8DA3' }}>
                      {on ? 'ON' : 'OFF'}
                    </span>
                    <span className="led" style={{ background: on ? '#5CE0A4' : '#6C8DA3', boxShadow: on ? '0 0 8px #5CE0A4' : 'none' }} />
                  </span>
                  <span className="text-[13px] leading-[1.35] text-fg">{t(label)}</span>
                  <span className="m text-right text-[13px] font-semibold" style={{ color: d <= -0.005 ? '#5CE0A4' : '#7FA3B8' }}>
                    {fmtDelta(d)}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="px-4 pb-2 pt-4">
            <span className="lbl">{t('Câmeras ao vivo')}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 px-4">
            <div className="aspect-video border border-line bg-ink-950">
              <FeedCanvas camId="CAM-01" label={t('Câmera CAM-01')} />
            </div>
            <div className="aspect-video border border-line bg-ink-950">
              <FeedCanvas camId="CAM-05" label={t('Câmera CAM-05')} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-2.5 border-t border-line px-4 py-3.5">
            <span className="m text-[11.5px] leading-normal text-muted">
              {nf(s?.stats.samples ?? 0)} {t('amostras')}
              <br />
              {nf(s?.stats.visible ?? 0)} {t('com visada')}
            </span>
            <A to="/laudo" className="m inline-flex h-11 items-center bg-cyan px-[18px] text-xs font-semibold uppercase tracking-[.08em] !text-[#031018]">
              {t('Gerar laudo')}
            </A>
          </div>
        </aside>
      </div>

      <footer className="m flex min-h-[30px] flex-none flex-wrap items-center justify-between gap-4 border-t border-line bg-ink-880 px-4 py-1.5 text-[11px] tracking-[.04em] text-muted">
        <span className="text-ok">{t('CUSTÓDIA ÍNTEGRA')}</span>
        <span>SHA-256 7F3A9C41…E1B2</span>
        <span>
          {nf(s?.stats.boxes ?? 0)} {t('OCLUSORES · GRADE 48 M')}
        </span>
        <span>{t('0 DADOS PESSOAIS NO MODELO')}</span>
        <span>{t('BASE LEGAL: LGPD ART. 7, IX')}</span>
      </footer>
    </div>
  )
}

export default Scan
