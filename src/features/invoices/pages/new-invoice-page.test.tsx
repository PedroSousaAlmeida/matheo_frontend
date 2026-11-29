import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { CreateInvoicePayload } from '@/features/invoices/types/invoices-types'
import { apiError, reply, type StubRequest } from '@/tests/api-stub'
import {
  CUSTOMERS,
  INVOICES,
  accountRoutes,
  makeCompany,
  makeInvoice,
} from '@/tests/fixtures'
import { renderApp } from '@/tests/test-utils'

/** POST /invoices aceito pela Receita: a API devolve a nota emitida. */
const issued = ({ body }: StubRequest) => {
  const input = body as CreateInvoicePayload & Record<string, unknown>
  const customer = CUSTOMERS.find((c) => c.id === input.customerId)
  return reply(
    201,
    makeInvoice({
      dpsNumero: 23,
      customerId: customer?.id ?? null,
      tomadorDocumento: customer?.documento ?? String(input.tomadorDocumento),
      tomadorNome: customer?.nome ?? String(input.tomadorNome),
      descricao: input.descricao,
      valor: input.valor.toFixed(2),
      codigoTributacao: input.codigoTributacao,
    })
  )
}

const routes = (overrides = {}) =>
  accountRoutes({
    'POST /invoices': issued,
    'GET /invoices/:id/pdf': new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
    'GET /invoices/:id/xml': new Blob(['<NFSe/>'], { type: 'application/xml' }),
    ...overrides,
  })

async function fillService(descricao = 'Criação de logotipo') {
  await userEvent.type(screen.getByLabelText('Descrição'), descricao)
  await userEvent.type(screen.getByLabelText('Valor'), '125050')
  await userEvent.type(screen.getByLabelText('Código de tributação'), '010101')
}

async function fillNewCustomer() {
  await userEvent.type(await screen.findByLabelText('CPF ou CNPJ'), '52998224725')
  await userEvent.type(
    screen.getByLabelText('Nome ou razão social'),
    'Fulana de Tal'
  )
}

const emit = () =>
  userEvent.click(screen.getByRole('button', { name: 'Emitir nota' }))

