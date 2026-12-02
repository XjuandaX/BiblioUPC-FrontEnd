import { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { LoadingState, QueryBoundary } from '@/components/ui/States'
import { Legend, WeekGrid, WeekNav, type CellVariant } from '@/components/calendar/WeekGrid'
import { MonthGrid } from '@/components/calendar/MonthGrid'
import { SpaceCard } from '@/components/domain/SpaceCard'
import { LoginRequired } from '@/components/upecito/LoginRequired'
import { qk, useQuery } from '@/hooks/useData'
import { useAuth } from '@/context/AuthContext'
import { canReserveSpaces } from '@/utils/misc'
import { services } from '@/services'
import { SPACE_SLOTS, WEEK_DAYS, slotKey } from '@/config/schedule'
import { addDaysISO, fmt, fmtTime, mondayOf, today } from '@/utils/dates'
import type { CellState } from '@/types'

const variantOf: Record<CellState, CellVariant> = { Disponible: 'available', Reservado: 'occupied', Bloqueado: 'blocked', Cerrado: 'closed' }
const labelOf: Record<CellState, string> = { Disponible: 'Disponible', Reservado: 'Reservado', Bloqueado: 'Bloqueado', Cerrado: 'No disponible' }

/** RF17: consulta pública de disponibilidad (semanal y mensual) sin datos personales. */
export default function SpacesPage() {
  const { user } = useAuth()
  // Solo docentes y administrativos reservan; a un estudiante el backend le responde 403 (USER_TYPE_NOT_ALLOWED).
  const student = !!user && !canReserveSpaces(user)
  const [spaceId, setSpaceId] = useState<string>()
  const [view, setView] = useState<'semana' | 'mes'>('semana')
  const [week, setWeek] = useState(mondayOf(today()))
  const [month, setMonth] = useState(today().slice(0, 7))
  const [pick, setPick] = useState<{ date: string; slot: string } | null>(null)

  const spaces = useQuery({ queryKey: qk.spaces, queryFn: () => services.spaces.list(), select: (list) => list.filter((s) => s.status !== 'Inactivo') })
  useEffect(() => { if (spaces.data && !spaces.data.some((s) => s.id === spaceId)) setSpaceId(spaces.data[0]?.id) }, [spaces.data, spaceId])
  useEffect(() => setPick(null), [spaceId, week, view])

  const space = spaces.data?.find((s) => s.id === spaceId)
  const weekQ = useQuery({ queryKey: qk.week(spaceId ?? '', week), queryFn: () => services.spaces.getWeek(spaceId!, week), enabled: !!space && view === 'semana' })
  const monthQ = useQuery({ queryKey: qk.month(spaceId ?? '', month), queryFn: () => services.spaces.getMonth(spaceId!, month), enabled: !!space && view === 'mes' })

  // Vista mensual: al elegir un día se consultan las franjas de esa semana para mostrar el detalle del día.
  const dayQ = useQuery({ queryKey: qk.week(spaceId ?? '', pick ? mondayOf(pick.date) : ''), queryFn: () => services.spaces.getWeek(spaceId!, mondayOf(pick!.date)), enabled: !!space && view === 'mes' && !!pick })

  const days = useMemo(() => Array.from({ length: WEEK_DAYS }, (_, i) => addDaysISO(week, i)), [week])
  const reserveHref = pick
    ? `/mi-espacio/reservar?space=${spaceId}&date=${pick.date}&start=${pick.slot.split('-')[0]}&end=${pick.slot.split('-')[1]}`
    : `/mi-espacio/reservar?space=${spaceId ?? ''}`

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Servicios', to: '/servicios' }, { label: 'Espacios' }]}
        title="Reserva de espacios académicos"
        description="Espacios para el trabajo colaborativo, el estudio en grupo y los eventos académicos de la comunidad universitaria."
      />

      <section aria-labelledby="paso-espacio">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Paso 1 de 2</p>
        <h2 id="paso-espacio" className="mb-3 text-xl font-extrabold">Selecciona el espacio de trabajo</h2>
        <QueryBoundary query={spaces}>
          {(list) => (
            <div className="centered-card-list lg:[--card-columns:3]">
              {list.map((s) => <SpaceCard key={s.id} space={s} selected={s.id === spaceId} onSelect={() => setSpaceId(s.id)} />)}
            </div>
          )}
        </QueryBoundary>
      </section>

      {space && (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div>
          <Card>
            <CardHeading
              title={space.name}
              subtitle={`${space.location ? `${space.location} · ` : ''}${space.openTime && space.closeTime ? `${fmtTime(space.openTime)} – ${fmtTime(space.closeTime)}` : 'Horario sin configurar'} · disponibilidad en tiempo real`}
              action={
                <div className="flex flex-wrap items-center gap-2">
                  <Segmented label="Tipo de vista" value={view} onChange={setView} options={[{ value: 'semana', label: 'Semanal' }, { value: 'mes', label: 'Mensual' }]} />
                  {view === 'semana' && (
                    <WeekNav label={`${fmt(week, 'd')} al ${fmt(addDaysISO(week, WEEK_DAYS - 1), "d MMM, yyyy")}`} onPrev={() => setWeek(addDaysISO(week, -7))} onNext={() => setWeek(addDaysISO(week, 7))} prevDisabled={week <= mondayOf(today())} />
                  )}
                </div>
              }
            />
            <div className="mt-2">
              {view === 'semana' ? (
                weekQ.isLoading ? <LoadingState label="Consultando disponibilidad…" /> : (
                  <WeekGrid
                    tall
                    days={days}
                    rows={SPACE_SLOTS.map(([s, e]) => ({ key: slotKey(s, e), label: `${s} – ${e}` }))}
                    getCell={(d, key) => {
                      if (pick?.date === d && pick.slot === key) return { variant: 'selected', label: 'Seleccionado' }
                      const st = weekQ.data?.[d]?.[key] ?? 'Cerrado'
                      return { variant: variantOf[st], label: labelOf[st] }
                    }}
                    onSelect={(d, key) => setPick({ date: d, slot: key })}
                  />
                )
              ) : monthQ.isLoading ? <LoadingState label="Consultando disponibilidad…" /> : (
                <>
                  <MonthGrid month={month} onMonthChange={setMonth} states={monthQ.data ?? {}} selectedDay={pick?.date} onSelectDay={(d) => setPick({ date: d, slot: '' })} />
                  {pick && (
                    <div className="mt-5 border-t border-line pt-4">
                      <p className="mb-2 text-sm font-bold first-letter:uppercase">{fmt(pick.date, "EEEE d 'de' MMMM")} — franjas del día</p>
                      {dayQ.isLoading ? <LoadingState /> : (
                        <ul className="grid gap-2 sm:grid-cols-2">
                          {SPACE_SLOTS.map(([st, en]) => {
                            const key = slotKey(st, en)
                            const state: CellState = dayQ.data?.[pick.date]?.[key] ?? 'Cerrado'
                            const selected = pick.slot === key
                            return (
                              <li key={key}>
                                <button type="button" disabled={state !== 'Disponible'} aria-pressed={selected} onClick={() => setPick({ date: pick.date, slot: key })} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-bold disabled:cursor-default ${selected ? 'bg-lime ring-2 ring-brand-700' : state === 'Disponible' ? 'bg-emerald-200/80 text-brand-900 hover:bg-emerald-300' : state === 'Reservado' ? 'bg-ink text-white' : state === 'Bloqueado' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-400'}`}>
                                  {st} – {en}<span className="text-xs font-semibold">{selected ? 'Seleccionado' : labelOf[state]}</span>
                                </button>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
            <p className="mt-4 text-xs text-ink-soft">Las salas se asignan por bloques máximos de 2 horas continuas por grupo. Por privacidad no se muestra quién realizó cada reserva.</p>
          </Card>
          <Legend plain className="mt-3" labels={{ occupied: 'Reservado' }} />
          </div>

          <Card className="h-fit">
            <CardHeading icon="door-open" title="Reservar espacio" subtitle="Solicitud en línea" />
            <div className="mb-4 rounded-xl border-l-4 border-espacios-ink bg-tint p-3 text-sm">
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Espacio preseleccionado</p>
              <p className="font-bold text-brand-700">{space.name}</p>
              <p className="text-xs text-ink-soft">Capacidad de referencia: {space.capacity} personas</p>
            </div>
            <p className="mb-1 text-sm font-semibold">Fecha y franja horaria</p>
            <p className="mb-4 rounded-xl bg-tint px-3.5 py-2.5 text-sm text-ink-soft">
              {pick ? `${fmt(pick.date, "EEEE d 'de' MMMM")}${pick.slot ? `, ${pick.slot.replace('-', ' – ')}` : ''}` : 'Elige una franja disponible en el calendario'}
            </p>
            {!user ? (
              <LoginRequired compact action="reservar este espacio" className="p-4 sm:p-4" />
            ) : student ? (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Los espacios los reservan docentes y administrativos. Si necesitas uno para una actividad, pídele a tu docente que lo reserve.</p>
            ) : (
              <>
                <Button to={reserveHref} full icon="door-open" disabled={space.status !== 'Activo'}>Continuar con la reserva</Button>
                <p className="mt-3 text-center text-xs text-ink-soft">Para docentes y administrativos, con su correo institucional. Se pide con algunos días de anticipación y queda pendiente hasta que la Biblioteca la apruebe.</p>
              </>
            )}
          </Card>
        </div>
      )}
    </>
  )
}
