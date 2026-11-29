import type { UseQueryResult } from '@tanstack/react-query'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { Notice } from '@/components/_shared/notice'
import { cn } from '@/lib/utils/cn'
import { httpStatus } from '@/lib/utils/http-status'
import type { CnpjLookup } from '../types/lookup-types'

function statusOf(lookup: UseQueryResult<CnpjLookup>, filled: boolean) {
  if (lookup.isFetching)
    return { text: 'Consultando o CNPJ no cadastro público…', tone: 'loading' }
  if (lookup.isError) {
    const status = httpStatus(lookup.error)
    if (status === 400) return null
    return {
      text:
        status === 404 ?
          'Não achamos este CNPJ no cadastro público. Preencha os dados à mão.'
        : 'A consulta do CNPJ está fora do ar agora. Preencha os dados à mão.',
      tone: 'muted',
    }
  }
  if (!lookup.data) return null
  return {
    text:
      filled ?
        'Preenchemos com o cadastro público. Confira antes de salvar.'
      : 'CNPJ encontrado no cadastro público.',
    tone: 'success',
  }
}

/**
 * Status da consulta logo abaixo do CNPJ. Nenhum resultado bloqueia: se a
 * consulta falha, a pessoa só segue preenchendo à mão.
 *
 * A região `role="status"` fica sempre montada e só o texto muda, para o
 * leitor de tela anunciar cada passo da consulta.
 */
export function CnpjLookupStatus({
  lookup,
  filled = false,
  alerts = 'all',
}: {
  lookup: UseQueryResult<CnpjLookup>
  filled?: boolean
  /** No cadastro de cliente, só o que é grave (CNPJ inativo) interessa. */
  alerts?: 'all' | 'critical'
}) {
  const status = statusOf(lookup, filled)
  const shown =
    lookup.data && !lookup.isFetching ?
      lookup.data.alertas.filter(
        (alert) => alerts === 'all' || alert.severity === 'critical'
      )
    : []
  return (
    <>
      <p
        role="status"
        className={cn(
          'mt-2 flex items-center gap-2 text-sm empty:mt-0',
          status?.tone === 'loading' && 'text-brand-strong',
          status?.tone === 'muted' && 'text-muted-foreground',
          status?.tone === 'success' && 'text-success'
        )}
      >
        {status?.tone === 'loading' && (
          <Loader2 className="size-4 animate-spin" />
        )}
        {status?.tone === 'success' && <CheckCircle2 className="size-4" />}
        {status?.text}
      </p>
      {shown.map((alert) => (
        <Notice
          key={alert.code}
          tone={alert.severity}
          className="mt-2"
        >
          {alert.message}
        </Notice>
      ))}
    </>
  )
}
