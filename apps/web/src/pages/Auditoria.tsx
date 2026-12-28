import { useEffect, useState } from 'react'
import { AppHeader } from '../components/AppHeader'
import { Btn } from '../components/ui'
import { buildChain, type Block } from '../lib/chain'
import { useT } from '../lib/i18n'

const Auditoria = () => {
  const t = useT()
  const [tampered, setTampered] = useState(false)
  const [chain, setChain] = useState<Block[]>([])

  useEffect(() => {
    let alive = true
    void buildChain(tampered).then((c) => alive && setChain(c))
    return () => {
      alive = false
    }
  }, [tampered])

  let broken = -1
  const blocks = chain.map((c, i) => {
    const ok = c.hash === c.stored && broken < 0
    if (!ok && broken < 0) broken = i
    return { c, i, bad: broken >= 0 && i >= broken, first: i === broken }
  })
  const last = chain[chain.length - 1]
  const stColor = broken >= 0 ? '#FF4D7A' : '#5CE0A4'
  const stTxt = broken >= 0 ? `CADEIA ROMPIDA NO REGISTRO ${broken + 1}` : 'CADEIA ÍNTEGRA · 7 REGISTROS'
  const stDesc = broken >= 0 ? `O registro ${broken + 1} foi alterado depois de gravado. Os ${chain.length - broken - 1} registros seguintes deixam de bater com seus hashes.` : `Todos os hashes recalculados conferem com os gravados. Último hash: ${last ? last.hash.slice(0, 16) : ''}…`

  return (
    <div className="min-h-screen bg-ink-950">
      <AppHeader current="auditoria" crumb="Custódia" right={<span role="status" style={{ color: stColor }}>{t(stTxt)}</span>} />
      <main id="conteudo" tabIndex={-1} className="mx-auto flex max-w-[1360px] flex-wrap items-start gap-9 px-7 pb-14 pt-[30px]">
        <section aria-label={t('Cadeia de blocos')} className="min-w-0 flex-[1_1_640px]">
          <div className="mb-3.5 flex flex-col gap-2">
            <div className="lbl">{t('Cadeia de custódia')}</div>
            <h1 className="m-0 font-display text-[clamp(28px,3.1vw,44px)] font-extrabold uppercase leading-none text-balance">{t('Cada etapa assina a anterior.')}</h1>
            <p className="m-0 max-w-[760px] text-[14.5px] leading-[1.55] text-fg-3 text-pretty">{t('O hash de cada registro inclui o hash do registro anterior. Mudar um byte no passado invalida tudo que veio depois. O cálculo abaixo é SHA-256 de verdade, feito agora no seu navegador.')}</p>
          </div>
          <div className="mb-4 flex flex-wrap gap-3">
            <Btn small arrow="!" onClick={() => setTampered(true)}>
              {t('Adulterar registro 3')}
            </Btn>
            <Btn small variant="p" arrow="↺" onClick={() => setTampered(false)}>
              {t('Restaurar')}
            </Btn>
          </div>
          <ol className="m-0 grid list-none gap-2.5 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
            {blocks.map(({ c, i, bad, first }) => {
              const col = bad ? '#FF4D7A' : '#4FD8FF'
              return (
                <li key={c.rec.etapa} className="flex flex-col gap-[5px] border bg-ink-850 px-3.5 py-[11px]" style={{ borderColor: col }}>
                  <div className="flex items-baseline justify-between gap-2.5">
                    <span className="font-display text-[19px] font-bold uppercase tracking-[.07em]">
                      <span className="m mr-2 text-xs tracking-[.04em]" style={{ color: col }}>
                        {i + 1}
                      </span>
                      {t(c.rec.etapa)}
                    </span>
                    <span className="m whitespace-nowrap text-[10.5px] text-muted">{t(c.rec.tempo)}</span>
                  </div>
                  <div className="m break-words text-[11px] leading-[1.55] text-[#c3dceb]">{c.dados}</div>
                  <div className="m break-all text-[10.5px] leading-[1.7] text-dim">
                    {t('ANT')} {c.prev.slice(0, 20)}…
                    <br />
                    HASH{' '}
                    <span style={{ color: col }}>
                      {c.hash.slice(0, 20)}…{c.hash.slice(-6)}
                    </span>
                  </div>
                  <div className="m text-[10.5px] tracking-[.1em]" style={{ color: col }}>
                    {t(bad ? (first ? 'RUPTURA: DADOS DIFEREM DO HASH GRAVADO' : `INVÁLIDO: DEPENDE DO REGISTRO ${broken + 1}`) : 'ÍNTEGRO')}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        <aside aria-label={t('Como funciona')} className="sticky top-5 flex min-w-[300px] flex-[0_1_380px] flex-col gap-5 max-md:static max-md:min-w-0 max-md:flex-[1_1_100%]">
          <div>
            <div className="lbl mb-2.5">{t('Algoritmo')}</div>
            <pre className="m m-0 overflow-x-auto border border-line-2 bg-ink-850 px-4 py-3 text-xs leading-[1.7] text-[#c3dceb]">{`hash[i] = SHA256(
  hash[i-1] ||
  time[i]   ||
  step[i]   ||
  data[i]
)

verify():
  for each i in 1..n:
    if SHA256(...) != hash[i]
      return break at i`}</pre>
          </div>
          <div>
            <div className="lbl mb-2.5">{t('O que entra em cada registro')}</div>
            <div className="text-[14.5px] leading-[1.7] text-fg-3">{t('A autorização com base legal, cada fonte de dados com sua versão e licença, a geometria reconstruída, os parâmetros do raycast, o resultado e o laudo. O perito reabre o caso com o motor na mesma versão e obtém os mesmos números.')}</div>
          </div>
          <div className="border border-line-2 px-[18px] py-4">
            <div className="lbl mb-2">{t('Estado da cadeia')}</div>
            <div className="font-display text-[clamp(28px,3.1vw,44px)] font-extrabold uppercase leading-none" style={{ color: stColor }}>
              {t(broken >= 0 ? 'Rompida' : 'Íntegra')}
            </div>
            <div className="m mt-2 text-xs leading-[1.7] text-muted">{t(stDesc)}</div>
          </div>
        </aside>
      </main>
    </div>
  )
}

export default Auditoria
