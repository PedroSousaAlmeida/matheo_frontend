import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { seed } from '@/mocks/mock-db'
import { renderApp } from '@/tests/test-utils'

const pfx = new File(['x'], 'empresa.pfx', { type: 'application/x-pkcs12' })

async function fillCompany() {
  await userEvent.type(await screen.findByLabelText('CNPJ'), '11444777000161')
  await userEvent.type(screen.getByLabelText('Razão social'), 'Minha MEI')
  await userEvent.type(
    screen.getByLabelText('Código do município (IBGE)'),
    '3550308'
  )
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
      await screen.findByText('CNPJ inválido. Confira os números.')
    ).toBeInTheDocument()
    expect(screen.getByText('Informe a razão social.')).toBeInTheDocument()
    expect(
      screen.getByText('O código do município tem 7 números.')
    ).toBeInTheDocument()
  })

  it('cria a empresa, envia o certificado e entra no painel', async () => {
    const { db } = renderApp('/comecar', undefined, seed('novo'))
    await fillCompany()
    expect(screen.getByLabelText('CNPJ')).toHaveValue('11.444.777/0001-61')
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar e continuar' })
    )

    expect(
      await screen.findByRole('heading', { name: 'Certificado digital' })
    ).toBeInTheDocument()
    expect(db.company).toMatchObject({
      cnpj: '11444777000161',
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
})
