import basicSsl from '@vitejs/plugin-basic-ssl';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Phones only allow mic access over HTTPS, so `npm run dev:phone` serves the
// app on the local network with a self-signed certificate.
export default defineConfig(({ mode }) => ({
  // Relative addresses, so the built app works from any folder on a host.
  base: './',
  plugins: [react(), mode === 'phone' && basicSsl()],
}));
