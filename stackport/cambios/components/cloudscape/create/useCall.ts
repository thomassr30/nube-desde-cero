// Nube desde cero: runs AWS operations through the API Explorer's backend.
import { useCallback } from 'react'
import { useEndpoint } from '@/hooks/useEndpoint'
import { runExplorerOperation } from '@/lib/api'
import type { ExplorerRunRequest } from '@/lib/types'
import type { Call } from './types'

export function useCall(): Call {
  const { activeEndpoint } = useEndpoint()
  return useCallback(
    async (service, operation, params = {}) => {
      const out = await runExplorerOperation(service, operation, { params: params as ExplorerRunRequest['params'], paginate: false, maxPages: 1 }, activeEndpoint)
      return out.responses?.[0]?.body ?? {}
    },
    [activeEndpoint],
  )
}
