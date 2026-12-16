// Prepara las capas de la portada:
//   ../imagenes/portada-color/  (versión en color, la que se usa)
//     fondo.webp       -> portada-fondo.webp  (achicado si hace falta)
//     mano.webp        -> portada-mano.webp   (transparencia propia o fondo blanco -> transparente; aguja centrada)
//     humo.webp        -> portada-humo.webp   (negro -> transparente: no hace falta mezcla de colores en el navegador)
//   ../imagenes/portada-nueva/
//     logo-sello.webp  -> logo-mk.webp        (solo el monograma MK, blanco sobre transparente)
//   (portada-nueva tiene también la versión anterior en blanco y negro: para usarla, cambiar CAPAS
//    a 'portada-nueva' y LUZ a { color: 0.4, sat: 1.12, crema: 1.5 }, que le entibia las luces)
// Uso (desde la carpeta react):  node scripts/preparar-portada.mjs
import sharp from 'sharp';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { gradoLuz } from './tono.mjs';
// Fotos en color: el mismo tono que las escenas del estudio (luz en color, sombras en tinta)
const LUZ = { color: 0.45, sat: 1.1, crema: 0.55 };
const CAPAS = 'portada-color';

const root = path.resolve(import.meta.dirname, '..');
const src = path.resolve(root, '..', 'imagenes', CAPAS);
const srcLogo = path.resolve(root, '..', 'imagenes', 'portada-nueva');
const out = path.join(root, 'public', 'imagenes', 'landing');
const prev = process.argv[2]; // carpeta opcional para guardar vistas previas PNG
await mkdir(out, { recursive: true });

const MAXW = 2000;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

async function raw(file) {
  const { data, info } = await sharp(path.join(src, file))
    .resize({ width: MAXW, withoutEnlargement: true })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
async function save(name, { data, w, h }, opts = {}) {
  const img = sharp(data, { raw: { width: w, height: h, channels: 4 } });
  await img.clone().webp({ quality: 82, alphaQuality: 90, effort: 6, ...opts }).toFile(path.join(out, name));
  if (prev) await img.clone().png().toFile(path.join(prev, name.replace('.webp', '.png')));
  console.log(`${name}  ${w}x${h}`);
}

// --- Fondo (con el mismo tono "negro tinta" que el resto de la página) ---
{
  const im = await raw('fondo.webp');
  gradoLuz(im.data, LUZ);
  const img = sharp(im.data, { raw: { width: im.w, height: im.h, channels: 4 } }).removeAlpha();
  await img.webp({ quality: 80, effort: 6 }).toFile(path.join(out, 'portada-fondo.webp'));
  console.log('portada-fondo.webp');
}

// --- Mano: el blanco conectado al borde es fondo; solo una franja fina alrededor se suaviza ---
const manoMeta = await sharp(path.join(src, 'mano.webp')).metadata();
if (manoMeta.hasAlpha) {
  // Ya viene con transparencia real: se respeta tal cual
  const im = await raw('mano.webp');
  const { data, w, h } = im;
  const N = w * h;
  // Se queda solo con la figura principal: borra motitas sueltas que quedaron en la zona transparente
  const lab = new Int32Array(N).fill(-1);
  const sizes = [];
  for (let s = 0; s < N; s++) {
    if (lab[s] !== -1 || data[s * 4 + 3] < 12) continue;
    const id = sizes.length; let n = 0; const st = [s]; lab[s] = id;
    while (st.length) {
      const i = st.pop(); n++; const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < N && lab[j] === -1 && data[j * 4 + 3] >= 12) { lab[j] = id; st.push(j); }
      }
    }
    sizes.push(n);
  }
  const keep = sizes.indexOf(Math.max(...sizes));
  let borradas = 0;
  // (los píxeles casi invisibles, menos de 12/255, quedan: son el borde suave de la figura)
  for (let i = 0; i < N; i++) if (lab[i] !== -1 && lab[i] !== keep) { data[i * 4 + 3] = 0; borradas++; }
  console.log(`mano: transparencia propia; ${sizes.length - 1} motitas sueltas borradas (${borradas} px)`);
  // Centrar la aguja: se busca el metal brillante en la franja de la punta (abajo del puño)
  // y se corre toda la imagen para que la aguja quede justo en el medio, alineada con el logo y el texto
  let sx = 0, n = 0;
  for (let y = Math.round(h * 0.66); y < Math.round(h * 0.87); y++) {
    for (let x = Math.round(w * 0.42); x < Math.round(w * 0.62); x++) {
      const o = (y * w + x) * 4;
      if (data[o + 3] > 200 && (data[o] + data[o + 1] + data[o + 2]) / 3 > 110) { sx += x; n++; }
    }
  }
  const dx = n ? Math.round(w / 2 - sx / n) : 0;
  if (dx) {
    const moved = Buffer.alloc(data.length); // transparente
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = x + dx;
      if (nx >= 0 && nx < w) data.copy(moved, (y * w + nx) * 4, (y * w + x) * 4, (y * w + x) * 4 + 4);
    }
    moved.copy(data);
  }
  console.log(`mano: aguja en x=${(sx / n).toFixed(0)} de ${w}; corrida ${dx} px para centrarla`);
  gradoLuz(data, LUZ);
  await save('portada-mano.webp', im);
} else {
  const im = await raw('mano.webp');
  const { data, w, h } = im;
  const N = w * h;
  const minc = new Uint8Array(N);
  for (let i = 0; i < N; i++) minc[i] = Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  // 1) Relleno desde los bordes por píxeles casi blancos (fondo seguro)
  const bg = new Uint8Array(N);
  const stack = [];
  const push = (i) => { if (!bg[i] && minc[i] >= 244) { bg[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) {
    const i = stack.pop(); const x = i % w;
    if (x > 0) push(i - 1); if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w); if (i < N - w) push(i + w);
  }
  // 2) Distancia (en píxeles, hasta 3) al fondo seguro: solo esa franja se vuelve semitransparente
  const dist = new Uint8Array(N).fill(255);
  let front = [];
  for (let i = 0; i < N; i++) if (bg[i]) { dist[i] = 0; front.push(i); }
  for (let d = 1; d <= 3; d++) {
    const next = [];
    for (const i of front) {
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < N && dist[j] === 255) { dist[j] = d; next.push(j); }
      }
    }
    front = next;
  }
  for (let i = 0; i < N; i++) {
    const o = i * 4;
    if (bg[i]) { data[o + 3] = 0; continue; }
    if (dist[i] <= 3) {
      // Borde mezclado con blanco: se separa el color del objeto del blanco de atrás
      const a = clamp((255 - minc[i]) / 95);
      data[o + 3] = Math.round(a * 255);
      if (a > 0.02) for (let c = 0; c < 3; c++) data[o + c] = Math.round(clamp((data[o + c] - (1 - a) * 255) / a, 0, 255));
    } else data[o + 3] = 255;
  }
  await save('portada-mano.webp', im);
}

