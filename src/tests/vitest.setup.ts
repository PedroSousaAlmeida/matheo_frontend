import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, expect, vi } from 'vitest'
import { takeUnhandledRequests } from './test-utils'

afterEach(() => {
  // Tela que chamou uma rota sem resposta no teste: o teste está incompleto.
  expect(takeUnhandledRequests(), 'chamadas sem resposta no teste').toEqual([])
  cleanup()
  vi.restoreAllMocks()
  localStorage.clear()
})

// jsdom não implementa estas APIs, usadas pelo Radix e pelo next-themes.
window.HTMLElement.prototype.hasPointerCapture ??= () => false
window.HTMLElement.prototype.setPointerCapture ??= () => {}
window.HTMLElement.prototype.releasePointerCapture ??= () => {}
window.HTMLElement.prototype.scrollIntoView ??= () => {}
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  onchange: null,
  dispatchEvent: () => false,
})) as typeof window.matchMedia
window.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Download de PDF/XML: jsdom não cria URLs de Blob nem abre abas.
URL.createObjectURL ??= () => 'blob:teste'
URL.revokeObjectURL ??= () => {}
window.open = () => null
