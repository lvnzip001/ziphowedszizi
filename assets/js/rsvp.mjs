import { weddingPost } from './wedding-api.mjs';
import { renderRsvpThankYou, storeRsvpThankYou, readRsvpThankYou } from './rsvp-thankyou.mjs';

const form = document.querySelector('#rsvp-form');
const success = document.querySelector('#rsvp-success');

function showStoredThankYou() {
  const entry = readRsvpThankYou();
  if (entry) renderRsvpThankYou(success, entry);
}

/** Keep constraints aligned with visible fields before validity checks (mobile Safari/Chrome differ on hidden required). */
function syncRsvpConstraints(targetForm) {
  const attending = targetForm.querySelector('#attending')?.value;
  const declining = attending === 'no';
  const menu = targetForm.querySelector('#rsvp-menu');
  const dietary = targetForm.querySelector('#dietary');
  const dietaryWrap = targetForm.querySelector('#rsvp-dietary-wrap');
  if (menu) menu.hidden = declining;
  if (dietaryWrap) dietaryWrap.hidden = declining;
  menu?.querySelectorAll('select').forEach((select) => {
    select.disabled = declining;
    if (declining) {
      select.removeAttribute('required');
    } else {
      select.setAttribute('required', '');
    }
  });
  if (dietary) {
    dietary.disabled = declining;
    if (declining) {
      dietary.removeAttribute('required');
      dietary.setCustomValidity('');
    } else {
      dietary.setAttribute('required', '');
      const empty = !dietary.value.trim();
      dietary.setCustomValidity(empty ? 'Enter your dietary requirements or type none.' : '');
    }
  }
}

function setSubmitBusy(button, busy) {
  if (!button) return;
  button.disabled = busy;
  button.classList.toggle('is-busy', busy);
  button.setAttribute('aria-busy', busy ? 'true' : 'false');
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
  const defaultSubmitLabel = submitButton?.textContent || 'Send RSVP';

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    syncRsvpConstraints(form);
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
      website: form.querySelector('[name="website"]')?.value || '',
    };

    setSubmitBusy(submitButton, true);
    if (submitButton) submitButton.textContent = 'Sending…';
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
      const timedOut = error?.name === 'AbortError' || error?.name === 'TimeoutError';
      if (notice) {
        notice.hidden = false;
        notice.textContent = timedOut
          ? 'That took too long. Check your connection and try again.'
          : (error.message || 'We could not save your RSVP. Please try again.');
        notice.focus();
      }
      form.hidden = false;
      setSubmitBusy(submitButton, false);
      if (submitButton) submitButton.textContent = defaultSubmitLabel;
    }
  });
}