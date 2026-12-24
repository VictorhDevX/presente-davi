// Junta tudo em um único arquivo: node build.mjs
import { build } from 'esbuild'; import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2021', charset: 'utf8', loader: { '.mp3': 'binary' } });
const f = w => readFileSync(`node_modules/@fontsource/grandstander/files/grandstander-latin-${w}-normal.woff2`).toString('base64');
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
writeFileSync('Feliz Natal Davi.html', readFileSync('src/pagina.html', 'utf8').replace('%F600%', () => f(600)).replace('%F800%', () => f(800)).replace('%JS%', () => js));
