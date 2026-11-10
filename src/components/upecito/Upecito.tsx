import { useId } from 'react'
import { cn } from '@/utils/misc'

export type UpecitoExpression = 'feliz' | 'guino' | 'sorpresa' | 'pensando'
export type UpecitoPose = 'abajo' | 'saludo' | 'senala'

/** Paleta del estilo «plano institucional» (la misma de @theme en index.css). */
const C = {
  front: '#42a542',
  top: '#8cce6b',
  side: '#107b42',
  yellow: '#f2c230',
  white: '#ffffff',
  ink: '#131b2e',
  mouth: '#0b5a30',
  tongue: '#d4212c',
  glove: '#a9cfbb',
}

const BROWS: Record<UpecitoExpression, [string, string]> = {
  feliz: ['M58 82 Q70 75 84 80', 'M100 80 Q114 75 126 82'],
  guino: ['M58 88 Q70 84 84 88', 'M100 80 Q114 74 126 81'],
  sorpresa: ['M58 74 Q70 66 84 72', 'M100 72 Q114 66 126 74'],
  pensando: ['M58 84 Q70 80 84 83', 'M100 74 Q114 64 128 70'],
}
const SMILE = 'M74 124 Q93 164 112 124 Q93 132 74 124Z'

function Eye({ cx, cy, expression, closed }: { cx: number; cy: number; expression: UpecitoExpression; closed?: boolean }) {
  if (closed) return <path d={`M${cx - 13} ${cy + 3} Q${cx} ${cy - 9} ${cx + 13} ${cy + 3}`} fill="none" stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
  const [dx, dy] = expression === 'pensando' ? [4, -5] : expression === 'sorpresa' ? [0, 0] : [0, 2]
  const r = expression === 'sorpresa' ? 6 : 8
  return (
    <>
      <ellipse cx={cx} cy={cy} rx={15} ry={expression === 'sorpresa' ? 19 : 17} fill={C.white} />
      <circle cx={cx + dx} cy={cy + dy} r={r} fill={C.ink} />
      <circle cx={cx + dx - 2.5} cy={cy + dy - 3} r={2.6} fill={C.white} />
    </>
  )
}

function Glove({ x, y }: { x: number; y: number }) {
  return (
    <>
      <ellipse cx={x - 7} cy={y - 4} rx={4.2} ry={3.4} fill={C.white} stroke={C.glove} strokeWidth={2} />
      <circle cx={x} cy={y} r={9.5} fill={C.white} stroke={C.glove} strokeWidth={2} />
    </>
  )
}

function Shoe({ cx, flip }: { cx: number; flip?: boolean }) {
  return (
    <g transform={`translate(${cx} 0) scale(${flip ? -1 : 1} 1)`}>
      <path d="M-16 194 Q-17 180 -4 179 L8 179 Q15 180 15 188 L15 194Z" fill={C.ink} />
      <path d="M-3 183 L4 183 M-1 187 L6 187" stroke={C.white} strokeWidth={1.8} strokeLinecap="round" />
      <rect x={-18} y={192} width={34} height={5.5} rx={2.75} fill={C.white} stroke={C.ink} strokeWidth={1.6} />
    </g>
  )
}

const arm = (d: string) => <path d={d} fill="none" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />

/**
 * Upecito, la mascota de la UPC, en el estilo «plano institucional».
 * Decorativo por defecto; con `label` se anuncia como imagen.
 */
export function Upecito({ expression = 'feliz', pose = 'abajo', label, className }: { expression?: UpecitoExpression; pose?: UpecitoPose; label?: string; className?: string }) {
  const clip = useId()
  const [browL, browR] = BROWS[expression]
  return (
    <svg viewBox="-4 38 220 166" className={cn('block h-auto w-full overflow-visible', className)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <ellipse cx={93} cy={199} rx={58} ry={5} fill="#000" opacity={0.1} />

      {arm('M42 120 Q26 124 20 136')}
      <Glove x={19} y={142} />
      {pose === 'saludo' ? (
        <>{arm('M168 102 Q186 96 188 76')}<Glove x={189} y={68} /></>
      ) : pose === 'senala' ? (
        <>{arm('M168 106 Q182 106 192 98')}<rect x={196} y={88} width={14} height={6} rx={3} fill={C.white} stroke={C.glove} strokeWidth={2} /><Glove x={196} y={96} /></>
      ) : (
        <>{arm('M168 112 Q182 122 184 134')}<Glove x={185} y={140} /></>
      )}

      <path d="M80 164 L79 182 M106 164 L107 182" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
      <Shoe cx={74} />
      <Shoe cx={112} flip />

      {/* Cubo: caras, franja amarilla y bandas blancas del logo */}
      <polygon points="42,66 142,66 168,44 68,44" fill={C.top} />
      <polygon points="142,66 168,44 168,144 142,166" fill={C.side} />
      <rect x={42} y={66} width={100} height={100} fill={C.front} />
      <rect x={48} y={66} width={6} height={100} fill={C.white} />
      <rect x={89} y={66} width={7} height={100} fill={C.yellow} />
      <polygon points="81,58.3 121,58.3 131.5,49.5 91.5,49.5" fill={C.white} />
      <ellipse cx={96} cy={62.5} rx={5.5} ry={3.2} fill={C.yellow} />
      <polygon points="142,104 168,82 168,93 142,115" fill={C.white} />

      <Eye cx={72} cy={104} expression={expression} closed={expression === 'guino'} />
      <Eye cx={112} cy={104} expression={expression} />
      <path d={browL} fill="none" stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
      <path d={browR} fill="none" stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={56} cy={128} rx={7} ry={4.5} fill={C.yellow} opacity={0.9} />
      <ellipse cx={128} cy={128} rx={7} ry={4.5} fill={C.yellow} opacity={0.9} />

      {expression === 'sorpresa' ? (
        <>
          <clipPath id={clip}><ellipse cx={93} cy={139} rx={9} ry={12} /></clipPath>
          <ellipse cx={93} cy={139} rx={9} ry={12} fill={C.mouth} />
          <ellipse cx={93} cy={150} rx={7} ry={5} fill={C.tongue} clipPath={`url(#${clip})`} />
        </>
      ) : expression === 'pensando' ? (
        <path d="M82 139 Q95 132 107 137" fill="none" stroke={C.ink} strokeWidth={4.5} strokeLinecap="round" />
      ) : (
        <>
          <clipPath id={clip}><path d={SMILE} /></clipPath>
          <path d={SMILE} fill={C.mouth} />
          <g clipPath={`url(#${clip})`}>
            <path d="M70 120 Q93 132 116 120 L116 129 Q93 141 70 129Z" fill={C.white} />
            <ellipse cx={93} cy={152} rx={13} ry={8} fill={C.tongue} />
          </g>
        </>
      )}
    </svg>
  )
}
