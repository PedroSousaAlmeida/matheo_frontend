import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MeiLimitCard } from './mei-limit-card'

const NOW = new Date(2026, 5, 30)

describe('MeiLimitCard', () => {
  it('dentro do ritmo mostra o uso e a projeção', () => {
    render(
      <MeiLimitCard
        total={20000}
        limit={81000}
        now={NOW}
      />
    )
    expect(screen.getByRole('meter')).toHaveAttribute(
      'aria-valuetext',
      '25% do teto'
    )
    expect(screen.getByText(/Mantendo o ritmo/)).toBeInTheDocument()
  })

  it('ritmo alto avisa o mês em que o teto seria passado', () => {
    render(
      <MeiLimitCard
        total={60000}
        limit={81000}
        now={NOW}
      />
    )
    expect(screen.getByText(/passa do teto em setembro/)).toBeInTheDocument()
  })

  it('teto ultrapassado não fala no futuro', () => {
    render(
      <MeiLimitCard
        total={90000}
        limit={81000}
        now={NOW}
      />
    )
    expect(screen.getByText(/Você já passou do teto/)).toBeInTheDocument()
    expect(screen.queryByText(/passa do teto em/)).not.toBeInTheDocument()
  })
})
