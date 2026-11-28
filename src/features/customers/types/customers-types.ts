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
