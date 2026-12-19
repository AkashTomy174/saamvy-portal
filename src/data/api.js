// One switch between the in-browser demo data and the real Django API.
//   USE_API = false  -> mock.js (sample data in localStorage, used by the preview)
//   USE_API = true   -> http.js (talks to backend/ at VITE_API_URL)
import * as mock from './mock.js'
import * as http from './http.js'

export const USE_API = import.meta.env.VITE_USE_API === 'true'
export const api = USE_API ? http : mock
export const DEMO = !USE_API
export { DEMO_ADMIN } from './mock.js'
