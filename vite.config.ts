import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { storePlugin } from './store-plugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), storePlugin()],
  // data/ is written by the app itself; watching it would only cause reloads.
  server: { watch: { ignored: ['**/data/**'] } },
})
