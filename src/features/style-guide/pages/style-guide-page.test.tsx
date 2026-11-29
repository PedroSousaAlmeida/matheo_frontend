import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/tests/test-utils'

describe('Vitrine da identidade', () => {
  it('mostra os componentes e abre diálogo, menu e notificação', async () => {
    renderApp('/identidade')
    expect(
      await screen.findByRole('heading', { name: 'Identidade visual' })
    ).toBeInTheDocument()
    expect(screen.getAllByText('Emitida').length).toBeGreaterThan(0)

    await userEvent.click(screen.getByRole('checkbox'))
    expect(screen.getByRole('checkbox')).not.toBeChecked()

    await userEvent.click(screen.getByRole('button', { name: 'Abrir diálogo' }))
    expect(
      await screen.findByRole('dialog', { name: 'Cancelar esta nota?' })
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))

    await userEvent.click(screen.getByRole('button', { name: 'Abrir menu' }))
    expect(
      await screen.findByRole('menuitem', { name: 'Excluir' })
    ).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')

    await userEvent.click(
      screen.getByRole('button', { name: 'Mostrar notificação' })
    )
    expect(await screen.findByText('Nota emitida')).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'Notificação de erro' })
    )
    expect(
      await screen.findByText('Não foi possível cancelar')
    ).toBeInTheDocument()
  })
})
