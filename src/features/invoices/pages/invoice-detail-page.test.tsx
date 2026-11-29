import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { apiError } from '@/tests/api-stub'
import { INVOICES, accountRoutes } from '@/tests/fixtures'
import { renderApp } from '@/tests/test-utils'

const byStatus = (status: string) => INVOICES.find((i) => i.status === status)!

/** O que a API devolve no PDF e no XML de uma nota emitida. */
const FILES = {
  'GET /invoices/:id/pdf': new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
  'GET /invoices/:id/xml': new Blob(['<NFSe/>'], { type: 'application/xml' }),
}

describe('Detalhe da nota', () => {
  it('nota emitida pode ser cancelada com motivo', async () => {
    const issued = byStatus('ISSUED')
    const { api } = renderApp(
      `/notas/${issued.id}`,
      undefined,
      accountRoutes({
        'POST /invoices/:id/cancel': ({ body }: { body: unknown }) => ({
          ...issued,
          status: 'CANCELLED',
          cancelledAt: new Date().toISOString(),
          cancelReason: (body as { motivo: string }).motivo,
        }),
      })
    )
    expect(
      await screen.findByRole('heading', { name: `Nota nº ${issued.numeroNfse}` })
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Baixar PDF' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar nota' }))
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(screen.getByLabelText('Motivo do cancelamento'), 'curto')
    await userEvent.click(
      dialog.querySelector('button[type=submit]') as HTMLButtonElement
    )
    expect(
      await screen.findByText(/pelo menos 15 caracteres/)
    ).toBeInTheDocument()
    await userEvent.type(
      screen.getByLabelText('Motivo do cancelamento'),
      ' demais, o cliente desistiu do serviço'
    )
    await userEvent.click(
      dialog.querySelector('button[type=submit]') as HTMLButtonElement
    )
    expect(await screen.findByText(/^Cancelada em/)).toBeInTheDocument()
    expect(api.requests('POST /invoices/:id/cancel')).toHaveLength(1)
    expect(api.requests('POST /invoices/:id/cancel')[0]).toMatchObject({
      params: { id: issued.id },
      body: { motivo: 'curto demais, o cliente desistiu do serviço' },
    })
  })

  it('PDF abre numa aba aberta já no clique; XML é baixado', async () => {
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() }
    const open = vi
      .spyOn(window, 'open')
      .mockReturnValue(tab as unknown as Window)
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})
    renderApp(`/notas/${byStatus('ISSUED').id}`, undefined, accountRoutes(FILES))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Baixar PDF' })
    )
    expect(open).toHaveBeenCalledWith('', '_blank')
    expect(tab.opener).toBeNull()
    await vi.waitFor(() => expect(tab.location.href).toMatch(/^blob:/))
    await userEvent.click(screen.getByRole('button', { name: 'Baixar XML' }))
    await vi.waitFor(() => expect(click).toHaveBeenCalled())
  })

  it('pop-up bloqueado: o PDF é baixado como arquivo', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null)
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})
    renderApp(`/notas/${byStatus('ISSUED').id}`, undefined, accountRoutes(FILES))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Baixar PDF' })
    )
    await vi.waitFor(() => expect(click).toHaveBeenCalled())
  })

  it('falha no download fecha a aba e avisa', async () => {
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() }
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)
    renderApp(
      `/notas/${byStatus('ISSUED').id}`,
      undefined,
      accountRoutes({
        'GET /invoices/:id/pdf': apiError(404, 'Invoice was not issued'),
      })
    )
    await screen.findByRole('button', { name: 'Baixar PDF' })
    await userEvent.click(screen.getByRole('button', { name: 'Baixar PDF' }))
    expect(
      await screen.findByText('Não foi possível abrir o arquivo')
    ).toBeInTheDocument()
    expect(tab.close).toHaveBeenCalled()
  })

  it('nota rejeitada mostra o motivo e permite corrigir', async () => {
    const rejected = byStatus('REJECTED')
    renderApp(`/notas/${rejected.id}`)
    expect(
      await screen.findByText('A Receita recusou esta nota')
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Baixar PDF' })
    ).not.toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('link', { name: /Corrigir e emitir de novo/ })
    )
    expect(await screen.findByLabelText('Descrição')).toHaveValue(
      rejected.descricao
    )
  })

  it('nota aguardando explica que não deve ser emitida de novo', async () => {
    renderApp(`/notas/${byStatus('PENDING').id}`)
    expect(
      await screen.findByText('Aguardando a Receita confirmar')
    ).toBeInTheDocument()
  })

  it('nota inexistente oferece voltar para a lista', async () => {
    renderApp(
      '/notas/nao-existe',
      undefined,
      accountRoutes({ 'GET /invoices/:id': apiError(404, 'Invoice not found') })
    )
    expect(
      await screen.findByRole('heading', { name: 'Nota não encontrada' })
    ).toBeInTheDocument()
  })
})
