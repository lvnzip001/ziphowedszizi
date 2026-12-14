import { db } from '../_shared/client.ts';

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

function clean(text: unknown, max: number) {
  const value = String(text ?? '').trim();
  if (!value || value.length > max) return '';
  return value;
}

function phoneDigits(phone: string) {
  return phone.replace(/\D/g, '');
}

function validate(body: Record<string, unknown>) {
  if (clean(body.website, 200)) throw new Error('Could not send your RSVP. Please try again.');
  const fullName = clean(body.fullName, 200);
  const cellphone = clean(body.cellphone ?? body.phone, 32);
  const attendingRaw = clean(body.attending, 8);
  if (!fullName) throw new Error('Enter your full name.');
  const digits = phoneDigits(cellphone);
  if (digits.length < 8 || digits.length > 15) throw new Error('Enter a valid cellphone number.');
  if (attendingRaw !== 'yes' && attendingRaw !== 'no') throw new Error('Choose whether you are attending.');
  const attending = attendingRaw === 'yes';
  const starter = attending ? clean(body.starter, 500) : '';
  const mains = attending ? clean(body.mains, 500) : '';
  const dietary = attending ? clean(body.dietary, 2000) : '';
  const message = clean(body.message, 4000);
  if (attending && !dietary) throw new Error('Enter your dietary requirements or type none.');
  if (attending && (!starter || !mains)) throw new Error('Choose your starter and main course.');
  return {
    fullName,
    cellphone,
    attending,
    starter: attending ? starter : null,
    mains: attending ? mains : null,
    dietary: attending ? dietary : '',
    message: message || null,
  };
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return json({ message: 'Method not allowed' }, 405);
  if (!allowed(request.headers.get('origin') || '')) return json({ message: 'Origin not allowed' }, 403);
  const raw = await request.text();
  if (raw.length > 12000) return json({ message: 'Request too large' }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ message: 'Invalid request.' }, 400);
  }
  let fields;
  try {
    fields = validate(body);
  } catch (error) {
    return json({ message: error instanceof Error ? error.message : 'Check your details.' }, 400);
  }
  try {
    const client = db();
    const { data, error } = await client.rpc('save_wedding_rsvp', {
      p_full_name: fields.fullName,
      p_cellphone: fields.cellphone,
      p_attending: fields.attending,
      p_starter: fields.starter,
      p_mains: fields.mains,
      p_dietary: fields.dietary,
      p_message: fields.message,
    });
    if (error) throw error;
    return json({
      saved: true,
      id: data,
      message: 'Thank you for your response.',
      entry: {
        fullName: fields.fullName,
        cellphone: fields.cellphone,
        attending: fields.attending,
        starter: fields.starter,
        mains: fields.mains,
        dietary: fields.dietary,
        message: fields.message,
      },
    }, 201);
  } catch {
    return json({ message: 'We could not save your RSVP. Please try again in a moment.' }, 503);
  }
});