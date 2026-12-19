import type { InputHTMLAttributes, ReactNode } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  error?: string
  hint?: ReactNode
}

/** Campo de formulário com rótulo, dica e mensagem de erro ligados por aria. */
export const Field = ({ id, label, error, hint, className = '', ...rest }: Props) => (
  <div className="flex flex-col gap-1.5">
    <label className="lbl" htmlFor={id}>
      {label}
    </label>
    <input id={id} className={`field ${className}`} aria-invalid={error ? 'true' : 'false'} aria-describedby={`${id}-h ${id}-e`} {...rest} />
    {hint ? (
      <div id={`${id}-h`} className="m text-[11px] text-dim">
        {hint}
      </div>
    ) : (
      <span id={`${id}-h`} />
    )}
    <div id={`${id}-e`} className="m min-h-0 text-[11.5px] text-rose-2">
      {error}
    </div>
  </div>
)
