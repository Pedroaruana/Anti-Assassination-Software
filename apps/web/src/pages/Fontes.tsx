import { useState } from 'react'
import { AppHeader } from '../components/AppHeader'
import { Btn } from '../components/ui'
import { FeedCanvas } from '../components/FeedCanvas'
import { useEngine } from '../engine/useEngine'
import { useT } from '../lib/i18n'

interface Cam {
  id: string
  name: string
  src: string
  lic: string
  lat: number
  h: number
  online: boolean
}

const CAMS: Cam[] = [
  { id: 'CAM-01', name: 'Via principal, sentido oeste', src: 'CET (tráfego)', lic: 'Aberta', lat: 184, h: 8.5, online: true },
  { id: 'CAM-02', name: 'Via principal, calçada sul', src: 'CET (tráfego)', lic: 'Aberta', lat: 210, h: 8.5, online: true },
  { id: 'CAM-03', name: 'Cruzamento norte', src: 'Concessionária', lic: 'Termo de uso', lat: 260, h: 8.5, online: true },
  { id: 'CAM-04', name: 'Faixa de pedestres', src: 'Prefeitura', lic: 'Aberta', lat: 198, h: 8.5, online: true },
  { id: 'CAM-05', name: 'Poste alto, interseção', src: 'Prefeitura', lic: 'Aberta', lat: 175, h: 8.5, online: true },
  { id: 'CAM-06', name: 'Calçada oposta', src: 'Privada (convênio)', lic: 'Convênio', lat: 0, h: 8.5, online: false },
]

const SOURCES = [
  { name: 'Edificações e alturas', ep: 'OpenStreetMap · Overpass', lic: 'ODbL 1.0', st: 'OK 21:34', c: '#5CE0A4' },
  { name: 'Relevo', ep: 'SRTM v3 · 30 m', lic: 'Domínio público', st: 'OK 21:34', c: '#5CE0A4' },
  { name: 'Clima e sol', ep: 'Open-Meteo', lic: 'CC BY 4.0', st: 'OK 21:42', c: '#5CE0A4' },
  { name: 'Câmeras de tráfego', ep: 'Portais municipais', lic: 'Por fonte', st: '5 / 6', c: '#FFB547' },
  { name: 'Limites e logradouros', ep: 'IBGE · malha digital', lic: 'Aberta', st: 'OK 21:34', c: '#5CE0A4' },
]

const REQUESTS: [string, string, string][] = [
  ['overpass/interpreter', '200 · 412 ms', '#5CE0A4'],
  ['open-meteo/forecast', '200 · 96 ms', '#5CE0A4'],
  ['srtm/S24W047.hgt', '200 · 880 ms', '#5CE0A4'],
  ['trafego/CAM-06', '504 · timeout', '#FFB547'],
]

