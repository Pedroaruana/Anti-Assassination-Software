import { lazy, Suspense, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { FxProvider, Intro } from './components/Fx'
import { SkipLink } from './components/ui'
import { HTML_LANG, useLang, useT } from './lib/i18n'
import { titleOf } from './lib/routes'

const Landing = lazy(() => import('./pages/Landing'))
const Engenharia = lazy(() => import('./pages/Engenharia'))
const Legal = lazy(() => import('./pages/Legal'))
const Config = lazy(() => import('./pages/Config'))
const Acesso = lazy(() => import('./pages/Acesso'))
const Cadastro = lazy(() => import('./pages/Cadastro'))
const Casos = lazy(() => import('./pages/Casos'))
const Local = lazy(() => import('./pages/Local'))
const Scan = lazy(() => import('./pages/Scan'))
const Fontes = lazy(() => import('./pages/Fontes'))
const Auditoria = lazy(() => import('./pages/Auditoria'))
const Laudo = lazy(() => import('./pages/Laudo'))
const Conta = lazy(() => import('./pages/Conta'))
const NotFound = lazy(() => import('./pages/NotFound'))

const Fallback = () => <div className="min-h-screen bg-ink-950" aria-busy="true" />

/** Atualiza título e idioma do documento a cada troca de tela. */
const DocumentEffects = () => {
  const loc = useLocation()
  const lang = useLang()
  const t = useT()
  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang]
  }, [lang])
  useEffect(() => {
    const name = titleOf(loc.pathname)
    document.title = loc.pathname === '/' ? t('Cordon · Software anti-assassinato: análise de exposição para proteção executiva') : `${t(name || 'Sinal perdido (404)')} · Cordon`
  }, [loc.pathname, t])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])
  return null
}

export const App = () => (
  <FxProvider>
    <DocumentEffects />
    <SkipLink />
    <Intro />
    <Suspense fallback={<Fallback />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/engenharia" element={<Engenharia />} />
        <Route path="/legal" element={<Legal />} />
        <Route path="/config" element={<Config />} />
        <Route path="/acesso" element={<Acesso />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/casos" element={<Casos />} />
        <Route path="/local" element={<Local />} />
        <Route path="/scan" element={<Scan />} />
        <Route path="/fontes" element={<Fontes />} />
        <Route path="/auditoria" element={<Auditoria />} />
        <Route path="/laudo" element={<Laudo />} />
        <Route path="/conta" element={<Conta />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </FxProvider>
)
