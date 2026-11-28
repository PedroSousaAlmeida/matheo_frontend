import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import * as axiosClientModule from '@/lib/axios-client'
import { createFakeUserManager, fakeOidcUser } from '@/tests/test-utils'
import { useAuth } from './auth-context'
import { AuthProvider } from './auth-provider'

function Probe() {
  const { status, user, login, logout } = useAuth()
  return (
    <div>
      <p>status: {status}</p>
      <p>nome: {user?.name ?? '-'}</p>
      <button onClick={() => void login({ returnTo: '/notas' })}>entrar</button>
      <button onClick={() => void login({ signUp: true })}>cadastrar</button>
      <button onClick={() => void logout()}>sair</button>
    </div>
  )
}

describe('AuthProvider', () => {
  it('começa autenticado quando já existe sessão válida', async () => {
    const { manager } = createFakeUserManager(fakeOidcUser())
    render(
      <AuthProvider manager={manager}>
        <Probe />
      </AuthProvider>
    )
    expect(await screen.findByText('status: authenticated')).toBeInTheDocument()
    expect(screen.getByText('nome: Ana Paula Lima')).toBeInTheDocument()
  })

  it('trata sessão expirada como deslogado', async () => {
    const { manager } = createFakeUserManager(fakeOidcUser({ expired: true }))
    render(
      <AuthProvider manager={manager}>
        <Probe />
      </AuthProvider>
    )
    expect(await screen.findByText('status: anonymous')).toBeInTheDocument()
  })

  it('acompanha login e logout feitos pelo cliente OIDC', async () => {
    const { manager, emitLoaded, emitCleared } = createFakeUserManager()
    render(
      <AuthProvider manager={manager}>
        <Probe />
      </AuthProvider>
    )
    await screen.findByText('status: anonymous')
    act(() => emitLoaded(fakeOidcUser()))
    expect(screen.getByText('status: authenticated')).toBeInTheDocument()
    act(() => emitCleared())
    expect(screen.getByText('status: anonymous')).toBeInTheDocument()
  })

  it('redireciona para o provedor guardando a volta, e abre o cadastro', async () => {
    const { fake, manager } = createFakeUserManager()
    render(
      <AuthProvider manager={manager}>
        <Probe />
      </AuthProvider>
    )
    await userEvent.click(screen.getByRole('button', { name: 'entrar' }))
    expect(fake.signinRedirect).toHaveBeenCalledWith({
      state: { returnTo: '/notas' },
      prompt: undefined,
    })
    await userEvent.click(screen.getByRole('button', { name: 'cadastrar' }))
    expect(fake.signinRedirect).toHaveBeenLastCalledWith({
      state: { returnTo: '/' },
      prompt: 'create',
    })
    await userEvent.click(screen.getByRole('button', { name: 'sair' }))
    expect(fake.signoutRedirect).toHaveBeenCalledOnce()
  })

  it('entrega o token ao axios, renova o vencido e limpa a sessão num 401', async () => {
    const configure = vi.spyOn(axiosClientModule, 'configureAuth')
    const { fake, manager } = createFakeUserManager(fakeOidcUser())
    render(
      <AuthProvider manager={manager}>
        <Probe />
      </AuthProvider>
    )
    await waitFor(() => expect(configure).toHaveBeenCalled())
    const options = configure.mock.calls[0]?.[0]
    await expect(options?.getAccessToken()).resolves.toBe('token-de-teste')
    // Vencido: tenta renovar pelo refresh token antes de desistir.
    fake.getUser.mockResolvedValueOnce(fakeOidcUser({ expired: true }))
    fake.signinSilent.mockResolvedValueOnce(
      fakeOidcUser({ access_token: 'renovado' })
    )
    await expect(options?.getAccessToken()).resolves.toBe('renovado')
    fake.getUser.mockResolvedValueOnce(fakeOidcUser({ expired: true }))
    fake.signinSilent.mockRejectedValueOnce(new Error('refresh expirou'))
    await expect(options?.getAccessToken()).resolves.toBeNull()
    fake.getUser.mockResolvedValueOnce(null)
    await expect(options?.getAccessToken()).resolves.toBeNull()
    options?.onUnauthorized()
    expect(fake.removeUser).toHaveBeenCalledOnce()
  })

  it('useAuth fora do provider explica o erro', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Probe />)).toThrow(/AuthProvider/)
  })
})
