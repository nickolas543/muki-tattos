import { CONTACTO, ESCENAS, IMAGENES, MARCA, TRABAJOS } from '../content.js';
import { img } from '../img.js';

// Capa diferida: el motor le pone el src cuando toca (carga escalonada)
const Layer = ({ id, file, alt = '' }) => (
  <img className="layer" id={id} decoding="async" data-src={img(file)} alt={alt} />
);

// Portada: en celulares parados se baja una versión liviana (carpeta cel/, la arma scripts/preparar-celular.mjs)
const Portada = ({ id, file, className = 'layer', ...rest }) => (
  <picture>
    <source media="(max-width: 760px) and (max-aspect-ratio: 3/4)" srcSet={img(`cel/${file}`)} />
    <img className={className} id={id} src={img(file)} {...rest} />
  </picture>
);

const Copy = ({ id, pos, eyebrow, titulo, resaltado, children }) => (
  <div className={`copy ${pos}`} id={id}>
    <p className="eyebrow">{eyebrow}</p>
    <h2>{titulo} <em>{resaltado}</em></h2>
    {children}
  </div>
);

const waHref = CONTACTO.whatsapp ? `https://wa.me/${CONTACTO.whatsapp}` : '#';
const igHref = CONTACTO.instagram ? `https://instagram.com/${CONTACTO.instagram}` : '#';

