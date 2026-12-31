import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
// The tests run on the built-in sample data, whatever .env says about the API.
export default defineConfig({ plugins: [react()], test: { environment: 'jsdom', globals: true, setupFiles: ['./tests/setup.js'], env: { VITE_USE_API: 'false' } } })
