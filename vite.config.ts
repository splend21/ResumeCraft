import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 3000,
    open: false,
  },
  build: {
    outDir: 'build',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('react-grid-layout') || id.includes('react-resizable') || id.includes('react-draggable')) {
            return 'grid-vendor';
          }
          if (id.includes('markdown-it') || id.includes('dompurify')) {
            return 'markdown-vendor';
          }
          if (id.includes('@radix-ui') || id.includes('lucide-react') || id.includes('sonner')) {
            return 'ui-vendor';
          }
        },
      },
    },
  },
});