// Todo el escenario: escenas, galería y partículas
export default function Stage({ openReserva, openTrabajo }) {
  const E = ESCENAS;
  // Sin número o usuario cargado, los botones abren la reserva en lugar de un enlace vacío
  const orReserva = (has) => (e) => { if (!has) { e.preventDefault(); openReserva(); } };

  return (
    <main className="stage" id="stage">
      {/* Escena 1: portada. La mano con la máquina, el monograma encima y humo adelante */}
      <section className="scene" id="s1" aria-label="Portada">
        <Portada id="s1-bg" file={IMAGENES.s1.bg} alt="" fetchPriority="high" />
        <div className="layer glow" id="s1-glow" aria-hidden="true" />
        <Portada id="s1-mano" file={IMAGENES.s1.mano} alt={E.s1.alt} fetchPriority="high" />
        <div className="shade shade-top" />
        <div className="hero" id="hero">
          <h1 className="hero-logo" aria-label={`${MARCA.nombre} ${MARCA.resaltado}`}>
            <span className="hl-word" aria-hidden="true">{MARCA.nombre}</span>
            <span className="hl-mark" aria-hidden="true">
              <img src={img(IMAGENES.s1.logo)} alt="" />
              {/* Brillo que recorre el monograma: usa el mismo logo como máscara */}
              <span className="hl-shine" style={{ '--logo': `url(${img(IMAGENES.s1.logo)})` }} />
            </span>
            <span className="hl-word" aria-hidden="true">{MARCA.resaltado}</span>
          </h1>
          <div className="hero-foot">
            <p className="eyebrow">{E.s1.eyebrow}</p>
            <p className="hero-sub">{E.s1.sub}</p>
          </div>
        </div>
        <Portada id="s1-near" className="layer fitw smoke" file={IMAGENES.s1.near} alt="" />
      </section>

      {/* Escena 2: el estudio */}
      <section className="scene" id="s2" aria-label="El servicio">
        <Layer id="s2-bg" file={IMAGENES.s2.bg} alt={E.s2.alt} />
        <Layer id="s2-mid" file={IMAGENES.s2.mid} />
        <div className="shade shade-left" />
        <Copy id="s2-copy" pos="pos-left" {...E.s2}><p>{E.s2.texto}</p></Copy>
        <Layer id="s2-near" file={IMAGENES.s2.near} />
      </section>

      {/* Escena 3: el diseño */}
      <section className="scene" id="s3" aria-label="El diseño">
        <Layer id="s3-bg" file={IMAGENES.s3.bg} alt={E.s3.alt} />
        <div className="shade shade-right" />
        <Copy id="s3-copy" pos="pos-right" {...E.s3}><p>{E.s3.texto}</p></Copy>
        <Layer id="s3-near" file={IMAGENES.s3.near} />
      </section>

      {/* Escena 4: la máquina */}
      <section className="scene" id="s4" aria-label="La técnica">
        <Layer id="s4-bg" file={IMAGENES.s4.bg} alt={E.s4.alt} />
        <div className="shade shade-top" />
        <Copy id="s4-copy" pos="pos-topleft" {...E.s4}><p>{E.s4.texto}</p></Copy>
        <Layer id="s4-near" file={IMAGENES.s4.near} />
      </section>


      {/* Galería */}
      <section className="scene gallery" id="gal" aria-label="Trabajos">
        <div className="strip" id="strip">
          <div className="gal-intro">
            <p className="eyebrow">{E.galeria.eyebrow}</p>
            <h2>{E.galeria.titulo}</h2>
            <p>{E.galeria.texto}</p>
          </div>
          {TRABAJOS.map((t) => (
            <figure className="card" key={t.id}>
              <button type="button" className="card-btn" onClick={() => openTrabajo(t)}>
                <img data-src={img(t.mini)} data-src-cel={img(`cel/${t.id}.jpg`)} data-full={img(t.full)} decoding="async" alt={t.alt} />
              </button>
              <figcaption>{t.cap}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Preguntas frecuentes: se abre una a la vez */}
      <section className="scene faq" id="faq" aria-label="Preguntas frecuentes">
        <div className="layer faq-glow" aria-hidden="true" />
        <div className="faq-inner" id="faq-copy">
          <div className="faq-head">
            <p className="eyebrow">{E.preguntas.eyebrow}</p>
            <h2>{E.preguntas.titulo} <em>{E.preguntas.resaltado}</em></h2>
            <p className="faq-text">{E.preguntas.texto}</p>
            <a className="btn ghost" href={waHref} target="_blank" rel="noopener" onClick={orReserva(CONTACTO.whatsapp)}>Escríbenos por WhatsApp</a>
          </div>
          <div className="faq-list">
            {E.preguntas.lista.map(([q, a], i) => (
              <details key={q} name="faq" open={i === 0}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final: la espalda tatuada, el logo completo, la línea con la estrella, el lema y los botones */}
      <section className="scene" id="s6" aria-label="Contacto">
        <Layer id="s6-bg" file={IMAGENES.s6.bg} alt={E.s6.alt} />
        <div className="shade shade-center soft" />
        <Layer id="s6-near" file={IMAGENES.s6.near} />
        <div className="copy pos-center final" id="s6-copy">
          <h2 className="logo-row" aria-label={`${MARCA.nombre} ${MARCA.resaltado}`}>
            <span className="hl-word" aria-hidden="true">{MARCA.nombre}</span>
            <span className="hl-mark" aria-hidden="true">
              <img src={img(IMAGENES.s1.logo)} alt="" />
              <span className="hl-shine" style={{ '--logo': `url(${img(IMAGENES.s1.logo)})` }} />
            </span>
            <span className="hl-word" aria-hidden="true">{MARCA.resaltado}</span>
          </h2>
          <div className="divider" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 0 C12.6 7.2 14.4 10.8 24 12 C14.4 13.2 12.6 16.8 12 24 C11.4 16.8 9.6 13.2 0 12 C9.6 10.8 11.4 7.2 12 0Z" /></svg>
          </div>
          <p className="lema">{E.s6.lema}</p>
          <div className="actions">
            <button className="btn big" type="button" data-open="reserva" onClick={openReserva}>Reservar turno</button>
            <a className="btn ghost big" data-wa="" href={waHref} target="_blank" rel="noopener" onClick={orReserva(CONTACTO.whatsapp)}>WhatsApp</a>
            <a className="btn ghost big" data-ig="" href={igHref} target="_blank" rel="noopener" onClick={orReserva(CONTACTO.instagram)}>Instagram</a>
          </div>
        </div>
        <footer className="foot" id="foot">
          {E.s6.pie.map((t, i) => (
            t === null
              ? <span key={i} data-dir="">{CONTACTO.direccion || 'Turnos con cita previa'}</span>
              : <span key={i}>{t}</span>
          ))}
        </footer>
      </section>

      {/* Partículas ambientales: llovizna en la calle, polvo en la luz */}
      <canvas className="ambient" id="ambient" aria-hidden="true" />
    </main>
  );
}
