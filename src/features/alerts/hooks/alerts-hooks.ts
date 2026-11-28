import { useQuery } from '@tanstack/react-query'
import { alertsServices } from '../api/alerts-api'

export const alertsKeys = {
  all: ['alerts'] as const,
}

export const useAlerts = () =>
  useQuery({
    queryKey: alertsKeys.all,
    queryFn: alertsServices.list,
    select: (response) => response.alerts,
    staleTime: 60_000,
  })
