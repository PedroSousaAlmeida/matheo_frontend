import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { StubRequest } from '@/tests/api-stub'
import { apiError } from '@/tests/api-stub'
import { INVOICES, accountRoutes, page } from '@/tests/fixtures'
import { renderApp } from '@/tests/test-utils'

const rows = () => screen.getAllByRole('row').slice(1)

/** Lista de notas que responde ao filtro pedido (o que a API real faria). */
const listing =
  (pick: (req: StubRequest) => typeof INVOICES) => (req: StubRequest) =>
    page(pick(req), {
      page: Number(req.query.page ?? 1),
      limit: Number(req.query.limit ?? 20),
    })
const routesWith = (pick: (req: StubRequest) => typeof INVOICES) =>
  accountRoutes({ 'GET /invoices': listing(pick) })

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
    const { api } = renderApp(
      '/notas',
      undefined,
      routesWith(({ query }) =>
        query.search ?
          INVOICES.filter((i) => i.tomadorNome.includes(query.search!))
        : INVOICES
      )
    )
    await waitFor(() => expect(rows()).toHaveLength(10))
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Buscar notas' }),
      'Clínica'
    )
    await waitFor(() =>
      rows().forEach((row) => expect(row).toHaveTextContent('Clínica Bem Viver'))
    )
    expect(api.requests('GET /invoices').at(-1)?.query.search).toBe('Clínica')
  })

  it('busca pelo CPF digitado com máscara', async () => {
    const { api } = renderApp(
      '/notas',
      undefined,
      routesWith(({ query }) =>
        query.search ?
          INVOICES.filter((i) => i.tomadorDocumento.startsWith(query.search!))
        : INVOICES
      )
    )
    await waitFor(() => expect(rows()).toHaveLength(10))
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Buscar notas' }),
      '529.982'
    )
    await waitFor(() =>
      rows().forEach((row) => expect(row).toHaveTextContent('529.982.247-25'))
    )
    // A máscara sai antes de ir para a API.
    expect(api.requests('GET /invoices').at(-1)?.query.search).toBe('529982')
  })

  it('falha ao carregar mostra o erro, não uma lista vazia', async () => {
    const { api } = renderApp('/empresa')
    await screen.findByLabelText('Razão social')
    api.set({ 'GET /invoices': apiError(500, 'Internal server error') })
    const nav = screen.getByRole('navigation', { name: 'Principal' })
    await userEvent.click(within(nav).getByRole('link', { name: 'Notas' }))
    expect(
      await screen.findByText('Não foi possível carregar as notas')
    ).toBeInTheDocument()
    expect(screen.queryByText(/de 0$/)).not.toBeInTheDocument()
  })

  it('filtra pela situação vinda da URL', async () => {
    const { api } = renderApp(
      '/notas?status=REJECTED',
      undefined,
      routesWith(({ query }) =>
        INVOICES.filter((i) => !query.status || i.status === query.status)
      )
    )
    await waitFor(() =>
      expect(api.requests('GET /invoices')[0]?.query.status).toBe('REJECTED')
    )
    await waitFor(() =>
      rows().forEach((row) => expect(row).toHaveTextContent('Rejeitada'))
    )
  })

  it('filtra pelo período escolhido', async () => {
    const { api } = renderApp(
      '/notas',
      undefined,
      routesWith(({ query }) =>
        INVOICES.filter((i) => !query.from || i.createdAt >= query.from)
      )
    )
    await waitFor(() => expect(rows()).toHaveLength(10))
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Filtrar por período' })
    )
    await userEvent.click(await screen.findByRole('option', { name: 'Este mês' }))
    await waitFor(() =>
      expect(screen.getByText(/de \d+$/)).not.toHaveTextContent('de 22')
    )
    expect(api.requests('GET /invoices').at(-1)?.query.from).toBeDefined()
  })

  it('filtra pela situação escolhida no seletor', async () => {
    renderApp(
      '/notas',
      undefined,
      routesWith(({ query }) =>
        INVOICES.filter((i) => !query.status || i.status === query.status)
      )
    )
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
    renderApp(
      '/notas?busca=ninguem-com-esse-nome',
      undefined,
      routesWith(({ query }) => (query.search ? [] : INVOICES))
    )
    expect(
      await screen.findByRole('heading', {
        name: 'Nenhuma nota com esses filtros',
      })
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }))
    await waitFor(() => expect(rows()).toHaveLength(10))
  })

  it('sem nenhuma nota convida a emitir a primeira', async () => {
    renderApp('/notas', undefined, accountRoutes({ 'GET /invoices': page([]) }))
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
