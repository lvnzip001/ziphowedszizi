export function renderRsvpThankYou(container, entry) {
  if (!container || !entry) return;
  const phone = entry.cellphone || entry.email || '';
  container.replaceChildren();
  const title = document.createElement('p');
  title.className = 'rsvp-thankyou-lead';
  title.textContent = entry.attending
    ? 'Thank you — we cannot wait to celebrate with you.'
    : 'Thank you for letting us know.';
  const card = document.createElement('dl');
  card.className = 'rsvp-thankyou-card';
  const rows = [
    ['Name', entry.fullName],
    ['Cellphone', phone],
    ['Response', entry.attending ? 'Joyfully accepts' : 'Regretfully declines'],
  ];
  if (entry.attending && entry.starter) rows.push(['Starter', entry.starter]);
  if (entry.attending && entry.mains) rows.push(['Main course', entry.mains]);
  if (entry.attending) rows.push(['Dietary', entry.dietary || 'none']);
  if (entry.message) rows.push(['Message', entry.message]);
  rows.forEach(([label, value]) => {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    card.append(dt, dd);
  });
  const note = document.createElement('p');
  note.className = 'rsvp-thankyou-note';
  note.textContent = 'If anything changes, you can update your response using the same cellphone number.';
  const again = document.createElement('button');
  again.type = 'button';
  again.className = 'btn-elegant ghost rsvp-thankyou-again';
  again.textContent = 'Send another response';
  again.addEventListener('click', () => {
    container.hidden = true;
    container.replaceChildren();
    const form = document.querySelector('#rsvp-form');
    if (form) {
      form.hidden = false;
      form.querySelector('#full-name')?.focus();
    }
  });
  container.append(title, card, note, again);
  container.hidden = false;
}

export function storeRsvpThankYou(entry) {
  try {
    sessionStorage.setItem('wedding-rsvp-last', JSON.stringify(entry));
  } catch {
    /* Summary still shows for this page view. */
  }
}

export function readRsvpThankYou() {
  try {
    const raw = sessionStorage.getItem('wedding-rsvp-last');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}