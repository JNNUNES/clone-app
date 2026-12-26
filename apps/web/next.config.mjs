// Uma versao por build, usada pelo service worker (public/sw.js).
process.env.BUILD_STAMP ??= Date.now().toString(36);
export default { turbopack: { root: import.meta.dirname }, env: { BUILD_STAMP: process.env.BUILD_STAMP } };
