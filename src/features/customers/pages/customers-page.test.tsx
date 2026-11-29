import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { seed } from '@/mocks/mock-db'
import { renderApp } from '@/tests/test-utils'

const rows = () => screen.getAllByRole('row').slice(1)

async function openActions(name: string) {
  await userEvent.click(
    await screen.findByRole('button', { name: `Ações para ${name}` })
  )
}

describe('Clientes', () => {
  it('lista os clientes em ordem de nome', async () => {
    renderApp('/clientes')
    await waitFor(() => expect(rows()).toHaveLength(7))
    expect(rows()[0]).toHaveTextContent('Agência Kappa Digital')
    expect(rows()[0]).toHaveTextContent('7K.3MP.9Q2/000A-09')
    expect(screen.getByText('1–7 de 7')).toBeInTheDocument()
  })

  it('busca por nome e por CNPJ com máscara', async () => {
    renderApp('/clientes')
    const search = await screen.findByRole('searchbox', {
      name: 'Buscar clientes',
    })
    await userEvent.type(search, '11.444.777')
    await waitFor(() => expect(rows()).toHaveLength(1))
    expect(rows()[0]).toHaveTextContent('Padaria Pão Dourado')
    await userEvent.clear(search)
    await userEvent.type(search, 'ninguém')
    expect(
      await screen.findByRole('heading', { name: 'Nenhum cliente encontrado' })
    ).toBeInTheDocument()
  })

  it('cadastra um cliente novo', async () => {
    const { db } = renderApp('/clientes')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Novo cliente' })
    )
    const dialog = await screen.findByRole('dialog', { name: 'Novo cliente' })
    await userEvent.type(
      within(dialog).getByLabelText('CPF ou CNPJ'),
      '15350946056'
    )
    await userEvent.type(
      within(dialog).getByLabelText('Nome ou razão social'),
      'Bia Costa'
    )
    await userEvent.type(within(dialog).getByLabelText(/Telefone/), '11987654321')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cadastrar cliente' })
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    )
    expect(db.customers.find((c) => c.nome === 'Bia Costa')).toMatchObject({
      documento: '15350946056',
      telefone: '11987654321',
      email: null,
    })
    await waitFor(() => expect(rows()).toHaveLength(8))
  })

  it('documento já cadastrado aparece no campo', async () => {
    renderApp('/clientes')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Novo cliente' })
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(
      within(dialog).getByLabelText('CPF ou CNPJ'),
      '11444777000161'
    )
    await userEvent.type(
      within(dialog).getByLabelText('Nome ou razão social'),
      'Outra'
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cadastrar cliente' })
    )
    expect(
      await within(dialog).findByText('Já existe um cliente com este CPF/CNPJ.')
    ).toBeInTheDocument()
  })

  it('valida antes de enviar', async () => {
    renderApp('/clientes')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Novo cliente' })
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cadastrar cliente' })
    )
    expect(
      await within(dialog).findByText(
        'CPF ou CNPJ inválido. Confira o que foi digitado.'
      )
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText('Informe o nome do cliente.')
    ).toBeInTheDocument()
  })

  it('edita e limpa o e-mail', async () => {
    const { db } = renderApp('/clientes')
    await openActions('Padaria Pão Dourado')
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Editar' }))
    const dialog = await screen.findByRole('dialog', { name: 'Editar cliente' })
    expect(within(dialog).getByLabelText('CPF ou CNPJ')).toHaveValue(
      '11.444.777/0001-61'
    )
    await userEvent.clear(within(dialog).getByLabelText(/E-mail/))
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Salvar alterações' })
    )
    await waitFor(() =>
      expect(
        db.customers.find((c) => c.nome === 'Padaria Pão Dourado')?.email
      ).toBeNull()
    )
  })

  it('exclui depois de confirmar, sem apagar as notas', async () => {
    const { db } = renderApp('/clientes')
    const invoices = db.invoices.length
    await openActions('Oficina do Zé Ltda')
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Excluir' })
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'Excluir Oficina do Zé Ltda?',
    })
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Excluir cliente' })
    )
    await waitFor(() => expect(rows()).toHaveLength(6))
    expect(db.invoices).toHaveLength(invoices)
  })

  it('teste vencido avisa ao tentar excluir', async () => {
    const db = seed('completo')
    db.company!.trialEndsAt = '2020-01-01T00:00:00Z'
    renderApp('/clientes', undefined, db)
    await openActions('Oficina do Zé Ltda')
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Excluir' })
    )
    await userEvent.click(
      await screen.findByRole('button', { name: 'Excluir cliente' })
    )
    expect(
      await screen.findByText('Não foi possível excluir')
    ).toBeInTheDocument()
  })

  it('teste vencido avisa ao tentar cadastrar', async () => {
    const db = seed('completo')
    db.company!.trialEndsAt = '2020-01-01T00:00:00Z'
    renderApp('/clientes', undefined, db)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Novo cliente' })
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(
      within(dialog).getByLabelText('CPF ou CNPJ'),
      '15350946056'
    )
    await userEvent.type(
      within(dialog).getByLabelText('Nome ou razão social'),
      'Bia'
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cadastrar cliente' })
    )
    expect(
      await within(dialog).findByText(/período de teste acabou/)
    ).toBeInTheDocument()
  })

  it('"Emitir nota" abre a emissão com o cliente escolhido', async () => {
    renderApp('/clientes')
    await openActions('Clínica Bem Viver')
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Emitir nota' })
    )
    expect(
      await screen.findByRole('heading', { name: 'Emitir nota' })
    ).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Cliente salvo' })).toBeChecked()
    expect(screen.getByRole('combobox')).toHaveTextContent('Clínica Bem Viver')
  })

  it('sem clientes convida a cadastrar o primeiro', async () => {
    const db = seed('completo')
    db.customers = []
    renderApp('/clientes', undefined, db)
    expect(
      await screen.findByRole('button', { name: 'Cadastrar primeiro cliente' })
    ).toBeInTheDocument()
  })

  it('falha ao carregar mostra o erro', async () => {
    const db = seed('completo')
    const { db: live } = renderApp('/empresa', undefined, db)
    await screen.findByLabelText('Razão social')
    live.company = null
    const nav = screen.getByRole('navigation', { name: 'Principal' })
    await userEvent.click(within(nav).getByRole('link', { name: 'Clientes' }))
    expect(
      await screen.findByText('Não foi possível carregar os clientes')
    ).toBeInTheDocument()
  })

  it('CNPJ do cliente preenche nome e avisa se está baixado', async () => {
    renderApp('/clientes')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Novo cliente' })
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(
      within(dialog).getByLabelText('CPF ou CNPJ'),
      '30184756000107'
    )
    await waitFor(() =>
      expect(within(dialog).getByLabelText('Nome ou razão social')).toHaveValue(
        'BRUNO ALVES REFORMAS 98765432100'
      )
    )
    expect(within(dialog).getByText(/situação BAIXADA/)).toBeInTheDocument()
  })

  it('aviso que não é grave (não é MEI) não aparece no cadastro de cliente', async () => {
    const db = seed('completo')
    db.customers = db.customers.filter((c) => c.documento !== '11444777000161')
    renderApp('/clientes', undefined, db)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Novo cliente' })
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(
      within(dialog).getByLabelText('CPF ou CNPJ'),
      '11444777000161'
    )
    await waitFor(() =>
      expect(within(dialog).getByLabelText(/E-mail/)).toHaveValue(
        'financeiro@paodourado.com.br'
      )
    )
    expect(
      within(dialog).queryByText(/não aparece como MEI/)
    ).not.toBeInTheDocument()
  })

  it('na edição, o nome cadastrado não é trocado pela consulta', async () => {
    renderApp('/clientes')
    await openActions('Padaria Pão Dourado')
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Editar' }))
    const dialog = await screen.findByRole('dialog', { name: 'Editar cliente' })
    expect(
      within(dialog).queryByText(/Consultando o CNPJ/)
    ).not.toBeInTheDocument()
    expect(within(dialog).getByLabelText('Nome ou razão social')).toHaveValue(
      'Padaria Pão Dourado'
    )
  })

  it('busca cliente pelo começo do CNPJ com letras, sem diferenciar maiúsculas', async () => {
    renderApp('/clientes')
    await userEvent.type(
      await screen.findByRole('searchbox', { name: 'Buscar clientes' }),
      '7k.3mp'
    )
    await waitFor(() => expect(rows()).toHaveLength(1))
    expect(rows()[0]).toHaveTextContent('Agência Kappa Digital')
  })

  it('página além do fim volta para a última página, sem dizer que não há clientes', async () => {
    renderApp('/clientes?pagina=9')
    await waitFor(() => expect(rows()).toHaveLength(7))
    expect(
      screen.queryByRole('heading', { name: /ainda não cadastrou/ })
    ).not.toBeInTheDocument()
  })

  it('trocar o CNPJ troca o nome que veio da consulta anterior', async () => {
    const db = seed('completo')
    db.customers = db.customers.filter((c) => c.documento !== '11444777000161')
    renderApp('/clientes', undefined, db)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Novo cliente' })
    )
    const dialog = await screen.findByRole('dialog')
    const doc = within(dialog).getByLabelText('CPF ou CNPJ')
    const nome = within(dialog).getByLabelText('Nome ou razão social')
    await userEvent.type(doc, '30184756000107')
    await waitFor(() =>
      expect(nome).toHaveValue('BRUNO ALVES REFORMAS 98765432100')
    )
    await userEvent.clear(doc)
    await userEvent.type(doc, '11444777000161')
    await waitFor(() => expect(nome).toHaveValue('PADARIA PAO DOURADO LTDA'))
  })

  it('com nome e e-mail já digitados, diz só que achou o CNPJ', async () => {
    const db = seed('completo')
    db.customers = db.customers.filter((c) => c.documento !== '11444777000161')
    renderApp('/clientes', undefined, db)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Novo cliente' })
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.type(
      within(dialog).getByLabelText('Nome ou razão social'),
      'Padaria'
    )
    await userEvent.type(
      within(dialog).getByLabelText(/E-mail/),
      'eu@padaria.com'
    )
    await userEvent.type(
      within(dialog).getByLabelText('CPF ou CNPJ'),
      '11444777000161'
    )
    expect(
      await within(dialog).findByText('CNPJ encontrado no cadastro público.')
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Nome ou razão social')).toHaveValue(
      'Padaria'
    )
  })
})
