import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  main: {},
  preload: {
    build: {
      rollupOptions: {
        input: {
          // Ponte do app (window.api)
          index: resolve(__dirname, 'src/preload/index.ts'),
          // Páginas do navegador integrado (só avisa a seleção de texto)
          'navegador-pagina': resolve(__dirname, 'src/preload/navegador-pagina.ts')
        }
      }
    }
  },
  renderer: {
    resolve: {
      alias: { '@': resolve(__dirname, 'src/renderer/src') }
    },
    plugins: [react(), tailwindcss()]
  }
})
