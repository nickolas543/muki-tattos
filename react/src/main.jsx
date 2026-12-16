import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

// En producción el HTML ya viene armado (pre-renderizado): React solo lo "despierta", así la portada
// se ve al instante sin esperar al JavaScript. En desarrollo se dibuja desde cero.
const root = document.getElementById('root');
if (root.firstElementChild) hydrateRoot(root, <App />);
else createRoot(root).render(<App />);
