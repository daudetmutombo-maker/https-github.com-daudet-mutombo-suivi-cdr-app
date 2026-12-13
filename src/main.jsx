import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Enregistrement du service worker uniquement sur le build de production :
// en développement, Vite sert les modules à la volée et le cache gênerait le rechargement.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Le mode hors ligne est indisponible (contexte non sécurisé ou fichier local) :
      // l'application reste utilisable en ligne et la sauvegarde locale continue de fonctionner.
    });
  });
}
