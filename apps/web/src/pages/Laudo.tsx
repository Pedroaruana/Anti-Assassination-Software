import { useEffect, useState, type ReactNode } from 'react'
import { Brand } from '../components/Brand'
import { BtnLink, GearLink } from '../components/ui'
import { useEngine } from '../engine/useEngine'
import type { Evaluation, MitigId } from '../engine/renderer'
import { riskHex } from '../lib/geo'
import { useT } from '../lib/i18n'

const rgb = (c: number[]) => `rgb(${c.map((v) => Math.round(v)).join(',')})`
const nf = (n: number) => n.toLocaleString('pt-BR')
const neg = (v: number) => (v <= -0.005 ? '−' : '') + (Math.abs(v) < 0.005 ? '0.00' : Math.abs(v).toFixed(2))

const MITS: [MitigId, string][] = [
  ['screen', 'Painéis opacos de 7 m nas duas pontas do pórtico'],
  ['canopy', 'Marquise de 6 x 5 m sobre a porta'],
  ['vehicle', 'Caminhão-baú como anteparo no meio-fio'],
]

const NODES: [string, string, string?][] = [
  ['resumo', '1. Resumo executivo'],
  ['alvo', '2. Alvo e entorno'],
  ['vantagens', '3. Pontos de vantagem', '7'],
  ['rota', '4. Exposição na rota'],
  ['mitigacao', '5. Contramedidas', '3'],
  ['metodo', '6. Método e parâmetros'],
  ['custodia', '7. Cadeia de custódia'],
]

const CHAIN: [string, string, string][] = [
  ['11 DEZ 21:31:40', 'Autorização', '1c0e8b…4a77'],
  ['11 DEZ 21:34:02', 'Aquisição OSM', 'b92d51…0fe3'],
  ['11 DEZ 21:36:19', 'Reconstrução 3D', 'e4417a…93cc'],
  ['11 DEZ 21:42:08', 'Raycast de visada', '7f3a9c41…e1b2'],
]

const Th = ({ children, right = false }: { children: ReactNode; right?: boolean }) => <span className={right ? 'text-right' : ''}>{children}</span>

