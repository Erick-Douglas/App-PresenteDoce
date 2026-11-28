import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  define: { __PD_VERCEL_PREVIEW__: JSON.stringify(process.env.VERCEL_ENV === "preview") },
  plugins: [react(), tailwindcss()],
});
