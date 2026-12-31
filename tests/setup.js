// jsdom lacks a few browser APIs the app uses.
globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} }
globalThis.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} }
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
window.scrollTo = () => {}
// Node 25+ has its own localStorage / sessionStorage globals (empty objects unless started with
// --localstorage-file), and they hide jsdom's. Use jsdom's so the app's storage code runs.
for (const k of ['localStorage', 'sessionStorage']) {
  Object.defineProperty(globalThis, k, { value: jsdom.window[k], configurable: true, writable: true })
}
