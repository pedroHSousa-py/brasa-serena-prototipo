import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { publicBoundary } from './public-boundary.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  cacheDir: mode.endsWith('-test') ? `node_modules/.vite-${mode}` : undefined,
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), publicBoundary()],
}))
