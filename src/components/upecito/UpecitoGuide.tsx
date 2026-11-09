import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { useAuth } from '@/context/AuthContext'
import { defaultTour, upecitoTours } from '@/config/upecito'
import { Upecito } from './Upecito'

/** Páginas en las que ya se mostró el globo «¿Te explico esta página?», por persona (o «visitante»). */
const storageKey = (who: string) => `biblioupc.upecito.${who}`

const seenPages = (who: string): string[] => {
  try {
    return JSON.parse(localStorage.getItem(storageKey(who)) ?? '[]')
  } catch {
    return []
  }
}

const markSeen = (who: string, tourId: string) => {
  try {
    const seen = seenPages(who)
    if (!seen.includes(tourId)) localStorage.setItem(storageKey(who), JSON.stringify([...seen, tourId]))
  } catch {
    /* almacenamiento no disponible: el globo volverá a aparecer la próxima vez */
  }
}

type Box = { top: number; left: number; width: number; height: number }

/** Sigue la posición del elemento `[data-upecito=target]` (puede tardar en aparecer si la página está cargando). */
function useTargetBox(target: string | undefined) {
  const [box, setBox] = useState<Box | null>(null)
  useEffect(() => {
    setBox(null)
    if (!target) return
    let scrolled = false
    const measure = () => {
      const el = document.querySelector<HTMLElement>(`[data-upecito="${target}"]`)
      if (!el) return setBox(null)
      if (!scrolled) {
        scrolled = true
        const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        el.scrollIntoView({ block: 'center', behavior: smooth ? 'smooth' : 'auto' })
      }
      const r = el.getBoundingClientRect()
      setBox((b) => (b && b.top === r.top && b.left === r.left && b.width === r.width && b.height === r.height ? b : { top: r.top, left: r.left, width: r.width, height: r.height }))
    }
    measure()
    const timer = window.setInterval(measure, 250)
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [target])
  return box
}

/**
 * Upecito como ayuda opcional del portal: queda fijo en la esquina para visitantes y usuarios,
 * y explica la página solo cuando la persona lo abre (textos en config/upecito.ts).
 * La primera vez que alguien entra a una página, un globo discreto le ofrece la explicación.
 */
export function UpecitoGuide() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const who = user?.id ?? 'visitante'
  const audience = user ? 'usuario' : 'visitante'
  const tour = upecitoTours[pathname.replace(/\/+$/, '') || '/'] ?? defaultTour
  const steps = tour.steps.filter((s) => !s.audience || s.audience === audience)

  const [open, setOpen] = useState(false)
  const [teaser, setTeaser] = useState(false)
  const [step, setStep] = useState(0)
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setOpen(false)
    setStep(0)
    setTeaser(!seenPages(who).includes(tour.id))
  }, [tour.id, who])

  const current = open ? steps[step] : undefined
  const box = useTargetBox(current?.target)

  const start = () => {
    markSeen(who, tour.id)
    setTeaser(false)
    setStep(0)
    setOpen(true)
  }
  const dismissTeaser = () => {
    markSeen(who, tour.id)
    setTeaser(false)
  }

  useEffect(() => {
    if (!open) return
    dialog.current?.querySelector<HTMLButtonElement>('[data-primary]')?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!current) {
    return (
      <div className="fixed bottom-4 right-4 z-40 flex items-end gap-2 sm:bottom-6 sm:right-6">
        {teaser && (
          <div className="mb-2 flex max-w-[15rem] items-start gap-2 rounded-2xl rounded-br-md border border-brand-200 bg-white py-2.5 pl-3.5 pr-2 text-sm shadow-lg">
            <button type="button" onClick={start} className="text-left font-semibold text-brand-800 hover:underline">¿Te explico esta página?</button>
            <button type="button" onClick={dismissTeaser} className="grid size-6 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-tint hover:text-ink" aria-label="Cerrar sugerencia de Upecito">
              <Icon name="x" size={14} />
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={start}
          className="grid size-16 shrink-0 place-items-center rounded-full border border-brand-200 bg-white p-1.5 shadow-lg transition-transform hover:-translate-y-0.5"
          aria-label="Ayuda de Upecito: explicar esta página"
          title="¿Te explico esta página?"
        >
          <Upecito expression="feliz" />
        </button>
      </div>
    )
  }

  const last = step === steps.length - 1
  return (
    <>
      {box && (
        <div
          aria-hidden
          className="pointer-events-none fixed z-[55] rounded-2xl ring-4 ring-[#f2c230] transition-all duration-200"
          style={{ top: box.top - 8, left: box.left - 8, width: box.width + 16, height: box.height + 16, boxShadow: '0 0 0 9999px rgba(7, 56, 30, 0.45)' }}
        />
      )}
      <div ref={dialog} role="dialog" aria-label="Ayuda de Upecito" className="fixed inset-x-4 bottom-4 z-[60] flex items-end gap-1 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[28rem]">
        <Upecito key={step} expression={current.expression} pose={current.pose} className="w-24 shrink-0 motion-safe:animate-upecito sm:w-28" />
        <div className="relative mb-6 min-w-0 flex-1 rounded-2xl rounded-bl-md border border-brand-200 bg-white p-4 pr-9 shadow-xl">
          <button type="button" onClick={() => setOpen(false)} className="absolute right-2 top-2 grid size-7 place-items-center rounded-full text-ink-soft hover:bg-tint hover:text-ink" aria-label="Cerrar ayuda">
            <Icon name="x" size={16} />
          </button>
          {steps.length > 1 && <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand-700">Paso {step + 1} de {steps.length}</p>}
          <p className="mt-1 text-sm text-ink" aria-live="polite">{current.text}</p>
          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            {step > 0 && <Button size="sm" variant="ghost" onClick={() => setStep(step - 1)}>Anterior</Button>}
            <Button data-primary size="sm" onClick={() => (last ? setOpen(false) : setStep(step + 1))}>{last ? 'Entendido' : 'Siguiente'}</Button>
          </div>
        </div>
      </div>
    </>
  )
}
