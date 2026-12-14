import { weddingPost } from './wedding-api.mjs';
import { renderRsvpThankYou, storeRsvpThankYou, readRsvpThankYou } from './rsvp-thankyou.mjs';

const form = document.querySelector('#rsvp-form');
const success = document.querySelector('#rsvp-success');

function showStoredThankYou() {
  const entry = readRsvpThankYou();
  if (entry) renderRsvpThankYou(success, entry);
}

const currentUrl = new URL(window.location.href);
if (currentUrl.searchParams.get('rsvp') === 'sent') {
  showStoredThankYou();
  if (success?.hidden) {
    success.textContent = 'Thank you for submitting your response.';
    success.hidden = false;
  }
  currentUrl.searchParams.delete('rsvp');
  window.history.replaceState(window.history.state, '', currentUrl.href);
  success?.focus();
}

if (form) {
  const notice = document.querySelector('#rsvp-error');
  const submitButton = form.querySelector('.form-submit');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const attending = form.querySelector('#attending').value;
    const payload = {
      fullName: form.querySelector('#full-name').value,
      cellphone: form.querySelector('#cellphone').value,
      attending,
      starter: attending === 'yes' ? form.querySelector('#starter').value : '',
      mains: attending === 'yes' ? form.querySelector('#mains').value : '',
      dietary: attending === 'yes' ? form.querySelector('#dietary').value : '',
      message: form.querySelector('#message').value,
      website: form.querySelector('#website')?.value || '',
    };
    submitButton.disabled = true;
    if (notice) {
      notice.hidden = true;
      notice.textContent = '';
    }
    try {
      const response = await weddingPost('rsvp', payload);
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || 'We could not save your RSVP.');
      const entry = result.entry || {
        fullName: payload.fullName,
        cellphone: payload.cellphone,
        attending: attending === 'yes',
        starter: payload.starter || null,
        mains: payload.mains || null,
        dietary: payload.dietary,
        message: payload.message || null,
      };
      storeRsvpThankYou(entry);
      form.hidden = true;
      renderRsvpThankYou(success, entry);
      success?.focus();
      const url = new URL(location.href);
      url.searchParams.set('rsvp', 'sent');
      history.replaceState(history.state, '', url.href);
    } catch (error) {
      if (notice) {
        notice.hidden = false;
        notice.textContent = error.name === 'TimeoutError'
          ? 'That took too long. Please try again.'
          : error.message;
        notice.focus();
      }
      form.hidden = false;
    } finally {
      submitButton.disabled = !form.matches(':valid');
    }
  });
}