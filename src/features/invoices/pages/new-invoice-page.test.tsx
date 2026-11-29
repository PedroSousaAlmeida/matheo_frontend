import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { seed } from '@/mocks/mock-db'
import { renderApp } from '@/tests/test-utils'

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
    renderApp('/notas/nova')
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
    const { db } = renderApp('/notas/nova')
    const customers = db.customers.length
    await fillNewCustomer()
    await fillService()
    await emit()
    expect(
      await screen.findByRole('heading', { name: 'Nota emitida' })
    ).toBeInTheDocument()
    expect(db.customers).toHaveLength(customers + 1)
    await userEvent.click(screen.getByRole('button', { name: 'Baixar PDF' }))
    expect(open).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Baixar XML' }))
    await userEvent.click(
      screen.getByRole('button', { name: 'Emitir outra nota' })
    )
    expect(screen.getByLabelText('Descrição')).toHaveValue('')
  })

  it('emite para cliente salvo escolhido na busca', async () => {
    renderApp('/notas/nova')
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
    renderApp('/notas/nova')
    await fillNewCustomer()
    await fillService('rejeitar este serviço')
    await emit()
    expect(
      await screen.findByText('A Receita recusou a nota')
    ).toBeInTheDocument()
    expect(screen.getByText(/E0310/)).toBeInTheDocument()
  })

  it('sem certificado avisa antes e depois de tentar', async () => {
    const db = seed('completo')
    db.company!.hasCertificate = false
    renderApp('/notas/nova', undefined, db)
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
    const db = seed('completo')
    const rejected = db.invoices.find((i) => i.status === 'REJECTED')!
    renderApp(
      { pathname: '/notas/nova', state: { prefill: rejected } },
      undefined,
      db
    )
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
    const { db } = renderApp('/notas/nova')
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
    expect(db.invoices[0]?.tomadorDocumento).toBe('12ABC34501DE35')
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
    const db = seed('completo')
    db.company!.certificateExpiry = '2020-01-01T00:00:00Z'
    renderApp('/notas/nova', undefined, db)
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
