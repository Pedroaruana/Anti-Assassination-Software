import { SiteHeader } from '../components/SiteHeader'
import { useEngine } from '../engine/useEngine'
import { useT } from '../lib/i18n'

const FLOW = [
  { n: '01', t: 'Fontes abertas', d: 'Overpass, SRTM, Open-Meteo e feeds de tráfego, cada um com licença e versão.', s: 'ODbL · CC BY · público' },
  { n: '02', t: 'Ingestão', d: 'Worker normaliza polígonos, alturas e vias, e grava no PostGIS com hash.', s: 'Cloudflare Workers + fila' },
  { n: '03', t: 'Geometria', d: 'Extrusão por andar, triangulação de telhados e grade espacial de oclusores.', s: '572 prédios · 7.686 arestas' },
  { n: '04', t: 'Raycast', d: 'Raio da porta a cada fachada e cobertura. Pontuação por distância, ângulo e permanência.', s: 'determinístico · semente fixa' },
  { n: '05', t: 'Laudo', d: 'PDF assinado, trilha de custódia e anexos reproduzíveis por qualquer perito.', s: 'SHA-256 · ICP-Brasil' },
]

const ADR = [
  { n: 'ADR-001', t: 'Sem balística, por projeto', d: 'O produto calcula visibilidade e mitigação. Nenhum parâmetro de arma, vento ou queda de projétil existe no código. Reduz o risco de mau uso e deixa o escopo defensável.' },
  { n: 'ADR-002', t: 'Cálculo reproduzível', d: 'O raycast é determinístico, com semente e versão do motor no laudo. O perito reabre o caso e confere o número, o que importa mais que a precisão absoluta do modelo.' },
  { n: 'ADR-003', t: 'Câmeras só como contagem', d: 'Detecção por classe acontece no cliente e só a contagem sai do navegador. Sem reconhecimento facial e sem retenção de imagem, o que simplifica a base legal da LGPD.' },
]

const Engenharia = () => {
  const t = useT()
  const { canvasRef, snap } = useEngine({ preScanned: true, auto: true, drag: true, yaw: 1.2, pitch: 0.5, dist: 760, dpr: 1.25, labels: false })
  return (
    <div className="bg-ink-950">
      <SiteHeader current="/engenharia" cta="Abrir console" ctaTo="/scan" />
      <main id="conteudo" tabIndex={-1}>
        <section className="mx-auto grid max-w-[1360px] items-center gap-12 px-[18px] pt-14 sm:px-10 [grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr))]">
          <div className="flex flex-col gap-5">
            <div className="lbl">{t('Engenharia')}</div>
            <h1 className="m-0 font-display text-[clamp(36px,5vw,72px)] font-extrabold uppercase leading-none text-balance">{t('O modelo é código aberto. A conta é auditável.')}</h1>
            <p className="m-0 max-w-[560px] text-[17px] leading-[1.6] text-fg-2 text-pretty">{t('Um motor de visada sem dependência de renderização roda no navegador para a demo e no servidor para o laudo. Mesma entrada, mesmo hash, mesmo número.')}</p>
          </div>
          <div className="relative aspect-[16/10] border border-line-2 bg-ink-950">
            <canvas ref={canvasRef} aria-label={t('Cena 3D ao vivo do motor')} className="absolute inset-0 block size-full" />
            <div className="m pointer-events-none absolute bottom-2.5 left-3 text-[11px] tracking-[.06em] text-muted">
              {snap?.fps ?? 0} FPS · {(snap?.stats.samples ?? 0).toLocaleString('pt-BR')} {t('AMOSTRAS ·').replace(/ ·$/, '')} · {snap?.stats.ms ?? 0} {t('MS NO RAYCAST')}
            </div>
          </div>
        </section>

        <section id="arq" className="mx-auto mt-24 max-w-[1360px] px-[18px] sm:px-10">
          <div className="lbl mb-3.5">{t('Fluxo de dados')}</div>
          <ol className="m-0 grid list-none border border-line-2 bg-ink-900 p-0 [grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr))]">
            {FLOW.map((f) => (
              <li key={f.n} className="flex flex-col gap-2.5 border-r border-line px-[18px] py-5">
                <div className="m text-[11px] tracking-[.14em] text-cyan">{f.n}</div>
                <div className="font-display text-2xl font-bold uppercase leading-none tracking-[.04em]">{t(f.t)}</div>
                <div className="text-[13.5px] leading-[1.55] text-fg-3">{t(f.d)}</div>
                <div className="m mt-auto text-[11px] text-dim">{t(f.s)}</div>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto mt-24 max-w-[1360px] px-[18px] sm:px-10">
          <div className="lbl mb-2.5">{t('Decisões de arquitetura')}</div>
          <div className="grid border border-line-2 [grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr))]">
            {ADR.map((a) => (
              <div key={a.n} className="flex flex-col gap-2.5 border-r border-line p-[22px]">
                <div className="m text-[11px] tracking-[.14em] text-cyan">{a.n}</div>
                <h2 className="m-0 font-display text-[26px] font-bold uppercase leading-[1.05] tracking-[.03em]">{t(a.t)}</h2>
                <div className="text-[14.5px] leading-[1.6] text-fg-3">{t(a.d)}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-24 max-w-[1360px] px-[18px] pb-20 sm:px-10">
          <div className="max-w-[760px]">
            <div className="lbl mb-2.5">{t('Princípios de segurança')}</div>
            <div className="flex flex-col gap-3.5 text-[15px] leading-[1.7] text-fg-2">
              <p className="m-0 text-pretty">{t('O sistema não calcula balística: só visibilidade e permanência. A trava de uso é parte do produto, não um aviso: sem finalidade, base legal e autorização gravadas, o scan não inicia.')}</p>
              <p className="m-0 text-pretty">{t('Dados de câmeras são reduzidos a contagem por classe no navegador do analista, sem armazenar imagem. Segredos ficam no Cloudflare, nunca no repositório, e as dependências passam por varredura a cada pull request.')}</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default Engenharia
