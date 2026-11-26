import { useEffect, useMemo, useState } from 'react'
import type { EmailTemplate, GeneralSettings, ServiceLimits } from '@/types'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, CardHeading } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { EmptyState, QueryBoundary } from '@/components/ui/States'
import { FormField, Input, Select, Textarea } from '@/components/ui/FormField'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ListToolbar } from '@/components/ui/ListToolbar'
import { Pagination } from '@/components/ui/Pagination'
import { emailEventLabels, emailEvents, emailServiceLabels, emailServices, emailVariables } from '@/config/emailTemplates'
import { qk, useAction, useQuery } from '@/hooks/useData'
import { useServerPage } from '@/hooks/useServerPage'
import { services } from '@/services'
import { readHolidaySyncState, syncHolidays, type HolidaySyncState } from '@/services/holidaySync'
import { fmtDateTime, fmtShort } from '@/utils/dates'
import { cn, nextId } from '@/utils/misc'

const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

function validate(s: GeneralSettings) {
  const errors: string[] = []
  s.periods.forEach((p) => {
    if (!p.name.trim()) errors.push('Todos los periodos académicos necesitan un nombre.')
    if (!p.start || !p.end || p.end < p.start) errors.push(`El periodo “${p.name || 'sin nombre'}” tiene fechas inválidas (el fin debe ser posterior al inicio).`)
  })
  if (s.periods.length && s.periods.filter((p) => p.current).length !== 1) errors.push('Debe haber exactamente un periodo vigente.')
  s.openingHours.forEach((h) => {
    if (!h.closed && h.close <= h.open) errors.push(`${dayNames[h.day]}: la hora de cierre debe ser posterior a la de apertura.`)
  })
  if (!Number.isInteger(s.minNoticeDays) || s.minNoticeDays < 0) errors.push('La anticipación mínima debe ser un número entero de días, igual o mayor que 0.')
  limitFields.forEach((f) => {
    if (!Number.isInteger(s.limits[f.key]) || s.limits[f.key] < 1) errors.push(`${f.label}: debe ser un número entero mayor que 0.`)
  })
  if (s.limits.tabletLoanHours > s.limits.tabletMaxLoanHours) errors.push('La duración por defecto de un préstamo de tablet no puede superar la máxima.')
  if (!Number.isInteger(s.minHoursToCancel) || s.minHoursToCancel < 0) errors.push('El tiempo mínimo para cancelar debe ser un número entero de horas, igual o mayor que 0.')
  if (s.email.replyTo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email.replyTo.trim())) errors.push('La dirección de respuesta de los correos no es un correo válido.')
  if (!s.email.senderName.trim()) errors.push('Escribe el nombre del remitente de los correos.')
  return [...new Set(errors)]
}

/** Valores que la administración puede cambiar (parámetros del backend). */
const limitFields: { key: keyof ServiceLimits; label: string; unit: string; hint?: string }[] = [
  { key: 'advisoryDurationMinutes', label: 'Duración de una asesoría', unit: 'minutos', hint: 'Si al aprobar no se indica la hora de fin.' },
  { key: 'advisoryMaxGroup', label: 'Personas por asesoría', unit: 'personas', hint: 'Para grupos más grandes se pide una capacitación.' },
  { key: 'tabletLoanHours', label: 'Préstamo de tablet por defecto', unit: 'horas' },
  { key: 'tabletMaxLoanHours', label: 'Préstamo de tablet máximo', unit: 'horas' },
  { key: 'tabletMaxDaysAhead', label: 'Anticipación máxima para una tablet', unit: 'días' },
  { key: 'tabletPickupMinutes', label: 'Tiempo para recoger la tablet', unit: 'minutos', hint: 'Después el préstamo se cancela solo y se avisa por correo.' },
  { key: 'attendanceQrHours', label: 'Vigencia del QR de asistencia', unit: 'horas', hint: 'Desde la hora de inicio de la sesión.' },
]

