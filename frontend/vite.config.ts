import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('lucide-react')) return 'icons';
            if (id.includes('@tanstack') || id.includes('axios')) return 'data';
            if (id.includes('zod') || id.includes('react-hook-form')) return 'forms';
            return 'vendor';
          }
        },
      },
    },
  },
});
