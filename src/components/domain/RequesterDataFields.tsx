import { useEffect, useState } from 'react'
import type { Campus, EducationLevel, RequesterData, User } from '@/types'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { campuses, educationLevels, faculties, facultyNames, facultyOf, semesters } from '@/config/academics'
import { isValidPhone, PHONE_MESSAGE } from '@/utils/validation'
import { cn } from '@/utils/misc'

/** «Tus datos» con los valores del perfil: la persona los confirma o los corrige solo para esta solicitud. */
export const requesterDefaults = (user: User | null): Required<RequesterData> => ({
  contactPhone: user?.phone ?? '',
  campus: user?.campus ?? '',
  educationLevel: 'UNDERGRADUATE',
  faculty: user?.faculty || facultyOf(user?.program ?? ''),
  program: user?.program ?? '',
  semester: user?.semester ?? '',
})

/** Estado de «Tus datos», que se rellena de nuevo si cambia la cuenta de la sesión. */
export function useRequesterData(user: User | null) {
  const [data, setData] = useState(() => requesterDefaults(user))
  useEffect(() => setData(requesterDefaults(user)), [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const phoneError = data.contactPhone && !isValidPhone(data.contactPhone) ? PHONE_MESSAGE : undefined
  return { data, setData, reset: () => setData(requesterDefaults(user)), valid: !phoneError, phoneError }
}

/**
 * «Tus datos» de las solicitudes (2.1.0): celular, sede, nivel de formación, facultad, programa y semestre. El nombre,
 * el correo y la identificación salen de la cuenta. Lo que se deje vacío, el backend lo toma del perfil.
 */
export function RequesterDataFields({ value, onChange, phoneError, columns = 2 }: { value: Required<RequesterData>; onChange: (v: Required<RequesterData>) => void; phoneError?: string; columns?: 1 | 2 }) {
  const set = <K extends keyof RequesterData>(k: K, v: Required<RequesterData>[K]) => onChange({ ...value, [k]: v })
  return (
    <fieldset className={cn('grid gap-4', columns === 2 && 'sm:grid-cols-2')}>
      <legend className="sr-only">Tus datos</legend>
      <FormField label="Celular de contacto" error={phoneError}>
        {(p) => <Input {...p} type="tel" inputMode="tel" placeholder="300 123 4567" value={value.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} invalid={p['aria-invalid']} />}
      </FormField>
      <FormField label="Sede">
        {(p) => (
          <Select {...p} value={value.campus} onChange={(e) => set('campus', e.target.value as Campus | '')}>
            <option value="">Selecciona…</option>
            {campuses.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        )}
      </FormField>
      <FormField label="Nivel de formación">
        {(p) => (
          <Select {...p} value={value.educationLevel} onChange={(e) => set('educationLevel', e.target.value as EducationLevel)}>
            {educationLevels.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </Select>
        )}
      </FormField>
      <FormField label="Facultad">
        {(p) => (
          <Select {...p} value={value.faculty} onChange={(e) => onChange({ ...value, faculty: e.target.value, program: '' })}>
            <option value="">Selecciona tu facultad…</option>
            {facultyNames.map((f) => <option key={f}>{f}</option>)}
          </Select>
        )}
      </FormField>
      <FormField label="Programa académico">
        {(p) => (
          <Select {...p} value={value.program} disabled={!value.faculty} onChange={(e) => set('program', e.target.value)}>
            <option value="">{value.faculty ? 'Selecciona tu programa…' : 'Primero selecciona una facultad'}</option>
            {(faculties[value.faculty] ?? []).map((x) => <option key={x}>{x}</option>)}
            {/* Un programa del perfil que no está en el listado se conserva. */}
            {value.program && !(faculties[value.faculty] ?? []).includes(value.program) && <option>{value.program}</option>}
          </Select>
        )}
      </FormField>
      <FormField label="Semestre">
        {(p) => (
          <Select {...p} value={value.semester} onChange={(e) => set('semester', e.target.value)}>
            <option value="">No aplica</option>
            {semesters.map((s) => <option key={s} value={s}>{s}.º semestre</option>)}
            {value.semester && !semesters.includes(value.semester) && <option value={value.semester}>{value.semester}</option>}
          </Select>
        )}
      </FormField>
    </fieldset>
  )
}

/** Aceptación de los términos del servicio y del tratamiento de datos (`accept_terms: true`, obligatoria). */
export function TermsCheck({ checked, onChange, error }: { checked: boolean; onChange: (v: boolean) => void; error?: boolean }) {
  return (
    <div className={cn('rounded-xl border bg-tint p-3', error && !checked ? 'border-red-300' : 'border-transparent')}>
      <label className="flex gap-3 text-sm">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-brand-700" />
        <span>Acepto los términos del servicio y el tratamiento de mis datos personales. <span className="text-red-600">*</span></span>
      </label>
      {error && !checked && <p role="alert" className="mt-2 text-xs font-medium text-red-600">Debes aceptar los términos y el tratamiento de datos.</p>}
    </div>
  )
}
