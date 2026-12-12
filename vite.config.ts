/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Configured for GitHub Pages deployment at https://<user>.github.io/clue-detective-card/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/clue-detective-card/' : '/',
  plugins: [react(), tailwindcss()],
  test: {
    globals: true,
    environment: 'jsdom',
  },
}));
