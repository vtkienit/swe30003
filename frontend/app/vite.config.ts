import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Enable React and Tailwind CSS during development and build
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
