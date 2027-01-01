import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Consumes the built `@sprungui/react` package (dist), exactly as an app would. Run `pnpm build` at the root first.
export default defineConfig({
  plugins: [react()],
  // For a demo that is served from a folder.
  base: process.env.DEMO_BASE ?? '/',
});
