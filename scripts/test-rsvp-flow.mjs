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

const declinePhone = `0829${String(Date.now()).slice(-7)}`;
const attendPhone = `0839${String(Date.now()).slice(-7)}`;

await post(`${api}/wedding-rsvp`, {
  fullName: 'Decline Flow Test',
  cellphone: declinePhone,
  attending: 'no',
  website: '',
});

const saved = await post(`${api}/wedding-rsvp`, {
  fullName: 'Attend Flow Test',
  cellphone: attendPhone,
  attending: 'yes',
  starter: 'Cream of tomato soup',
  mains: 'Lemon and herb roasted chicken',
  dietary: 'none',
  message: 'Script test',
  website: '',
});
if (!saved.entry?.attending) throw new Error('Thank-you entry missing from RSVP response');
if (saved.entry.dietary !== 'none') throw new Error('Dietary should be set when attending');

const list = await post(`${api}/wedding-rsvp-desk`, { password, action: 'list' });
const declined = list.rows.find((row) => row.cellphone === declinePhone);
const attending = list.rows.find((row) => row.cellphone === attendPhone);
if (!declined || declined.attending) throw new Error('Declined row not listed correctly');
if (declined.dietary) throw new Error('Declined row should have empty dietary');
if (!attending || !attending.attending) throw new Error('Attending row not listed correctly');

await post(`${api}/wedding-rsvp-desk`, { password, action: 'cancel', id: attending.id, cancelled: true });
const after = await post(`${api}/wedding-rsvp-desk`, { password, action: 'list' });
const cancelled = after.rows.find((row) => row.id === attending.id);
if (!cancelled?.cancelled) throw new Error('Cancel did not mark row');

await post(`${api}/wedding-rsvp-desk`, { password, action: 'cancel', id: attending.id, cancelled: false });

console.log('RSVP flow OK: cellphone, decline without dietary, desk list, cancel/restore');