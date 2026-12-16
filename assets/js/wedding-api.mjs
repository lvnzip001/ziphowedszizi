import { WEDDING_CONFIG } from './wedding-config.mjs?v=wedding-rsvp-module';

/** Same-origin /api/* — Vercel rewrites and `npm run serve` proxy to Supabase. */
export function weddingApiUrl(pathKey) {
  return new URL(`/api/${pathKey}`, location.origin).href;
}

/** Direct function URL when /api is unavailable (e.g. Live Server without proxy). */
export function weddingFunctionUrl(pathKey) {
  const fn = pathKey === 'rsvp' ? WEDDING_CONFIG.functionName : `wedding-${pathKey}`;
  return new URL(fn.replace(/^wedding-wedding-/, 'wedding-'), WEDDING_CONFIG.functionsOrigin).href;
}

const POST_TIMEOUT_MS = 25000;

function fetchWithTimeout(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), POST_TIMEOUT_MS);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
}

export async function weddingPost(pathKey, body) {
  const options = {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify(body),
    credentials: 'same-origin',
    cache: 'no-store',
  };
  const request = (url) => fetchWithTimeout(url, options);

  let response;
  try {
    response = await request(weddingApiUrl(pathKey));
  } catch (error) {
    if (error?.name === 'AbortError') {
      const timeout = new Error('That took too long. Check your connection and try again.');
      timeout.name = 'TimeoutError';
      throw timeout;
    }
    response = await request(weddingFunctionUrl(pathKey));
  }

  const type = response.headers.get('content-type') || '';
  if (!type.includes('application/json')) {
    try {
      response = await request(weddingFunctionUrl(pathKey));
    } catch (error) {
      if (error?.name === 'AbortError') {
        const timeout = new Error('That took too long. Check your connection and try again.');
        timeout.name = 'TimeoutError';
        throw timeout;
      }
      throw error;
    }
  }
  return response;
}