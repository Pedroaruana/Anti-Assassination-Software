import { useId } from 'react'

const pol = (r: number, a: number): [number, number] => [60 + r * Math.cos(a), 60 + r * Math.sin(a)]
const f = (n: number) => n.toFixed(2)

const blades = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2
  const p = [pol(14, a - 0.3), pol(34, a - 0.05), pol(34, a + 0.38), pol(14, a + 0.2)]
  return 'M' + p.map((q) => `${f(q[0])} ${f(q[1])}`).join(' L') + ' Z'
})

const ticks = Array.from({ length: 72 }, (_, i) => {
  const a = (i / 72) * Math.PI * 2
  const p = pol(44, a)
  const q = pol(i % 6 === 0 ? 49 : 46.5, a)
  return `M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`
}).join('')

const arc = (a0: number, a1: number, r: number) => {
  const p = pol(r, a0)
  const q = pol(r, a1)
  return `M${f(p[0])} ${f(p[1])}A${r} ${r} 0 0 1 ${f(q[0])} ${f(q[1])}`
}
const arcs = arc(0.2, 1.5, 53) + arc(2.4, 3.0, 53) + arc(3.6, 5.0, 53)

/** Logotipo: olho robótico com íris de lâminas. */
export const Eye = ({ size = 40, label = 'Logotipo Cordon: olho robótico' }: { size?: number; label?: string }) => {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={label} className="block overflow-visible">
      <defs>
        <radialGradient id={`${id}i`} cx="50%" cy="50%" r="50%">
          <stop offset=".3" stopColor="#0A3A58" />
          <stop offset=".8" stopColor="#1B8FC0" />
          <stop offset="1" stopColor="#6EE6FF" />
        </radialGradient>
        <radialGradient id={`${id}p`} cx="42%" cy="38%" r="70%">
          <stop offset="0" stopColor="#0E3550" />
          <stop offset=".55" stopColor="#030A12" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
      </defs>
      <g className="eye-ring2">
        <path d={arcs} fill="none" stroke="#4FD8FF" strokeWidth="1.6" strokeLinecap="round" opacity=".9" />
      </g>
      <g className="eye-ring">
        <path d={ticks} fill="none" stroke="#4FD8FF" strokeWidth="1" opacity=".6" />
      </g>
      <circle cx="60" cy="60" r="40" fill="#030A12" stroke="#1F5F82" strokeWidth="1.2" />
      <g className="eye-iris">
        <circle cx="60" cy="60" r="35" fill={`url(#${id}i)`} opacity=".55" />
        {blades.map((d, i) => (
          <path key={i} d={d} fill="#0B2C44" stroke="#5FE0FF" strokeWidth=".9" strokeLinejoin="round" opacity=".95" />
        ))}
      </g>
      <circle className="eye-pupil" cx="60" cy="60" r="13" fill={`url(#${id}p)`} stroke="#8FEAFF" strokeWidth="1.4" />
      <circle cx="55" cy="55" r="2.6" fill="#CFF7FF" opacity=".95" />
      <path d="M6 60h12M102 60h12M60 6v12M60 102v12" stroke="#4FD8FF" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}
