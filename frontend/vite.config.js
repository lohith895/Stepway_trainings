import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const frontendPort = Number(process.env.VITE_PORT) || 5176

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: frontendPort,
    proxy: {
      '/api': {
        target: 'http://localhost:8081',
        changeOrigin: true,
      },
    },
  },
})