const Laudo = () => {
  const t = useT()
  const [mit, setMit] = useState<Partial<Evaluation> | null>(null)
  const [active, setActive] = useState('resumo')
  const { canvasRef: isoRef, engine: iso, snap: s } = useEngine({ preScanned: true, yaw: 0.9, pitch: 0.55, dist: 760, dpr: 1.25 })
  const { canvasRef: planRef } = useEngine({ preScanned: true, yaw: 0, pitch: 1.5, dist: 640, dpr: 1.25, labels: true }, undefined)

  useEffect(() => {
    if (!iso) return
    let alive = true
    void iso.evaluateMitigations().then((r) => alive && setMit(r))
    return () => {
      alive = false
    }
  }, [iso])

  useEffect(() => {
    const ids = NODES.map(([id]) => id)
    const io = new IntersectionObserver(
      (en) => {
        const vis = en.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (vis) setActive(vis.target.id)
      },
      { rootMargin: '-20% 0px -60% 0px' },
    )
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])

  const base = mit?.base ?? s?.agg ?? 0
  const all = mit?.all
  const pts = (s?.curve ?? []).map((v, i) => [(i / 60) * 760, 116 - ((v - 0.2) / 0.8) * 108] as const)
  const line = pts.length ? 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L') : 'M0 116'
  const nHigh = s?.vantages.filter((v) => v.p > 0.3).length ?? 0

  return (
    <div className="bg-ink-950">
      <header className="flex min-h-[54px] flex-wrap items-center justify-between gap-4 border-b border-line bg-ink-880 px-4 max-md:py-2">
        <div className="flex flex-wrap items-center gap-6">
          <Brand size={30} text={20} />
          <span className="m text-xs text-muted">{t('LEITOR DE LAUDO / CDN-2026-0417 / v3')}</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <GearLink size={40} />
          <BtnLink to="/scan" small arrow="←">
            {t('Voltar ao scan')}
          </BtnLink>
          <button type="button" className="btn p sm" onClick={() => window.print()}>
            {t('Exportar PDF assinado')}
            <span className="k" aria-hidden="true">↓</span>
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-start max-md:flex-col">
        <nav aria-label={t('Estrutura do laudo')} className="sticky top-0 max-h-screen min-w-[220px] max-w-[260px] flex-[1_1_240px] self-start overflow-y-auto border-r border-line bg-ink-900 py-4 max-md:static max-md:max-w-none max-md:self-stretch max-md:border-b max-md:border-r-0">
          <div className="lbl px-3.5 pb-2.5">{t('Estrutura')}</div>
          {NODES.map(([id, label, n]) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined} className={`m flex min-h-10 items-center px-3.5 text-xs ${active === id ? 'bg-ink-800 !text-cyan' : '!text-fg-3 hover:!text-white'}`}>
              {t(label)}
              {n && <span className="m ml-auto text-[11px]">{n}</span>}
            </a>
          ))}
          <div className="lbl px-3.5 pb-2.5 pt-[22px]">{t('Filtros')}</div>
          <div className="m px-3.5 text-xs leading-loose text-fg-3">
            {t('P >= 0.30 ATIVO')}
            <br />
            {t('DIST 30 a 345 m')}
            <br />
            ALT &gt;= 6 m
          </div>
        </nav>

        <main id="conteudo" tabIndex={-1} className="flex min-w-0 max-w-[1000px] flex-[999_1_620px] flex-col gap-12 px-[clamp(16px,3vw,48px)] pb-16 pt-8">
          <section id="resumo" className="flex scroll-mt-4 flex-col gap-[22px]">
            <div className="m flex flex-wrap justify-between gap-4">
              <span className="text-xs tracking-[.14em] text-rose">{t('CONFIDENCIAL · USO RESTRITO AO CONTRATANTE')}</span>
              <span className="text-xs text-muted">{t('EMITIDO 11 DEZ 2026 · 21:48 UTC')}</span>
            </div>
            <h1 className="m-0 font-display text-[clamp(30px,4.2vw,60px)] font-semibold uppercase leading-[.95] tracking-[.03em] text-balance">{t('Laudo de exposição: entrada norte, Av. Paulista')}</h1>
            <div className="grid border border-line-2 bg-ink-850 [grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr))]">
              <div className="border-r border-line px-[18px] py-4">
                <div className="lbl">{t('Exposição na entrada')}</div>
                <div className="font-display text-[clamp(32px,4.4vw,64px)] font-semibold leading-none" style={{ color: riskHex(base) }}>{base.toFixed(2)}</div>
                <div className="m text-xs" style={{ color: riskHex(base) }}>{t(base >= 0.7 ? 'ALTA' : base >= 0.4 ? 'MÉDIA' : 'BAIXA')}</div>
              </div>
              <div className="border-r border-line px-[18px] py-4">
                <div className="lbl">{t('Com as 3 contramedidas')}</div>
                <div className="font-display text-[clamp(32px,4.4vw,64px)] font-semibold leading-none text-ok">{all != null ? all.toFixed(2) : 'n/d'}</div>
                <div className="m text-xs text-ok">{all != null ? t(`${neg(all - base)} VS BASE`) : ''}</div>
              </div>
              <div className="px-[18px] py-4">
                <div className="lbl">{t('Pico na rota')}</div>
                <div className="font-display text-[clamp(32px,4.4vw,64px)] font-semibold leading-none text-amber">{s ? s.peak.e.toFixed(2) : 'n/d'}</div>
                <div className="m text-xs text-muted">{t('no ponto B, a porta')}</div>
              </div>
            </div>
            <p className="m-0 text-base leading-[1.65] text-[#c3dceb] text-pretty">
              {t('A entrada norte tem')} {nHigh} {t('pontos de vantagem com probabilidade acima de 0.30 e visada direta para a porta, o mais próximo a')} {s?.vantages[0]?.dist ?? 0} {t('m. O raycast testou')} {nf(s?.stats.samples ?? 0)} {t('pontos de fachada e cobertura contra')} {nf(s?.stats.boxes ?? 0)} {t('volumes, e')} {nf(s?.stats.visible ?? 0)}{' '}
              {t('tiveram linha de visada livre. Este laudo descreve exposição e mitigação; não contém dados de balística.')}
            </p>
          </section>

          <section id="alvo" className="flex scroll-mt-4 flex-col gap-3.5">
            <h2 className="h2">{t('2. Alvo e entorno')}</h2>
            <div className="grid gap-0.5 border border-line bg-line [grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr))]">
              <div className="aspect-[4/3] bg-ink-950">
                <canvas ref={isoRef} aria-label={t('Figura 1: vista isométrica com linhas de visada')} className="block size-full" />
              </div>
              <div className="aspect-[4/3] bg-ink-950">
                <canvas ref={planRef} aria-label={t('Figura 2: vista de cima com calor nas fachadas')} className="block size-full" />
              </div>
            </div>
            <div className="m text-[11.5px] leading-[1.7] text-muted">{t('FIG. 1 E 2 · MODELO 3D, RAIO 345 M · VERMELHO P>=0.70, ÂMBAR 0.40 A 0.69, CIANO <0.40 · CAMPO DE CALOR: UMA CÉLULA POR ANDAR E 5 M DE FACHADA')}</div>
          </section>

          <section id="vantagens" className="flex scroll-mt-4 flex-col gap-3.5">
            <h2 className="h2">{t('3. Pontos de vantagem')}</h2>
            <div className="overflow-x-auto border border-line-2">
              <div className="min-w-[640px]">
                <div className="m grid grid-cols-[60px_1fr_70px_70px_80px_70px] border-b border-line-2 bg-[#08121c] px-3.5 py-2.5 text-[10.5px] tracking-[.1em] text-muted">
                  <Th>ID</Th>
                  <Th>LOCAL</Th>
                  <Th right>DIST</Th>
                  <Th right>{t('ALT')}</Th>
                  <Th right>{t('VISADA')}</Th>
                  <Th right>P</Th>
                </div>
                {(s?.vantages ?? []).map((v) => (
                  <div key={v.id} className="m grid grid-cols-[60px_1fr_70px_70px_80px_70px] border-b border-[#0c1b28] px-3.5 py-3 text-xs text-fg-3">
                    <span style={{ color: rgb(v.color) }}>{v.id}</span>
                    <span>{t(v.loc)}</span>
                    <span className="text-right">{v.dist} m</span>
                    <span className="text-right">{v.alt} m</span>
                    <span className="text-right">{v.los}%</span>
                    <span className="text-right" style={{ color: rgb(v.color) }}>
                      {v.p.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="max-w-[720px] text-[13px] leading-[1.6] text-fg-3 text-pretty">{t('VISADA é a fração de amostras da fachada do edifício com linha livre até a porta. Os pontos são separados por pelo menos 38 m para não repetir a mesma janela.')}</div>
          </section>

          <section id="rota" className="flex scroll-mt-4 flex-col gap-3.5">
            <h2 className="h2">{t('4. Exposição ao longo da rota')}</h2>
            <div className="border border-line-2 bg-ink-850 p-4">
              <svg viewBox="0 0 760 120" preserveAspectRatio="none" className="block h-[150px] w-full" role="img" aria-label={t('Curva de exposição ao longo da rota, com pico na entrada')}>
                <defs>
                  <linearGradient id="rl" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#FF4D7A" stopOpacity=".55" />
                    <stop offset="1" stopColor="#4FD8FF" stopOpacity=".03" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="60" x2="760" y2="60" stroke="#FFB547" strokeWidth="1" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
                <path d={`${line} L760 120 L0 120 Z`} fill="url(#rl)" />
                <path d={line} fill="none" stroke="#FF4D7A" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
                <line x1={(s?.routeB ?? 0.57) * 760} y1="0" x2={(s?.routeB ?? 0.57) * 760} y2="120" stroke="#CFF7FF" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="m mt-2 flex justify-between text-[11.5px] text-muted">
                <span className="text-rose">{t('A EMBARQUE')}</span>
                <span className="text-[#cff7ff]">{t('B ENTRADA')}</span>
                <span className="text-cyan-2">{t('C SAÍDA')}</span>
              </div>
            </div>
          </section>

          <section id="mitigacao" className="flex scroll-mt-4 flex-col gap-3.5">
            <h2 className="h2">{t('5. Contramedidas ranqueadas')}</h2>
            <div className="overflow-x-auto border border-line-2">
              <div className="min-w-[560px]">
                <div className="m grid grid-cols-[36px_1fr_90px_90px] border-b border-line-2 bg-[#08121c] px-3.5 py-2.5 text-[10.5px] tracking-[.1em] text-muted">
                  <Th>#</Th>
                  <Th>{t('MEDIDA')}</Th>
                  <Th right>{t('EXPOSIÇÃO')}</Th>
                  <Th right>{t('VARIAÇÃO')}</Th>
                </div>
                {MITS.map(([id, label], i) => (
                  <div key={id} className="m grid grid-cols-[36px_1fr_90px_90px] items-center border-b border-[#0c1b28] p-3.5 text-xs text-fg-3">
                    <span className="text-cyan">{i + 1}</span>
                    <span className="font-sans text-sm text-fg">{t(label)}</span>
                    <span className="text-right">{mit?.[id] != null ? mit[id]?.toFixed(2) : 'n/d'}</span>
                    <span className="text-right font-semibold text-ok">{mit?.[id] != null ? neg((mit[id] ?? 0) - base) : 'n/d'}</span>
                  </div>
                ))}
                <div className="m grid grid-cols-[36px_1fr_90px_90px] items-center bg-[#07121c] p-3.5 text-xs text-fg-3">
                  <span />
                  <span className="font-sans text-sm text-fg">{t('As três juntas')}</span>
                  <span className="text-right">{all != null ? all.toFixed(2) : 'n/d'}</span>
                  <span className="text-right font-semibold text-ok">{all != null ? neg(all - base) : 'n/d'}</span>
                </div>
              </div>
            </div>
            <div className="max-w-[720px] text-[13px] leading-[1.6] text-fg-3 text-pretty">
              {t('Cada linha é recalculada com o raycast completo, inserindo a medida como volume oclusor na cena. A variação é a diferença para a exposição base de')} {base.toFixed(2)}.
            </div>
          </section>

          <section id="metodo" className="flex scroll-mt-4 flex-col gap-3.5">
            <h2 className="h2">{t('6. Método e parâmetros')}</h2>
            <div className="m border border-line-2 bg-ink-850 px-5 py-[18px] text-[13px] leading-loose text-[#c3dceb]">
              P = 0,95 · e<sup>−d/170</sup> · (0,6 + 0,4 · cos θ)
              <br />
              E = 1 − exp(−0,2 · Σ P² · w) &nbsp;&nbsp; w = 0,4 + 0,6 · e<sup>−s/55</sup>
              <br />
              <span className="text-muted">{t('d distância 3D em m · θ ângulo de incidência na fachada · s distância ao ponto B · w peso de permanência')}</span>
            </div>
            <div className="m grid border border-line-2 [grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr))]">
              {[
                ['Altura do alvo', '1,7 m'],
                ['Andar', '3,4 m'],
                ['Amostragem', '5 m por andar'],
                ['Grade espacial', `48 m · ${s?.stats.ms ?? 0} ms`],
              ].map(([k, v], i) => (
                <div key={k} className={`px-4 py-3.5 text-xs leading-[1.9] text-fg-3 ${i < 3 ? 'border-r border-line' : ''}`}>
                  <span className="lbl">{t(k as string)}</span>
                  <br />
                  {t(v as string)}
                </div>
              ))}
            </div>
            <div className="max-w-[760px] text-[13px] leading-[1.6] text-fg-3 text-pretty">{t('O modelo estima visibilidade, não resultado de disparo. Alturas de edificações vêm de dados abertos e podem divergir do real: o laudo informa a incerteza de 1 andar por edificação.')}</div>
          </section>

          <section id="custodia" className="flex scroll-mt-4 flex-col gap-3.5">
            <h2 className="h2">{t('7. Cadeia de custódia')}</h2>
            <div className="overflow-x-auto border border-line-2 bg-ink-850">
              <div className="min-w-[640px]">
                <div className="m grid grid-cols-[150px_150px_1fr_110px] border-b border-line-2 bg-[#08121c] px-3.5 py-2.5 text-[10.5px] tracking-[.1em] text-muted">
                  <Th>UTC</Th>
                  <Th>{t('ETAPA')}</Th>
                  <Th>SHA-256</Th>
                  <Th right>STATUS</Th>
                </div>
                {CHAIN.map(([when, step, h], i) => (
                  <div key={step} className={`m grid grid-cols-[150px_150px_1fr_110px] px-3.5 py-[11px] text-xs text-fg-3 ${i < CHAIN.length - 1 ? 'border-b border-[#0c1b28]' : ''}`}>
                    <span>{t(when)}</span>
                    <span className="text-fg">{t(step)}</span>
                    <span>{h}</span>
                    <span className="text-right text-ok">{t('ÍNTEGRO')}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-end gap-7">
              <div className="m flex h-14 w-[260px] items-end border-b border-cyan pb-1.5">
                <span className="text-[11px] text-muted">{t('ASSINATURA DIGITAL · ICP-BRASIL [A INTEGRAR]')}</span>
              </div>
              <div className="m text-[11.5px] leading-[1.7] text-muted">
                {t('Analista responsável: M.T.')}
                <br />
                {t('Motor v0.7.0 · reproduzível com a semente 7')}
              </div>
            </div>
          </section>
        </main>

        <aside aria-label={t('Propriedades')} className="sticky top-0 flex max-h-screen min-w-[260px] max-w-[320px] flex-[1_1_280px] flex-col gap-6 self-start overflow-y-auto border-l border-line bg-ink-900 px-4 py-5 max-md:static max-md:max-w-none max-md:self-stretch max-md:border-l-0 max-md:border-t">
          <div>
            <div className="lbl mb-3">{t('Propriedades do caso')}</div>
            <div className="m grid grid-cols-[96px_1fr] text-xs leading-loose text-fg">
              {(
                [
                  ['ID', 'CDN-2026-0417'],
                  ['Versão', 'v3 (final)'],
                  ['Finalidade', 'Proteção executiva'],
                  ['Contratante', '[CLIENTE]'],
                  ['Base legal', 'LGPD art. 7, IX'],
                  ['Retenção', '90 dias'],
                ] as [string, string][]
              ).map(([k, v]) => (
                <div key={k} className="contents">
                  <span className="text-muted">{t(k)}</span>
                  <span>{t(v)}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="lbl mb-3">{t('Fontes')}</div>
            <div className="m text-xs leading-[1.9] text-fg-3">
              OpenStreetMap · ODbL
              <br />
              {t('SRTM v3 · domínio público')}
              <br />
              Open-Meteo · CC BY 4.0
              <br />
              {t('Câmeras: só contagem por classe')}
            </div>
          </div>
          <div>
            <div className="lbl mb-3">{t('Anexos')}</div>
            <div className="m flex flex-col text-xs leading-loose text-fg-3">
              {['cena-3d.glb', 'visadas.geojson', 'amostras.csv', 'auditoria.jsonl'].map((f) => (
                <span key={f}>{f}</span>
              ))}
            </div>
          </div>
          <div className="m mt-auto border border-line-2 p-3.5 text-xs leading-[1.6] text-fg-3">{t('Reprodutibilidade: reabra este caso com os mesmos hashes e o motor v0.7.0 para obter exatamente os mesmos números.')}</div>
        </aside>
      </div>
    </div>
  )
}

export default Laudo
