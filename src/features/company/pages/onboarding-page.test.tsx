import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { seed } from '@/mocks/mock-db'
import { pickMunicipality, renderApp } from '@/tests/test-utils'

const pfx = new File(['x'], 'empresa.pfx', { type: 'application/x-pkcs12' })

/** CNPJ fora do cadastro público (404): tudo à mão. */
async function fillCompany() {
  await userEvent.type(await screen.findByLabelText('CNPJ'), '52337715000138')
  expect(
    await screen.findByText(/Não achamos este CNPJ no cadastro público/)
  ).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('Razão social'), 'Minha MEI')
  await pickMunicipality('SP', 'São Paulo')
  await userEvent.type(screen.getByLabelText(/Telefone/), '11987654321')
}

describe('Onboarding', () => {
  it('sem empresa, qualquer tela leva ao onboarding', async () => {
    renderApp('/notas', undefined, seed('novo'))
    expect(
      await screen.findByRole('heading', { name: 'Dados da sua empresa' })
    ).toBeInTheDocument()
    expect(screen.getByText('Passo 1 de 2')).toBeInTheDocument()
  })

  it('valida os campos antes de enviar', async () => {
    renderApp('/comecar', undefined, seed('novo'))
    await userEvent.type(await screen.findByLabelText('CNPJ'), '11444777000162')
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar e continuar' })
    )
    expect(
      await screen.findByText('CNPJ inválido. Confira o que foi digitado.')
    ).toBeInTheDocument()
    expect(screen.getByText('Informe a razão social.')).toBeInTheDocument()
    expect(screen.getByText('Escolha o estado e a cidade.')).toBeInTheDocument()
  })

  it('cria a empresa, envia o certificado e entra no painel', async () => {
    const { db } = renderApp('/comecar', undefined, seed('novo'))
    await fillCompany()
    expect(screen.getByLabelText('CNPJ')).toHaveValue('52.337.715/0001-38')
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar e continuar' })
    )

    expect(
      await screen.findByRole('heading', { name: 'Certificado digital' })
    ).toBeInTheDocument()
    expect(db.company).toMatchObject({
      cnpj: '52337715000138',
      codigoMunicipio: '3550308',
      telefone: '11987654321',
    })

    await userEvent.click(
      screen.getByRole('button', { name: 'Enviar e concluir' })
    )
    expect(
      await screen.findByText('Escolha o arquivo do certificado.')
    ).toBeInTheDocument()

    await userEvent.upload(screen.getByLabelText(/Arraste o arquivo/), pfx)
    expect(screen.getByText('empresa.pfx')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Senha do certificado'), 'segredo')
    await userEvent.click(
      screen.getByRole('button', { name: 'Enviar e concluir' })
    )
    expect(
      await screen.findByRole('heading', { name: 'Olá, Ana' })
    ).toBeInTheDocument()
    expect(db.company?.hasCertificate).toBe(true)
  })

  it('certificado pode ficar para depois', async () => {
    const db = seed('completo')
    db.company!.hasCertificate = false
    renderApp('/comecar', undefined, db)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Fazer depois' })
    )
    expect(
      await screen.findByRole('heading', { name: 'Olá, Ana' })
    ).toBeInTheDocument()
  })

  it('senha errada do certificado explica o problema', async () => {
    const db = seed('completo')
    db.company!.hasCertificate = false
    renderApp('/comecar', undefined, db)
    await userEvent.upload(await screen.findByLabelText(/Arraste o arquivo/), pfx)
    await userEvent.type(screen.getByLabelText('Senha do certificado'), 'errada')
    await userEvent.click(
      screen.getByRole('button', { name: 'Enviar e concluir' })
    )
    expect(
      await screen.findByText(/A senha não abre este certificado/)
    ).toBeInTheDocument()
  })

  it('recusa arquivo que não é certificado A1', async () => {
    const db = seed('completo')
    db.company!.hasCertificate = false
    renderApp('/comecar', undefined, db)
    const input = await screen.findByLabelText(/Arraste o arquivo/)
    await userEvent.upload(input, new File(['x'], 'foto.png'), {
      applyAccept: false,
    })
    expect(
      await screen.findByText('O certificado A1 é um arquivo .pfx ou .p12.')
    ).toBeInTheDocument()
  })

  it('CNPJ já cadastrado mostra aviso', async () => {
    const db = seed('novo')
    renderApp('/comecar', undefined, db)
    await fillCompany()
    db.company = seed('completo').company
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar e continuar' })
    )
    expect(await screen.findByText(/já está cadastrado/)).toBeInTheDocument()
  })

  it('quem já terminou o onboarding vai para o painel', async () => {
    renderApp('/comecar')
    expect(
      await screen.findByRole('heading', { name: 'Olá, Ana' })
    ).toBeInTheDocument()
  })

  it('CNPJ de MEI preenche razão social, município, e-mail e telefone', async () => {
    const { db } = renderApp('/comecar', undefined, seed('novo'))
    await userEvent.type(await screen.findByLabelText('CNPJ'), '48291037000142')
    expect(
      await screen.findByText(/Preenchemos com o cadastro público/)
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByLabelText('Razão social')).toHaveValue(
        'MARINA COSTA FOTOGRAFIA 32145698700'
      )
    )
    expect(await screen.findByLabelText('Município')).toHaveTextContent(
      'Campinas'
    )
    expect(screen.getByLabelText(/E-mail da empresa/)).toHaveValue(
      'contato@marinacosta.com.br'
    )
    expect(screen.getByLabelText(/Telefone/)).toHaveValue('(19) 98877-6655')
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar e continuar' })
    )
    await screen.findByRole('heading', { name: 'Certificado digital' })
    expect(db.company).toMatchObject({ codigoMunicipio: '3509502' })
  })

  it('trocar de CNPJ troca o que veio da consulta e mostra o aviso', async () => {
    renderApp('/comecar', undefined, seed('novo'))
    const cnpj = await screen.findByLabelText('CNPJ')
    await userEvent.type(cnpj, '48291037000142')
    await screen.findByText(/Preenchemos com o cadastro público/)
    await userEvent.clear(cnpj)
    await userEvent.type(cnpj, '27551983000100')
    expect(
      await screen.findByText(/saiu do MEI em 31\/12\/2025/)
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByLabelText('Razão social')).toHaveValue(
        'CARLA MENDES ESTETICA 45678912300'
      )
    )
    expect(screen.getByLabelText(/E-mail da empresa/)).toHaveValue('')
    expect(await screen.findByLabelText('Município')).toHaveTextContent(
      'Rio de Janeiro'
    )
  })

  it('o que a pessoa digitou não é sobrescrito pela consulta', async () => {
    renderApp('/comecar', undefined, seed('novo'))
    await userEvent.type(await screen.findByLabelText('Razão social'), 'Meu nome')
    await userEvent.type(screen.getByLabelText('CNPJ'), '48291037000142')
    await screen.findByText(/Preenchemos com o cadastro público/)
    expect(screen.getByLabelText('Razão social')).toHaveValue('Meu nome')
  })

  it('sem município no cadastro público, pede para escolher', async () => {
    renderApp('/comecar', undefined, seed('novo'))
    await userEvent.type(await screen.findByLabelText('CNPJ'), '61330842000104')
    expect(
      await screen.findByText(/Não identificamos o município/)
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Município')).toHaveTextContent('Cidade')
  })

  it('consulta fora do ar libera o preenchimento à mão', async () => {
    renderApp('/comecar', undefined, seed('novo'))
    await userEvent.type(await screen.findByLabelText('CNPJ'), '99999999000191')
    expect(
      await screen.findByText(/A consulta do CNPJ está fora do ar agora/)
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Razão social')).toBeEnabled()
  })

  it('aceita CNPJ com letras, em maiúsculas, e consulta o cadastro', async () => {
    const { db } = renderApp('/comecar', undefined, seed('novo'))
    const cnpj = await screen.findByLabelText('CNPJ')
    await userEvent.type(cnpj, '12abc34501de35')
    expect(cnpj).toHaveValue('12.ABC.345/01DE-35')
    await waitFor(() =>
      expect(screen.getByLabelText('Razão social')).toHaveValue(
        'LUCAS PRADO DESIGN 74185296300'
      )
    )
    await waitFor(() =>
      expect(screen.getByLabelText('Município')).toHaveTextContent('Curitiba')
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar e continuar' })
    )
    await screen.findByRole('heading', { name: 'Certificado digital' })
    expect(db.company?.cnpj).toBe('12ABC34501DE35')
  })

  it('lista de cidades fora do ar vira código IBGE digitado, sem bloquear', async () => {
    const { db } = renderApp('/comecar', undefined, seed('novo'))
    await userEvent.type(await screen.findByLabelText('CNPJ'), '52337715000138')
    await userEvent.type(screen.getByLabelText('Razão social'), 'Minha MEI')
    await userEvent.click(screen.getByRole('combobox', { name: 'Estado' }))
    await userEvent.click(await screen.findByRole('option', { name: 'RR' }))
    expect(
      await screen.findByText(/lista de cidades está fora do ar/)
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Tentar de novo' })
    ).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Município'), '1400100')
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar e continuar' })
    )
    await screen.findByRole('heading', { name: 'Certificado digital' })
    expect(db.company?.codigoMunicipio).toBe('1400100')
  })

  it('sem cidade escolhida, o foco vai para o estado', async () => {
    renderApp('/comecar', undefined, seed('novo'))
    await userEvent.type(await screen.findByLabelText('CNPJ'), '52337715000138')
    await userEvent.type(screen.getByLabelText('Razão social'), 'Minha MEI')
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar e continuar' })
    )
    expect(
      await screen.findByText('Escolha o estado e a cidade.')
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Estado' })).toHaveFocus()
    )
  })
})
