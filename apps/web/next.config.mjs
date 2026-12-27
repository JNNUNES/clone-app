// Uma versao por build, usada pelo service worker (public/sw.js).
process.env.BUILD_STAMP ??= Date.now().toString(36);

// O navegador so carrega e envia dados para o proprio site e o Supabase, e nenhum outro site pode mostrar o app dentro dele.
// 'unsafe-inline' em script: as paginas sao estaticas e o Next coloca os dados delas em scripts na propria pagina.
const dev = process.env.NODE_ENV === 'development', supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : '';
const csp = [
  "default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "font-src 'self'",
  `connect-src 'self' ${supabase}${dev ? ' ws:' : ''}`.trim(), "media-src 'self' https:", "worker-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ');
const headers = Object.entries({
  'Content-Security-Policy': csp, 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
}).map(([key, value]) => ({ key, value }));

export default {
  turbopack: { root: import.meta.dirname }, env: { BUILD_STAMP: process.env.BUILD_STAMP }, poweredByHeader: false,
  headers: async () => [{ source: '/:path*', headers }],
};
