import { supabase } from './supabaseClient.js';
import { escapeHtml, getErrorMessage, setMessage } from './ui.js?v=profile-analytics-20261204';

const grid = document.getElementById('events-grid');
const status = document.getElementById('events-status');
const count = document.getElementById('event-count');
const searchInput = document.getElementById('event-search');
const categoryFilter = document.getElementById('category-filter');
const dateFrom = document.getElementById('date-from');
const dateTo = document.getElementById('date-to');
const availableOnly = document.getElementById('available-only');
const sortSelect = document.getElementById('event-sort');
let searchTimer;
let requestNumber = 0;

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date to be announced'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function renderEvent(item) {
  const hasSeatCount = item.available_seats !== null && item.available_seats !== undefined && item.available_seats !== '';
  const seats = Number(item.available_seats);
  const knownSeats = hasSeatCount && Number.isFinite(seats);
  const isFull = knownSeats && seats <= 0;
  const seatText = knownSeats ? (isFull ? 'Full' : `${seats} ${seats === 1 ? 'seat' : 'seats'} left`) : 'Seat info unavailable';
  return `<article class="event-card">
    <div class="event-card-top"><span class="category-tag">${escapeHtml(item.category_name || 'Campus event')}</span><span class="seat-tag${knownSeats && seats < 5 ? ' low' : ''}">${escapeHtml(seatText)}</span></div>
    <h3>${escapeHtml(item.title || 'Untitled event')}</h3>
    <p class="event-description">${escapeHtml(item.description || 'More details will be shared soon.')}</p>
    <div class="event-meta"><span><b aria-hidden="true">◷</b>${escapeHtml(formatDate(item.event_date))}</span><span><b aria-hidden="true">⌖</b>${escapeHtml(item.location || 'Location to be announced')}</span></div>
    <button class="button button-primary event-action" type="button" data-register-event="${escapeHtml(item.event_id)}">${isFull ? 'Full - Join waiting list' : 'Register for event'} <span aria-hidden="true">→</span></button>
  </article>`;
}

async function loadCategories() {
  // REST SELECT: populate the event category filter from the public category table.
  const { data, error } = await supabase.from('event_category')
    .select('category_id, category_name')
    .order('category_name');
  if (error) throw error;
  categoryFilter.insertAdjacentHTML('beforeend', (data || []).map((category) =>
    `<option value="${escapeHtml(category.category_id)}">${escapeHtml(category.category_name)}</option>`).join(''));
}

async function searchEvents() {
  const requestId = ++requestNumber;
  const query = searchInput.value.trim();
  const selectedCategory = categoryFilter.value;
  const from = dateFrom.value;
  const to = dateTo.value;

  if (from && to && from > to) {
    count.textContent = '';
    grid.replaceChildren();
    setMessage(status, 'The start date must be on or before the end date.', 'error');
    return false;
  }

  setMessage(status, 'Searching events…');
  let request = supabase.from('events_with_seats')
    .select('event_id,title,description,category_id,category_name,location,event_date,capacity,confirmed_count,available_seats', { count: 'exact' });

  if (query) {
    const literalQuery = query.replace(/[\\%_]/g, '\\$&');
    request = request.ilike('title', `%${literalQuery}%`);
  }
  if (selectedCategory) request = request.eq('category_id', selectedCategory);
  if (from) request = request.gte('event_date', `${from}T00:00:00.000Z`);
  if (to) request = request.lte('event_date', `${to}T23:59:59.999Z`);
  if (availableOnly.checked) request = request.gt('available_seats', 0);

  if (sortSelect.value === 'seats') {
    request = request.order('available_seats', { ascending: false, nullsFirst: false })
      .order('event_date', { ascending: true, nullsFirst: false });
  } else {
    request = request.order('event_date', { ascending: true, nullsFirst: false });
  }

  try {
    // REST SELECT: send all active search criteria to Supabase, not a client-side event array.
    const { data, error, count: resultCount } = await request;
    if (error) throw error;
    if (requestId !== requestNumber) return;

    const events = data || [];
    count.textContent = `${resultCount ?? events.length} ${(resultCount ?? events.length) === 1 ? 'event' : 'events'}`;
    grid.innerHTML = events.length
      ? events.map(renderEvent).join('')
      : '<div class="empty-state"><strong>No events found just yet.</strong>Try adjusting your search or filters.</div>';
    setMessage(status);
    return true;
  } catch (error) {
    if (requestId !== requestNumber) return;
    console.error('Unable to search events:', error);
    count.textContent = '';
    grid.replaceChildren();
    setMessage(status, `Unable to load events: ${getErrorMessage(error)}`, 'error');
    return false;
  }
}

function debounceSearch() {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(searchEvents, 250);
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
      setMessage(status, `Unable to check your sign-in: ${getErrorMessage(authError)}`, 'error');
      return;
    }
    if (!session?.user) {
      setMessage(status, 'Please log in to register for an event. ');
      status.insertAdjacentHTML('beforeend', '<a class="inline-link" href="login.html">Log in</a> or <a class="inline-link" href="register.html">create an account</a>.');
      return;
    }

    button.textContent = 'Registering…';
    setMessage(status, 'Sending your registration…');
    // REST INSERT: the security-definer RPC inserts the current student's registration.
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
    const refreshed = await searchEvents();
    if (!refreshed) {
      setMessage(status, `${message} The event list could not be refreshed.`, 'error');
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

searchInput.addEventListener('input', debounceSearch);
categoryFilter.addEventListener('change', debounceSearch);
dateFrom.addEventListener('change', debounceSearch);
dateTo.addEventListener('change', debounceSearch);
availableOnly.addEventListener('change', debounceSearch);
sortSelect.addEventListener('change', debounceSearch);
grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-register-event]');
  if (button) registerForEvent(button);
});

const [categoryResult] = await Promise.allSettled([loadCategories()]);
if (categoryResult.status === 'rejected') {
  console.error('Unable to load event categories:', categoryResult.reason);
  setMessage(status, `Categories could not be loaded: ${getErrorMessage(categoryResult.reason)}`, 'error');
}
const categoryMessage = categoryResult.status === 'rejected'
  ? `Categories could not be loaded: ${getErrorMessage(categoryResult.reason)}`
  : '';
await searchEvents();
if (categoryMessage && status.textContent === '') setMessage(status, categoryMessage, 'error');
