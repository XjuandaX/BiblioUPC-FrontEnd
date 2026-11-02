import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/utils/misc'

const control =
  'w-full rounded-xl border bg-tint/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 transition-colors ' +
  'focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:opacity-60'

export const inputClass = (error?: boolean) => cn(control, error ? 'border-red-400' : 'border-line-strong')

interface FieldProps {
  label: string
  error?: string
  hint?: string
  required?: boolean
  className?: string
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}

/** Etiqueta + control + ayuda/error accesibles. El control se recibe como render prop para enlazar `id`. */
export function FormField({ label, error, hint, required, className, children }: FieldProps) {
  const id = useId()
  const descId = error || hint ? `${id}-d` : undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        {label} {required && <span className="text-red-600" aria-hidden="true">*</span>}
      </label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': descId })}
      {error ? (
        <p id={descId} role="alert" className="mt-1.5 text-xs font-medium text-red-600">{error}</p>
      ) : hint ? (
        <p id={descId} className="mt-1.5 text-xs text-ink-soft">{hint}</p>
      ) : null}
    </div>
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  ({ invalid, className, ...p }, ref) => <input ref={ref} {...p} className={cn(inputClass(invalid), className)} />,
)
Input.displayName = 'Input'

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  ({ invalid, className, children, ...p }, ref) => (
    <select ref={ref} {...p} className={cn(inputClass(invalid), 'appearance-none bg-[url("data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 fill=%27none%27 stroke=%27%2364748b%27 stroke-width=%272%27><path d=%27m4 6 4 4 4-4%27/></svg>")] bg-[length:16px] bg-[right_0.9rem_center] bg-no-repeat pr-9', className)}>
      {children}
    </select>
  ),
)
Select.displayName = 'Select'

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  ({ invalid, className, ...p }, ref) => <textarea ref={ref} rows={4} {...p} className={cn(inputClass(invalid), 'resize-y', className)} />,
)
Textarea.displayName = 'Textarea'
