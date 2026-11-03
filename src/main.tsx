import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { AuthProvider } from './auth/AuthProvider';
import { App } from './App';
import { sbloccaSuoni } from './lib/suoni';
import { trasloca } from './lib/trasloco';
import './styles/global.css';
import './styles/tipografia.css';  // la gerarchia dei testi
import './styles/vetro.css';       // il materiale delle superfici, per ultimo

/* Al primo tocco l'audio si risveglia: così anche chi sta solo
   guardando sente rotolare i dadi degli altri. */
sbloccaSuoni();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </HashRouter>
  </StrictMode>,
);

/* Sull'indirizzo nuovo, la prima volta, si recupera quello che il
   browser teneva sotto tavolo.etereagdr.com. */
trasloca();
