import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('recharts')) return 'charts'
            if (id.includes('exceljs')) return 'excel'
            if (id.includes('jspdf')) return 'pdf'
            if (id.includes('dexie')) return 'dexie'
            if (id.includes('@tanstack/react-table')) return 'table'
            if (id.includes('lucide-react')) return 'icons'
            if (id.includes('react-router')) return 'router'
          }
          return undefined
        },
      },
    },
  },
})
