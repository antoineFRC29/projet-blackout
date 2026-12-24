import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon-64.png', 'apple-touch-icon.png'],
      // The phone fetches the large icons itself at install time: no need to cache them offline.
      includeManifestIcons: false,
      workbox: {
        globIgnores: ['**/pwa-*.png', '**/maskable-*.png', 'partage.jpg'],
        // Default globPatterns skip jpg — without this the character card/token
        // art (added as real image assets) would silently fall outside the
        // offline precache while everything else in the app stays available.
        // .woff is only a fallback for browsers too old to run this app, so it isn't precached.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,woff2}'],
      },
      manifest: {
        name: 'Projet Blackout',
        short_name: 'Blackout',
        lang: 'fr',
        description: "Jeu de société à jouer entre amis, depuis un téléphone.",
        theme_color: '#24160d',
        background_color: '#170e08',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
