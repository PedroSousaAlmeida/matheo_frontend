import type { AlertSeverity } from '@/features/alerts/types/alerts-types'

export type CnpjAlertCode =
  | 'CNPJ_INACTIVE'
  | 'CNPJ_EXCLUDED_FROM_MEI'
  | 'CNPJ_NOT_MEI'
  | 'CNPJ_MUNICIPALITY_UNKNOWN'

/** Aviso da consulta: nunca bloqueia, só informa. */
export interface CnpjAlert {
  code: CnpjAlertCode
  severity: AlertSeverity
  message: string
  data?: Record<string, unknown>
}

interface RegimeOption {
  optante: boolean
  dataOpcao: string | null
  dataExclusao: string | null
}

/** Dados públicos do CNPJ (GET /lookup/cnpj). */
export interface CnpjLookup {
  cnpj: string
  razaoSocial: string
  nomeFantasia: string | null
  situacaoCadastral: string
  mei: RegimeOption
  simples: RegimeOption
  codigoMunicipio: string | null
  municipio: string | null
  uf: string | null
  endereco: {
    cep: string | null
    logradouro: string | null
    numero: string | null
    complemento: string | null
    bairro: string | null
  }
  email: string | null
  telefone: string | null
  cnaePrincipal: { codigo: string; descricao: string } | null
  naturezaJuridica: string | null
  alertas: CnpjAlert[]
}

export interface Municipality {
  codigo: string
  nome: string
}

export interface MunicipalitiesResponse {
  uf: string
  municipios: Municipality[]
}
