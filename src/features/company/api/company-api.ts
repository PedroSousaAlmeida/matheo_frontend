import { axiosClient } from '@/lib/axios-client'
import type {
  Company,
  CreateCompanyPayload,
  UpdateCompanyPayload,
  UploadCertificatePayload,
} from '../types/company-types'

const BASE_URL = '/companies'

export const companyServices = {
  /** Empresa do usuário logado. 404 = ainda não fez o onboarding. */
  getMine: async () => {
    const response = await axiosClient.get<Company>(`${BASE_URL}/me`)
    return response.data
  },

  /** Cria a empresa (uma vez) e inicia o teste de 30 dias. */
  create: async (payload: CreateCompanyPayload) => {
    const response = await axiosClient.post<Company>(BASE_URL, payload)
    return response.data
  },

  update: async (payload: UpdateCompanyPayload) => {
    const response = await axiosClient.patch<Company>(`${BASE_URL}/me`, payload)
    return response.data
  },

  /** Certificado A1 (.pfx, até 10 KB) + senha, em multipart. */
  uploadCertificate: async ({ file, password }: UploadCertificatePayload) => {
    const form = new FormData()
    form.append('file', file)
    form.append('password', password)
    const response = await axiosClient.put<Company>(
      `${BASE_URL}/me/certificate`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return response.data
  },
}
