import { services } from '@/services'
import { useQuery } from './useData'

export function useRules() {
  return useQuery({ queryKey: ['settings', 'rules'], queryFn: () => services.settings.rules() })
}
