import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { apiError } from '@/tests/api-stub'
import { ALERTS, accountRoutes, makeSummary, page } from '@/tests/fixtures'
import { renderApp } from '@/tests/test-utils'

describe('Painel', () => {
  it('mostra o teto do MEI, o mês e as últimas notas', async () => {
    renderApp('/')
    expect(
      await screen.findByRole('meter', { name: 'Uso do teto anual' })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Mantendo o ritmo|No ritmo atual/)
    ).toBeInTheDocument()
    expect(screen.getByText(/^Emitido em/)).toBeInTheDocument()
    const recent = await screen.findByRole('region', { name: 'Últimas notas' })
    expect(within(recent).getAllByRole('link')).toHaveLength(6)
  })

  it('avisos podem ser dispensados, menos os críticos', async () => {
    renderApp(
      '/',
      undefined,
      accountRoutes({
        'GET /alerts': {
          alerts: [
            {
              code: 'TRIAL_EXPIRED',
              severity: 'critical',
              message: 'Seu período de teste terminou.',
            },
            ...ALERTS,
          ],
        },
      })
    )
    const panel = await screen.findByRole('region', { name: 'Avisos' })
    expect(within(panel).getByRole('alert')).toHaveTextContent('teste terminou')
    const before = within(panel).getAllByRole('button', {
      name: 'Dispensar aviso',
    })
    await userEvent.click(before[0]!)
    expect(
      within(panel).queryAllByRole('button', { name: 'Dispensar aviso' })
    ).toHaveLength(before.length - 1)
    expect(within(panel).getByRole('alert')).toBeInTheDocument()
  })

  it('avisa quando o teto já foi ultrapassado', async () => {
    renderApp(
      '/',
      undefined,
      accountRoutes({
        'GET /invoices/summary': makeSummary({
          year: { count: 22, total: '440000.00', start: '2026-01-01T03:00:00Z' },
          annualUsagePct: 543.2,
        }),
      })
    )
    expect(await screen.findByText(/Você já passou do teto/)).toBeInTheDocument()
  })

  it('falha da API mostra o erro com opção de tentar de novo', async () => {
    // A empresa já está em cache; o resumo e as notas falham depois.
    const { api } = renderApp('/notas')
    await screen.findByRole('searchbox', { name: 'Buscar notas' })
    const down = apiError(500, 'Internal server error')
    api.set({ 'GET /invoices/summary': down, 'GET /invoices': down })
    const nav = screen.getByRole('navigation', { name: 'Principal' })
    await userEvent.click(within(nav).getByRole('link', { name: 'Início' }))
    expect(
      await screen.findByText('Não foi possível carregar o resumo do faturamento')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Não foi possível carregar as últimas notas')
    ).toBeInTheDocument()
    api.set(accountRoutes())
    const [retry] = screen.getAllByRole('button', { name: /Tentar de novo/ })
    await userEvent.click(retry!)
    expect(
      await screen.findByRole('meter', { name: 'Uso do teto anual' })
    ).toBeInTheDocument()
  })

  it('sem notas, convida a emitir a primeira', async () => {
    renderApp(
      '/',
      undefined,
      accountRoutes({
        'GET /invoices': page([]),
        'GET /invoices/summary': makeSummary({
          month: { count: 0, total: '0.00', start: '2026-11-01T03:00:00Z' },
          year: { count: 0, total: '0.00', start: '2026-01-01T03:00:00Z' },
          byStatus: { PENDING: 0, ISSUED: 0, REJECTED: 0, CANCELLED: 0 },
          annualUsagePct: 0,
        }),
      })
    )
    expect(await screen.findByText(/Nenhuma nota ainda/)).toBeInTheDocument()
  })
})
