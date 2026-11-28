import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { seed } from '@/mocks/mock-db'
import { pickMunicipality, renderApp } from '@/tests/test-utils'

describe('Empresa', () => {
  it('mostra os dados e salva alterações (o CNPJ não muda)', async () => {
    const { db } = renderApp('/empresa')
    const name = await screen.findByLabelText('Razão social')
    const data = screen.getByRole('region', { name: 'Dados da empresa' })
    expect(within(data).getByText('45.723.174/0001-10')).toBeInTheDocument()
    const save = screen.getByRole('button', { name: 'Salvar alterações' })
    expect(save).toBeDisabled()
    await userEvent.clear(name)
    await userEvent.type(name, 'Ana Lima Estúdio')
    await userEvent.click(save)
    expect(await screen.findByText('Dados da empresa salvos')).toBeInTheDocument()
    expect(db.company?.razaoSocial).toBe('Ana Lima Estúdio')
    expect(db.company?.cnpj).toBe('45723174000110')
  })

  it('esvaziar um campo opcional limpa o valor no back', async () => {
    const { db } = renderApp('/empresa')
    await userEvent.clear(await screen.findByLabelText(/E-mail da empresa/))
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar alterações' })
    )
    await waitFor(() => expect(db.company?.email).toBeNull())
    expect(screen.getByLabelText(/E-mail da empresa/)).toHaveValue('')
  })

  it('certificado perto do vencimento pode ser trocado', async () => {
    renderApp('/empresa')
    expect(await screen.findByText(/faltam 24 dias/)).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'Trocar certificado' })
    )
    expect(screen.getByLabelText('Senha do certificado')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(
      screen.queryByLabelText('Senha do certificado')
    ).not.toBeInTheDocument()
  })

  it('sem certificado já mostra o envio; vencido avisa a data', async () => {
    const missing = seed('completo')
    missing.company!.hasCertificate = false
    const { unmount } = renderApp('/empresa', undefined, missing)
    expect(
      await screen.findByText('Nenhum certificado enviado')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Enviar certificado' })
    ).toBeInTheDocument()
    unmount()

    const expired = seed('completo')
    expired.company!.certificateExpiry = '2020-01-10T12:00:00Z'
    renderApp('/empresa', undefined, expired)
    expect(await screen.findByText('Vencido em 10/01/2020')).toBeInTheDocument()
  })

  it('troca o certificado com sucesso', async () => {
    const db = seed('completo')
    renderApp('/empresa', undefined, db)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Trocar certificado' })
    )
    await userEvent.upload(
      screen.getByLabelText(/Arraste o arquivo/),
      new File(['x'], 'novo.p12')
    )
    await userEvent.type(screen.getByLabelText('Senha do certificado'), 'nova')
    await userEvent.click(
      screen.getByRole('button', { name: 'Enviar novo certificado' })
    )
    expect(
      await screen.findByRole('button', { name: 'Trocar certificado' })
    ).toBeInTheDocument()
    expect(screen.queryByText(/faltam/)).not.toBeInTheDocument()
  })

  it('troca o município pelo seletor de estado e cidade', async () => {
    const { db } = renderApp('/empresa')
    await waitFor(() =>
      expect(screen.getByLabelText('Município')).toHaveTextContent('São Paulo')
    )
    await pickMunicipality('RJ', 'Niterói')
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar alterações' })
    )
    await waitFor(() => expect(db.company?.codigoMunicipio).toBe('3303302'))
  })
})
