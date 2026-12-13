import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Base relative : le build fonctionne aussi bien à la racine d'un site
  // que dans un sous-dossier ou servi par le lanceur local (lanceur.bat).
  // L'application n'utilise pas de routeur : aucune URL profonde n'est servie.
  base: './',
  build: {
    outDir: 'dist',
    // Aucune sourcemap publiée : le code source complet ne doit pas être servi en production.
    sourcemap: false,
  },
})
