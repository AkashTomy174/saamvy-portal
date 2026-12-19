// jsdom lacks a few browser APIs the app uses.
globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} }
globalThis.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} }
window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }))
window.scrollTo = () => {}
