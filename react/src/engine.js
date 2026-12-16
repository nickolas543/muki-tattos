/* Muki Tattoo · motor del scroll en capas
   React dibuja la página una sola vez; este motor la mueve escribiendo estilos directo en el DOM,
   sin pasar por el estado de React en cada cuadro (es lo más rápido que hay para animar con scroll).
   Todo lo que se mueve es una función pura de "u" (pantallas recorridas): si volvés para atrás, se deshace igual. */
// ===== Línea de tiempo (en "pantallas" de scroll) =====
export const L = 14.2;
// A dónde lleva cada botón (el menú de arriba y el indicador de secciones del costado)
export const MARKS = { inicio: 0, estudio: 2.9, diseno: 4.9, tecnica: 7.0, trabajos: 8.45, preguntas: 11.35, contacto: 13.7 };
// Desde dónde cuenta cada sección como "la actual" en el indicador (a mitad de cada transición)
const ACTIVE_FROM = [['inicio', 0], ['estudio', 1.4], ['diseno', 3.9], ['tecnica', 5.9], ['trabajos', 7.9], ['preguntas', 10.5], ['contacto', 12.6]];
const MOTION_KEY = 'muki-animaciones';
// Cuánto hay que desplazar (en pantallas) para avanzar una unidad del recorrido. Menos de 1 = la página
// se siente más corta: las mismas escenas y animaciones, pero con menos scroll para llegar al final.
const PASO = 0.66;
// Versión corta para celular: solo portada, quién tatúa, trabajos, preguntas y contacto.
// Se saltea el tramo del estudio, el diseño y la técnica (de 1.0 a 7.55 del recorrido),
// y cada unidad pide todavía menos scroll.
const CEL_DESDE = 1.0;
const CEL_SALTO = 6.55;
const PASO_CEL = 0.55;
const SALTEADAS_CEL = ['estudio', 'diseno', 'tecnica'];

// ===== Utilidades =====
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out3 = (t) => 1 - Math.pow(1 - t, 3);
const lin = (t) => t;
const k = (u, a, b, f = inOut) => f(clamp((u - a) / (b - a)));

const store = {
  get() { try { return localStorage.getItem(MOTION_KEY); } catch (e) { return null; } },
  set(v) { try { localStorage.setItem(MOTION_KEY, v); } catch (e) { /* modo privado: no se guarda */ } },
};

