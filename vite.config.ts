/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Where the site is served from. Default: GitHub Pages, https://<user>.github.io/germany-dayone/
// Cloudflare Pages (own domain): build with DEPLOY_TARGET=cloudflare → served from / with real headers.
const CLOUDFLARE = process.env.DEPLOY_TARGET === 'cloudflare'
const BASE = CLOUDFLARE ? '/' : '/germany-dayone/'

/**
 * Security headers as meta tags (GitHub Pages cannot set response headers). Build only:
 * the dev server injects inline scripts and styles for hot reload, which this policy would block.
 * Not covered by meta: frame-ancestors (clickjacking) — needs a host with real headers.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

/**
 * Real response headers for Cloudflare Pages (`dist/_headers`), from the same CSP as the meta tag.
 * Adds what a meta tag can't do: frame-ancestors, HSTS, nosniff, Permissions-Policy.
 */
const HEADERS = `/*
  Content-Security-Policy: ${CSP}; frame-ancestors 'none'
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()
  Cross-Origin-Opener-Policy: same-origin
`

const cloudflareHeaders = {
  name: 'cloudflare-headers',
  apply: 'build' as const,
  generateBundle(this: { emitFile: (f: { type: 'asset'; fileName: string; source: string }) => void }) {
    if (CLOUDFLARE) this.emitFile({ type: 'asset', fileName: '_headers', source: HEADERS })
  },
}

const securityMeta = {
  name: 'security-meta',
  apply: 'build' as const,
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' as const },
    { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head-prepend' as const },
  ],
}

export default defineConfig({
  base: BASE,
  plugins: [
    securityMeta,
    cloudflareHeaders,
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Day One Germany',
        short_name: 'Day One',
        description: 'Your personal plan for your first weeks in Germany.',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#ffffff',
        theme_color: '#000000',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // HashRouter: every route is index.html, so the app shell works offline.
        // Fonts: only the latin and latin-ext woff2 files (German and most European names); other scripts load when online.
        globPatterns: ['**/*.{js,css,html,png,svg,json}', 'assets/*-latin-*.woff2'],
        navigateFallback: `${BASE}index.html`,
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
