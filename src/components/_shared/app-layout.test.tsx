import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp, SIGNED_IN } from '@/tests/test-utils'

describe('Layout do app', () => {
  it('mostra a navegação e cumprimenta pelo primeiro nome', async () => {
    renderApp('/')
    expect(
      await screen.findByRole('heading', { name: 'Olá, Ana' })
    ).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Principal' })
    expect(within(nav).getByRole('link', { name: 'Início' })).toHaveAttribute(
      'aria-current',
      'page'
    )
  })

  it('sai da conta pelo menu do usuário', async () => {
    renderApp('/')
    const [menu] = await screen.findAllByRole('button', {
      name: 'Abrir menu da conta',
    })
    await userEvent.click(menu!)
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Sair' }))
    expect(SIGNED_IN.logout).toHaveBeenCalled()
  })

  it('troca o tema pelo menu do usuário', async () => {
    renderApp('/')
    const [menu] = await screen.findAllByRole('button', {
      name: 'Abrir menu da conta',
    })
    await userEvent.click(menu!)
    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Escuro' })
    )
    expect(document.documentElement).toHaveClass('dark')
  })

  it('mostra a página não encontrada para rota desconhecida', async () => {
    renderApp('/nao-existe')
    expect(
      await screen.findByRole('heading', { name: 'Página não encontrada' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Voltar para o início' })
    ).toHaveAttribute('href', '/')
  })

  it('cumprimenta mesmo sem nome no perfil', async () => {
    renderApp('/', { ...SIGNED_IN, user: null })
    expect(
      await screen.findByRole('heading', { name: 'Olá, você' })
    ).toBeInTheDocument()
  })
})
