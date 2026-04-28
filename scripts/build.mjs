import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rmSync } from 'node:fs';

import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { build, loadEnv } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const mode = process.env.NODE_ENV === 'production' ? 'production' : 'production';
const env = loadEnv(mode, rootDir, '');

const pages = [
  ['home', 'index.html'],
  ['simulator', 'simulator.html'],
  ['wealth', 'wealth.html'],
  ['settle', 'settle.html'],
  ['jatras', 'jatras.html'],
  ['wonders', 'wonders.html'],
  ['debate', 'debate.html'],
];

rmSync(path.join(rootDir, 'site'), { recursive: true, force: true });

for (const [name, htmlFile] of pages) {
  await build({
    root: rootDir,
    appType: 'mpa',
    base: './',
    plugins: [react(), tailwindcss(), viteSingleFile()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    build: {
      assetsInlineLimit: 100000000,
      outDir: 'site',
      emptyOutDir: false,
      cssCodeSplit: false,
      rollupOptions: {
        input: path.join(rootDir, htmlFile),
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  console.log(`Built ${name} -> site/${htmlFile}`);
}