function Editor({ initial }: { initial: GeneralSettings }) {
  const [draft, setDraft] = useState(initial)
  const [holiday, setHoliday] = useState({ date: '', name: '' })
  useEffect(() => setDraft(initial), [initial])

  const save = useAction((s: GeneralSettings) => services.settings.save(s), { success: 'Parámetros guardados.', invalidate: ['settings'] })
  const errors = useMemo(() => validate(draft), [draft])
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  const set = (patch: Partial<GeneralSettings>) => setDraft((d) => ({ ...d, ...patch }))

  return (
    <div className="space-y-6">
      <Card>
        <CardHeading icon="calendar-days" title="Periodos académicos" subtitle="Define las fechas de cada periodo y cuál está vigente" action={<Button size="sm" variant="soft" icon="plus" onClick={() => set({ periods: [...draft.periods, { id: nextId('p'), name: '', start: '', end: '', current: draft.periods.length === 0 }] })}>Agregar periodo</Button>} />
        <ul className="space-y-3">
          {draft.periods.map((p, i) => (
            <li key={p.id} className="grid items-end gap-3 rounded-xl border border-line/70 p-3 sm:grid-cols-[1.5fr_1fr_1fr_auto_auto]">
              <FormField label="Nombre">{(f) => <Input {...f} value={p.name} onChange={(e) => set({ periods: draft.periods.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />}</FormField>
              <FormField label="Inicio">{(f) => <Input {...f} type="date" value={p.start} onChange={(e) => set({ periods: draft.periods.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)) })} />}</FormField>
              <FormField label="Fin">{(f) => <Input {...f} type="date" value={p.end} onChange={(e) => set({ periods: draft.periods.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)) })} />}</FormField>
              <label className="flex items-center gap-2 pb-2.5 text-sm font-semibold"><input type="radio" name="current-period" className="accent-brand-700" checked={p.current} onChange={() => set({ periods: draft.periods.map((x, j) => ({ ...x, current: j === i })) })} /> Vigente</label>
              <Button size="sm" variant="dangerSoft" icon="trash" aria-label={`Quitar ${p.name || 'periodo'}`} className="mb-1" onClick={() => set({ periods: draft.periods.filter((_, j) => j !== i) })} />
            </li>
          ))}
          {draft.periods.length === 0 && <li className="text-sm text-ink-soft">No hay periodos configurados.</li>}
        </ul>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeading icon="calendar" title="Días festivos" subtitle="Fechas sin atención" />
          <HolidaySyncPanel dirty={dirty} />
          <div className="grid gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
            <Input type="date" aria-label="Fecha del festivo" value={holiday.date} onChange={(e) => setHoliday({ ...holiday, date: e.target.value })} />
            <Input aria-label="Nombre del festivo" placeholder="Nombre" value={holiday.name} onChange={(e) => setHoliday({ ...holiday, name: e.target.value })} />
            <Button variant="soft" icon="plus" disabled={!holiday.date || !holiday.name.trim() || draft.holidays.some((h) => h.date === holiday.date)} onClick={() => { set({ holidays: [...draft.holidays, { id: nextId('h'), ...holiday, name: holiday.name.trim() }].sort((a, b) => a.date.localeCompare(b.date)) }); setHoliday({ date: '', name: '' }) }}>Agregar</Button>
          </div>
          <ul className="mt-4 max-h-96 divide-y divide-line overflow-y-auto pr-1">
            {draft.holidays.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span><strong>{fmtShort(h.date)}</strong> · {h.name}</span>
                <button type="button" aria-label={`Quitar ${h.name}`} onClick={() => set({ holidays: draft.holidays.filter((x) => x.id !== h.id) })} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"><Icon name="trash" size={16} /></button>
              </li>
            ))}
            {draft.holidays.length === 0 && <li className="py-2 text-sm text-ink-soft">Sin festivos configurados.</li>}
          </ul>
        </Card>

        <Card>
          <CardHeading icon="clock" title="Horarios de atención" subtitle="Horario general de la Biblioteca" />
          <ul className="space-y-2">
            {draft.openingHours.map((h, i) => (
              <li key={h.day} className="grid grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 text-sm">
                <div><span className="block font-semibold">{dayNames[h.day]}</span>
                <label className="flex items-center gap-1.5 text-xs text-ink-soft"><input type="checkbox" className="accent-brand-700" checked={h.closed} onChange={(e) => set({ openingHours: draft.openingHours.map((x, j) => (j === i ? { ...x, closed: e.target.checked } : x)) })} /> Cerrado</label></div>
                <Input type="time" aria-label={`${dayNames[h.day]} apertura`} className="min-w-0 px-2" disabled={h.closed} value={h.open} onChange={(e) => set({ openingHours: draft.openingHours.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)) })} />
                <Input type="time" aria-label={`${dayNames[h.day]} cierre`} className="min-w-0 px-2" disabled={h.closed} value={h.close} onChange={(e) => set({ openingHours: draft.openingHours.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)) })} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <CardHeading icon="bell" title="Plazos" subtitle="Antelación para solicitar y para cancelar o reprogramar lo ya aprobado" />
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <FormField label="Anticipación mínima para solicitar (días)" hint="Aplica a espacios, asesorías y capacitaciones. No aplica al personal que reserva un espacio a nombre de otra persona.">
            {(f) => <Input {...f} type="number" min={0} step={1} value={draft.minNoticeDays} onChange={(e) => set({ minNoticeDays: Number(e.target.value) })} />}
          </FormField>
          <FormField label="Plazo para cancelar o reprogramar lo aprobado (horas antes)" hint="Espacios, asesorías y capacitaciones aprobadas. Lo pendiente se cancela en cualquier momento.">
            {(f) => <Input {...f} type="number" min={0} step={1} value={draft.minHoursToCancel} onChange={(e) => set({ minHoursToCancel: Number(e.target.value) })} />}
          </FormField>
        </div>
      </Card>

      <Card>
        <CardHeading icon="settings" title="Límites de los servicios" subtitle="Asesorías, préstamo de tablets y asistencia con QR" />
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {limitFields.map((l) => (
            <FormField key={l.key} label={`${l.label} (${l.unit})`} hint={l.hint}>
              {(f) => <Input {...f} type="number" min={1} step={1} value={draft.limits[l.key]} onChange={(e) => set({ limits: { ...draft.limits, [l.key]: Number(e.target.value) } })} />}
            </FormField>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeading icon="library" title="Repositorio Institucional" subtitle="Enlace de depósito que se muestra en la guía de autoarchivo" />
        <FormField label="URL de depósito" hint="Déjala vacía si aún no está definida: el portal mostrará el repositorio como no disponible.">
          {(f) => <Input {...f} type="url" placeholder="https://repositorio.unicesar.edu.co/…" value={draft.repositoryUrl} onChange={(e) => set({ repositoryUrl: e.target.value })} />}
        </FormField>
      </Card>

      <Card>
        <CardHeading icon="mail" title="Correo institucional" subtitle="Remitente, dirección de respuesta y firma de todos los correos automáticos" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Nombre del remitente" required hint="La dirección es la del servidor de correo de la Universidad.">
            {(f) => <Input {...f} maxLength={100} placeholder="Biblioteca UPC" value={draft.email.senderName} onChange={(e) => set({ email: { ...draft.email, senderName: e.target.value } })} />}
          </FormField>
          <FormField label="Responder a" hint="Opcional: a dónde llegan las respuestas de las personas.">
            {(f) => <Input {...f} type="email" placeholder="biblioteca@unicesar.edu.co" value={draft.email.replyTo} onChange={(e) => set({ email: { ...draft.email, replyTo: e.target.value } })} />}
          </FormField>
          <FormField label="Firma" hint="Va al final de cada correo. Los correos son de texto plano: no llevan logo." className="sm:col-span-2">
            {(f) => <Textarea {...f} rows={3} placeholder={'Biblioteca\nUniversidad Popular del Cesar'} value={draft.email.signature} onChange={(e) => set({ email: { ...draft.email, signature: e.target.value } })} />}
          </FormField>
        </div>
      </Card>

      <EmailTemplates />

      {errors.length > 0 && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-bold">Corrige antes de guardar:</p>
          <ul className="mt-1 list-disc pl-5">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}
      {/* En móvil la barra solo aparece cuando hay cambios, para no tapar el formulario. */}
      <div className={cn('sticky bottom-2 z-10 flex justify-end gap-2 rounded-2xl border border-line bg-white/95 p-2.5 shadow-lg backdrop-blur sm:bottom-4 sm:gap-3 sm:p-3 max-sm:[&>*]:flex-1', !dirty && 'max-sm:hidden')}>
        <Button variant="ghost" disabled={!dirty} onClick={() => setDraft(initial)}><span className="sm:hidden">Descartar</span><span className="hidden sm:inline">Descartar cambios</span></Button>
        <Button icon="check" disabled={!dirty || errors.length > 0} loading={save.isPending} onClick={() => save.mutate(draft)}><span className="sm:hidden">Guardar</span><span className="hidden sm:inline">Guardar parámetros</span></Button>
      </div>
    </div>
  )
}

/** Festivos de Colombia traídos de Nager.Date: estado de la última sincronización y botón para forzarla. */
function HolidaySyncPanel({ dirty }: { dirty: boolean }) {
  const [state, setState] = useState<HolidaySyncState | null>(() => readHolidaySyncState())
  const sync = useAction(() => syncHolidays(), {
    invalidate: ['settings'],
    success: (r) => {
      const failed = r.failed.length ? ` ${r.failed.length} no se pudieron registrar: ${r.failed.map((f) => `${fmtShort(f.date)} (${f.reason})`).join('; ')}` : ''
      return (r.added.length ? `Se agregaron ${r.added.length} festivos.` : 'Los festivos ya estaban al día.') + failed
    },
    onSuccess: (r) => setState(r),
  })

  return (
    <div className="mb-4 rounded-xl bg-brand-50 p-3 text-xs text-brand-900">
      <p className="flex gap-2">
        <Icon name="info" size={16} className="shrink-0" />
        <span>
          Los festivos nacionales de Colombia, de hoy a un año, se toman de <a href="https://date.nager.at" target="_blank" rel="noreferrer" className="font-semibold underline">Nager.Date</a> y se registran solos cada vez que pasa un festivo. Los que agregues a mano se conservan; si quitas un festivo nacional, volverá en la próxima sincronización.
        </span>
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pl-6">
        <span>
          {state ? (
            <>Última revisión: <strong>{fmtDateTime(state.checkedAt)}</strong> · próxima: <strong>{fmtShort(state.nextCheck)}</strong>{state.nextHoliday && <> (después de {state.nextHoliday.name})</>}</>
          ) : (
            'Aún no se ha sincronizado en este navegador.'
          )}
        </span>
        <Button size="sm" variant="soft" icon="refresh" loading={sync.isPending} disabled={dirty} title={dirty ? 'Guarda o descarta los cambios antes de sincronizar.' : undefined} onClick={() => sync.mutate(undefined)}>Sincronizar ahora</Button>
      </div>
    </div>
  )
}

type TemplateDraft = Omit<EmailTemplate, 'id'> & { id?: string }
const blankTemplate: TemplateDraft = { name: '', event: 'REQUEST_CREATED', service: '', subject: '', body: '', active: true }

/** Llaves sin cerrar o variables vacías: el backend las rechaza ({first_name} es válido; {{ y }} escriben una llave). */
const brokenBraces = (text: string) => !/^(?:[^{}]|\{(?!\d+\})[^{}\s][^{}]*\})*$/.test(text.replace(/\{\{|\}\}/g, ''))

