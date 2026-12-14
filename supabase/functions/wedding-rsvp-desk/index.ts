import { db } from '../_shared/client.ts';
import { deskPasswordOk } from '../_shared/desk.ts';

const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, apikey, content-type',
  'access-control-allow-methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

const siteOrigins = [
  'https://ziphowedszizi.vercel.app',
  'https://www.ziphowedszizi.vercel.app',
];

function allowed(origin: string) {
  const configured = (Deno.env.get('PUBLIC_SITE_ORIGINS') || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  if (configured.includes(origin) || siteOrigins.includes(origin)) return true;
  try {
    const host = new URL(origin).hostname;
    return host === 'localhost' || host === '127.0.0.1';
  } catch {
    return false;
  }
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return json({ message: 'Method not allowed' }, 405);
  if (!allowed(request.headers.get('origin') || '')) return json({ message: 'Origin not allowed' }, 403);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(await request.text());
  } catch {
    return json({ message: 'Invalid request.' }, 400);
  }
  if (!deskPasswordOk(body.password)) return json({ message: 'Incorrect password.' }, 401);

  const client = db();
  const action = String(body.action || 'list');

  if (action === 'list') {
    const { data, error } = await client
      .from('wedding_rsvps')
      .select('id, full_name, cellphone, attending, starter, mains, dietary, message, cancelled, created_at, updated_at')
      .order('created_at', { ascending: false });
    if (error) return json({ message: 'Could not load responses.' }, 503);
    return json({
      rows: (data || []).map((row) => ({
        id: row.id,
        fullName: row.full_name,
        cellphone: row.cellphone,
        attending: row.attending,
        starter: row.starter,
        mains: row.mains,
        dietary: row.dietary,
        message: row.message,
        cancelled: row.cancelled,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      })),
    });
  }

  if (action === 'cancel') {
    const id = String(body.id || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ message: 'Invalid RSVP.' }, 400);
    const cancelled = body.cancelled !== false;
    const { error } = await client.rpc('set_wedding_rsvp_cancelled', { p_id: id, p_cancelled: cancelled });
    if (error) return json({ message: 'Could not update this response.' }, 503);
    return json({ ok: true, cancelled });
  }

  return json({ message: 'Unknown action.' }, 400);
});