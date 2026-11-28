import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { createFakeUserManager, fakeOidcUser } from '@/tests/test-utils'
import CallbackPage from './callback-page'

function renderCallback(manager: ReturnType<typeof createFakeUserManager>) {
  return render(
    <MemoryRouter initialEntries={['/callback?code=abc']}>
      <Routes>
        <Route
          path="/callback"
          element={<CallbackPage manager={manager.manager} />}
        />
        <Route
          path="/notas"
          element={<p>tela de notas</p>}
        />
        <Route
          path="/entrar"
          element={<p>tela de login</p>}
        />
      </Routes>
    </MemoryRouter>
  )
}

describe('CallbackPage', () => {
  it('troca o código pelo token e volta para onde o usuário estava', async () => {
    const fake = createFakeUserManager(
      fakeOidcUser({ state: { returnTo: '/notas' } })
    )
    renderCallback(fake)
    expect(screen.getByRole('status')).toHaveTextContent('Entrando')
    expect(await screen.findByText('tela de notas')).toBeInTheDocument()
    expect(fake.fake.signinRedirectCallback).toHaveBeenCalledOnce()
  })

  it('explica a falha e oferece entrar de novo', async () => {
    const fake = createFakeUserManager()
    fake.fake.signinRedirectCallback.mockRejectedValueOnce(new Error('expirou'))
    renderCallback(fake)
    expect(
      await screen.findByRole('heading', { name: /Não conseguimos concluir/ })
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Entrar de novo' })).toHaveAttribute(
      'href',
      '/entrar'
    )
  })
})
