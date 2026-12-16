import { forwardRef, useRef, useState } from 'react';
import { CONTACTO, IMAGENES, RESERVA } from '../content.js';
import { img } from '../img.js';
import { WaIcon } from './Icons.jsx';

// Cierra al tocar la "×" o el fondo oscuro de afuera
const closeOnBackdrop = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };
const closeParent = (e) => e.currentTarget.closest('dialog').close();

// ===== Reservar turno =====
export const BookingDialog = forwardRef(function BookingDialog(_, ref) {
  const nombre = useRef(null);
  const idea = useRef(null);
  const [invalid, setInvalid] = useState({});
  const [note, setNote] = useState('');

  const onSubmit = (e) => {
    e.preventDefault();
    // Marca en rojo lo que falta y lleva el foco al primero
    const missing = [nombre.current, idea.current].filter((f) => !f.value.trim());
    setInvalid(Object.fromEntries(missing.map((f) => [f.name, true])));
    if (missing.length) { missing[0].focus(); return; }
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const msg = RESERVA.mensaje(d);
    if (CONTACTO.whatsapp) {
      window.open(`https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    } else {
      setNote(msg);
    }
  };
  const onInput = (e) => { if (invalid[e.target.name]) setInvalid((v) => ({ ...v, [e.target.name]: false })); };

  return (
    <dialog className="dlg booking" id="reserva" aria-labelledby="reserva-title" ref={ref} onClick={closeOnBackdrop}>
      <div className="bk">
        <aside className="bk-art" aria-hidden="true">
          <img data-src={img(IMAGENES.reserva)} decoding="async" alt="" />
          <div className="bk-art-copy">
            <p className="bk-quote">{RESERVA.cita[0]} <em>{RESERVA.cita[1]}</em></p>
            <ul className="bk-perks">
              {RESERVA.beneficios.map((b) => <li key={b}>{b}</li>)}
            </ul>
          </div>
        </aside>

        <form className="bk-form" id="reserva-form" noValidate onSubmit={onSubmit} onInput={onInput}>
          <button className="dlg-close" type="button" data-close="" aria-label="Cerrar" onClick={closeParent}>×</button>
          <p className="eyebrow">Reservar turno</p>
          <h3 id="reserva-title">Cuéntanos qué <em>te quieres hacer</em></h3>

          <div className="bk-fields">
            <label className="field">
              <span>Tu nombre</span>
              <input ref={nombre} className={invalid.nombre ? 'invalid' : undefined} name="nombre" type="text" autoComplete="given-name" placeholder="¿Cómo te llamas?" required />
            </label>
            <label className="field">
              <span>Tu idea</span>
              <textarea ref={idea} className={invalid.idea ? 'invalid' : undefined} name="idea" rows="2" placeholder="Por ejemplo: una golondrina en línea fina, con una rosa" required />
            </label>

            <fieldset className="field">
              <legend>Zona del cuerpo</legend>
              <div className="chips">
                {RESERVA.zonas.map((z, i) => (
                  <label className="chip" key={z}><input type="radio" name="zona" value={z} defaultChecked={i === 0} /><span>{z}</span></label>
                ))}
              </div>
            </fieldset>

            <fieldset className="field">
              <legend>Tamaño aproximado</legend>
              <div className="sizes">
                {RESERVA.tamanos.map((t, i) => (
                  <label className="size" key={t.value}>
                    <input type="radio" name="tamano" value={t.value} defaultChecked={i === 0} />
                    <span><i className={`dot ${t.dot}`}>{t.mark}</i><b>{t.b}</b><small>{t.small}</small></span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <button className="btn big full wa" type="submit"><WaIcon /> Enviar por WhatsApp</button>
          <p className="bk-hint">Se abre WhatsApp con tu mensaje listo. No se envía nada hasta que lo confirmes.</p>

          <div className="dlg-note" id="reserva-note" hidden={!note}>
            <p>Todavía falta cargar el número de WhatsApp del estudio. Este es el mensaje que se va a enviar:</p>
            <textarea id="reserva-msg" rows="4" readOnly value={note} />
          </div>
        </form>
      </div>
    </dialog>
  );
});

// ===== Ver un trabajo en grande (usa la imagen original, no la miniatura) =====
export const Lightbox = forwardRef(function Lightbox({ item }, ref) {
  return (
    <dialog className="dlg lightbox" id="lightbox" aria-label="Trabajo" ref={ref} onClick={closeOnBackdrop}>
      <div className="lb-body">
        <button className="dlg-close" type="button" data-close="" aria-label="Cerrar" onClick={closeParent}>×</button>
        <img id="lb-img" src={item ? img(item.full) : undefined} alt={item ? item.alt : ''} />
        <p id="lb-cap">{item ? item.cap : ''}</p>
      </div>
    </dialog>
  );
});
