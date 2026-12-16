import { useCallback, useEffect, useRef, useState } from 'react';
import Topbar from './components/Topbar.jsx';
import Stage from './components/Stage.jsx';
import SecNav from './components/SecNav.jsx';
import { BookingDialog, Lightbox } from './components/Dialogs.jsx';
import { createEngine } from './engine.js';

export default function App() {
  const engine = useRef(null);
  const reserva = useRef(null);
  const lightbox = useRef(null);
  const [trabajo, setTrabajo] = useState(null);
  const [motionOn, setMotionOn] = useState(true);

  // El motor arranca una vez que React dejó la página en el DOM, y se desarma al desmontar
  useEffect(() => {
    const e = createEngine();
    engine.current = e;
    setMotionOn(!e.isReduced());
    return () => { e.destroy(); engine.current = null; };
  }, []);

  const go = useCallback((mark) => engine.current?.go(mark), []);
  const openReserva = useCallback(() => {
    engine.current?.loadDialogArt(); // la foto del diálogo, por si todavía no bajó
    if (!reserva.current.open) reserva.current.showModal();
  }, []);
  const openTrabajo = useCallback((t) => {
    setTrabajo(t);
    if (!lightbox.current.open) lightbox.current.showModal();
  }, []);
  const toggleMotion = useCallback(() => {
    const off = engine.current ? engine.current.setMotion(!engine.current.isReduced()) : false;
    setMotionOn(!off);
    return !off;
  }, []);

  return (
    <>
      <Topbar go={go} openReserva={openReserva} motionOn={motionOn} onToggleMotion={toggleMotion} />
      <Stage openReserva={openReserva} openTrabajo={openTrabajo} />
      <SecNav go={go} />

      <div className="vignette" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
      <div className="progress" aria-hidden="true"><span id="progress" /></div>

      {/* Espaciador que da la altura del scroll */}
      <div id="track" aria-hidden="true" />

      <BookingDialog ref={reserva} />
      <Lightbox ref={lightbox} item={trabajo} />
    </>
  );
}
