import { defineConfig } from 'vite'

// Local development and saved comparison builds retain their relative URLs.
export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/traces-of-a-human-hand/' : './',
}))
