import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2}'] },
      manifest: {
        name: 'Prumo',
        short_name: 'Prumo',
        description: 'Cadastro, visitas e prospecção de obras em campo',
        lang: 'pt-BR',
        display: 'standalone',
        background_color: '#EEF3F9',
        theme_color: '#0C2947',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
