import { externalLinks, kohaSearchUrl } from '@/config/externalLinks'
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
    searchUrl: (q: string) => kohaSearchUrl(q, url),
    checking: query.isLoading || query.isFetching,
    /** false solo cuando el backend confirma que el catálogo no responde. */
    available: query.data?.available ?? true,
    message: query.data?.message,
    recheck: () => query.refetch(),
  }
}
