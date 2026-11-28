export type CompanyPlan = 'TRIAL' | 'ACTIVE'

export interface Company {
  id: string
  cnpj: string
  razaoSocial: string
  inscricaoMunicipal: string | null
  codigoMunicipio: string
  email: string | null
  telefone: string | null
  hasCertificate: boolean
  certificateExpiry: string | null
  plan: CompanyPlan
  trialEndsAt: string
  createdAt: string
  updatedAt: string
}

export interface CreateCompanyPayload {
  cnpj: string
  razaoSocial: string
  inscricaoMunicipal?: string
  codigoMunicipio: string
  email?: string
  telefone?: string
}

export type UpdateCompanyPayload = Partial<Omit<CreateCompanyPayload, 'cnpj'>>

export interface UploadCertificatePayload {
  file: File
  password: string
}
