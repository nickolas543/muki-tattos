// Versiones livianas de la portada y de los trabajos para celulares.
// Uso: node scripts/preparar-celular.mjs   (después de cambiar la portada o la galería)
import sharp from 'sharp';
import { mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const dir = path.resolve(import.meta.dirname, '..', 'public', 'imagenes', 'landing');
const out = path.join(dir, 'cel');
await mkdir(out, { recursive: true });

// En vertical solo se ve el centro de la foto: se guarda la mitad central (mismo alto, mitad de ancho)
async function centro(file, ancho) {
  const src = sharp(path.join(dir, file));
  const { width, height } = await src.metadata();
  const w = Math.round(width / 2);
  await src.extract({ left: Math.round((width - w) / 2), top: 0, width: w, height })
    .resize({ width: ancho }).webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(out, file));
}
await centro('portada-fondo.webp', 640);
await centro('portada-mano.webp', 900);
await sharp(path.join(dir, 'portada-humo.webp')).resize({ width: 1000 })
  .webp({ quality: 74, alphaQuality: 80 }).toFile(path.join(out, 'portada-humo.webp'));

// El tono apenas desaturado que en PC pone un filtro, acá va ya hecho en la foto
for (const f of (await readdir(path.join(dir, 'mini'))).filter((x) => x.endsWith('.jpg'))) {
  await sharp(path.join(dir, 'mini', f)).resize({ width: 640 }).modulate({ saturation: 0.9 })
    .jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(out, f));
}

for (const f of await readdir(out)) {
  const m = await sharp(path.join(out, f)).metadata();
  console.log(f, `${m.width}x${m.height}`, `${Math.round((await stat(path.join(out, f))).size / 1024)} KB`);
}