const Fontes = () => {
  const t = useT()
  const [sel, setSel] = useState(0)
  const { canvasRef, engine, snap } = useEngine({ mode: 'feed', camId: 'CAM-01', fw: 960, fh: 540 })
  const cur = CAMS[sel] ?? CAMS[0]
  if (!cur) return null
  const off = !cur.online

  const go = (i: number) => {
    const n = (i + CAMS.length) % CAMS.length
    setSel(n)
    engine?.setFeedCam(CAMS[n]?.id ?? 'CAM-01')
  }

  return (
    <div className="flex min-h-screen flex-col bg-ink-950 md:h-screen md:overflow-hidden">
      <AppHeader current="fontes" crumb="Câmeras" right={<span>{t('SINCRONIZADO 21:42:08 UTC')}</span>} />
      <div className="flex min-h-0 flex-1 items-stretch max-md:flex-col">
        <main id="conteudo" tabIndex={-1} className="flex min-h-0 min-w-0 flex-[999_1_560px] flex-col gap-3.5 p-[18px]">
          <h1 className="sr">{t('Câmeras e fontes')}</h1>
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <div className="relative aspect-video w-[min(100%,calc((100vh-270px)*1.7778))] border border-line-2 bg-ink-950 max-md:w-full">
              <canvas ref={canvasRef} aria-label={t('Câmera selecionada ao vivo')} className="absolute inset-0 block size-full" />
            </div>
          </div>
          <div className="flex flex-none flex-wrap items-center justify-between gap-3.5">
            <div>
              <div className="font-display text-[28px] font-extrabold uppercase leading-none tracking-[.04em]">
                {cur.id} · {t(cur.name)}
              </div>
              <div role="status" className="m mt-[5px] text-[11.5px] text-muted">
                {t(cur.src)} {t('· LICENÇA')} {t(cur.lic)} {t('· LATÊNCIA')} {cur.lat} {t('MS · ALTURA')} {cur.h} m{off ? ` · ${t('SEM SINAL')}` : ''}
              </div>
            </div>
            <div className="flex gap-2.5">
              <Btn small arrow="←" onClick={() => go(sel - 1)}>
                {t('Anterior')}
              </Btn>
              <Btn small variant="p" onClick={() => go(sel + 1)}>
                {t('Próxima')}
              </Btn>
            </div>
          </div>
          <div aria-label={t('Todas as câmeras')} className="grid flex-none grid-cols-6 gap-2 max-md:grid-cols-3">
            {CAMS.map((c, i) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={i === sel}
                aria-label={`${t('Miniatura')} ${c.id} ${c.online ? 'ON' : 'OFF'}, ${t(c.name)}`}
                onClick={() => go(i)}
                className="flex min-w-0 flex-col border bg-ink-900"
                style={{ borderColor: i === sel ? '#4FD8FF' : '#12283A' }}
              >
                <span className="relative block aspect-video bg-ink-950">
                  <FeedCanvas camId={c.id} label="" width={320} height={180} offline={!c.online} className="absolute inset-0 block size-full" />
                </span>
                <span className="m flex justify-between gap-1.5 px-2 py-1.5 text-[10.5px] tracking-[.03em]">
                  <span style={{ color: i === sel ? '#4FD8FF' : '#9DBBCD' }}>{c.id}</span>
                  <span style={{ color: c.online ? '#5CE0A4' : '#FFB547' }}>{c.online ? 'ON' : 'OFF'}</span>
                </span>
              </button>
            ))}
          </div>
        </main>

        <aside tabIndex={0} aria-label={t('Detalhes e fontes')} className="flex min-h-0 min-w-[300px] flex-[0_1_360px] flex-col gap-5 overflow-y-auto border-l border-line bg-ink-900 px-[18px] py-4 max-md:min-w-0 max-md:border-l-0">
          <div>
            <div className="lbl mb-2">{t('Detecção na cena')}</div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="font-display text-[clamp(28px,3.2vw,46px)] font-extrabold leading-none text-cyan">{off ? 0 : (snap?.det.cars ?? 0)}</div>
                <div className="m text-[10.5px] text-muted">{t('VEÍCULOS')}</div>
              </div>
              <div>
                <div className="font-display text-[clamp(28px,3.2vw,46px)] font-extrabold leading-none text-amber">{off ? 0 : (snap?.det.peds ?? 0)}</div>
                <div className="m text-[10.5px] text-muted">{t('PEDESTRES')}</div>
              </div>
            </div>
            <div className="m mt-2 text-[10.5px] leading-[1.7] text-dim">{t('Só contagem por classe. Nenhuma imagem é gravada e nenhum rosto é identificado.')}</div>
          </div>

          <div>
            <div className="lbl mb-2">{t('Fontes de dados')}</div>
            <div className="border border-line-2 bg-[#03080d]">
              {SOURCES.map((s) => (
                <div key={s.name} className="grid grid-cols-[1fr_auto] gap-x-2.5 gap-y-0.5 border-b border-[#0c1b28] px-3 py-[9px]">
                  <span className="text-[13.5px] text-fg">{t(s.name)}</span>
                  <span className="m text-right text-[10.5px]" style={{ color: s.c }}>
                    {t(s.st)}
                  </span>
                  <span className="m text-[10.5px] text-dim">{t(s.ep)}</span>
                  <span className="m text-right text-[10.5px] text-dim">{t(s.lic)}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="lbl mb-2">{t('Clima · Open-Meteo')}</div>
            <div className="grid grid-cols-3 border border-line-2 bg-[#03080d]">
              {['Vento', 'Visib.', 'Pôr do sol'].map((k, i) => (
                <div key={k} className={`px-3 py-2.5 ${i < 2 ? 'border-r border-line' : ''}`}>
                  <div className="lbl !text-[9.5px]">{t(k)}</div>
                  <div className="font-display text-[26px] font-extrabold leading-[1.1]">[API]</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="lbl mb-2">{t('Requisições recentes')}</div>
            <div className="m border border-line-2 bg-[#03080d] px-3 py-1.5 text-[10.5px] leading-[2] text-fg-3">
              {REQUESTS.map(([a, b, c]) => (
                <div key={a} className="flex justify-between gap-2">
                  <span>{a}</span>
                  <span style={{ color: c }}>{b}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="m mt-auto border border-line-2 px-3 py-2.5 text-[10.5px] leading-[1.7] text-muted">{t('PROTÓTIPO. Os quadros vêm do mesmo motor 3D, no formato do feed real. A integração com portais de tráfego reais vem no backend.')}</div>
        </aside>
      </div>
    </div>
  )
}

export default Fontes
