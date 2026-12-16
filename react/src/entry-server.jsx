import { renderToString } from 'react-dom/server';
import App from './App.jsx';

// Lo usa scripts/prerender.mjs al compilar, para dejar el HTML de la página ya armado
export const render = () => renderToString(<App />);
export { IMG_BASE } from './img.js';
