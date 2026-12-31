import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  server: {
    watch: {
      // __linked/ holds symlinks to other repositories (ai linkrepo): the watcher follows symlinks, without this it crawls all of them. build/ and cdn/ are products of the build
      ignored: ['**/__linked/**', '**/build/**', '**/cdn/**'],
    },
  },
  plugins: [react()],
})
