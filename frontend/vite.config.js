import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Read API_* settings from .env files and the environment. They have no VITE_
  // prefix on purpose: only this dev server uses them, never the browser code.
  const env = loadEnv(mode, process.cwd(), 'API_')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      // The browser calls /api/... on this same origin, so CORS never comes up,
      // and the dev server forwards the request with the /api prefix removed:
      //   /api/courses?page=2  ->  http://localhost:8000/courses?page=2
      // `vite preview` uses this proxy too.
      proxy: {
        '/api': {
          target: env.API_PROXY_TARGET || 'http://localhost:8000',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
    // Vitest (npm test). Tests run in Node, with jsdom standing in for the
    // browser's DOM. fetch is replaced in every test, so no API is needed.
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.js',
    },
  }
})
