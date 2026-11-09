import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/utils/misc'
import { Icon } from './Icon'

type Variant = 'primary' | 'soft' | 'outline' | 'ghost' | 'danger' | 'dangerSoft' | 'accent' | 'orange'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-900 shadow-sm hover:shadow-md ring-1 ring-brand-700/20 hover:ring-brand-500/40',
  soft: 'bg-brand-50 text-brand-800 border border-brand-200/60 hover:bg-brand-100 hover:border-brand-300 shadow-xs hover:shadow-sm active:bg-brand-200/70',
  outline: 'border-2 border-brand-600 text-brand-700 hover:bg-brand-50 hover:border-brand-700 hover:shadow-sm bg-white',
  ghost: 'text-ink-soft hover:bg-tint hover:text-ink active:bg-tint/80',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm hover:shadow-md active:bg-red-800',
  dangerSoft: 'bg-red-50 text-red-700 border border-red-200/60 hover:bg-red-100 active:bg-red-200/60',
  accent: 'bg-lime text-brand-950 font-bold hover:brightness-105 shadow-sm hover:shadow-md active:brightness-95',
  orange: 'bg-orange text-white hover:bg-orange/90 shadow-sm hover:shadow-md active:bg-red-800',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3.5 text-xs gap-1.5',
  md: 'h-10 px-4.5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2.5',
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

/** Botón único de la aplicación con micro-interacciones institucionales de escala, sombra y transición suave. */
export function Button(props: Props) {
  const { variant = 'primary', size = 'md', icon, iconRight, loading, full, className, children } = props
  const classes = cn(
    'inline-flex items-center justify-center rounded-xl font-semibold whitespace-nowrap cursor-pointer select-none',
    'transition-all duration-200 ease-out',
    'hover:scale-[1.03] active:scale-[0.97]',
    'disabled:opacity-50 disabled:pointer-events-none disabled:hover:scale-100 disabled:hover:shadow-none',
    variants[variant],
    sizes[size],
    full && 'w-full',
    className,
  )
  const content = (
    <>
      {loading ? (
        <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon && <Icon name={icon} size={size === 'sm' ? 14 : 18} />
      )}
      {children}
      {iconRight && !loading && <Icon name={iconRight} size={size === 'sm' ? 14 : 18} />}
    </>
  )

  if ('to' in props && props.to) {
    return (
      <Link to={props.to} state={props.state} className={classes}>
        {content}
      </Link>
    )
  }
  if ('href' in props && props.href) {
    return (
      <a href={props.href} className={classes} rel="noopener noreferrer">
        {content}
      </a>
    )
  }
  const {
    variant: _v,
    size: _s,
    icon: _i,
    iconRight: _ir,
    loading: _l,
    full: _f,
    className: _c,
    children: _ch,
    to: _t,
    href: _h,
    ...rest
  } = props as Common & ButtonHTMLAttributes<HTMLButtonElement> & { to?: string; href?: string }
  return (
    <button type="button" {...rest} disabled={rest.disabled || loading} className={classes}>
      {content}
    </button>
  )
}
