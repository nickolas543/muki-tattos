// Después de compilar: mete el HTML de la página dentro de dist/index.html (carga instantánea y mejor para Google)
import { readFile, writeFile, rm } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
const ssr = path.join(root, 'dist-ssr');

const { render, IMG_BASE } = await import(pathToFileURL(path.join(ssr, 'entry-server.js')).href);
let html = await readFile(path.join(dist, 'index.html'), 'utf8');
html = html.replace('<!--app-->', render());

// Imágenes en otro servidor (S3 / CloudFront): se conecta antes y no se suben copias a Netlify
const remote = /^https?:\/\//.test(IMG_BASE);
html = html.replace('<!--img-preconnect-->', remote ? `<link rel="preconnect" href="${new URL(IMG_BASE).origin}">` : '');
await writeFile(path.join(dist, 'index.html'), html);
if (remote) await rm(path.join(dist, 'imagenes'), { recursive: true, force: true });
await rm(ssr, { recursive: true, force: true });

console.log(`Página pre-renderizada. Imágenes desde: ${IMG_BASE}${remote ? ' (externas: no van en el zip)' : ''}`);
