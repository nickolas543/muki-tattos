// Prepara las capas de la escena final a partir de ../imagenes/final-color/
//   espalda.webp -> s6-espalda.webp  (con el tono "luz en color, sombras en tinta" del resto de la página)
//   humo.webp    -> s6-humo.webp     (negro -> transparente, humo crema dorado)
// (final-nueva tiene la versión anterior en blanco y negro: para usarla, cambiar CAPAS a 'final-nueva'
//  y LUZ a { color: 0.4, sat: 1.12, crema: 1.3 }, que le entibia las luces)
// Uso (desde la carpeta react):  node scripts/preparar-final.mjs
import sharp from 'sharp';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { gradoLuz } from './tono.mjs';

const CAPAS = 'final-color';
const LUZ = { color: 0.45, sat: 1.1, crema: 0.55 }; // el mismo tono que la portada y las escenas del estudio
const root = path.resolve(import.meta.dirname, '..');
const src = path.resolve(root, '..', 'imagenes', CAPAS);
const out = path.join(root, 'public', 'imagenes', 'landing');
await mkdir(out, { recursive: true });
const clamp = (v) => Math.min(1, Math.max(0, v));

async function raw(file) {
  const { data, info } = await sharp(path.join(src, file))
    .resize({ width: 2000, withoutEnlargement: true })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
const img = ({ data, w, h }) => sharp(data, { raw: { width: w, height: h, channels: 4 } });

// Espalda: capa de fondo, sin transparencia
{
  const im = await raw('espalda.webp');
  gradoLuz(im.data, LUZ);
  await img(im).removeAlpha().webp({ quality: 80, effort: 6 }).toFile(path.join(out, 's6-espalda.webp'));
  console.log(`s6-espalda.webp  ${im.w}x${im.h}`);
}

// Humo: el brillo pasa a ser la opacidad; el color es el suyo mezclado con el crema de la página
{
  const im = await raw('humo.webp');
  const { data } = im;
  const CREMA = [240, 226, 204]; // humo iluminado por la lámpara
  for (let o = 0; o < data.length; o += 4) {
    const L = Math.max(data[o], data[o + 1], data[o + 2]);
    const a = clamp((L - 12) / 190);
    for (let c = 0; c < 3; c++) data[o + c] = L > 4 ? Math.round(clamp(data[o + c] / L) * 120 + CREMA[c] * 0.5) : CREMA[c];
    data[o + 3] = Math.round(Math.pow(a, 1.1) * 255);
  }
  await img(im).webp({ quality: 72, alphaQuality: 85, effort: 6 }).toFile(path.join(out, 's6-humo.webp'));
  console.log(`s6-humo.webp  ${im.w}x${im.h}`);
}
