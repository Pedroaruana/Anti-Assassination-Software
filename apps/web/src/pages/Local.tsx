import { useMemo, useState } from 'react'
import { A } from '../components/Fx'
import { Brand } from '../components/Brand'
import { Btn, BtnLink, GearLink } from '../components/ui'
import { useEngine } from '../engine/useEngine'
import { CITY, fromLatLon, riskHex, saveTarget, sidewalkSpot, toLatLon } from '../lib/geo'
import { useT } from '../lib/i18n'

interface Place {
  name: string
  desc: string
  x: number
  z: number
  ok: boolean
}

const spot = (name: string, side: 1 | -1) => sidewalkSpot(name, side)
const make = (name: string, desc: string, xy: [number, number] | null): Place | null => (xy ? { name, desc, x: xy[0], z: xy[1], ok: true } : null)

const PLACES: Place[] = [
  { name: 'Av. Paulista · entrada norte', desc: 'São Paulo, SP · local do caso 0417', x: CITY.T[0] ?? 0, z: CITY.T[1] ?? 0, ok: true },
  make('Rua Pamplona', 'Jardim Paulista · travessa da Paulista', spot('Rua Pamplona', 1)),
  make('Alameda Casa Branca', 'Cerqueira César', spot('Alameda Casa Branca', -1)),
  make('Rua Peixoto Gomide', 'Jardim Paulista', spot('Rua Peixoto Gomide', 1)),
  make('Praça Geremia Lunardelli', 'Bela Vista · praça aberta', spot('Praça Geremia Lunardelli', 1)),
  make('Av. Nove de Julho', 'Bela Vista · via expressa urbana', spot('Avenida Nove de Julho', -1)),
  ...['Praça da Sé, São Paulo', 'Copacabana, Rio de Janeiro', 'Esplanada dos Ministérios, Brasília', 'Avenida da Liberdade, Lisboa'].map((name) => ({ name, desc: 'Fora da área carregada', x: 0, z: 0, ok: false })),
].filter((p): p is Place => p !== null)

const COORD = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/

