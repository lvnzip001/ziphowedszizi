import { readFile } from 'node:fs/promises';

const origin = 'http://127.0.0.1:4175';
const api = 'https://nrehqharpjphuwvijket.supabase.co/functions/v1';
const password = '1993zl';

async function post(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json', origin },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${response.status} ${data.message || JSON.stringify(data)}`);
  return data;
}

const declineEmail = `decline-test-${Date.now()}@example.com`;
const attendEmail = `attend-test-${Date.now()}@example.com`;

await post(`${api}/wedding-rsvp`, {
  fullName: 'Decline Flow Test',
  email: declineEmail,
  attending: 'no',
  dietary: 'none',
  website: '',
});

const saved = await post(`${api}/wedding-rsvp`, {
  fullName: 'Attend Flow Test',
  email: attendEmail,
  attending: 'yes',
  starter: 'Cream of tomato soup',
  mains: 'Lemon and herb roasted chicken',
  dietary: 'none',
  message: 'Script test',
  website: '',
});
if (!saved.entry?.attending) throw new Error('Thank-you entry missing from RSVP response');

const list = await post(`${api}/wedding-rsvp-desk`, { password, action: 'list' });
const declined = list.rows.find((row) => row.email === declineEmail);
const attending = list.rows.find((row) => row.email === attendEmail);
if (!declined || declined.attending) throw new Error('Declined row not listed correctly');
if (!attending || !attending.attending) throw new Error('Attending row not listed correctly');

await post(`${api}/wedding-rsvp-desk`, { password, action: 'cancel', id: attending.id, cancelled: true });
const after = await post(`${api}/wedding-rsvp-desk`, { password, action: 'list' });
const cancelled = after.rows.find((row) => row.id === attending.id);
if (!cancelled?.cancelled) throw new Error('Cancel did not mark row');

await post(`${api}/wedding-rsvp-desk`, { password, action: 'cancel', id: attending.id, cancelled: false });

console.log('RSVP flow OK: submit, thank-you payload, desk list, cancel/restore');