import { supabase } from './supabaseClient.js';
import { escapeHtml, getErrorMessage, setMessage } from './ui.js?v=profile-analytics-20261204';

const status = document.getElementById('analytics-status');
const numberFormat = new Intl.NumberFormat();

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? numberFormat.format(parsed) : '0';
}

function displayDate(value) {
  if (!value) return 'Date to be announced';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date to be announced'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

function renderRows(targetId, rows, columns, emptyMessage) {
  const body = document.getElementById(targetId);
  body.innerHTML = rows.length
    ? rows.map((row) => `<tr>${columns.map((column) =>
      `<td>${escapeHtml(column.format ? column.format(row[column.key]) : row[column.key] ?? '—')}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${columns.length}" class="table-empty">${escapeHtml(emptyMessage)}</td></tr>`;
}

function renderStats(overview) {
  const values = [
    ['Events', overview.total_events],
    ['Registrations', overview.total_registrations],
    ['Confirmed', overview.confirmed_registrations],
    ['Waiting list', overview.waiting_registrations],
    ['Total capacity', overview.total_capacity],
    ['Seats available', overview.total_available_seats],
  ];
  document.getElementById('overview-stats').innerHTML = values.map(([label, value]) =>
    `<article class="stat-card"><p>${escapeHtml(label)}</p><strong>${escapeHtml(number(value))}</strong></article>`).join('');
}

function renderCharts(popular, categories) {
  if (!window.Chart) return;
  const palette = ['#2f6d5f', '#e67d5f', '#527b70', '#e2b984', '#789b82'];
  new window.Chart(document.getElementById('popular-chart'), {
    type: 'bar',
    data: {
      labels: popular.map((event) => String(event.title || 'Untitled event')),
      datasets: [{ label: 'Confirmed registrations', data: popular.map((event) => Number(event.confirmed_count) || 0), backgroundColor: palette }],
    },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } },
  });
  new window.Chart(document.getElementById('category-chart'), {
    type: 'bar',
    data: {
      labels: categories.map((item) => String(item.category_name || 'Uncategorized')),
      datasets: [{ label: 'Registrations', data: categories.map((item) => Number(item.registration_count) || 0), backgroundColor: palette }],
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } },
  });
}

async function loadOverview() {
  // REST SELECT: read one aggregate-only overview row; no student-level records are queried.
  const { data, error } = await supabase.from('analytics_overview')
    .select('total_events,total_registrations,confirmed_registrations,waiting_registrations,total_capacity,total_available_seats')
    .single();
  if (error) throw error;
  renderStats(data);
}

async function loadPopularEvents() {
  // REST SELECT: read aggregate counts and event labels for the five most popular events.
  const { data, error } = await supabase.from('analytics_event_popularity')
    .select('event_id,title,category_name,event_date,capacity,confirmed_count,waiting_count,available_seats')
    .order('confirmed_count', { ascending: false })
    .limit(5);
  if (error) throw error;
  const popular = data || [];
  renderRows('popular-table', popular, [
    { key: 'title' },
    { key: 'category_name' },
    { key: 'event_date', format: displayDate },
    { key: 'confirmed_count', format: number },
    { key: 'waiting_count', format: number },
    { key: 'available_seats', format: number },
  ], 'No event popularity data is available.');
  return popular;
}

async function loadAvailableEvents() {
  // REST SELECT: query only aggregate event rows with at least one free seat.
  const { data, error } = await supabase.from('analytics_event_popularity')
    .select('event_id,title,category_name,event_date,capacity,confirmed_count,waiting_count,available_seats')
    .gt('available_seats', 0)
    .order('available_seats', { ascending: false });
  if (error) throw error;
  renderRows('available-table', data || [], [
    { key: 'title' },
    { key: 'category_name' },
    { key: 'event_date', format: displayDate },
    { key: 'available_seats', format: number },
  ], 'There are no events with available seats.');
}

async function loadCategoryRegistrations() {
  // REST SELECT: read per-category aggregate counts without student data.
  const { data, error } = await supabase.from('analytics_category_registrations')
    .select('category_name,event_count,registration_count,confirmed_count')
    .order('registration_count', { ascending: false });
  if (error) throw error;
  const categories = data || [];
  renderRows('category-table', categories, [
    { key: 'category_name' },
    { key: 'event_count', format: number },
    { key: 'registration_count', format: number },
    { key: 'confirmed_count', format: number },
  ], 'No category registration data is available.');
  return categories;
}

const results = await Promise.allSettled([
  loadOverview(),
  loadPopularEvents(),
  loadAvailableEvents(),
  loadCategoryRegistrations(),
]);
const failures = results.filter((result) => result.status === 'rejected');
if (failures.length) {
  const messages = failures.map((result) => getErrorMessage(result.reason));
  console.error('Some aggregate analytics could not be loaded:', failures);
  setMessage(status, `Some analytics could not be loaded: ${messages.join('; ')}`, 'error');
} else {
  const popular = results[1].value;
  const categories = results[3].value;
  try {
    renderCharts(popular, categories);
  } catch (error) {
    console.error('Charts could not be rendered; data tables remain available:', error);
    setMessage(status, 'Charts could not be displayed; use the data tables below.', 'error');
  }
}
