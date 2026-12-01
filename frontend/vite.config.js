import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '..', '')
  const apiPort = env.VITE_API_PORT || '5000'

  return {
    plugins: [react()],
    envDir: '..',
    server: {
      proxy: {
        '/api': `http://localhost:${apiPort}`
      }
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true
    }
  }
})
