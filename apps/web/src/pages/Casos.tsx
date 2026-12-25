import { useEffect, useMemo, useRef, useState } from 'react'
import { A, useGo } from '../components/Fx'
import { Brand } from '../components/Brand'
import { Btn, BtnLink, GearLink } from '../components/ui'
import { CASES, caseColor, caseStatus } from '../data/cases'
import { Cordon, type CordonEngine, type LayerKey } from '../engine/renderer'
import { useT } from '../lib/i18n'

const OFF: LayerKey[] = ['rays', 'heat', 'route', 'rings', 'cams']
const rgb = (c: number[]) => `rgb(${c.join(',')})`

const Casos = () => {
  const t = useT()
  const go = useGo()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [engine, setEngine] = useState<CordonEngine | null>(null)
  const [sel, setSel] = useState(0)
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [agreed, setAgreed] = useState(false)

  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    const e = Cordon.create(el, { pitch: 1.0, yaw: 0.6, dist: 1050, dpr: 1.25, auto: true, shiftX: 0.02, shiftY: 0.08 })
    OFF.forEach((l) => e.setLayer(l, false))
    setEngine(e)
    return () => e.destroy()
  }, [])

  useEffect(() => {
    engine?.setPins(CASES.map((c) => ({ x: c.x, z: c.z, id: c.num, tag: c.p ? c.p.toFixed(2) : 'n/d', color: caseColor(c) })), sel)
  }, [engine, sel])

  const rows = useMemo(() => {
    const k = q.trim().toLowerCase()
    return CASES.map((c, i) => ({ c, i })).filter(({ c }) => !k || [c.num, c.loc, c.hash, c.date].join(' ').toLowerCase().includes(k))
  }, [q])

  return (
    <div className="flex min-h-screen flex-col bg-ink-950 md:h-screen md:overflow-hidden">
      <header className="flex min-h-[54px] flex-wrap items-center justify-between gap-4 border-b border-line bg-ink-880 px-4 max-md:py-2">
        <Brand size={30} text={20} />
        <label className="flex h-[38px] max-w-[520px] flex-[1_1_320px] items-center gap-2.5 border border-line-2 bg-ink-950 px-3">
          <span className="m text-xs text-cyan" aria-hidden="true">
            &gt;
          </span>
          <span className="sr">{t('Buscar caso, hash ou endereço')}</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('caso, hash ou endereço')} className="m min-w-0 flex-1 border-0 bg-transparent text-[13px] text-fg outline-offset-[6px]" />
        </label>
        <div className="m flex items-center gap-4 text-xs text-muted">
          <span>{t('2FA ATIVO')}</span>
          <GearLink />
          <A to="/conta" className="border border-line-2 px-3 py-2 text-fg-hi">
            {t('ANALISTA · M.T.')}
          </A>
        </div>
      </header>

      <main id="conteudo" tabIndex={-1} className="flex min-h-0 flex-1 items-stretch max-md:flex-col">
        <section aria-label={t('Mapa tático')} className="relative min-h-0 min-w-0 flex-[1_1_560px] border-r border-line bg-ink-950 max-md:h-[62vh] max-md:min-h-[340px] max-md:flex-none max-md:border-r-0">
          <canvas ref={canvasRef} aria-label={t('Mapa tático da cidade modelo com os casos marcados')} className="absolute inset-0 block size-full" />
          <div className="pointer-events-none absolute left-5 top-[18px]">
            <div className="lbl">{t('Mesa de casos')}</div>
            <h1 className="m-0 font-display text-[clamp(28px,3.1vw,44px)] font-semibold uppercase leading-none tracking-[.04em]">{t('Seis casos, uma cidade.')}</h1>
          </div>
          <div className="m pointer-events-none absolute bottom-[18px] left-5 text-[11px] leading-[1.8] tracking-[.06em] text-muted">
            {t('MAPA TÁTICO · CIDADE MODELO · RAIO 345 M')}
            <br />
            {t('PINO VERMELHO: EXPOSIÇÃO ALTA · ÂMBAR: MÉDIA · CIANO: BAIXA · CINZA: SEM SCAN')}
          </div>
        </section>

        <section aria-label={t('Fila de aquisição')} className="flex min-h-0 min-w-[340px] flex-[0_1_580px] flex-col overflow-y-auto bg-ink-900 max-md:min-w-0 max-md:flex-none">
          <div className="flex items-baseline justify-between gap-3 px-[22px] pb-2.5 pt-[18px]">
            <span className="lbl">
              {t('Fila de aquisição')} · {t(`${rows.length} DE ${CASES.length}`)}
            </span>
            <Btn small arrow="+" onClick={() => setShowForm(true)}>
              {t('Novo caso')}
            </Btn>
          </div>

          {rows.map(({ c, i }) => {
            const open = sel === i
            return (
              <div key={c.num} className="border-t border-line">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => {
                    setSel(i)
                    setShowForm(false)
                    engine?.setCam({ tx: c.x, tz: c.z, dist: 760 })
                  }}
                  className={`grid w-full grid-cols-[84px_1fr] gap-4 px-[22px] py-4 ${open ? 'bg-ink-800' : ''}`}
                >
                  <span className="font-display text-[clamp(28px,3.2vw,46px)] font-semibold leading-none tracking-[.02em]" style={{ color: rgb(caseColor(c)) }}>
                    {c.num}
                  </span>
                  <span className="flex min-w-0 flex-col gap-2.5">
                    <span className="flex justify-between gap-3">
                      <span className="text-[15px] text-fg">{t(c.loc)}</span>
                      <span className="m whitespace-nowrap text-xs text-muted">{t(c.date)}</span>
                    </span>
                    <span className="grid grid-cols-5 gap-[3px]" aria-hidden="true">
                      {[0, 1, 2, 3, 4].map((k) => (
                        <span key={k} className="block h-[5px]" style={{ background: k < c.st ? '#4FD8FF' : k === c.st && c.st < 5 && c.pr ? '#1F6C8C' : '#12283A' }} />
                      ))}
                    </span>
                    <span className="m flex justify-between text-[11px] tracking-[.06em] text-dim">
                      <span>{t('AUT · AQS · REC · VIS · LAU')}</span>
                      <span style={{ color: c.st === 5 ? '#5CE0A4' : c.st === 0 ? '#FFB547' : '#8FE2FF' }}>{t(caseStatus(c))}</span>
                    </span>
                  </span>
                </button>
                {open && (
                  <div className="flex flex-col gap-3 pb-5 pl-[122px] pr-[22px] pt-1 max-md:pl-[22px]">
                    <div className="m text-xs leading-[1.85] text-fg-3">
                      {c.log[0] && t(c.log[0])}
                      <br />
                      {c.log[1] && t(c.log[1])}
                      <br />
                      {c.log[2] && t(c.log[2])} · {c.hash}
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <BtnLink to="/scan" variant="p" small>
                        {t('Abrir no console')}
                      </BtnLink>
                      <BtnLink to="/laudo" small>
                        {t('Laudo')}
                      </BtnLink>
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          {rows.length === 0 && (
            <div role="status" className="flex flex-col items-start gap-3 border-t border-line px-[22px] py-[34px]">
              <div className="font-display text-[26px] font-bold uppercase leading-none tracking-[.06em] text-fg-hi">{t('Nenhum caso encontrado')}</div>
              <div className="m break-all text-xs text-amber">{q}</div>
              <div className="max-w-[420px] text-sm leading-[1.55] text-fg-3">{t('A busca não bate com número, endereço ou hash de nenhum caso da fila.')}</div>
              <Btn small arrow="×" onClick={() => setQ('')}>
                {t('Limpar busca')}
              </Btn>
            </div>
          )}

          {showForm && (
            <div className="flex flex-col gap-3.5 border-t border-cyan bg-[#06101a] px-[22px] pb-6 pt-5">
              <div className="flex items-baseline justify-between">
                <h2 className="m-0 font-display text-[26px] font-semibold uppercase leading-none tracking-[.08em]">{t('Novo caso')}</h2>
                <button type="button" onClick={() => setShowForm(false)} className="m min-h-9 px-1.5 text-xs text-muted">
                  {t('FECHAR')}
                </button>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="lbl" htmlFor="loc">
                  {t('Endereço ou coordenadas')}
                </label>
                <div className="flex gap-2">
                  <input id="loc" className="field" defaultValue="Av. Paulista, São Paulo" />
                  <BtnLink to="/local" arrow="⌖" className="flex-none">
                    {t('Mapa')}
                  </BtnLink>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="lbl" htmlFor="dt">
                    {t('Data do evento')}
                  </label>
                  <input id="dt" className="field" defaultValue="18 DEZ 2026" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="lbl" htmlFor="rd">
                    {t('Raio')}
                  </label>
                  <select id="rd" className="field">
                    <option>300 m</option>
                    <option>500 m</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="lbl" htmlFor="fn">
                    {t('Finalidade')}
                  </label>
                  <select id="fn" className="field">
                    <option>{t('Proteção executiva')}</option>
                    <option>{t('Avanço de evento')}</option>
                    <option>{t('Treinamento')}</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="lbl" htmlFor="bl">
                    {t('Base legal (LGPD)')}
                  </label>
                  <select id="bl" className="field">
                    <option>{t('Art. 7, IX · legítimo interesse')}</option>
                    <option>{t('Art. 7, I · consentimento')}</option>
                  </select>
                </div>
              </div>
              <label className="flex min-h-11 items-start gap-3 text-[13px] leading-normal text-fg-3">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-5" />
                <span>
                  {t('Declaro uso defensivo, autorizado pelo protegido ou pelo contratante, e aceito os')} <A to="/legal">{t('Termos de uso')}</A>.
                </span>
              </label>
              <Btn variant="p" disabled={!agreed} onClick={() => agreed && go('/scan')}>
                {t('Iniciar aquisição')}
              </Btn>
              <div className="m text-[11px] leading-[1.7] text-muted">{t('O pedido e o aceite são gravados na cadeia de custódia com SHA-256 antes de qualquer aquisição de dados.')}</div>
            </div>
          )}

          <div className="m mt-auto border-t border-line px-[22px] py-3">
            <span className="text-[11px] tracking-[.06em] text-dim">{t('0 TITULARES NOS MODELOS · RETENÇÃO 90 DIAS · AUDITORIA: 11 DEZ 21:42 SCAN 03 GRAVADO')}</span>
          </div>
        </section>
      </main>
    </div>
  )
}

export default Casos
