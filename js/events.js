import { supabase } from './supabaseClient.js';
import { escapeHtml, getErrorMessage, setMessage } from './ui.js?v=20261204-error-details';

const grid = document.getElementById('events-grid');
const status = document.getElementById('events-status');
const count = document.getElementById('event-count');
const searchInput = document.getElementById('event-search');
const categoryFilter = document.getElementById('category-filter');
let events = [];

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date to be announced'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function applyFilters() {
  // Apply both controls to the same in-memory event list so they combine naturally.
  const query = searchInput.value.trim().toLocaleLowerCase();
  const categoryId = categoryFilter.value;
  const filtered = events.filter((item) => {
    const matchesName = String(item.title || '').toLocaleLowerCase().includes(query);
    const matchesCategory = !categoryId || String(item.category_id) === categoryId;
    return matchesName && matchesCategory;
  });
  count.textContent = `${filtered.length} ${filtered.length === 1 ? 'event' : 'events'}`;
  grid.innerHTML = filtered.length ? filtered.map(renderEvent).join('') :
    '<div class="empty-state"><strong>No events found just yet.</strong>Try a different search or category.</div>';
  setMessage(status);
}

function renderEvent(item) {
  const hasSeatCount = item.available_seats !== null && item.available_seats !== undefined && item.available_seats !== '';
  const seats = Number(item.available_seats);
  const knownSeats = hasSeatCount && Number.isFinite(seats);
  const isFull = knownSeats && seats <= 0;
  const seatText = knownSeats ? (isFull ? 'Full' : `${seats} ${seats === 1 ? 'seat' : 'seats'} left`) : 'Seat info unavailable';
  const description = item.description || 'More details will be shared soon.';
  return `<article class="event-card">
    <div class="event-card-top"><span class="category-tag">${escapeHtml(item.category_name || 'Campus event')}</span><span class="seat-tag${knownSeats && seats < 5 ? ' low' : ''}">${escapeHtml(seatText)}</span></div>
    <h3>${escapeHtml(item.title || 'Untitled event')}</h3>
    <p class="event-description">${escapeHtml(description)}</p>
    <div class="event-meta"><span><b aria-hidden="true">◷</b>${escapeHtml(formatDate(item.event_date))}</span><span><b aria-hidden="true">⌖</b>${escapeHtml(item.location || 'Location to be announced')}</span></div>
    <button class="button button-primary event-action" type="button" data-register-event="${escapeHtml(item.event_id)}">${isFull ? 'Full - Join waiting list' : 'Register for event'} <span aria-hidden="true">→</span></button>
  </article>`;
}

async function loadCategories() {
  const { data, error } = await supabase.from('event_category').select('category_id, category_name').order('category_name');
  if (error) throw error;
  categoryFilter.insertAdjacentHTML('beforeend', (data || []).map((category) =>
    `<option value="${escapeHtml(category.category_id)}">${escapeHtml(category.category_name)}</option>`).join(''));
}

async function loadEvents() {
  // The seat-aware view is the source of event cards and availability.
  setMessage(status, 'Loading events…');
  const { data, error } = await supabase.from('events_with_seats')
    .select('event_id,title,description,category_id,category_name,location,event_date,capacity,confirmed_count,available_seats')
    .order('event_date', { ascending: true });
  if (error) throw error;
  events = data || [];
  applyFilters();
}

async function registerForEvent(button) {
  const eventId = button.dataset.registerEvent;
  const originalLabel = button.innerHTML;
  button.disabled = true;
  button.textContent = 'Checking your account…';
  setMessage(status, 'Checking your account before registering…');

  try {
    const { data: { session }, error: authError } = await supabase.auth.getSession();
    if (authError) {
      setMessage(status, `Unable to check your sign-in: ${authError.message}`, 'error');
      return;
    }
    const user = session?.user;
    if (!user) {
      button.disabled = false;
      button.innerHTML = originalLabel;
      setMessage(status, 'Please log in to register for an event. ');
      status.insertAdjacentHTML('beforeend', '<a class="inline-link" href="login.html">Log in</a> or <a class="inline-link" href="register.html">create an account</a>.');
      return;
    }

    button.textContent = 'Registering…';
    setMessage(status, 'Sending your registration…');
    const { data, error } = await supabase.rpc('register_for_event', { p_event_id: eventId });
    if (error) throw error;

    const result = Array.isArray(data) ? data[0] : data;
    const resultText = typeof result === 'string' ? result : result?.register_for_event ?? result?.status;
    const messages = {
      confirmed: ['You’re registered! Your place is confirmed.', 'success'],
      waiting: ['You’re on the waiting list. We’ll let you know if a place opens up.', 'success'],
      already_registered: ['You’re already registered for this event.', 'success'],
    };
    const [message, kind] = messages[String(resultText || '').toLowerCase()] || [
      'Registration returned an unexpected response. Please contact the event organizer.', 'error',
    ];
    try {
      await loadEvents();
    } catch (error) {
      console.error('Registration completed, but events could not be refreshed:', error);
      setMessage(status, `Registration completed, but events could not be refreshed: ${getErrorMessage(error)}`, 'error');
      return;
    }
    setMessage(status, message, kind);
  } catch (error) {
    console.error('Event registration failed:', error);
    setMessage(status, `Registration failed: ${getErrorMessage(error)}`, 'error');
  } finally {
    button.disabled = false;
    button.innerHTML = originalLabel;
  }
}

searchInput.addEventListener('input', applyFilters);
categoryFilter.addEventListener('change', applyFilters);
grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-register-event]');
  if (button) registerForEvent(button);
});

const [categoryResult, eventResult] = await Promise.allSettled([loadCategories(), loadEvents()]);
if (eventResult.status === 'rejected') {
  console.error('Unable to load events:', eventResult.reason);
  setMessage(status, `Unable to load events: ${getErrorMessage(eventResult.reason)}`, 'error');
} else if (categoryResult.status === 'rejected') {
  console.error('Events loaded, but categories could not be loaded:', categoryResult.reason);
  setMessage(status, `Events loaded, but categories could not be loaded: ${getErrorMessage(categoryResult.reason)}`, 'error');
}
