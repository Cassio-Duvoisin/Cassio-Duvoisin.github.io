import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages base path.
// - User page (repo named `<user>.github.io`): leave VITE_BASE unset -> '/'.
// - Project page (e.g. repo `portfolio`): set VITE_BASE='/portfolio/' in CI.
const base = process.env.VITE_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
});
