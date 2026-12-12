import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/jetbrains-mono'
import './index.css'
import App from './App.tsx'
import { hydrate } from './lib/store'

const root = createRoot(document.getElementById('root')!)

hydrate().then(
  () =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  (e: Error) =>
    // Never start with empty defaults: the first save would overwrite the stored data.
    root.render(
      <div className="store-error">
        <h2>symtype couldn't load its data</h2>
        <p>{e.message}</p>
        <p className="muted">
          Stats and settings are read from this browser's local storage, and one entry can't be read. Nothing has been overwritten.
        </p>
      </div>,
    ),
)
