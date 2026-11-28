import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './app'

describe('App', () => {
  it('sobe com todos os providers e cai no login sem sessão', async () => {
    window.history.pushState({}, '', '/')
    render(<App />)
    expect(
      await screen.findByRole('heading', { name: 'Entre na sua conta' })
    ).toBeInTheDocument()
  })
})
