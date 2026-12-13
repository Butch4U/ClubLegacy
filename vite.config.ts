import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        includeAssets: [
          'favicon.ico',
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'screenshot-wide.jpg',
          'screenshot-narrow.jpg',
          'screenshots/01_club_hub.png',
          'screenshots/02_squad_tactics_advisor.png',
          'screenshots/03_live_2d_match.png',
          'screenshots/04_transfer_auctions.png',
          'screenshots/05_stadium_campus_finance.png',
          'screenshots/06_mobile_portrait.png',
          'offline.html',
          'privacy-policy.html',
          'Club-Legacy-Privacy-Security-Data-Policy.docx',
        ],
        manifest: {
          id: '/',
          name: 'Club Legacy — Football Manager',
          short_name: 'Club Legacy',
          description:
            'Strategic football management game with live 2D matchday tactics, real-player 4-minute transfer auctions, an 8-building club campus, custom badges and kits, and global divisions.',
          dir: 'ltr',
          lang: 'en',
          theme_color: '#060B16',
          background_color: '#060B16',
          display: 'standalone',
          display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
          orientation: 'any',
          start_url: '/',
          scope: '/',
          scope_extensions: [
            {
              origin: 'https://ais-pre-ss5pbzzmtlhaih2wfxl2ye-364621923675.europe-west2.run.app',
            },
          ],
          prefer_related_applications: false,
          related_applications: [],
          categories: ['games', 'sports', 'entertainment'],
          launch_handler: {
            client_mode: ['navigate-existing', 'auto'],
          },
          edge_side_panel: {
            preferred_width: 480,
          },
          handle_links: 'preferred',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          screenshots: [
            {
              src: '/screenshots/01_club_hub.png',
              sizes: '1920x1080',
              type: 'image/png',
              form_factor: 'wide',
              label: 'Club Legacy Overview Hub — fixtures, live standings, and Prodigy watchlist',
            },
            {
              src: '/screenshots/02_squad_tactics_advisor.png',
              sizes: '1920x1080',
              type: 'image/png',
              form_factor: 'wide',
              label: 'Squad & Tactics Command — 4-3-3 pitch, Line Tactics, and Coach Settings Advisor',
            },
            {
              src: '/screenshots/03_live_2d_match.png',
              sizes: '1920x1080',
              type: 'image/png',
              form_factor: 'wide',
              label: 'Live 2D Matchday Broadcast — real-time pitch action, dugout controls, and telemetry',
            },
            {
              src: '/screenshots/04_transfer_auctions.png',
              sizes: '1920x1080',
              type: 'image/png',
              form_factor: 'wide',
              label: 'Live 4-Minute Transfer Auctions — 10-second soft-close overtime and Prodigy scouts',
            },
            {
              src: '/screenshots/05_stadium_campus_finance.png',
              sizes: '1920x1080',
              type: 'image/png',
              form_factor: 'wide',
              label: 'Stadium, Tickets & Club Campus — ticket pricing, crowd win boost, and facility upgrades',
            },
            {
              src: '/screenshots/06_mobile_portrait.png',
              sizes: '1080x1920',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'Club Legacy mobile matchday, tactical advisor, and live player auctions',
            },
          ],
          shortcuts: [
            {
              name: 'Squad & Tactics',
              short_name: 'Tactics',
              description: 'Set your starting XI and matchday formation',
              url: '/?view=squad',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Transfer Auctions',
              short_name: 'Transfers',
              description: 'Bid in live 4-minute player auctions',
              url: '/?view=transfers',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Club Campus',
              short_name: 'Campus',
              description: 'Upgrade stadium, academy, and sponsors',
              url: '/?view=campus',
              icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
        } as any,
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/api\//,
            /^\/\.well-known\//,
            /^\/__\//,
            /^\/privacy-policy/,
            /^\/app-ads\.txt$/,
            /^\/ads\.txt$/,
            /^\/play-store-assets\//,
            /\.docx$/,
            /\.csv$/,
            /\.xml$/,
          ],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/play-store-assets/**'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\.(?:png|jpg|jpeg|webp|svg|ico)$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'club-legacy-images-cache',
                expiration: {
                  maxEntries: 80,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
          navigateFallback: 'index.html',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
              return 'vendor-react';
            }
          },
        },
      },
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true as const,
    },
  };
});
