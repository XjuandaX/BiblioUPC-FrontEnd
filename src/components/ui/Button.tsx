import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/utils/misc'
import { Icon } from './Icon'

type Variant = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger' | 'dangerSoft' | 'accent' | 'tablets'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 shadow-sm',
  soft: 'bg-tint text-brand-800 hover:bg-brand-100',
  outline: 'border border-brand-700 text-brand-700 hover:bg-brand-50 bg-white',
  ghost: 'text-ink-soft hover:bg-tint',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  dangerSoft: 'bg-red-50 text-red-700 hover:bg-red-100',
  accent: 'bg-brand-100 text-brand-900 hover:bg-brand-200',
  tablets: 'bg-tablets text-white hover:bg-tablets/90 shadow-sm',
}
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
}

interface Common {
  variant?: Variant
  size?: Size
  icon?: string
  iconRight?: string
  loading?: boolean
  full?: boolean
  className?: string
  children?: ReactNode
}

type Props = Common &
  (
    | ({ to?: undefined; href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
    | { to: string; href?: undefined; disabled?: boolean; state?: unknown }
    | { href: string; to?: undefined; disabled?: boolean }
  )

/** Botón único de la aplicación. Con `to` navega internamente; con `href` abre un enlace externo. */
export function Button(props: Props) {
  const { variant = 'primary', size = 'md', icon, iconRight, loading, full, className, children } = props
  const classes = cn(
    'inline-flex items-center justify-center rounded-md font-bold transition-colors whitespace-nowrap',
    'disabled:opacity-50 disabled:pointer-events-none',
    variants[variant],
    sizes[size],
    full && 'w-full',
    className,
  )
  const content = (
    <>
      {loading ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : icon && <Icon name={icon} size={size === 'sm' ? 14 : 18} />}
      {children}
      {iconRight && !loading && <Icon name={iconRight} size={size === 'sm' ? 14 : 18} />}
    </>
  )

  if ('to' in props && props.to) {
    return <Link to={props.to} state={props.state} className={classes}>{content}</Link>
  }
  if ('href' in props && props.href) {
    return (
      <a href={props.href} className={classes} rel="noopener noreferrer">
        {content}
      </a>
    )
  }
  const { variant: _v, size: _s, icon: _i, iconRight: _ir, loading: _l, full: _f, className: _c, children: _ch, to: _t, href: _h, ...rest } = props as Common & ButtonHTMLAttributes<HTMLButtonElement> & { to?: string; href?: string }
  return (
    <button type="button" {...rest} disabled={rest.disabled || loading} className={classes}>
      {content}
    </button>
  )
}
