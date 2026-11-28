export interface Customer {
  id: string
  documento: string
  nome: string
  email: string | null
  telefone: string | null
  createdAt: string
  updatedAt: string
}

export interface CustomerListParams {
  search?: string
  page?: number
  limit?: number
}

export interface CreateCustomerPayload {
  documento: string
  nome: string
  email?: string
  telefone?: string
}

/** PATCH: `null` limpa e-mail ou telefone. */
export interface UpdateCustomerPayload {
  documento?: string
  nome?: string
  email?: string | null
  telefone?: string | null
}