// --- Humo: el brillo pasa a ser la opacidad; el color es el suyo (o crema si viene gris) ---
{
  const im = await raw('humo.webp');
  const { data, w, h } = im;
  const CREMA = [240, 226, 204]; // humo iluminado por la lámpara
  // Hueco en el centro de abajo: ahí están la punta de la aguja y el texto de la portada,
  // así que el humo se abre en el medio y queda espeso solo a los costados
  const hueco = (x, y) => {
    const cx = (x / w - 0.5) / 0.2, cy = Math.max(0, (0.78 - y / h) / 0.3);
    return 1 - 0.82 * Math.exp(-(cx * cx + cy * cy));
  };
  for (let o = 0; o < data.length; o += 4) {
    const L = Math.max(data[o], data[o + 1], data[o + 2]);
    const px = (o / 4) % w, py = Math.floor(o / 4 / w);
    const a = clamp((L - 10) / 175) * 0.85 * hueco(px, py);
    // Su propio tono a pleno brillo, mezclado mitad y mitad con el crema de la página
    for (let c = 0; c < 3; c++) data[o + c] = L > 4 ? Math.round(clamp(data[o + c] / L) * 120 + CREMA[c] * 0.5) : CREMA[c];
    data[o + 3] = Math.round(Math.pow(a, 1.15) * 255);
  }
  await save('portada-humo.webp', im, { quality: 70 });
}

// --- Monograma: se busca el bloque blanco central del sello y se recorta con margen ---
{
  const meta = await sharp(path.join(srcLogo, 'logo-sello.webp')).metadata();
  const { data, info } = await sharp(path.join(srcLogo, 'logo-sello.webp')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  // Zona donde está el MK en el sello (proporcional): entre "MUKI" y "TATTOO", y entre las dos fechas
  const X0 = Math.round(W * 0.32), X1 = Math.round(W * 0.685), Y0 = Math.round(H * 0.215), Y1 = Math.round(H * 0.648);
  let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
  for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
    const o = (y * W + x) * 4;
    if (Math.max(data[o], data[o + 1], data[o + 2]) > 140) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
  }
  const pad = 6;
  const left = Math.max(0, bx0 - pad), top = Math.max(0, by0 - pad);
  const cw = Math.min(W - left, bx1 - bx0 + 1 + pad * 2), ch = Math.min(H - top, by1 - by0 + 1 + pad * 2);
  const crop = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const o = ((top + y) * W + (left + x)) * 4, p = (y * cw + x) * 4;
    const L = Math.max(data[o], data[o + 1], data[o + 2]);
    crop[p] = 246; crop[p + 1] = 242; crop[p + 2] = 234;
    crop[p + 3] = Math.round(clamp((L - 25) / 200) * 255);
  }
  console.log(`sello ${meta.width}x${meta.height}, busqueda x ${X0}-${X1} y ${Y0}-${Y1}, monograma en x ${bx0}-${bx1} y ${by0}-${by1}`);
  await save('logo-mk.webp', { data: crop, w: cw, h: ch }, { lossless: true });
}
