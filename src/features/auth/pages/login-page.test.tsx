import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp, SIGNED_IN, SIGNED_OUT } from '@/tests/test-utils'

describe('Login', () => {
  it('rota interna sem sessão leva para o login', async () => {
    renderApp('/', SIGNED_OUT)
    expect(
      await screen.findByRole('heading', { name: 'Entre na sua conta' })
    ).toBeInTheDocument()
  })

  it('Entrar e Criar conta levam ao provedor com a rota de volta', async () => {
    renderApp('/alguma-tela?x=1', SIGNED_OUT)
    await userEvent.click(await screen.findByRole('button', { name: 'Entrar' }))
    expect(SIGNED_OUT.login).toHaveBeenCalledWith({
      returnTo: '/alguma-tela?x=1',
    })
    await userEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
    expect(SIGNED_OUT.login).toHaveBeenLastCalledWith({
      returnTo: '/alguma-tela?x=1',
      signUp: true,
    })
  })

  it('quem já está logado sai do login direto para o app', async () => {
    renderApp('/entrar', SIGNED_IN)
    expect(
      await screen.findByRole('heading', { name: 'Olá, Ana' })
    ).toBeInTheDocument()
  })

  it('não mostra nada enquanto a sessão carrega', () => {
    renderApp('/', { ...SIGNED_OUT, status: 'loading' })
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })
})
