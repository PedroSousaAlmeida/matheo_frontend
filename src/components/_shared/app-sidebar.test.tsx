import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { seed } from '@/mocks/mock-db'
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
    const active = seed('completo')
    active.company!.plan = 'ACTIVE'
    active.invoices = []
    const { unmount } = renderApp('/clientes', undefined, active)
    const aside = await sidebar()
    expect(await within(aside).findByText('Plano ativo')).toBeInTheDocument()
    expect(
      within(aside).queryByLabelText(/pedem atenção/)
    ).not.toBeInTheDocument()
    unmount()

    const expired = seed('completo')
    expired.company!.trialEndsAt = '2020-01-01T00:00:00Z'
    renderApp('/clientes', undefined, expired)
    expect(
      await within(await sidebar()).findByText('Teste grátis terminou')
    ).toBeInTheDocument()
  })
})
