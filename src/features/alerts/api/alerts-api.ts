import { axiosClient } from '@/lib/axios-client'
import type { AlertsResponse } from '../types/alerts-types'

export const alertsServices = {
  /** Avisos da empresa, do mais grave ao mais leve. */
  list: async () => {
    const response = await axiosClient.get<AlertsResponse>('/alerts')
    return response.data
  },
}
