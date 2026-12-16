// Arma la imagen de vista previa (la que aparece al compartir el link en WhatsApp, Facebook, etc.)
// y los íconos de la pestaña y del celular, a partir de una captura de la portada y del logo.
// Uso: node scripts/preparar-compartir.mjs <captura-de-la-portada.png>
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(here, '..', 'public');
const captura = process.argv[2];

if (captura) {
  // 1200x630: la medida que piden WhatsApp, Facebook, X y Discord
  await sharp(captura).resize(1200, 630, { fit: 'cover', kernel: 'lanczos3' })
    .sharpen({ sigma: 0.6 })
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(pub, 'compartir.jpg'));
}

// Ícono: la M dorada clara sobre fondo tinta, con esquinas redondeadas
const logo = path.join(pub, 'imagenes', 'landing', 'logo-mk.webp');
async function icono(size, file, redondo = true) {
  const r = redondo ? Math.round(size * 0.22) : 0;
  const fondo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <defs><radialGradient id="g" cx="50%" cy="42%" r="65%"><stop offset="0" stop-color="#2a2119"/><stop offset="1" stop-color="#0f0d0c"/></radialGradient></defs>
    <rect width="${size}" height="${size}" rx="${r}" fill="url(#g)"/></svg>`);
  const alto = Math.round(size * 0.74);
  const m = await sharp(logo).resize({ height: alto, fit: 'inside' }).png().toBuffer();
  await sharp(fondo).composite([{ input: m, gravity: 'center' }]).png().toFile(path.join(pub, file));
}
await icono(32, 'favicon-32.png');
await icono(180, 'apple-touch-icon.png', false); // el iPhone redondea solo
await icono(512, 'icono-512.png');
console.log('listo');
