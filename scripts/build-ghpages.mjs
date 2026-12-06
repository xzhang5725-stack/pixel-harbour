// 构建 GitHub Pages 专用产物：干净链接，跨域调用平台后端。
// 用法：node scripts/build-ghpages.mjs
import { build } from 'vite';
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const webDir = resolve(root, 'web');
const outDir = resolve(webDir, 'gh-pages-dist');

await build({
  root: webDir,
  configFile: resolve(webDir, 'vite.config.ts'),
  base: '/pixel-harbour/',
  mode: 'production',
  build: { outDir, emptyOutDir: true },
  define: { 'import.meta.env.VITE_API_BASE': JSON.stringify('https://pixel-harbour-66652.app.workbuddy.host') },
});

const indexPath = resolve(outDir, 'index.html');
let html = readFileSync(indexPath, 'utf8');
html = html.replace(
  '<meta name="theme-color"',
  '<meta name="ph-sharecode" content="N4P4IEBDNX" />\n    <meta name="theme-color"',
);
writeFileSync(indexPath, html);

const docsDir = resolve(root, 'docs');
mkdirSync(docsDir, { recursive: true });
rmSync(resolve(docsDir, 'assets'), { recursive: true, force: true });
cpSync(outDir, docsDir, { recursive: true });

const check = readFileSync(resolve(docsDir, 'index.html'), 'utf8');
console.log('BASE_OK', check.includes('src="/pixel-harbour/assets/'));
console.log('SHARECODE_OK', check.includes('ph-sharecode'));
