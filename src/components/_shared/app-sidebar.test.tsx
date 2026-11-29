import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { accountRoutes, makeCompany, makeSummary } from '@/tests/fixtures'
import { renderApp } from '@/tests/test-utils'

const sidebar = async () =>
  (await screen.findByRole('navigation', { name: 'Principal' })).closest(
    'aside'
  ) as HTMLElement

describe('Barra lateral', () => {
  it('mostra a empresa, o teste grátis, o teto e as notas que pedem atenção', async () => {
    renderApp('/clientes')
    const aside = await sidebar()
    expect(
      await within(aside).findByText('Ana Lima Design MEI')
    ).toBeInTheDocument()
    expect(within(aside).getByText(/Teste grátis: \d+ dias/)).toBeInTheDocument()
    expect(
      await within(aside).findByLabelText('4 notas pedem atenção')
    ).toHaveTextContent('4')
    expect(
      within(aside).getByRole('meter', { name: 'Uso do teto do MEI' })
    ).toBeInTheDocument()
  })

  it('plano ativo, teste terminado e sem notas pendentes', async () => {
    const { unmount } = renderApp(
      '/clientes',
      undefined,
      accountRoutes({
        'GET /companies/me': makeCompany({ plan: 'ACTIVE' }),
        'GET /invoices/summary': makeSummary({
          byStatus: { PENDING: 0, ISSUED: 0, REJECTED: 0, CANCELLED: 0 },
        }),
      })
    )
    const aside = await sidebar()
    expect(await within(aside).findByText('Plano ativo')).toBeInTheDocument()
    expect(
      within(aside).queryByLabelText(/pedem atenção/)
    ).not.toBeInTheDocument()
    unmount()

    renderApp(
      '/clientes',
      undefined,
      accountRoutes({
        'GET /companies/me': makeCompany({ trialEndsAt: '2020-01-01T00:00:00Z' }),
      })
    )
    expect(
      await within(await sidebar()).findByText('Teste grátis terminou')
    ).toBeInTheDocument()
  })
})
