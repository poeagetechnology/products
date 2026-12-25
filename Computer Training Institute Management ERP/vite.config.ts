import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom', 'zustand'],
          charts: ['recharts'],
          db: ['dexie', 'dexie-react-hooks'],
          docs: ['jspdf', 'jspdf-autotable', 'xlsx', 'papaparse'],
          editor: [
            '@codemirror/state',
            '@codemirror/view',
            '@codemirror/theme-one-dark',
            'codemirror',
          ],
        },
      },
    },
  },
});
