import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { isStandalone, track } from './lib/analytics'
import { listenForInstallPrompt } from './lib/install'
import './index.css'

registerSW({ immediate: true })
listenForInstallPrompt()
track('app_opened', { is_standalone: isStandalone() })

// Clickjacking guard: GitHub Pages can't send a frame-ancestors header, so refuse to run inside
// another site's frame (someone could overlay buttons like "Delete my data").
const framed = (() => {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
})()
if (framed) {
  try {
    window.top!.location.href = window.location.href
  } catch {
    /* sandboxed frame: just don't render */
  }
} else createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
