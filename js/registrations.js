import { supabase } from './supabaseClient.js';
import { escapeHtml, getErrorMessage, setMessage } from './ui.js?v=profile-analytics-20261204';

const list = document.getElementById('registrations-list');
const status = document.getElementById('registrations-status');

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date to be announced'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function renderRegistration(registration) {
  const event = Array.isArray(registration.events) ? registration.events[0] : registration.events;
  const state = String(registration.status || '').toLowerCase();
  const label = state === 'waiting' ? 'Waiting list' : state === 'confirmed' ? 'Confirmed' : state || 'Registered';
  return `<article class="registration-card">
    <div class="registration-main">
      <h3>${escapeHtml(event?.title || 'Event details unavailable')}</h3>
      <div class="registration-meta"><span><b aria-hidden="true">◷</b>${escapeHtml(formatDate(event?.event_date))}</span><span><b aria-hidden="true">⌖</b>${escapeHtml(event?.location || 'Location to be announced')}</span></div>
    </div>
    <div class="registration-actions"><span class="status-pill${state === 'waiting' ? ' waiting' : ''}">${escapeHtml(label)}</span><button class="cancel-button" type="button" data-cancel-event="${escapeHtml(registration.event_id)}">Cancel</button></div>
  </article>`;
}

async function loadRegistrations() {
  // Row Level Security must scope these rows to the authenticated student.
  setMessage(status, 'Loading your registrations…');
  // REST SELECT: RLS returns only this student's registrations and joined event details.
  const { data, error } = await supabase.from('registrations')
    .select('event_id,status,events(title,event_date,location)')
    .order('registered_at', { ascending: false });
  if (error) throw error;
  const registrations = data || [];
  list.innerHTML = registrations.length
    ? registrations.map(renderRegistration).join('')
    : '<div class="empty-state"><strong>Your calendar is ready for something good.</strong>You haven’t registered for any events yet. <a class="inline-link" href="events.html">Explore events</a>.</div>';
  setMessage(status);
}

async function initializePage() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) {
    // Login returns to the public events page after successful authentication.
    window.location.replace('login.html?redirect=events.html');
    return;
  }
  await loadRegistrations();
}

list.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-cancel-event]');
  if (!button) return;
  const eventId = button.dataset.cancelEvent;
  button.disabled = true;
  button.textContent = 'Cancelling…';
  try {
    // REST DELETE + UPDATE: this RPC deletes the student's row and may promote the next waiter.
    const { error } = await supabase.rpc('cancel_registration', { p_event_id: eventId });
    if (error) throw error;
  } catch (error) {
    button.disabled = false;
    button.textContent = 'Cancel';
    setMessage(status, `Unable to cancel registration: ${getErrorMessage(error)}`, 'error');
    return;
  }
  try {
    await loadRegistrations();
    setMessage(status, 'Your registration has been cancelled.', 'success');
  } catch (loadError) {
    setMessage(status, `Registration was cancelled, but the list could not be refreshed: ${getErrorMessage(loadError)}`, 'error');
  }
});

try {
  await initializePage();
} catch (error) {
  setMessage(status, `Unable to load your registrations: ${getErrorMessage(error)}`, 'error');
}
