import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { pageChunks } from './page-chunks'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), pageChunks()],
  build: {
    rollupOptions: {
      // Our modules only define things (main.tsx and the styles apart), so one
      // whose exports go unused is dropped, with the data it would load.
      treeshake: { moduleSideEffects: (id) => !/\/src\/.*\.(tsx?|json)$/.test(id) || /\/src\/(main\.tsx|styles\.ts)$/.test(id) },
      // Folds chunks under 2 KB (before gzip) into others.
      output: { experimentalMinChunkSize: 2_000 },
    },
  },
})