describe('Emitir nota', () => {
  it('a prévia acompanha o que é digitado', async () => {
    renderApp('/notas/nova', undefined, routes())
    await fillNewCustomer()
    await fillService()
    const receipt = screen.getByRole('figure', { name: 'Prévia da nota' })
    expect(within(receipt).getByText('Fulana de Tal')).toBeInTheDocument()
    expect(within(receipt).getByText('529.982.247-25')).toBeInTheDocument()
    expect(within(receipt).getByText(/1\.250,50/)).toBeInTheDocument()
    expect(within(receipt).getByText('Rascunho')).toBeInTheDocument()
  })

  it('emite para cliente novo, salva o cliente e oferece o PDF', async () => {
    const open = vi.spyOn(window, 'open')
    const { api } = renderApp('/notas/nova', undefined, routes())
    await fillNewCustomer()
    await fillService()
    await emit()
    expect(
      await screen.findByRole('heading', { name: 'Nota emitida' })
    ).toBeInTheDocument()
    expect(api.requests('POST /invoices')[0]?.body).toEqual({
      tomadorDocumento: '52998224725',
      tomadorNome: 'Fulana de Tal',
      saveCustomer: true,
      descricao: 'Criação de logotipo',
      valor: 1250.5,
      codigoTributacao: '01.01.01',
    })
    await userEvent.click(screen.getByRole('button', { name: 'Baixar PDF' }))
    expect(open).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Baixar XML' }))
    await userEvent.click(
      screen.getByRole('button', { name: 'Emitir outra nota' })
    )
    expect(screen.getByLabelText('Descrição')).toHaveValue('')
  })

  it('emite para cliente salvo escolhido na busca', async () => {
    const { api } = renderApp('/notas/nova', undefined, routes())
    await userEvent.click(
      await screen.findByRole('radio', { name: 'Cliente salvo' })
    )
    await emit()
    expect(await screen.findByText('Escolha um cliente.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.type(
      screen.getByPlaceholderText('Nome, CPF ou CNPJ'),
      'padaria'
    )
    await userEvent.click(
      await screen.findByRole('option', { name: /Padaria Pão Dourado/ })
    )
    expect(screen.queryByText('Escolha um cliente.')).not.toBeInTheDocument()
    await fillService()
    await emit()
    expect(
      await screen.findByRole('heading', { name: 'Nota emitida' })
    ).toBeInTheDocument()
    expect(screen.getAllByText('Padaria Pão Dourado').length).toBeGreaterThan(0)
    expect(api.requests('POST /invoices')[0]?.body).toMatchObject({
      customerId: CUSTOMERS.find((c) => c.nome === 'Padaria Pão Dourado')?.id,
    })
  })

  it('valida antes de enviar', async () => {
    renderApp('/notas/nova')
    await screen.findByLabelText('CPF ou CNPJ')
    await emit()
    expect(
      await screen.findByText('Descreva o serviço prestado.')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Informe um valor maior que zero.')
    ).toBeInTheDocument()
    expect(
      screen.getByText('CPF ou CNPJ inválido. Confira o que foi digitado.')
    ).toBeInTheDocument()
  })

  it('mostra o motivo quando a Receita rejeita', async () => {
    renderApp(
      '/notas/nova',
      undefined,
      routes({
        'POST /invoices': apiError(422, 'NFS-e rejected by the national API', {
          invoiceId: 'invoice-23',
          code: 'E0310',
          reason:
            'E0310: código de tributação não permitido para o município do prestador.',
        }),
      })
    )
    await fillNewCustomer()
    await fillService()
    await emit()
    expect(
      await screen.findByText('A Receita recusou a nota')
    ).toBeInTheDocument()
    expect(screen.getByText(/E0310/)).toBeInTheDocument()
  })

  it('sem certificado avisa antes e depois de tentar', async () => {
    renderApp(
      '/notas/nova',
      undefined,
      routes({
        'GET /companies/me': makeCompany({
          hasCertificate: false,
          certificateExpiry: null,
        }),
        'POST /invoices': apiError(422, 'Company has no certificate', {
          code: 'CERTIFICATE_MISSING',
        }),
      })
    )
    expect(
      await screen.findByText('Envie o certificado digital antes de emitir')
    ).toBeInTheDocument()
    await fillNewCustomer()
    await fillService()
    await emit()
    expect(
      await screen.findByText('Falta enviar o certificado digital')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Enviar certificado' })
    ).toHaveAttribute('href', '/empresa')
  })

  it('"emitir de novo" chega com os dados da nota rejeitada', async () => {
    const rejected = INVOICES.find((i) => i.status === 'REJECTED')!
    renderApp({ pathname: '/notas/nova', state: { prefill: rejected } })
    expect(await screen.findByLabelText('Nome ou razão social')).toHaveValue(
      rejected.tomadorNome
    )
    expect(screen.getByLabelText('Descrição')).toHaveValue(rejected.descricao)
    expect(screen.getByLabelText(/Salvar este cliente/)).not.toBeChecked()
  })

  it('cliente novo com CNPJ vem preenchido pelo cadastro público', async () => {
    renderApp('/notas/nova')
    await userEvent.type(
      await screen.findByLabelText('CPF ou CNPJ'),
      '48291037000142'
    )
    await waitFor(() =>
      expect(screen.getByLabelText('Nome ou razão social')).toHaveValue(
        'MARINA COSTA FOTOGRAFIA 32145698700'
      )
    )
    expect(screen.getByLabelText(/E-mail/)).toHaveValue(
      'contato@marinacosta.com.br'
    )
  })

  it('tomador com CNPJ alfanumérico: aviso informativo e emissão normal', async () => {
    const { api } = renderApp('/notas/nova', undefined, routes())
    await userEvent.type(
      await screen.findByLabelText('CPF ou CNPJ'),
      '12abc34501de35'
    )
    expect(
      await screen.findByText(/segue o novo leiaute nacional da NFS-e/)
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByLabelText('Nome ou razão social')).not.toHaveValue('')
    )
    await fillService()
    await emit()
    expect(
      await screen.findByRole('heading', { name: 'Nota emitida' })
    ).toBeInTheDocument()
    expect(api.requests('POST /invoices')[0]?.body).toMatchObject({
      tomadorDocumento: '12ABC34501DE35',
    })
  })

  it('CNPJ só com números não mostra o aviso do leiaute novo', async () => {
    renderApp('/notas/nova')
    await userEvent.type(
      await screen.findByLabelText('CPF ou CNPJ'),
      '11444777000161'
    )
    await screen.findByText(/Preenchemos com o cadastro público/)
    expect(screen.queryByText(/novo leiaute nacional/)).not.toBeInTheDocument()
  })

  it('certificado vencido explica que precisa enviar um novo', async () => {
    renderApp(
      '/notas/nova',
      undefined,
      routes({
        'GET /companies/me': makeCompany({
          certificateExpiry: '2020-01-01T00:00:00Z',
        }),
        'POST /invoices': apiError(422, 'Company certificate is expired', {
          code: 'CERTIFICATE_EXPIRED',
          expiredAt: '2020-01-01T00:00:00Z',
        }),
      })
    )
    await fillNewCustomer()
    await fillService()
    await emit()
    expect(
      await screen.findByText('O certificado digital venceu')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Enviar certificado novo' })
    ).toHaveAttribute('href', '/empresa')
  })

  it('state do histórico com formato estranho é ignorado', async () => {
    renderApp({
      pathname: '/notas/nova',
      state: { customer: { foo: 1 }, prefill: 'x' },
    })
    expect(
      await screen.findByRole('radio', { name: 'Novo cliente' })
    ).toBeChecked()
    expect(screen.getByLabelText('Descrição')).toHaveValue('')
  })
})
