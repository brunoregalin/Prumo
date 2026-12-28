import { Capacitor } from '@capacitor/core'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/figtree'
import { App } from './App'
import './estilo.css'

if (!Capacitor.isNativePlatform() && import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.error('Sem uso offline no navegador', e))
}
// Pede ao sistema para não apagar o banco quando o aparelho estiver com pouco espaço.
navigator.storage?.persist?.().catch(() => {})

createRoot(document.getElementById('app')!).render(<App />)
