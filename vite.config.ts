import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // Production build is served from https://samborvadym.github.io/dynamic-input/
  base: command === 'build' ? '/dynamic-input/' : '/',
  plugins: [react(), tailwindcss()],
}))
