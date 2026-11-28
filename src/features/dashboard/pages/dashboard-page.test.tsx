import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { seed } from '@/mocks/mock-db'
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
    const db = seed('completo')
    db.company!.trialEndsAt = '2020-01-01T00:00:00Z'
    renderApp('/', undefined, db)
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
    const db = seed('completo')
    db.invoices.forEach((invoice) => (invoice.valor = '20000.00'))
    renderApp('/', undefined, db)
    expect(await screen.findByText(/Você já passou do teto/)).toBeInTheDocument()
  })

  it('falha da API mostra o erro com opção de tentar de novo', async () => {
    // A empresa já está em cache; o resumo e as notas falham (404) depois.
    const { db } = renderApp('/notas')
    await screen.findByRole('searchbox', { name: 'Buscar notas' })
    const company = db.company
    db.company = null
    const nav = screen.getByRole('navigation', { name: 'Principal' })
    await userEvent.click(within(nav).getByRole('link', { name: 'Início' }))
    expect(
      await screen.findByText('Não foi possível carregar o resumo do faturamento')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Não foi possível carregar as últimas notas')
    ).toBeInTheDocument()
    db.company = company
    const [retry] = screen.getAllByRole('button', { name: /Tentar de novo/ })
    await userEvent.click(retry!)
    expect(
      await screen.findByRole('meter', { name: 'Uso do teto anual' })
    ).toBeInTheDocument()
  })

  it('sem notas, convida a emitir a primeira', async () => {
    const db = seed('completo')
    db.invoices = []
    renderApp('/', undefined, db)
    expect(await screen.findByText(/Nenhuma nota ainda/)).toBeInTheDocument()
  })
})
