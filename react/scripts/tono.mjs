// "Negro tinta": blanco y negro cálido sutil, con detalle en las sombras.
// - Las sombras se levantan un poco (nunca negro plano: se sigue viendo la textura).
// - Los medios tienen un poco más de contraste, para que no quede gris lavado.
// - El negro más profundo queda en un carbón cálido y el blanco en marfil (nunca blanco puro).
// - El tinte cálido es muy sutil: no se ve como color, solo hace que el negro se vea más rico.

const TOE = 0.045;   // el negro más profundo (≈ 11/255)
const TOP = 0.955;   // el blanco más claro (≈ 244/255, marfil)

const smooth = (x) => x * x * (3 - 2 * x);

// Tabla precalculada: luminancia (0-255) -> [r, g, b]
const LUT = Array.from({ length: 256 }, (_, L) => {
  let y = Math.pow(L / 255, 0.9);           // abre las sombras
  y = y + (smooth(y) - y) * 0.28;           // contraste en los medios
  y = TOE + y * (TOP - TOE);                // piso de carbón y techo marfil
  const v = y * 255;
  return [v, v * (0.972 + 0.012 * y), v * (0.918 + 0.03 * y)].map((c) => Math.round(Math.min(255, c)));
});

const LUTY = Array.from({ length: 256 }, (_, L) => {
  let y = Math.pow(L / 255, 0.9);
  y = y + (smooth(y) - y) * 0.28;
  return TOE + y * (TOP - TOE);
});
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const CREMA = [1.0, 0.925, 0.8]; // color de la luz cálida (lámpara, halo): se multiplica en las luces

// "Luz en color, sombras en tinta": lo que está iluminado conserva (y entibia) su color;
// lo que está en sombra cae al negro tinta. Así la luz de una lámpara se ve crema y viva,
// y el fondo oscuro sigue siendo el mismo negro de toda la página.
//   color: cuánto color queda aun en las sombras (0 = sombras en blanco y negro, 1 = todo a color)
//   sat:   un poco más de saturación en lo que tiene color (vivo, pero sin pasarse)
//   crema: cuánto se entibian las luces (sirve también para fotos que vienen en blanco y negro)
export function gradoLuz(data, { color = 0.4, sat = 1.12, crema = 0.55 } = {}) {
  for (let o = 0; o < data.length; o += 4) {
    const r = data[o] / 255, g = data[o + 1] / 255, b = data[o + 2] / 255;
    const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const Li = Math.round(L * 255);
    const base = LUT[Li];      // versión negro tinta
    const Lt = LUTY[Li];       // luminancia final (la misma curva: sombras con detalle, marfil arriba)
    // El color se separa en "luz" (luminancia) y "tinte" (diferencia con el gris). El tinte no se
    // agranda en las sombras: así el ruido de color de los negros no aparece como manchas.
    const k = L > 0.002 ? Math.min(Lt / L, 1.25) : 0;
    const h = Math.min(1, ramp(0.12, 0.9, Lt) * crema); // cuánto se entibia esta luz
    const w = color + (1 - color) * ramp(0.14, 0.68, Lt); // cuánto color conserva
    const c = [r, g, b];
    for (let i = 0; i < 3; i++) {
      let v = Lt + (c[i] - L) * k * sat;            // mismo tinte, un poco más vivo
      v *= 1 - h * (1 - CREMA[i]);                  // luz crema
      data[o + i] = Math.round(Math.min(255, Math.max(0, base[i] * (1 - w) + v * 255 * w)));
    }
  }
}

// Aplica el tono a un buffer RGBA (en el lugar)
export function tonoTinta(data) {
  for (let o = 0; o < data.length; o += 4) {
    const L = Math.round(0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]);
    const [r, g, b] = LUT[L];
    data[o] = r; data[o + 1] = g; data[o + 2] = b;
  }
}
