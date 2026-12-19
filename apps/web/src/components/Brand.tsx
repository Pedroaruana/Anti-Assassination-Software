import { A } from './Fx'
import { Eye } from './Eye'

export const Brand = ({ size = 34, text = 22, className = '' }: { size?: number; text?: number; className?: string }) => (
  <A to="/" className={`flex items-center gap-3 text-fg ${className}`}>
    <Eye size={size} label="Logotipo Cordon: olho robótico" />
    <span className="font-display tracking-[.26em]" style={{ fontSize: text, fontWeight: 700 }}>
      CORDON
    </span>
  </A>
)
