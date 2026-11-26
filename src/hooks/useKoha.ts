import { externalLinks } from '@/config/externalLinks'
import { services } from '@/services'
import { qk, useQuery } from './useData'

/**
 * HU-02: acceso al catálogo OPAC de Koha. La URL y la disponibilidad las da el backend (`/portal/koha-opac/`);
 * mientras responde (o si falla la consulta) se usa la URL de `config/externalLinks.ts`.
 */
export function useKoha() {
  const query = useQuery({ queryKey: qk.koha, queryFn: () => services.content.getKohaStatus() })
  const url = query.data?.url || externalLinks.koha
  return {
    url,
    checking: query.isLoading || query.isFetching,
    /** false solo cuando el backend confirma que el catálogo no responde. */
    available: query.data?.available ?? true,
    message: query.data?.message,
    /** Enlace de Koha para el personal (`staff_url`); null si no está configurado: entonces no se muestra el botón. */
    staffUrl: query.data?.staffUrl ?? null,
    recheck: () => query.refetch(),
  }
}
