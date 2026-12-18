import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// base "./" : les assets sont relatifs, le site fonctionne sous https://<user>.github.io/<dépôt>/
// sans configuration. Le routage utilise le hash (#/...) car GitHub Pages ne gère pas les routes.
export default defineConfig({
  base: './',
  plugins: [react()],
  test: { environment: 'node' },
});
