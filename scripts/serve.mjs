import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] || 4175);
const functionsOrigin = 'https://nrehqharpjphuwvijket.supabase.co/functions/v1/';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.webmanifest': 'application/manifest+json',
};

const apiRoutes = {
  '/api/rsvp': 'wedding-rsvp',
  '/api/rsvp-desk': 'wedding-rsvp-desk',
};

async function proxyApi(request, response, pathname) {
  const fn = apiRoutes[pathname] || pathname.replace(/^\/api\//, '');
  const upstream = new URL(fn, functionsOrigin);
  const requestHeaders = new Headers();
  const skipRequestHeaders = new Set([
    'host', 'connection', 'content-length', 'expect', 'upgrade', 'te', 'trailer', 'transfer-encoding',
  ]);
  for (const [key, value] of Object.entries(request.headers)) {
    if (!value || skipRequestHeaders.has(key.toLowerCase())) continue;
    requestHeaders.set(key, Array.isArray(value) ? value.join(', ') : value);
  }
  const requestOrigin = request.headers.origin || `http://127.0.0.1:${port}`;
  requestHeaders.set('origin', requestOrigin);
  const init = { method: request.method, headers: requestHeaders };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await new Promise((resolve, reject) => {
      const chunks = [];
      request.on('data', (chunk) => chunks.push(chunk));
      request.on('end', () => resolve(Buffer.concat(chunks)));
      request.on('error', reject);
    });
  }
  const upstreamResponse = await fetch(upstream, init);
  const body = Buffer.from(await upstreamResponse.arrayBuffer());
  const responseHeaders = {};
  const skip = new Set(['connection', 'keep-alive', 'transfer-encoding', 'content-encoding', 'content-length']);
  upstreamResponse.headers.forEach((value, key) => {
    if (!skip.has(key.toLowerCase())) responseHeaders[key] = value;
  });
  responseHeaders['access-control-allow-origin'] = requestOrigin;
  responseHeaders['access-control-allow-headers'] = 'authorization, apikey, content-type';
  responseHeaders['access-control-allow-methods'] = 'POST, OPTIONS';
  responseHeaders['content-length'] = String(body.length);
  response.writeHead(upstreamResponse.status, responseHeaders);
  response.end(body);
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url || '/', `http://127.0.0.1:${port}`);
    if (url.pathname.startsWith('/api/')) return proxyApi(request, response, url.pathname);
    let filePath = path.join(root, decodeURIComponent(url.pathname));
    if (url.pathname.endsWith('/')) filePath = path.join(filePath, 'index.html');
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    response.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream' });
    response.end(data);
  } catch {
    const fallback = await fs.readFile(path.join(root, '404.html')).catch(() => null);
    if (fallback) {
      response.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      response.end(fallback);
      return;
    }
    response.writeHead(404);
    response.end('Not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Wedding site at http://127.0.0.1:${port}/`);
});