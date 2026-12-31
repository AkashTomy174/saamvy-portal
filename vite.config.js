import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// base './' keeps asset paths relative so the build works from any folder or host.
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  // Demo mode shows public logins and drops enquiries, so a build must ask for it by name.
  if (command === 'build' && env.VITE_USE_API !== 'false' && !(env.VITE_USE_API === 'true' && env.VITE_API_URL)) {
    throw new Error('Set VITE_USE_API=true and VITE_API_URL=https://… (or VITE_USE_API=false for a demo build).')
  }
  return { plugins: [react()], base: './' }
})
