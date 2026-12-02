import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    VitePWA({
      // New service worker versions install and activate by themselves;
      // the app then shows a "New version available — Reload" prompt (see UpdatePrompt).
      registerType: 'autoUpdate',
      // We register the SW ourselves through the React hook in UpdatePrompt.
      injectRegister: false,
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png', 'offline.html'],
      manifest: {
        name: 'TeamTracker — team task tracker',
        short_name: 'TeamTracker',
        description: 'Plan sprints, move tasks on a Kanban board, log time and get sprint reports.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#3b5bdb',
        background_color: '#eef1f6',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // App shell: every built JS/CSS/HTML/icon file is precached on install.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
        // We handle navigations ourselves below (network-first + offline.html fallback).
        navigateFallback: null,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Page navigations: try the network, else a cached copy of a page we visited,
            // else public/offline.html (when nothing is cached).
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'pages',
              networkTimeoutSeconds: 4,
              precacheFallback: { fallbackURL: 'offline.html' },
            },
          },
          {
            // Fonts rarely change → cache-first.
            urlPattern: ({ request }) => request.destination === 'font',
            handler: 'CacheFirst',
            options: {
              cacheName: 'fonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Images (avatars, icons) → cache-first.
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'images',
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Any other HTTP data / JSON → network-first (fresh when online, cached when offline).
            // Firebase/Google APIs are excluded: Firestore has its own offline cache
            // and its streaming connections must never be cached by the service worker.
            urlPattern: ({ url, request }) =>
              request.method === 'GET' &&
              !url.hostname.endsWith('googleapis.com') &&
              !url.hostname.endsWith('firebaseapp.com') &&
              (url.pathname.endsWith('.json') || request.headers.get('accept')?.includes('application/json')),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'data',
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      // Service worker is off in `npm run dev`; test PWA with `npm run build && npm run preview`.
      devOptions: { enabled: false },
    }),
  ],
})
