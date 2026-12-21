import { useState } from 'react'
import { useT } from '../lib/i18n'
import { Btn, BtnLink } from './ui'
import { A } from './Fx'

const KEY = 'cordon.cookies'

/** Aviso de cookies: só essenciais por padrão, a escolha fica neste navegador. */
export const CookieNotice = () => {
  const t = useT()
  const [open, setOpen] = useState(() => {
    try {
      return window.localStorage.getItem(KEY) !== 'essenciais'
    } catch {
      return true
    }
  })
  if (!open) return null
  const accept = () => {
    try {
      window.localStorage.setItem(KEY, 'essenciais')
    } catch {
      /* sem storage */
    }
    setOpen(false)
  }
  return (
    <div role="dialog" aria-label={t('Aviso de cookies')} className="fixed bottom-5 left-5 z-50 flex w-[min(420px,calc(100%-40px))] flex-col gap-3 border border-line-2 bg-ink-900/95 px-[18px] py-4">
      <div className="text-[13.5px] leading-[1.55] text-[#b5cfdf]">
        {t('Usamos só cookies essenciais, para sessão e segurança. Medição de uso só com o seu consentimento.')} <A to="/legal">{t('Detalhes')}</A>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Btn variant="p" small onClick={accept}>
          {t('Aceitar essenciais')}
        </Btn>
        <BtnLink to="/config" small>
          {t('Personalizar')}
        </BtnLink>
      </div>
    </div>
  )
}
