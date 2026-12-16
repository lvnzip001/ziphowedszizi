import { weddingPost } from './wedding-api.mjs?v=wedding-rsvp-module';
import { renderRsvpThankYou, storeRsvpThankYou, readRsvpThankYou } from './rsvp-thankyou.mjs?v=wedding-rsvp-module';

export function initializeRsvpForm(form, signal) {
  const success = document.querySelector('#rsvp-success');
  const notice = document.querySelector('#rsvp-error');
  const submitButton = form.querySelector('.form-submit');
  const defaultSubmitLabel = submitButton.textContent;
  const givenName = form.querySelector('#given-name');
  const surname = form.querySelector('#surname');
  const cellphone = form.querySelector('#cellphone');
  const attending = form.querySelector('#attending');
  const starter = form.querySelector('#starter');
  const mains = form.querySelector('#mains');
  const dietary = form.querySelector('#dietary');
  const menu = form.querySelector('#rsvp-menu');
  const dietaryWrap = form.querySelector('#rsvp-dietary-wrap');

  function syncConstraints() {
    const fullName = `${givenName.value.trim()} ${surname.value.trim()}`;
    surname.setCustomValidity(fullName.length > 200 ? 'Name and surname must fit within 200 characters combined.' : '');
    const declining = attending.value === 'no';
    menu.hidden = declining;
    dietaryWrap.hidden = declining;
    for (const field of [starter, mains, dietary]) {
      field.disabled = declining;
      field.required = !declining;
      if (declining) field.value = '';
    }
    dietary.setCustomValidity(!declining && !dietary.value.trim()
      ? 'Enter your dietary requirements or type none.'
      : '');
    return fullName;
  }

  function setBusy(busy) {
    submitButton.disabled = busy;
    submitButton.classList.toggle('is-busy', busy);
    submitButton.setAttribute('aria-busy', String(busy));
    submitButton.textContent = busy ? 'Sending…' : defaultSubmitLabel;
  }

  function setSentUrl(sent) {
    const url = new URL(location.href);
    if (sent) url.searchParams.set('rsvp', 'sent');
    else url.searchParams.delete('rsvp');
    history.replaceState(history.state, '', url.href);
  }

  function showThankYou(entry) {
    form.hidden = true;
    renderRsvpThankYou(success, entry, function () {
      setSentUrl(false);
      success.hidden = true;
      success.replaceChildren();
      form.reset();
      syncConstraints();
      form.hidden = false;
      givenName.focus();
    });
    success.focus();
  }

  form.noValidate = true;
  form.addEventListener('input', syncConstraints, { signal });
  form.addEventListener('change', syncConstraints, { signal });
  window.addEventListener('pageshow', syncConstraints, { signal });
  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (submitButton.disabled) return;
    const fullName = syncConstraints();
    notice.hidden = true;
    notice.textContent = '';
    if (!form.reportValidity()) {
      notice.textContent = form.querySelector(':invalid')?.validationMessage || 'Check the required fields and try again.';
      notice.hidden = false;
      return;
    }

    const payload = {
      fullName,
      cellphone: cellphone.value,
      attending: attending.value,
      starter: starter.value,
      mains: mains.value,
      dietary: dietary.value,
      message: form.querySelector('#message').value,
      website: form.querySelector('[name="website"]')?.value || '',
    };

    setBusy(true);
    let entry;
    try {
      const response = await weddingPost('rsvp', payload);
      const result = await response.json().catch(() => ({}));
      if (signal.aborted) return;
      if (!response.ok || result.saved !== true || !result.entry) {
        throw new Error(result.message || 'We could not verify that your RSVP was saved. Please try again.');
      }
      entry = result.entry;
    } catch (error) {
      if (signal.aborted) return;
      const timedOut = error?.name === 'AbortError' || error?.name === 'TimeoutError';
      notice.textContent = timedOut
        ? 'That took too long. Check your connection and try again.'
        : (error.message || 'We could not save your RSVP. Please try again.');
      notice.hidden = false;
      notice.focus();
      return;
    } finally {
      if (!signal.aborted) setBusy(false);
    }
    storeRsvpThankYou(entry);
    showThankYou(entry);
    setSentUrl(true);
  }, { signal });

  syncConstraints();
  setBusy(false);

  const url = new URL(location.href);
  if (url.searchParams.get('rsvp') === 'sent') {
    const entry = readRsvpThankYou();
    if (entry) showThankYou(entry);
    else {
      success.textContent = 'Thank you for submitting your response.';
      success.hidden = false;
      success.focus();
    }
    setSentUrl(false);
  }
}
