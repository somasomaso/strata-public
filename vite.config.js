import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api-catbox': {
        target: 'https://catbox.moe',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-catbox/, ''),
      },
      '/api-files-catbox': {
        target: 'https://files.catbox.moe',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-files-catbox/, ''),
      }
    },
    headers: {
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; connect-src 'self' https://lncfyqqvsnffdnyejplz.supabase.co wss://lncfyqqvsnffdnyejplz.supabase.co https://t3.storage.dev https://fly.storage.tigris.dev https://*.fly.storage.tigris.dev https://*.t3.storage.dev https://corsproxy.io https://catbox.moe https://files.catbox.moe https://*.catbox.moe https://api.imgbb.com http://localhost:* ws://localhost:* ws://127.0.0.1:* http://127.0.0.1:* wss://localhost:* wss://127.0.0.1:*; img-src 'self' data: blob: https:; media-src 'self' blob: data: https:; frame-src 'self' data: blob: https://www.youtube.com https://youtube.com https://*.youtube.com https://player.vimeo.com https://vimeo.com https://files.catbox.moe https://*.catbox.moe; child-src 'self' blob: data:;",
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
    }
  }
})
