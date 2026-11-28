import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { seed } from '@/mocks/mock-db'
import { renderApp } from '@/tests/test-utils'

const rows = () => screen.getAllByRole('row').slice(1)

describe('Lista de notas', () => {
  it('lista 10 por página e navega entre páginas', async () => {
    renderApp('/notas')
    await waitFor(() => expect(rows()).toHaveLength(10))
    expect(screen.getByText('1–10 de 22')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Anterior/ })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: /Próxima/ }))
    expect(await screen.findByText('11–20 de 22')).toBeInTheDocument()
  })

  it('busca pelo nome do cliente', async () => {
    renderApp('/notas')
    await waitFor(() => expect(rows()).toHaveLength(10))
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Buscar notas' }),
      'Clínica'
    )
    await waitFor(() =>
      rows().forEach((row) => expect(row).toHaveTextContent('Clínica Bem Viver'))
    )
  })

  it('busca pelo CPF digitado com máscara', async () => {
    renderApp('/notas')
    await waitFor(() => expect(rows()).toHaveLength(10))
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Buscar notas' }),
      '529.982'
    )
    await waitFor(() =>
      rows().forEach((row) => expect(row).toHaveTextContent('529.982.247-25'))
    )
  })

  it('falha ao carregar mostra o erro, não uma lista vazia', async () => {
    const db = seed('completo')
    const { db: live } = renderApp('/empresa', undefined, db)
    await screen.findByLabelText('Razão social')
    live.company = null
    const nav = screen.getByRole('navigation', { name: 'Principal' })
    await userEvent.click(within(nav).getByRole('link', { name: 'Notas' }))
    expect(
      await screen.findByText('Não foi possível carregar as notas')
    ).toBeInTheDocument()
    expect(screen.queryByText(/de 0$/)).not.toBeInTheDocument()
  })

  it('filtra pela situação vinda da URL', async () => {
    renderApp('/notas?status=REJECTED')
    await waitFor(() =>
      rows().forEach((row) => expect(row).toHaveTextContent('Rejeitada'))
    )
  })

  it('filtra pelo período escolhido', async () => {
    renderApp('/notas')
    await waitFor(() => expect(rows()).toHaveLength(10))
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Filtrar por período' })
    )
    await userEvent.click(await screen.findByRole('option', { name: 'Este mês' }))
    await waitFor(() =>
      expect(screen.getByText(/de \d+$/)).not.toHaveTextContent('de 22')
    )
  })

  it('filtra pela situação escolhida no seletor', async () => {
    renderApp('/notas')
    await waitFor(() => expect(rows()).toHaveLength(10))
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Filtrar por situação' })
    )
    await userEvent.click(
      await screen.findByRole('option', { name: 'Cancelada' })
    )
    await waitFor(() =>
      rows().forEach((row) => expect(row).toHaveTextContent('Cancelada'))
    )
  })

  it('sem resultados oferece limpar os filtros', async () => {
    renderApp('/notas?busca=ninguem-com-esse-nome')
    expect(
      await screen.findByRole('heading', {
        name: 'Nenhuma nota com esses filtros',
      })
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    await waitFor(() => expect(rows()).toHaveLength(10))
  })

  it('sem nenhuma nota convida a emitir a primeira', async () => {
    const db = seed('completo')
    db.invoices = []
    renderApp('/notas', undefined, db)
    expect(
      await screen.findByRole('link', { name: 'Emitir primeira nota' })
    ).toHaveAttribute('href', '/notas/nova')
  })

  it('clicar na linha abre o detalhe', async () => {
    renderApp('/notas')
    await waitFor(() => expect(rows()).toHaveLength(10))
    await userEvent.click(within(rows()[1]!).getByText('Ana Paula Ribeiro'))
    expect(
      await screen.findByRole('heading', { name: 'Nota nº 21' })
    ).toBeInTheDocument()
  })
})
