import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './app'

async function start() {
  const root = document.getElementById('root')
  if (!root) throw new Error('Elemento #root não encontrado no index.html')
  // Checagem estática + import dinâmico: com a variável desligada o Vite
  // elimina a API falsa do build (nem o chunk é gerado).
  const auth =
    import.meta.env.VITE_API_MOCKS === 'true' ?
      (await import('./mocks/install-mocks')).installMocks()
    : undefined
  createRoot(root).render(
    <StrictMode>
      <App auth={auth} />
    </StrictMode>
  )
}

void start()
