import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Configuración de Vite.js con Proxy Reverso hacia Django REST Framework
const backendTarget = process.env.VITE_BACKEND_URL || 'http://backend:8000'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    watch: {
      usePolling: true,
    },
    proxy: {
      '/api': {
        target: backendTarget,
        changeOrigin: true,
        secure: false,
      },
      '/accounts/api': {
        target: backendTarget,
        changeOrigin: true,
        secure: false,
      },
      '/static': {
        target: backendTarget,
        changeOrigin: true,
      },
    },
  },
})
