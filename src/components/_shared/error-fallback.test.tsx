import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import { ErrorFallback } from './error-fallback'

describe('ErrorFallback', () => {
  it('mostra o código da requisição para o suporte e tenta de novo', async () => {
    const config = { headers: new AxiosHeaders() }
    const error = new AxiosError('x', 'ERR', config, {}, {
      status: 500,
      statusText: '',
      headers: {},
      config,
      data: { statusCode: 500, message: 'x', requestId: 'req-42' },
    } as AxiosResponse)
    const reset = vi.fn()
    render(
      <ErrorFallback
        error={error}
        resetErrorBoundary={reset}
      />
    )
    expect(screen.getByText('req-42')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(reset).toHaveBeenCalledOnce()
  })

  it('não mostra código quando o erro não veio da API', () => {
    render(
      <ErrorFallback
        error={new Error('x')}
        resetErrorBoundary={() => {}}
      />
    )
    expect(screen.getByRole('alert')).toHaveTextContent('fale com o suporte.')
  })
})
