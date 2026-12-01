import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    tailwindcss(), 
    react()
  ],
  server: {
    proxy: {
      '/api/binance': {
        // ZMIANA: Uderzamy w publiczny klaster danych wolny od blokad
        target: 'https://data-api.binance.vision', 
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/binance/, '')
      }
    }
  }
})