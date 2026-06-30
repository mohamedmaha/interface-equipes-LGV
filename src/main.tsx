import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './index.css';

// DEV uniquement : expose `window.seedDemo()` pour injecter un jeu d'essai.
// L'app démarre vide en production (cf. cahier des charges, point 10).
if (import.meta.env.DEV) {
  void import('./services/seed.service').then(({ injecterDemo }) => {
    (window as unknown as { seedDemo: () => void }).seedDemo = injecterDemo;
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
