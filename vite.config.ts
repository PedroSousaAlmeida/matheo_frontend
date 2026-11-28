/// <reference types="vitest/config" />
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/tests/vitest.setup.ts'],
    testTimeout: 15_000,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    // Gate de 80% do vault (07-Padroes-de-Codigo/Testes). Fora da conta:
    // main.tsx, primitivos do shadcn (components/ui) e arquivos só de tipos.
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx',
        'src/vite-env.d.ts',
        'src/components/ui/**',
        'src/**/types/**',
        'src/**/index.ts',
        'src/tests/**',
        'src/**/*.{test,spec}.{ts,tsx}',
      ],
      reporter: ['text-summary', 'text'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
})