const Local = () => {
  const t = useT()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const { canvasRef, engine, snap } = useEngine({ pick: true, wheel: true, yaw: 0.5, pitch: 1.05, dist: 1000, dpr: 1.25, ss: 1.15, labels: false }, (e) => {
    e.setLayer('route', false)
    e.setLayer('cams', false)
  })

  const list = useMemo(() => {
    const k = q.trim().toLowerCase()
    return PLACES.map((p, i) => ({ p, i })).filter(({ p }) => !k || p.name.toLowerCase().includes(k) || p.desc.toLowerCase().includes(k))
  }, [q])

  const cm = COORD.exec(q)
  const coord = cm ? fromLatLon(parseFloat(cm[1] ?? '0'), parseFloat(cm[2] ?? '0')) : null
  const coordIn = coord ? Math.hypot(coord.x, coord.z) < 420 : false

  const T = snap?.T ?? { x: 0, z: 0 }
  const { lat, lon } = toLatLon(T.x, T.z)
  const near = PLACES.find((p) => p.ok && Math.hypot(p.x - T.x, p.z - T.z) < 25)
  const agg = snap?.agg ?? 0
  const state = !snap ? 'CARREGANDO' : snap.busy ? 'RECALCULANDO…' : snap.scanning ? `VARREDURA ${Math.round(snap.scanP * 100)}%` : 'PRÉVIA PRONTA'

  const pick = (i: number, p: Place) => {
    setSel(i)
    if (!p.ok || !engine) return
    engine.setCam({ tx: p.x, tz: p.z, dist: 760 })
    engine.setTarget(p.x, p.z)
  }

  return (
    <div className="flex min-h-screen flex-col bg-ink-950 md:h-screen md:overflow-hidden">
      <header className="flex min-h-[54px] flex-wrap items-center justify-between gap-4 border-b border-line bg-ink-880 px-4 max-md:py-2">
        <Brand size={30} text={20} />
        <nav aria-label={t('Passos')} className="m flex flex-wrap gap-[18px] text-[11.5px] tracking-[.08em]">
          <span aria-current="step" className="text-cyan">
            {t('01 LOCAL')}
          </span>
          <span className="text-dim">{t('02 AUTORIZAÇÃO')}</span>
          <span className="text-dim">{t('03 AQUISIÇÃO')}</span>
          <span className="text-dim">{t('04 SCAN')}</span>
        </nav>
        <div className="flex items-center gap-3.5">
          <A to="/casos" className="m text-xs tracking-[.06em] text-muted">
            {t('VOLTAR AOS CASOS')}
          </A>
          <GearLink />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 items-stretch max-md:flex-col">
        <aside aria-label={t('Buscar local')} className="order-1 flex min-h-0 min-w-[280px] max-w-[380px] flex-[1_1_320px] flex-col overflow-y-auto border-r border-line bg-ink-900 max-md:order-2 max-md:max-w-none max-md:border-r-0">
          <div className="flex flex-col gap-2.5 px-4 pb-3 pt-[18px]">
            <div className="lbl">{t('Onde mapear?')}</div>
            <label className="flex h-[46px] items-center gap-2.5 border border-line-3 bg-ink-950 px-3">
              <span className="m text-xs text-cyan" aria-hidden="true">
                &gt;
              </span>
              <span className="sr">{t('Buscar endereço, praça ou coordenadas')}</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('endereço, praça ou lat,lon')} className="m min-w-0 flex-1 border-0 bg-transparent text-[13px] text-fg outline-offset-8" />
            </label>
            <div className="m text-[11px] leading-[1.6] text-dim">{t('Ou clique em qualquer ponto do mapa ao lado.')}</div>
          </div>
          <div className="lbl px-4 py-2">{t('Resultados')}</div>

          {coord && cm && (
            <button type="button" disabled={!coordIn} onClick={() => coordIn && engine && (engine.setCam({ tx: coord.x, tz: coord.z, dist: 760 }), engine.setTarget(coord.x, coord.z))} className="flex w-full flex-col gap-1 border-t border-[#0e1f2e] px-4 py-3 text-left">
              <span className="flex justify-between gap-2.5">
                <span className="text-[15px] text-fg">{t(`Coordenadas ${parseFloat(cm[1] ?? '0').toFixed(4)}, ${parseFloat(cm[2] ?? '0').toFixed(4)}`)}</span>
                <span className="m whitespace-nowrap text-[10.5px] tracking-[.08em]" style={{ color: coordIn ? '#5CE0A4' : '#FFB547' }}>
                  {t(coordIn ? 'CARREGADO' : 'REQUER AQUISIÇÃO')}
                </span>
              </span>
              <span className="m text-[11.5px] text-muted">{t(coordIn ? `Dentro da região modelada, a ${Math.round(Math.hypot(coord.x, coord.z))} m do centro` : `Fora da região carregada (${Math.round(Math.hypot(coord.x, coord.z))} m do centro)`)}</span>
            </button>
          )}

          {list.length === 0 && !cm && (
            <div role="status" className="flex flex-col gap-2.5 px-4 pb-[22px] pt-[18px]">
              <div className="font-display text-[22px] font-bold uppercase leading-none tracking-[.06em] text-fg-hi">{t('Nada encontrado')}</div>
              <div className="m break-all text-xs text-amber">{q}</div>
              <div className="text-[13.5px] leading-[1.55] text-fg-3">{t('Nenhum local carregado bate com a busca. Digite lat,lon (ex.: -23.5614,-46.6559) ou clique direto no mapa.')}</div>
              <Btn small arrow="×" className="self-start" onClick={() => setQ('')}>
                {t('Limpar busca')}
              </Btn>
            </div>
          )}

          {list.map(({ p, i }) => (
            <button key={p.name} type="button" onClick={() => pick(i, p)} className={`flex w-full flex-col gap-1 border-t border-[#0e1f2e] px-4 py-3 ${i === sel ? 'bg-ink-750' : ''}`}>
              <span className="flex justify-between gap-2.5">
                <span className="text-[15px]" style={{ color: p.ok ? '#D8EEF9' : '#9DBBCD' }}>
                  {t(p.name)}
                </span>
                <span className="m whitespace-nowrap text-[10.5px] tracking-[.08em]" style={{ color: p.ok ? '#5CE0A4' : '#FFB547' }}>
                  {t(p.ok ? 'CARREGADO' : 'REQUER AQUISIÇÃO')}
                </span>
              </span>
              <span className="m text-[11.5px] text-muted">{t(p.desc)}</span>
            </button>
          ))}
          <div className="m mt-auto border-t border-line px-4 py-3.5 text-[11px] leading-[1.7] text-dim">{t('Na demonstração só a região da Av. Paulista está carregada. Outros locais exigem a aquisição de dados no backend (OpenStreetMap e SRTM).')}</div>
        </aside>

        <main id="conteudo" tabIndex={-1} className="relative order-2 min-h-0 min-w-0 flex-[999_1_560px] bg-ink-950 max-md:order-1 max-md:h-[62vh] max-md:min-h-[340px] max-md:flex-none">
          <h1 className="sr">{t('Selecionar local')}</h1>
          <canvas ref={canvasRef} aria-label={t('Mapa 3D: clique para escolher o ponto a ser mapeado')} className="absolute inset-0 block size-full cursor-crosshair" />
          <div className="m pointer-events-none absolute left-[18px] top-4 text-[11px] leading-[1.8] tracking-[.06em] text-cyan-2">
            {t('MAPA TÁTICO · RAIO 400 M')}
            <br />
            <span className="text-muted max-md:hidden">{t('CLIQUE PARA ESCOLHER O PONTO · ARRASTE PARA ORBITAR · SCROLL PARA ZOOM')}</span>
          </div>
          <div className="absolute bottom-[18px] left-[18px] flex gap-1.5">
            <Btn small arrow="⌖" onClick={() => engine?.setCam({ pitch: 1.5, yaw: 0 })}>
              {t('Vista 2D')}
            </Btn>
            <Btn small arrow="◇" onClick={() => engine?.setCam({ pitch: 1.05, yaw: 0.5, dist: 1000 })}>
              {t('Vista 3D')}
            </Btn>
          </div>
        </main>

        <aside aria-label={t('Local escolhido')} className="order-3 flex min-h-0 min-w-[280px] max-w-[360px] flex-[1_1_320px] flex-col gap-5 overflow-y-auto border-l border-line bg-ink-900 px-[18px] py-5 max-md:max-w-none max-md:border-l-0">
          <div>
            <div className="lbl">{t('Ponto escolhido')}</div>
            <div className="mt-2 font-display text-[32px] font-extrabold uppercase leading-none tracking-[.04em]">{near ? t(near.name) : t('Ponto escolhido no mapa')}</div>
            <div className="m mt-2.5 text-xs leading-[1.9] text-[#c3dceb]">
              LAT&nbsp;&nbsp;{lat.toFixed(5)}
              <br />
              LON&nbsp;{lon.toFixed(5)}
              <br />
              OFFSET&nbsp;{Math.round(T.x)} E · {Math.round(-T.z)} N (m)
            </div>
          </div>
          <div>
            <div className="lbl mb-2.5">{t('Raio de análise')}</div>
            <div className="flex gap-2">
              <span className="m flex-1 border border-cyan py-[11px] text-center text-xs text-cyan">300 M</span>
              <span className="m flex-1 border border-line-2 py-[11px] text-center text-xs text-dim">{t('500 M · BACKEND')}</span>
            </div>
          </div>
          <div>
            <div className="lbl mb-2.5">{t('Dados disponíveis na área')}</div>
            <div className="m text-xs leading-[2.1] text-fg-3">
              <span className="text-ok">●</span> {CITY.bldgs.length} {t('edificações · alturas reais em 97%')}
              <br />
              <span className="text-ok">●</span> {CITY.roads.length} {t('vias e calçadas')}
              <br />
              <span className="text-ok">●</span> {CITY.parks.length} {t('parques e praças')}
              <br />
              <span className="text-amber">●</span> {t('relevo SRTM: modelo plano nesta demo')}
              <br />
              <span className="text-ok">●</span> {t('6 câmeras próximas')}
              <br />
              <span className="text-cyan-2">●</span> {t('sob ODbL: crédito aos colaboradores do OSM')}
            </div>
          </div>
          <div className="border border-line-2 px-4 py-3.5">
            <div className="lbl mb-2">{t('Pré-visualização do scan')}</div>
            <div className="flex gap-[22px]">
              <div>
                <div className="font-display text-[clamp(28px,3.2vw,46px)] font-extrabold leading-none" style={{ color: riskHex(agg) }}>
                  {snap?.ready && !snap.busy ? agg.toFixed(2) : 'n/d'}
                </div>
                <div className="m text-[10.5px] text-muted">{t('EXPOSIÇÃO NA ENTRADA')}</div>
              </div>
              <div>
                <div className="font-display text-[clamp(28px,3.2vw,46px)] font-extrabold leading-none">{snap?.vantages.length ?? 0}</div>
                <div className="m text-[10.5px] text-muted">{t('VANTAGENS')}</div>
              </div>
            </div>
            <div role="status" className="m mt-2 text-[11px] text-dim">
              {t(state)}
            </div>
          </div>
          <div className="mt-auto flex flex-col gap-3">
            <A to="/scan" onClick={() => saveTarget(T.x, T.z)} className="btn p !h-[52px] justify-between self-stretch">
              {t('Iniciar aquisição e scan')}
              <span className="k" aria-hidden="true">→</span>
            </A>
            <div className="m text-[11px] leading-[1.7] text-dim">{t('O próximo passo registra a finalidade e a autorização antes de qualquer dado ser adquirido.')}</div>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default Local