/** HU-28: textos de los correos automáticos guardados en el backend (`/notifications/templates/`). */
function EmailTemplates() {
  const query = useQuery({ queryKey: qk.templates, queryFn: () => services.settings.listTemplates() })
  const [draft, setDraft] = useState<TemplateDraft | null>(null)
  const [touched, setTouched] = useState(false)
  const [toDelete, setToDelete] = useState<EmailTemplate | null>(null)
  const close = () => { setDraft(null); setTouched(false) }
  const save = useAction((d: TemplateDraft) => services.settings.saveTemplate(d), { success: 'Plantilla guardada.', invalidate: ['templates'], onSuccess: close })
  const toggle = useAction((t: EmailTemplate) => services.settings.saveTemplate({ ...t, active: !t.active }), {
    success: (t) => (t.active ? 'Plantilla activada.' : 'Plantilla desactivada: ese evento deja de enviar correo.'),
    invalidate: ['templates'],
  })
  const remove = useAction((id: string) => services.settings.removeTemplate(id), { success: 'Plantilla eliminada.', invalidate: ['templates'], onSuccess: () => setToDelete(null) })

  const errors = draft && touched ? {
    name: !draft.name.trim() ? 'El nombre es obligatorio.' : undefined,
    subject: !draft.subject.trim() ? 'El asunto es obligatorio.' : brokenBraces(draft.subject) ? 'Revisa las llaves: las variables se escriben así: {first_name}.' : undefined,
    body: !draft.body.trim() ? 'El cuerpo del mensaje es obligatorio.' : brokenBraces(draft.body) ? 'Revisa las llaves: las variables se escriben así: {first_name}.' : undefined,
  } : {}
  const submit = () => {
    if (!draft) return
    if (!draft.name.trim() || !draft.subject.trim() || !draft.body.trim() || brokenBraces(draft.subject) || brokenBraces(draft.body)) return setTouched(true)
    save.mutate(draft)
  }
  const missing = emailEvents.filter((e) => !(query.data ?? []).some((t) => t.active && t.event === e))

  return (
    <Card>
      <CardHeading icon="mail" title="Plantillas de correo automático" subtitle="Asunto y texto de cada correo, por evento y servicio" action={<Button size="sm" variant="soft" icon="plus" onClick={() => { setTouched(false); setDraft(blankTemplate) }}>Nueva plantilla</Button>} />
      <p className="mb-3 flex gap-2 rounded-xl bg-brand-50 p-3 text-xs text-brand-900">
        <Icon name="info" size={16} className="shrink-0" />
        <span>Si un evento no tiene una plantilla activa, el sistema <strong>no envía</strong> ese correo: el usuario solo recibe un aviso genérico en la campana. Una plantilla de un servicio específico tiene prioridad sobre la de “Todos los servicios”. Las variables se escriben entre llaves: <code className="font-mono">{'{first_name}'}</code>.</span>
      </p>
      <QueryBoundary query={query} isEmpty={(d) => d.length === 0} empty={<EmptyState icon="mail" title="No hay plantillas de correo" description="Ningún evento envía correo todavía. Crea la primera plantilla con “Nueva plantilla”." />}>
        {() => (
          <>
            <TemplateList onEdit={(t) => { setTouched(false); setDraft({ ...t }) }} onToggle={(t) => toggle.mutate(t)} onDelete={setToDelete} />
            {missing.length > 0 && <p className="mt-3 text-xs text-ink-soft"><strong>Eventos sin correo:</strong> {missing.map((e) => emailEventLabels[e]).join(' · ')}.</p>}
          </>
        )}
      </QueryBoundary>

      <Modal open={!!draft} title={draft?.id ? 'Editar plantilla' : 'Nueva plantilla'} description="El texto se envía por correo y aparece en la campana de notificaciones del usuario." onClose={close} footer={<><Button variant="ghost" onClick={close}>Cancelar</Button><Button icon="check" loading={save.isPending} onClick={submit}>Guardar plantilla</Button></>}>
        {draft && (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nombre interno" required error={errors.name} className="sm:col-span-2">{(f) => <Input {...f} maxLength={150} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} invalid={f['aria-invalid']} placeholder="Ej.: Reserva aprobada" />}</FormField>
            <FormField label="Evento">{(f) => <Select {...f} value={draft.event} onChange={(e) => setDraft({ ...draft, event: e.target.value as TemplateDraft['event'] })}>{emailEvents.map((e) => <option key={e} value={e}>{emailEventLabels[e]}</option>)}</Select>}</FormField>
            <FormField label="Servicio">{(f) => <Select {...f} value={draft.service} onChange={(e) => setDraft({ ...draft, service: e.target.value as TemplateDraft['service'] })}>{emailServices.map((x) => <option key={x} value={x}>{emailServiceLabels[x]}</option>)}</Select>}</FormField>
            <FormField label="Asunto" required error={errors.subject} className="sm:col-span-2">{(f) => <Input {...f} maxLength={255} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} invalid={f['aria-invalid']} />}</FormField>
            <FormField label="Cuerpo del mensaje" required error={errors.body} className="sm:col-span-2">{(f) => <Textarea {...f} rows={6} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} invalid={f['aria-invalid']} />}</FormField>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-xs font-semibold text-ink-soft">Variables disponibles para {emailServiceLabels[draft.service].toLowerCase()} (clic para agregarlas al mensaje):</p>
              <div className="flex flex-wrap gap-1.5">
                {emailVariables[draft.service].map((v) => (
                  <button key={v.key} type="button" title={v.label} onClick={() => setDraft({ ...draft, body: `${draft.body}{${v.key}}` })} className="rounded-full bg-tint px-2.5 py-1 font-mono text-[11px] font-semibold text-brand-800 hover:bg-brand-100">
                    {`{${v.key}}`}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><input type="checkbox" className="size-4 accent-brand-700" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />Plantilla activa (se envía el correo)</label>
          </div>
        )}
      </Modal>
      <ConfirmDialog open={!!toDelete} title="¿Eliminar plantilla?" message={toDelete ? `“${toDelete.name}” se eliminará. Si no queda otra plantilla activa para ese evento, dejará de enviarse el correo.` : undefined} confirmLabel="Eliminar" tone="danger" loading={remove.isPending} onCancel={() => setToDelete(null)} onConfirm={() => toDelete && remove.mutate(toDelete.id)} />
    </Card>
  )
}

/** Plantillas ordenadas por evento y servicio; el servidor pagina de a 10 y busca. */
function TemplateList({ onEdit, onToggle, onDelete }: { onEdit: (t: EmailTemplate) => void; onToggle: (t: EmailTemplate) => void; onDelete: (t: EmailTemplate) => void }) {
  const [text, setText] = useState('')
  const pg = useServerPage('templates', (q) => services.settings.listTemplatesPage(q), text)

  return (
    <>
      <ListToolbar search={text} onSearch={setText} placeholder="Buscar por nombre, asunto, evento o servicio…" />
      <QueryBoundary query={pg.query}>{() => !pg.rows.length ? (
        <EmptyState icon="mail" title="Sin resultados" description="Ninguna plantilla coincide con la búsqueda." />
      ) : (
        <>
          <ul className="divide-y divide-line">
            {pg.rows.map((t) => (
              <li key={t.id} className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 py-3">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-brand-800">{emailEventLabels[t.event]}</span>
                    <span className="text-ink-soft">{emailServiceLabels[t.service]}</span>
                    <StatusBadge status={t.active ? 'Activo' : 'Inactivo'} />
                  </p>
                  <p className="mt-1 break-words font-bold">{t.subject}</p>
                  <p className="line-clamp-2 whitespace-pre-line text-sm text-ink-soft">{t.body}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button size="sm" variant="soft" icon="pencil" onClick={() => onEdit(t)}>Editar</Button>
                  <Button size="sm" variant="ghost" icon={t.active ? 'eye-off' : 'eye'} onClick={() => onToggle(t)}>{t.active ? 'Desactivar' : 'Activar'}</Button>
                  <Button size="sm" variant="dangerSoft" icon="trash" aria-label={`Eliminar ${t.name}`} onClick={() => onDelete(t)} />
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={pg.page} pages={pg.pages} total={pg.total} onChange={pg.setPage} />
        </>
      )}</QueryBoundary>
    </>
  )
}

/** HU-28 / RF28: parámetros generales de funcionamiento de los servicios. */
export default function SettingsPage() {
  const query = useQuery({ queryKey: qk.settings, queryFn: () => services.settings.get() })
  return (
    <>
      <PageHeader title="Parámetros generales" description="Configura periodos académicos, días festivos, horarios de atención, tiempos mínimos y los textos de las comunicaciones automáticas." />
      <QueryBoundary query={query}>{(s) => <Editor initial={s} />}</QueryBoundary>
    </>
  )
}
