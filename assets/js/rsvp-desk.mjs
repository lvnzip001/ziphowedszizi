import { weddingPost } from './wedding-api.mjs';

const login = document.querySelector('#desk-login');
const panel = document.querySelector('#desk-panel');
const passwordInput = document.querySelector('#desk-password');
const listBody = document.querySelector('#desk-rows');
const status = document.querySelector('#desk-status');
const counts = document.querySelector('#desk-counts');
const refreshButton = document.querySelector('#desk-refresh');
const signOutButton = document.querySelector('#desk-signout');

const STORAGE_KEY = 'wedding-rsvp-desk-auth';

function formatWhen(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-ZA', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

function struck(row) {
  return !row.attending || row.cancelled;
}

async function deskPost(password, body) {
  return weddingPost('rsvp-desk', { password, ...body });
}

function setStatus(message, isError = false) {
  if (!status) return;
  status.textContent = message || '';
  status.hidden = !message;
  status.classList.toggle('rsvp-error', isError);
}

function renderRows(rows) {
  if (!listBody) return;
  listBody.replaceChildren();
  if (!rows.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.className = 'desk-empty';
    td.textContent = 'No responses yet.';
    tr.append(td);
    listBody.append(tr);
    return;
  }
  rows.forEach((row) => {
    const tr = document.createElement('tr');
    tr.className = struck(row) ? 'desk-row-struck' : '';
    const name = document.createElement('td');
    name.textContent = row.fullName;
    const phone = document.createElement('td');
    phone.textContent = row.cellphone || row.email || '—';
    const response = document.createElement('td');
    if (!row.attending) response.textContent = 'Declined';
    else if (row.cancelled) response.textContent = 'Cancelled';
    else response.textContent = 'Attending';
    const menu = document.createElement('td');
    menu.className = 'desk-menu';
    if (row.attending && row.starter) {
      menu.textContent = [row.starter, row.mains].filter(Boolean).join(' · ');
    } else {
      menu.textContent = '—';
    }
    const dietary = document.createElement('td');
    dietary.textContent = row.dietary || '—';
    const messageCell = document.createElement('td');
    messageCell.className = 'desk-message';
    messageCell.textContent = row.message?.trim() ? row.message.trim() : '—';
    const actions = document.createElement('td');
    actions.className = 'desk-actions';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'btn-elegant ghost desk-toggle';
    if (!row.attending) {
      toggle.textContent = '—';
      toggle.disabled = true;
    } else {
      toggle.textContent = row.cancelled ? 'Restore' : 'Cancel';
    }
    toggle.addEventListener('click', async () => {
      if (!row.attending) return;
      const password = sessionStorage.getItem(STORAGE_KEY);
      if (!password) return;
      toggle.disabled = true;
      try {
        const next = !row.cancelled;
        const response = await deskPost(password, { action: 'cancel', id: row.id, cancelled: next });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || 'Could not update.');
        await load(password);
      } catch (error) {
        setStatus(error.message, true);
      } finally {
        toggle.disabled = !row.attending;
      }
    });
    actions.append(toggle);
    tr.append(name, phone, response, menu, dietary, messageCell, actions);
    listBody.append(tr);
  });
  if (counts) {
    const attending = rows.filter((row) => row.attending && !row.cancelled).length;
    const declined = rows.filter((row) => !row.attending || row.cancelled).length;
    counts.textContent = `${rows.length} responses · ${attending} attending · ${declined} declined or cancelled`;
  }
}

async function load(password) {
  setStatus('Loading…');
  const response = await deskPost(password, { action: 'list' });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || 'Could not load responses.');
  renderRows(result.rows || []);
  setStatus('');
}

function showLogin() {
  if (login) login.hidden = false;
  if (panel) panel.hidden = true;
  const intro = document.querySelector('#desk-intro');
  if (intro) intro.hidden = false;
}

function showPanel() {
  if (login) login.hidden = true;
  if (panel) panel.hidden = false;
  const intro = document.querySelector('#desk-intro');
  if (intro) intro.hidden = true;
}

async function signIn(password) {
  setStatus('Loading responses…');
  const response = await deskPost(password, { action: 'list' });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || 'Could not sign in.');
  if (!Array.isArray(result.rows)) {
    throw new Error('Could not load the guest list. Hard-refresh this page and use npm run serve on port 4175.');
  }
  sessionStorage.setItem(STORAGE_KEY, password);
  showPanel();
  renderRows(result.rows);
  setStatus(result.rows.length ? '' : 'No responses yet. Submit an RSVP from the guest form first.');
}

login?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const password = new FormData(login).get('password')?.toString().trim() || '';
  try {
    await signIn(password);
  } catch (error) {
    setStatus(error.message, true);
  }
});

refreshButton?.addEventListener('click', async () => {
  const password = sessionStorage.getItem(STORAGE_KEY);
  if (!password) return;
  try {
    await load(password);
  } catch (error) {
    setStatus(error.message, true);
  }
});

signOutButton?.addEventListener('click', () => {
  sessionStorage.removeItem(STORAGE_KEY);
  showLogin();
  if (passwordInput) passwordInput.value = '';
  setStatus('');
});

const saved = sessionStorage.getItem(STORAGE_KEY);
if (saved) {
  signIn(saved).catch((error) => {
    sessionStorage.removeItem(STORAGE_KEY);
    showLogin();
    setStatus(error.message, true);
  });
} else {
  showLogin();
}