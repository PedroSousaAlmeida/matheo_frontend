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

/** PATCH: `null` limpa um campo opcional. */
export interface UpdateCompanyPayload {
  razaoSocial?: string
  codigoMunicipio?: string
  inscricaoMunicipal?: string | null
  email?: string | null
  telefone?: string | null
}

export interface UploadCertificatePayload {
  file: File
  password: string
}