export function createEngine() {
  // ===== Modos =====
  const qs = new URLSearchParams(location.search);
  const SHOT = qs.get('screenshot') === '1';
  // Decisión del estudio: las animaciones se muestran a todos, aunque el sistema pida menos movimiento.
  // Cada visitante las puede apagar con el botoncito del encabezado (queda guardado en su navegador).
  // ?reducedMotion=1 fuerza la versión quieta y ?reducedMotion=0 la animada.
  const qsRM = qs.get('reducedMotion');
  let RM = qsRM === '1' || (qsRM !== '0' && store.get() === 'off');
  const COARSE = matchMedia('(pointer: coarse)').matches;
  const CAN_POINT = !COARSE && !SHOT; // el parallax de puntero además se apaga con RM
  // Scroll suavizado: la rueda del mouse avanza a saltos; la escena sigue al scroll con una curva suave.
  // En pantallas táctiles el dedo ya da un movimiento continuo, así que ahí va directo.
  const SMOOTH = !COARSE && !SHOT;
  const root = document.documentElement;
  root.classList.toggle('rm', RM);
  root.classList.toggle('shot', SHOT);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  let vh = innerHeight || 800;
  let vw = innerWidth || 1280;
  // us: lo que lleva scrolleado la persona (en unidades del recorrido); u: el punto del recorrido completo
  // que se dibuja. En compu son lo mismo; en la versión corta del celular, u saltea las escenas que no van.
  let us = 0;
  let u = 0;
  let CORTA = false;
  const toDesk = (s) => (CORTA && s > CEL_DESDE ? s + CEL_SALTO : s);
  const toScroll = (d) => (!CORTA || d <= CEL_DESDE ? d : Math.max(CEL_DESDE, d - CEL_SALTO));
  const largo = () => (CORTA ? L - CEL_SALTO : L);
  const paso = () => (CORTA ? PASO_CEL : PASO);
  let mx = 0, my = 0, tx = 0, ty = 0;
  let destroyed = false;

  const el = (id) => document.getElementById(id);
  const S = {
    s1: el('s1'), s2: el('s2'), s3: el('s3'), s4: el('s4'), gal: el('gal'), faq: el('faq'), s6: el('s6'),
  };
  const E = {
    s1bg: el('s1-bg'), s1glow: el('s1-glow'), s1mano: el('s1-mano'), s1near: el('s1-near'), hero: el('hero'),
    s2bg: el('s2-bg'), s2mid: el('s2-mid'), s2near: el('s2-near'), s2copy: el('s2-copy'),
    s3bg: el('s3-bg'), s3near: el('s3-near'), s3copy: el('s3-copy'),
    s4bg: el('s4-bg'), s4near: el('s4-near'), s4copy: el('s4-copy'),
    strip: el('strip'),
    faqcopy: el('faq-copy'),
    s6bg: el('s6-bg'), s6near: el('s6-near'), s6copy: el('s6-copy'), foot: el('foot'),
    topbar: el('topbar'), progress: el('progress'), track: el('track'), secnav: el('secnav'),
  };
  const secBtns = new Map([...document.querySelectorAll('#secnav [data-sec]')].map((b) => [b.dataset.sec, b]));
  let activeSec = '';
  let flashTimer = 0;
  const cards = [...document.querySelectorAll('.card')];
  const cardImgs = cards.map((c) => c.querySelector('img'));

  // Listeners y cuadros pendientes, para poder desarmar todo (React lo pide al desmontar)
  const offs = [];
  const listen = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); offs.push(() => target.removeEventListener(type, fn, opts)); };

  // Escribe un estilo solo si cambió: cuando una capa ya llegó a su tope no se le vuelve a tocar
  // el estilo en cada cuadro, y el navegador se ahorra recalcular
  let memo = new Map();
  function put(node, prop, value) {
    let m = memo.get(node);
    if (!m) { m = {}; memo.set(node, m); }
    if (m[prop] === value) return;
    m[prop] = value;
    node.style[prop] = value;
  }

  // Activa solo las escenas que están en su ventana de tiempo
  const on = (node, visible) => {
    if (node._on === visible) return;
    node._on = visible;
    node.classList.toggle('off', !visible);
  };

  // Transformación de una capa: x, y en % de la capa, escala, rotación, y profundidad para el puntero
  function T(node, x = 0, y = 0, s = 1, r = 0, d = 0) {
    if (RM) { put(node, 'transform', 'none'); return; }
    const px = (mx * d).toFixed(2), py = (my * d).toFixed(2);
    put(node, 'transform',
      `translate3d(calc(${x.toFixed(3)}% + ${px}px), calc(${y.toFixed(3)}% + ${py}px), 0) ` +
      `scale(${s.toFixed(4)}) rotate(${r.toFixed(3)}deg)`);
  }

  // Texto: entra subiendo, sale subiendo
  function copy(node, a, b, c, d) {
    const i = k(u, a, b, out3);
    const o = c === undefined ? 0 : k(u, c, d, inOut);
    const alpha = Math.min(i, 1 - o);
    put(node, 'opacity', alpha.toFixed(3));
    put(node, 'visibility', alpha < 0.005 ? 'hidden' : 'visible');
    put(node, 'transform', RM ? 'none' : `translate3d(0, ${((1 - i) * 48 - o * 40).toFixed(1)}px, 0)`);
  }

  // Revelado de una escena: con recorte (clip-path) o, en movimiento reducido, con fundido
  function reveal(node, t, clipFn) {
    if (RM) { put(node, 'clipPath', 'none'); put(node, 'opacity', t.toFixed(3)); return; }
    put(node, 'opacity', '1');
    put(node, 'clipPath', t >= 1 ? 'none' : clipFn(t));
  }

  // ===== Carga escalonada de imágenes =====
  // Al abrir solo baja la portada. El resto se pide en el orden del recorrido, en segundo plano,
  // y si alguien baja rápido, la escena que viene se adelanta en la fila.
  const GROUPS = [
    { at: 0.9, nodes: [S.s2], cel: false },
    { at: 2.9, nodes: [S.s3], cel: false },
    { at: 4.9, nodes: [S.s4], cel: false },
    { at: 6.9, nodes: [S.gal] },
    { at: 11.2, nodes: [S.s6], cel: false },
    { at: 99, nodes: [el('reserva')] },
  ];
  function loadImg(im) {
    const src = (CORTA && im.dataset.srcCel) || im.dataset.src;
    if (!src) return Promise.resolve();
    delete im.dataset.src;
    im.src = src;
    // decode() prepara la imagen fuera del scroll, así no traba cuando aparece
    return (im.decode ? im.decode() : Promise.resolve()).catch(() => {});
  }
  function loadGroup(g) {
    if (g.done) return g.done;
    if (CORTA && g.cel === false) return Promise.resolve(); // escena que en celular no se muestra: no se baja
    const imgs = g.nodes.flatMap((n) => (n ? [...n.querySelectorAll('img[data-src]')] : []));
    g.done = Promise.all(imgs.map(loadImg));
    return g.done;
  }
  let nextNeeded = 0;
  function loadAhead() {
    while (nextNeeded < GROUPS.length && u >= GROUPS[nextNeeded].at) loadGroup(GROUPS[nextNeeded++]);
  }
  async function loadAll() {
    for (const g of GROUPS) { if (destroyed) return; await loadGroup(g); }
  }

  // ===== Medidas =====
  let stripShift = 0;
  let cardCenters = [];
  function measure() {
    // Tamaños de transición (0 o casi 0) se ignoran: se queda con la última medida buena
    if (innerWidth < 120 || innerHeight < 120) return false;
    vw = innerWidth;
    vh = innerHeight;
    const eraCorta = CORTA;
    CORTA = matchMedia('(max-width: 760px)').matches;
    // Al girar el celular a la versión completa, se piden las imágenes que se habían salteado
    if (eraCorta && !CORTA) { nextNeeded = 0; loadAll(); }
    root.classList.toggle('corta', CORTA);
    for (const id of SALTEADAS_CEL) { const b = secBtns.get(id); if (b) b.parentElement.hidden = CORTA; }
    E.track.style.height = `${Math.round((largo() * paso() + 1) * vh)}px`;
    stripShift = -1;
    ambient.resize();
    return true;
  }

  // ===== Render =====
  function render() {
    // Escena 1: portada. La cámara se acerca a la mano con la máquina; el humo pasa de largo.
    // En la versión corta del celular la portada queda quieta debajo mientras entra "Quién tatúa"
    const s1On = u < 1.75 || (CORTA && u < 8.35);
    on(S.s1, s1On);
    if (s1On) {
      const u1 = CORTA ? Math.min(u, CEL_DESDE) : u;
      const t = k(u1, 0, 1.6, lin);
      T(E.s1bg, 0, lerp(0, -2.5, t), lerp(1, 1.17, k(u1, 0, 1.6, (x) => x * (2 - x))), 0, 6);
      put(E.s1glow, 'transform', E.s1bg.style.transform); // el halo de luz viaja pegado al fondo
      const tm = k(u1, 0, 1.5, (x) => x * (2 - x));
      T(E.s1mano, 0, lerp(0, -7, tm), lerp(1, 1.3, tm), 0, 13);
      const tn = k(u1, 0, 1.3, (x) => x * x);
      T(E.s1near, 0, lerp(0, 20, tn), lerp(1, 1.28, tn), 0, 24);
      const ho = k(u1, 0.12, 0.8, inOut);
      put(E.hero, 'opacity', (1 - ho).toFixed(3));
      put(E.hero, 'transform', RM ? 'none' : `translate3d(${(mx * 10).toFixed(1)}px, ${(-ho * vh * 0.16 + my * 6).toFixed(1)}px, 0) scale(${(1 + ho * 0.06).toFixed(3)})`);
      put(E.hero, 'visibility', ho > 0.995 ? 'hidden' : 'visible');
    }

    // Escena 2: el estudio. Se abre en círculo desde el centro, justo donde la cámara se acercó a la mano.
    on(S.s2, !CORTA && u > 1.0 && u < 4.3);
    if (!CORTA && u > 1.0 && u < 4.3) {
      reveal(S.s2, k(u, 1.05, 1.7), (t) => `circle(${(t * 120).toFixed(2)}% at 50% 50%)`);
      const t = k(u, 1.7, 4.25, lin);
      T(E.s2bg, lerp(-2, 2, t), 0, lerp(1.12, 1.0, k(u, 1.7, 4.0, out3)), 0, 6);
      T(E.s2mid, lerp(3, -2, t), lerp(14, -3, k(u, 1.75, 4.2, out3)), lerp(1, 1.04, t), 0, 14);
      T(E.s2near, lerp(-5, 3, t), lerp(-24, 5, k(u, 1.75, 4.1, out3)), 1, lerp(-7, 3, t), 26);
      copy(E.s2copy, 2.2, 2.6, 3.65, 3.95);
    }

    // Escena 3: el diseño. Entra desde abajo como una hoja que se desliza.
    on(S.s3, !CORTA && u > 3.55 && u < 6.3);
    if (!CORTA && u > 3.55 && u < 6.3) {
      reveal(S.s3, k(u, 3.6, 4.25), (t) => `inset(${((1 - t) * 100).toFixed(2)}% 0 0 0)`);
      const t = k(u, 3.6, 6.25, lin);
      T(E.s3bg, 0, lerp(3, -3, t), lerp(1.16, 1.04, t), lerp(-2.5, 0.6, t), 6);
      T(E.s3near, lerp(-9, 3, t), lerp(20, -6, k(u, 3.6, 6.1, out3)), lerp(1.06, 1, t), lerp(-5, 3, t), 28);
      copy(E.s3copy, 4.2, 4.6, 5.55, 5.85);
    }

    // Escena 4: la máquina. Entra con un iris desde los vasitos de tinta.
    on(S.s4, !CORTA && u > 5.55 && u < 8.35);
    if (!CORTA && u > 5.55 && u < 8.35) {
      reveal(S.s4, k(u, 5.6, 6.3), (t) => `circle(${(t * 130).toFixed(2)}% at 62% 68%)`);
      const t = k(u, 5.6, 8.3, lin);
      T(E.s4bg, 0, lerp(0, -3, t), lerp(1.28, 1.04, k(u, 5.6, 8.0, out3)), 0, 6);
      const tm = k(u, 5.8, 8.3, out3);
      T(E.s4near, lerp(30, -5, tm), lerp(26, -4, tm), lerp(1.08, 1, tm), lerp(12, -3, tm), 24);
      copy(E.s4copy, 6.3, 6.7, 7.55, 7.85);
    }

    // Galería: sube como un panel y los trabajos corren de lado
    on(S.gal, u > 7.55 && u < 10.9);
    if (u > 7.55 && u < 10.9) {
      const up = k(u, 7.6, 8.35);
      if (RM) { put(S.gal, 'opacity', up.toFixed(3)); put(S.gal, 'transform', 'none'); }
      else put(S.gal, 'transform', `translate3d(0, ${((1 - up) * 100).toFixed(3)}%, 0)`);
      if (!RM) {
        // La tira y las tarjetas se miden una sola vez, recién cuando la galería está visible
        // (oculta mide 0). Medirlas en cada cuadro obligaría a recalcular el diseño.
        if (stripShift < 0) {
          stripShift = Math.max(0, E.strip.scrollWidth - vw);
          cardCenters = cards.map((c) => c.offsetLeft + c.offsetWidth / 2);
        }
        const x = -k(u, 8.35, 10.25, lin) * stripShift;
        put(E.strip, 'transform', `translate3d(${x.toFixed(1)}px, ${((1 - up) * 8).toFixed(2)}dvh, 0)`);
        for (let i = 0; i < cards.length; i++) {
          // Celular: solo corre la tira; las fotos van quietas en su cuadro (mucho menos trabajo por cuadro)
          if (CORTA) { put(cardImgs[i], 'transform', 'none'); put(cards[i], 'transform', 'none'); continue; }
          const n = clamp((cardCenters[i] + x - vw / 2) / vw, -1.2, 1.2);
          put(cardImgs[i], 'transform', `translate3d(${(-n * 7).toFixed(2)}%, 0, 0)`);
          put(cards[i], 'transform', `translate3d(0, ${(n * (i % 2 ? -3 : 3)).toFixed(2)}dvh, 0)`);
        }
      }
    }

    // Preguntas frecuentes: el panel baja como una persiana sobre la galería
    on(S.faq, u > 10.05 && u < 13.0);
    if (u > 10.05 && u < 13.0) {
      reveal(S.faq, k(u, 10.1, 10.85), (t) => `inset(0 0 ${((1 - t) * 100).toFixed(2)}% 0)`);
      copy(E.faqcopy, 10.6, 11.0, 12.15, 12.45);
    }

    // Final: se abre en círculo; la cámara retrocede y el humo llega desde adelante
    on(S.s6, u > 12.15);
    if (u > 12.15) {
      // Celular: el fondo es el mismo que el de Preguntas, alcanza con un fundido (el recorte en círculo es caro)
      if (CORTA) { put(S.s6, 'clipPath', 'none'); put(S.s6, 'opacity', k(u, 12.2, 12.95).toFixed(3)); }
      else reveal(S.s6, k(u, 12.2, 12.95), (t) => `circle(${(t * 120).toFixed(2)}% at 50% 48%)`);
      const t = k(u, 12.2, 13.9, out3);
      T(E.s6bg, 0, lerp(2, 0, t), lerp(1.22, 1.0, t), 0, 6);
      T(E.s6near, 0, 0, lerp(1.6, 1.0, t), 0, 22);
      copy(E.s6copy, 13.05, 13.5);
      put(E.foot, 'opacity', k(u, 13.3, 13.7, lin).toFixed(3));
    }

    // Encabezado, indicador de secciones y barra de progreso
    const show = u > 0.25;
    if (E.topbar._show !== show) {
      E.topbar._show = show;
      E.topbar.classList.toggle('show', show);
      E.secnav?.classList.toggle('show', show);
    }
    let sec = ACTIVE_FROM[0][0];
    for (const [id, from] of ACTIVE_FROM) if (u >= from) sec = id;
    if (sec !== activeSec) {
      secBtns.get(activeSec)?.removeAttribute('aria-current');
      secBtns.get(sec)?.setAttribute('aria-current', 'step');
      // Al cambiar de sección, el nombre de la nueva se muestra un momento al lado de su punto
      if (activeSec && E.secnav && !SHOT) {
        E.secnav.classList.add('flash');
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => E.secnav.classList.remove('flash'), 1600);
      }
      activeSec = sec;
    }
    put(E.progress, 'transform', `scaleX(${clamp(us / largo()).toFixed(4)})`);
    loadAhead();
    ambient.wake();
  }

  // ===== Partículas ambientales =====
  // Llovizna en la calle, polvo dorado en la luz de los interiores y un poco de bruma fría al final.
  // Corren solas (sin scroll ni mouse) y se apagan cuando no hay nada que dibujar.
  const ambient = (() => {
    const cv = el('ambient');
    // Con las animaciones apagadas (RM) el canvas queda limpio y el bucle no arranca
    if (SHOT || !cv || !cv.getContext) return { wake() {}, resize() {} };
    const ctx = cv.getContext('2d');
    const rnd = (a, b) => a + Math.random() * (b - a);
    const rain = [], dust = [];
    const RAIN_LEVELS = 4, DUST_LEVELS = 6;
    const rainPaths = [], dustPaths = [];
    let W = 0, H = 0, running = false, last = 0;

    function seedRain(d, top) {
      d.x = rnd(-0.05, 1.15) * W;
      d.y = top ? rnd(-80, -10) : rnd(0, H);
      d.len = rnd(10, 24);
      d.v = rnd(900, 1400);
      d.a = rnd(0.07, 0.18);
    }
    function seedDust(p, anywhere) {
      p.x = rnd(0, W);
      p.y = anywhere ? rnd(0, H) : H + rnd(5, 40);
      p.r = rnd(0.6, 1.9);
      p.vx = rnd(-6, 6);
      p.vy = rnd(-15, -4);
      p.ph = rnd(0, 6.28);
      p.tw = rnd(0.6, 1.6);
      p.a = rnd(0.18, 0.5);
    }
    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      // Si el tamaño no cambió no se rearma nada (evita que las partículas "salten")
      if (cv.clientWidth === W && cv.clientHeight === H && W) { wake(); return; }
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const nRain = 0; // sin llovizna en esta portada (en una calle de noche: vw < 760 ? 32 : 64)
      const nDust = vw < 760 ? 26 : 48;
      rain.length = 0; dust.length = 0;
      for (let i = 0; i < nRain; i++) { const d = {}; seedRain(d, false); rain.push(d); }
      for (let i = 0; i < nDust; i++) { const p = {}; seedDust(p, true); dust.push(p); }
      wake();
    }
    // r: llovizna (exteriores de noche; esta portada es de estudio, así que va en 0)
    // p: polvo claro flotando en el halo de la portada · d: polvo dorado de los interiores · f: bruma del final
    const levels = () => ({
      r: 0,
      p: (1 - k(u, 0.9, 1.35, lin)) * 0.75,
      d: k(u, 2.0, 2.5, lin) * (1 - k(u, 7.45, 7.9, lin)),
      f: k(u, 12.9, 13.5, lin) * 0.7,
    });
    function tick(now) {
      if (RM || destroyed || CORTA) { ctx.clearRect(0, 0, W, H); running = false; return; }
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const lv = levels();
      ctx.clearRect(0, 0, W, H);

      // Se dibuja agrupado por nivel de transparencia: unos pocos trazos por cuadro
      // en lugar de uno por gota o por mota
      if (lv.r > 0.01) {
        ctx.lineWidth = 1;
        ctx.lineCap = 'round';
        for (let b = 0; b < RAIN_LEVELS; b++) rainPaths[b] = new Path2D();
        for (const d of rain) {
          d.y += d.v * dt;
          d.x -= d.v * dt * 0.12;
          if (d.y - d.len > H) seedRain(d, true);
          const b = Math.min(RAIN_LEVELS - 1, Math.floor(((d.a - 0.07) / 0.11) * RAIN_LEVELS));
          rainPaths[b].moveTo(d.x, d.y);
          rainPaths[b].lineTo(d.x + d.len * 0.12, d.y - d.len);
        }
        for (let b = 0; b < RAIN_LEVELS; b++) {
          const a = 0.07 + ((b + 0.5) / RAIN_LEVELS) * 0.11;
          ctx.strokeStyle = `rgba(214,206,194,${(a * lv.r).toFixed(3)})`;
          ctx.stroke(rainPaths[b]);
        }
      }

      const pA = Math.max(lv.p, lv.d, lv.f);
      if (pA > 0.01) {
        const col = lv.p >= Math.max(lv.d, lv.f) ? '244,226,196' : lv.d >= lv.f ? '246,206,150' : '232,214,188'; // polvo en luz crema · dorado en las lámparas · bruma tibia
        const maxA = 0.5 * pA;
        for (let b = 0; b < DUST_LEVELS; b++) dustPaths[b] = new Path2D();
        for (const p of dust) {
          p.ph += dt * p.tw;
          p.x += (p.vx + Math.sin(p.ph) * 5) * dt;
          p.y += p.vy * dt;
          if (p.y < -10 || p.x < -10 || p.x > W + 10) seedDust(p, false);
          const a = p.a * pA * (0.55 + 0.45 * Math.sin(p.ph * 1.7));
          const b = Math.min(DUST_LEVELS - 1, Math.floor((a / maxA) * DUST_LEVELS));
          if (b < 0) continue;
          dustPaths[b].moveTo(p.x + p.r, p.y);
          dustPaths[b].arc(p.x, p.y, p.r, 0, 6.2832);
        }
        for (let b = 0; b < DUST_LEVELS; b++) {
          ctx.fillStyle = `rgba(${col},${(((b + 0.5) / DUST_LEVELS) * maxA).toFixed(3)})`;
          ctx.fill(dustPaths[b]);
        }
      }

      if (lv.r > 0.01 || pA > 0.01) requestAnimationFrame(tick);
      else running = false;
    }
    function wake() {
      if (running || !W || RM || destroyed || CORTA) return; // en celular no hay partículas
      running = true;
      last = performance.now();
      requestAnimationFrame(tick);
    }
    return { wake, resize };
  })();

  // ===== Bucle =====
  let raf = 0;
  let lastT = 0;
  let snap = true; // el próximo cuadro salta directo (al abrir, al cambiar el tamaño, con ?p=)
  const request = () => { if (!raf && !destroyed) raf = requestAnimationFrame(frame); };
  const target = () => (vh > 0 ? clamp(scrollY / (vh * paso()), 0, largo()) : 0);
  function frame(now) {
    raf = 0;
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016;
    lastT = now;
    const goal = target();
    let moving = false;
    if (SMOOTH && !RM && !snap) {
      // Se acerca al scroll real con una curva suave que no depende de los cuadros por segundo
      us += (goal - us) * (1 - Math.exp(-dt / 0.1));
      if (Math.abs(goal - us) < 0.0005) us = goal;
      else moving = true;
    } else {
      us = goal;
      snap = false;
    }
    u = toDesk(us);
    if (CAN_POINT && !RM) {
      mx += (tx - mx) * 0.08;
      my += (ty - my) * 0.08;
      if (Math.abs(tx - mx) > 0.002 || Math.abs(ty - my) > 0.002) moving = true;
    }
    render();
    if (moving) request();
    else lastT = 0;
  }

  listen(window, 'scroll', request, { passive: true });

  let lastW = innerWidth;
  let resizeRaf = 0;
  listen(window, 'resize', () => {
    // Muchos eventos seguidos (arrastrar la ventana, el inspector) se juntan en uno por cuadro
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      // En celulares la barra del navegador cambia el alto: solo remedimos si cambia el ancho o mucho el alto
      if (COARSE && innerWidth === lastW && Math.abs(innerHeight - vh) < 160) return;
      const p = us / largo();
      if (measure() === false) return;
      lastW = innerWidth;
      cancelGlide();
      scrollTo(0, p * largo() * vh * paso());
      snap = true;
      request();
    });
  });

  if (CAN_POINT) {
    listen(window, 'pointermove', (e) => {
      if (RM) return;
      tx = (e.clientX / vw) * 2 - 1;
      ty = (e.clientY / vh) * 2 - 1;
      request();
    }, { passive: true });
  }

  // ===== Navegación con desplazamiento suave =====
  // Al tocar "Trabajos" (o la marca) la página viaja sola hasta esa parte, con aceleración y frenado suaves.
  // Antes de salir se piden las imágenes del camino, así el viaje no se traba.
  // Si la persona toca la rueda, el teclado o la pantalla, el viaje se corta y le devuelve el control.
  let glide = 0;
  function cancelGlide() { if (glide) { cancelAnimationFrame(glide); glide = 0; } }
  async function go(mark) {
    const goalU = MARKS[mark] ?? 0;
    const to = toScroll(goalU) * vh * paso();
    cancelGlide();
    if (RM) { scrollTo(0, to); snap = true; request(); return; }
    const from = scrollY;
    const dist = Math.abs(to - from) / vh; // en pantallas
    if (dist < 0.02) return;
    const needed = GROUPS.filter((g) => g.at <= Math.max(goalU, u) + 1.2);
    await Promise.race([Promise.all(needed.map(loadGroup)), new Promise((r) => setTimeout(r, 450))]);
    if (destroyed) return;
    const dur = clamp(550 + dist * 150, 700, 2300);
    const t0 = performance.now();
    const step = (now) => {
      const p = clamp((now - t0) / dur);
      scrollTo(0, from + (to - from) * inOut(p));
      glide = p < 1 ? requestAnimationFrame(step) : 0;
    };
    glide = requestAnimationFrame(step);
  }
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) listen(window, type, cancelGlide, { passive: true });

  // ===== Animaciones: apagar / prender en vivo =====
  // Pasa a la versión quieta en el momento, sin recargar, y lo recuerda para la próxima visita.
  function setMotion(off) {
    RM = off;
    root.classList.toggle('rm', RM);
    store.set(RM ? 'off' : 'on');
    // Se borran los estilos que dejó el modo anterior: el próximo cuadro los escribe de cero
    memo.forEach((m, node) => { for (const prop in m) node.style[prop] = ''; });
    memo = new Map();
    mx = my = tx = ty = 0;
    stripShift = -1;
    cancelGlide();
    snap = true;
    request();
    return RM;
  }

  // ===== Arranque =====
  measure();
  const p = parseFloat(qs.get('p'));
  if (!Number.isNaN(p)) scrollTo(0, clamp(p) * largo() * vh * paso());
  us = target();
  u = toDesk(us);
  render();
  // Las fuentes cambian el ancho de la tira de la galería
  if (document.fonts) document.fonts.ready.then(() => { if (!destroyed) { measure(); request(); } });
  const afterLoad = () => {
    if (destroyed) return;
    measure();
    request();
    // Con la portada lista, el resto baja en segundo plano en el orden del recorrido
    setTimeout(loadAll, 150);
  };
  if (document.readyState === 'complete') afterLoad();
  else listen(window, 'load', afterLoad);

  // Para pruebas: window.muki.at(0.5) salta a la mitad
  window.muki = { at: (x) => { cancelGlide(); scrollTo(0, clamp(x) * largo() * vh * paso()); snap = true; request(); }, go, marks: MARKS, L, largo, toScroll };

  return {
    go,
    setMotion,
    isReduced: () => RM,
    loadDialogArt: () => loadGroup(GROUPS[GROUPS.length - 1]),
    destroy() {
      destroyed = true;
      cancelGlide();
      clearTimeout(flashTimer);
      if (raf) cancelAnimationFrame(raf);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      offs.forEach((f) => f());
    },
  };
}
