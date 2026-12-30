import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Plugin internal untuk menyuntikkan flag produksi window.__BEME_PROD__
 * secara akurat (true saat `vite build` / `vite preview`, false saat `vite dev`),
 * tanpa bergantung pada `process` atau `import.meta` di dalam src/main.jsx.
 */
function bemeEnvFlagPlugin() {
  return {
    name: 'beme-env-flag',
    transformIndexHtml(html, ctx) {
      const isProd = !ctx.server;
      if (html.includes('window.__BEME_PROD__')) return html;
      return html.replace(
        '</head>',
        `  <script>window.__BEME_PROD__ = ${isProd};</script>\n</head>`
      );
    },
  };
}

/**
 * Plugin internal tanpa dependensi tambahan:
 * Otomatis memindai seluruh file hasil build di folder dist/ (termasuk JS/CSS ber-hash)
 * lalu menyuntikkannya ke dalam dist/sw.js agar 100% tersedia offline sejak kunjungan pertama.
 */
function bemePrecachePlugin() {
  return {
    name: 'beme-precache-sw',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(distDir) || !fs.existsSync(swPath)) return;

      const files = [];
      const walk = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full);
          } else {
            const rel = './' + path.relative(distDir, full).replace(/\\/g, '/');
            if (rel !== './sw.js' && !rel.endsWith('.map')) {
              files.push(rel);
            }
          }
        }
      };

      walk(distDir);
      const uniqueList = Array.from(new Set(['./', './index.html', ...files]));
      const swContent = fs.readFileSync(swPath, 'utf-8');
      const updated = swContent.replace(
        /const PRECACHE_URLS\s*=\s*\[[\s\S]*?\];/,
        `const PRECACHE_URLS = ${JSON.stringify(uniqueList, null, 2)};`
      );
      fs.writeFileSync(swPath, updated, 'utf-8');
    },
  };
}

export default defineConfig({
  // Gunakan path relatif agar mulus di GitHub Pages subpath (/beme/) maupun root domain
  base: './',
  plugins: [react(), bemeEnvFlagPlugin(), bemePrecachePlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});