import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// The stylesheet is imported before this module executes. Reveal the app only
// after CSS has been loaded so visitors never see an unstyled first paint.
if (typeof document !== 'undefined') {
  // Reveal on the next frame so the browser has a chance to apply the extracted
  // production stylesheet before the first visible paint.
  requestAnimationFrame(() => document.documentElement.classList.add('css-ready'));
}

const root = document.getElementById('root')
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// Residence pages are prerendered from this exact React tree, so hydrate them
// in place rather than clearing the server-rendered markup and painting it again.
if (root.dataset.reactPrerender === 'true') {
  hydrateRoot(root, app)
} else {
  createRoot(root).render(app)
}
