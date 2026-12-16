import { SECCIONES } from '../content.js';

// Indicador de secciones: un punto por parte del recorrido, al costado derecho.
// Muestra dónde estás (el motor marca el punto activo) y lleva a cada parte con un toque.
export default function SecNav({ go }) {
  return (
    <nav className="secnav" id="secnav" aria-label="Secciones">
      <ol>
        {SECCIONES.map((s, i) => (
          <li key={s.id}>
            <button type="button" data-sec={s.id} aria-label={s.label} onClick={() => go(s.id)}>
              <span className="sn-label"><span className="sn-num">{String(i + 1).padStart(2, '0')}</span>{s.label}</span>
              <span className="sn-dot" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
