import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');

  return {
    appType: 'mpa',
    base: './',
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    build: {
      outDir: 'site',
      emptyOutDir: true,
      rollupOptions: {
        input: {
          home: path.resolve(__dirname, 'index.html'),
          simulator: path.resolve(__dirname, 'simulator.html'),
          wealth: path.resolve(__dirname, 'wealth.html'),
          settle: path.resolve(__dirname, 'settle.html'),
          jatras: path.resolve(__dirname, 'jatras.html'),
          wonders: path.resolve(__dirname, 'wonders.html'),
          debate: path.resolve(__dirname, 'debate.html'),
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // Keep HMR optional because file watching is intentionally constrained here.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
