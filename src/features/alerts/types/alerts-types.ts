export type AlertSeverity = 'info' | 'warning' | 'critical'

export type AlertCode =
  | 'CERTIFICATE_MISSING'
  | 'CERTIFICATE_EXPIRED'
  | 'CERTIFICATE_EXPIRING'
  | 'TRIAL_EXPIRED'
  | 'TRIAL_ENDING'
  | 'INVOICES_PENDING'

export interface CompanyAlert {
  code: AlertCode
  severity: AlertSeverity
  /** Texto em pt-BR pronto para exibir. */
  message: string
  data?: Record<string, unknown>
}

export interface AlertsResponse {
  alerts: CompanyAlert[]
}
