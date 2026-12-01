import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// A relative base lets the same build run from GitHub Pages (a sub-path) and from a local file.
export default defineConfig({
  base: './',
  plugins: [react()],
})
