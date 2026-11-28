import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { axiosClient } from '@/lib/axios-client'
import { RequireCompany } from './require-company'

function renderWithStatus(status: number) {
  const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
    throw new AxiosError(
      'x',
      'ERR',
      config,
      {},
      {
        status,
        statusText: '',
        headers: {},
        config,
        data: { statusCode: status, message: 'x', requestId: 'r' },
      }
    )
  })
  axiosClient.defaults.adapter = adapter
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const onError = vi.fn()
  const view = render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <Routes>
          <Route
            element={<RequireCompany />}
            errorElement={null}
          >
            <Route
              index
              element={<p>app</p>}
            />
          </Route>
          <Route
            path="/comecar"
            element={<p>onboarding</p>}
          />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>
  )
  return { ...view, adapter, onError }
}

describe('RequireCompany', () => {
  it('404 leva ao onboarding', async () => {
    renderWithStatus(404)
    expect(await screen.findByText('onboarding')).toBeInTheDocument()
  })

  it('401 não mostra nada: o RequireAuth cuida do login', async () => {
    const { container, adapter } = renderWithStatus(401)
    await waitFor(() => expect(adapter).toHaveBeenCalled())
    await waitFor(() => expect(container).toBeEmptyDOMElement())
    expect(screen.queryByText('app')).not.toBeInTheDocument()
  })
})
