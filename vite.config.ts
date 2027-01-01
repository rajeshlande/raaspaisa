import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Versions: the app version comes from package.json; the expected schema version comes from the
// header of db/schema.sql, which is the single source of truth for the database.
const appVersion = JSON.parse(readFileSync('package.json', 'utf8')).version as string;
const schemaHeader = readFileSync('db/schema.sql', 'utf8').split('\n', 1)[0] ?? '';
const schemaMatch = schemaHeader.match(/Schema version (\d+\.\d+\.\d+)\./);
if (!schemaMatch) throw new Error('db/schema.sql header must state "Schema version X.Y.Z."');
const schemaVersion = schemaMatch[1];

export default defineConfig(({ mode, command }) => {
  // A production build without Supabase settings would ship an app that shows nothing, because the
  // client throws at load. Fail the build instead. loadEnv also reads the process environment, so
  // build variables set in Cloudflare Pages are picked up.
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  if (command === 'build' && (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_PUBLISHABLE_KEY)) {
    throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local (or as build variables) before building.');
  }

  return {
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
    __SCHEMA_VERSION__: JSON.stringify(schemaVersion),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Prompt, not autoUpdate: a new version waits until the user chooses to update (see UpdatePrompt).
      registerType: 'prompt',
      includeAssets: ['favicon-32.png', 'favicon-64.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Raas Paisa',
        short_name: 'Raas Paisa',
        description: 'Personal finance for India',
        lang: 'en-IN',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg}'],
      },
    }),
  ],
  server: { host: '0.0.0.0', port: 5173, allowedHosts: ['.e2b.app'] },
  };
});
