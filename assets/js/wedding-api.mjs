import { WEDDING_CONFIG } from './wedding-config.mjs';

/** Same-origin /api/* — Vercel rewrites and `npm run serve` proxy to Supabase. */
export function weddingApiUrl(pathKey) {
  return new URL(`/api/${pathKey}`, location.origin).href;
}

/** Direct function URL when /api is unavailable (e.g. Live Server without proxy). */
export function weddingFunctionUrl(pathKey) {
  const fn = pathKey === 'rsvp' ? WEDDING_CONFIG.functionName : `wedding-${pathKey}`;
  return new URL(fn.replace(/^wedding-wedding-/, 'wedding-'), WEDDING_CONFIG.functionsOrigin).href;
}

export async function weddingPost(pathKey, body) {
  const request = (url) =>
    fetch(url, {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
  let response = await request(weddingApiUrl(pathKey));
  const type = response.headers.get('content-type') || '';
  if (!type.includes('application/json')) {
    response = await request(weddingFunctionUrl(pathKey));
  }
  return response;
}