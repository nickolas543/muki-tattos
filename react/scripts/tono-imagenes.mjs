// Le da a las imágenes de las escenas y de la galería el tono de la página:
// "luz en color, sombras en tinta" (ver tono.mjs). Lo iluminado conserva su color y la luz
// se ve crema; las sombras caen al mismo negro tinta del fondo.
// Lee los originales en color de ../imagenes/landing/ (no se tocan) y escribe en public/imagenes/landing/.
// Las capas recortadas conservan su transparencia. La portada y el final tienen sus propios scripts.
// Uso (desde la carpeta react):  node scripts/tono-imagenes.mjs
import sharp from 'sharp';
import path from 'node:path';
import { readdir, mkdir } from 'node:fs/promises';
import { gradoLuz } from './tono.mjs';

const root = path.resolve(import.meta.dirname, '..');
const src = path.resolve(root, '..', 'imagenes', 'landing');
const out = path.join(root, 'public', 'imagenes', 'landing');
// Escenas viejas que ya no se usan: la portada anterior, las cortinas, la escena del escritorio
// ("Contanos tu idea") y el final anterior (puerta y pasillo)
const saltar = (f) => f.startsWith('s1-') || f.startsWith('s6a-') || f.startsWith('t1-') || f === 's6-fondo.webp' || f === 's6-marco.webp';
// Los trabajos de la galería son tatuajes reales: casi todo su color, apenas entibiados
const ESCENA = { color: 0.4, sat: 1.12, crema: 0.55 };
const TRABAJO = { color: 0.8, sat: 1.05, crema: 0.2 };

async function tonear(file, sub, opts) {
  const from = path.join(src, sub, file);
  const meta = await sharp(from).metadata();
  const { data, info } = await sharp(from).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  gradoLuz(data, opts);
  let img = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
  if (!meta.hasAlpha) img = img.removeAlpha();
  const dest = path.join(out, sub, file);
  if (file.endsWith('.jpg')) await img.jpeg({ quality: 82, mozjpeg: true }).toFile(dest);
  else await img.webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(dest);
  console.log(`${path.join(sub, file)}  ${info.width}x${info.height}${meta.hasAlpha ? '  (transparente)' : ''}`);
}

await mkdir(path.join(out, 'mini'), { recursive: true });
for (const f of await readdir(src)) {
  if (!f.endsWith('.webp') || saltar(f)) continue;
  await tonear(f, '', /^g\d/.test(f) ? TRABAJO : ESCENA);
}
for (const f of await readdir(path.join(src, 'mini'))) if (f.endsWith('.jpg')) await tonear(f, 'mini', TRABAJO);
