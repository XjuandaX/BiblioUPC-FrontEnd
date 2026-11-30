import { useState } from 'react'
import { FormField, Input, Select } from '@/components/ui/FormField'
import { useQuery } from '@/hooks/useData'
import { services } from '@/services'

export function PersonPicker({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  const [search, setSearch] = useState('')
  const term = search.trim()
  const users = useQuery({ queryKey: ['personLookup', term], queryFn: () => services.users.lookup(term), enabled: term.length >= 3 })
  const hint = users.isError ? 'Error al buscar personas.' : users.isFetching ? 'Buscando…' : users.data?.length === 0 ? 'Sin coincidencias.' : undefined
  return <>
    <FormField label={`Buscar ${label.toLowerCase()}`} hint="Escribe al menos tres caracteres del nombre, correo o identificación.">
      {(p) => <Input {...p} value={search} onChange={(e) => { setSearch(e.target.value); onChange('') }} />}
    </FormField>
    <FormField label={label} required hint={hint}>
      {(p) => <Select {...p} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Selecciona…</option>
        {users.data?.map((u) => <option key={u.id} value={u.id}>{u.name} · {u.email}</option>)}
      </Select>}
    </FormField>
  </>
}
