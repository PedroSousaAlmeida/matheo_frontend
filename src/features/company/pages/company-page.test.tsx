import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Company } from '@/features/company/types/company-types'
import type { StubRequest } from '@/tests/api-stub'
import { accountRoutes, daysFromNow, makeCompany } from '@/tests/fixtures'
import { pickMunicipality, renderApp } from '@/tests/test-utils'

/**
 * Empresa que responde ao PATCH com os dados novos, como a API real, e
 * devolve esses dados no GET seguinte.
 */
function editableCompany(initial: Company = makeCompany()) {
  let company = initial
  return accountRoutes({
    'GET /companies/me': () => company,
    'PATCH /companies/me': ({ body }: StubRequest) => {
      company = { ...company, ...(body as Partial<Company>) }
      return company
    },
    'PUT /companies/me/certificate': () => {
      company = {
        ...company,
        hasCertificate: true,
        certificateExpiry: daysFromNow(340),
      }
      return company
    },
  })
}

describe('Empresa', () => {
  it('mostra os dados e salva alterações (o CNPJ não muda)', async () => {
    const { api } = renderApp('/empresa', undefined, editableCompany())
    const name = await screen.findByLabelText('Razão social')
    const data = screen.getByRole('region', { name: 'Dados da empresa' })
    expect(within(data).getByText('45.723.174/0001-10')).toBeInTheDocument()
    const save = screen.getByRole('button', { name: 'Salvar alterações' })
    expect(save).toBeDisabled()
    await userEvent.clear(name)
    await userEvent.type(name, 'Ana Lima Estúdio')
    await userEvent.click(save)
    expect(await screen.findByText('Dados da empresa salvos')).toBeInTheDocument()
    const [patch] = api.requests('PATCH /companies/me')
    expect(patch?.body).toMatchObject({ razaoSocial: 'Ana Lima Estúdio' })
    expect(patch?.body).not.toHaveProperty('cnpj')
  })

  it('esvaziar um campo opcional limpa o valor no back', async () => {
    const { api } = renderApp('/empresa', undefined, editableCompany())
    await userEvent.clear(await screen.findByLabelText(/E-mail da empresa/))
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar alterações' })
    )
    await waitFor(() =>
      expect(api.requests('PATCH /companies/me')[0]?.body).toMatchObject({
        email: null,
      })
    )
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
    const { unmount } = renderApp(
      '/empresa',
      undefined,
      accountRoutes({
        'GET /companies/me': makeCompany({
          hasCertificate: false,
          certificateExpiry: null,
        }),
      })
    )
    expect(
      await screen.findByText('Nenhum certificado enviado')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Enviar certificado' })
    ).toBeInTheDocument()
    unmount()

    renderApp(
      '/empresa',
      undefined,
      accountRoutes({
        'GET /companies/me': makeCompany({
          certificateExpiry: '2020-01-10T12:00:00Z',
        }),
      })
    )
    expect(await screen.findByText('Vencido em 10/01/2020')).toBeInTheDocument()
  })

  it('troca o certificado com sucesso', async () => {
    const { api } = renderApp('/empresa', undefined, editableCompany())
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
    const [upload] = api.requests('PUT /companies/me/certificate')
    expect(upload?.body).toBeInstanceOf(FormData)
    expect((upload?.body as FormData).get('password')).toBe('nova')
  })

  it('troca o município pelo seletor de estado e cidade', async () => {
    const { api } = renderApp('/empresa', undefined, editableCompany())
    await waitFor(() =>
      expect(screen.getByLabelText('Município')).toHaveTextContent('São Paulo')
    )
    await pickMunicipality('RJ', 'Niterói')
    await userEvent.click(
      screen.getByRole('button', { name: 'Salvar alterações' })
    )
    await waitFor(() =>
      expect(api.requests('PATCH /companies/me')[0]?.body).toMatchObject({
        codigoMunicipio: '3303302',
      })
    )
  })
})
