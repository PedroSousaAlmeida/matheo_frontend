import type { UseQueryResult } from '@tanstack/react-query'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { Notice } from '@/components/_shared/notice'
import { httpStatus } from '@/lib/utils/http-status'
import type { CnpjLookup } from '../types/lookup-types'

/**
 * Status da consulta logo abaixo do CNPJ. Nenhum resultado bloqueia: se a
 * consulta falha, a pessoa só segue preenchendo à mão.
 */
export function CnpjLookupStatus({
  lookup,
  alerts = 'all',
}: {
  lookup: UseQueryResult<CnpjLookup>
  /** No cadastro de cliente, só o que é grave (CNPJ inativo) interessa. */
  alerts?: 'all' | 'critical'
}) {
  if (lookup.isFetching)
    return (
      <p
        role="status"
        className="flex items-center gap-2 text-sm text-brand-strong"
      >
        <Loader2 className="size-4 animate-spin" />
        Consultando o CNPJ no cadastro público…
      </p>
    )

  if (lookup.isError) {
    const status = httpStatus(lookup.error)
    if (status === 400) return null
    return (
      <p
        role="status"
        className="text-sm text-muted-foreground"
      >
        {status === 404 ?
          'Não achamos este CNPJ no cadastro público. Preencha os dados à mão.'
        : 'A consulta do CNPJ está fora do ar agora. Preencha os dados à mão.'}
      </p>
    )
  }

  if (!lookup.data) return null
  const shown = lookup.data.alertas.filter(
    (alert) => alerts === 'all' || alert.severity === 'critical'
  )
  return (
    <div className="space-y-2">
      <p
        role="status"
        className="flex items-center gap-2 text-sm text-success"
      >
        <CheckCircle2 className="size-4" />
        Preenchemos com o cadastro público. Confira antes de salvar.
      </p>
      {shown.map((alert) => (
        <Notice
          key={alert.code}
          tone={alert.severity}
        >
          {alert.message}
        </Notice>
      ))}
    </div>
  )
}
