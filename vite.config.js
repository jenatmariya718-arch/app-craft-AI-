import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: Number(process.env.VITE_PORT) || 3000,
    host: '0.0.0.0',
    proxy: {
      '/api': 'http://localhost:8787'
    }
  }
})
