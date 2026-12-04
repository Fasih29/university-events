import { supabase } from './supabaseClient.js';

// Encode API and account text before placing it in HTML templates.
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

export function getErrorMessage(error) {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object') {
    const message = error.message || error.error_description || error.error;
    const details = [error.details, error.hint, error.code].filter(Boolean).join(' ');
    if (message) return [message, details].filter(Boolean).join(' ');
    try {
      return JSON.stringify(error);
    } catch {
      return 'An unknown error occurred.';
    }
  }
  return String(error ?? 'An unknown error occurred.');
}

export function setMessage(element, message = '', kind = '') {
  if (!element) return;
  element.textContent = message;
  element.className = `status-message${kind ? ` ${kind}` : ''}`;
}

function renderAuthNav(user) {
  // Keep the shared navigation consistent with the active Supabase session.
  document.querySelectorAll('[data-nav-auth]').forEach((container) => {
    if (user) {
      container.innerHTML = `<a class="nav-link" href="my-events.html?v=registered-at">My events</a><a class="nav-link" href="profile.html">Profile</a><span class="nav-user" title="${escapeHtml(user.email || '')}">${escapeHtml(user.email || 'Account')}</span><button class="button button-small button-dark" type="button" data-logout>Log out</button>`;
    } else {
      container.innerHTML = '<a class="nav-link" href="login.html">Log in</a><a class="button button-small button-dark" href="register.html">Create account</a>';
    }
  });
}

async function initializeNavigation() {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) {
      console.error('Unable to check the current session:', error.message);
      renderAuthNav(null);
      return;
    }
    renderAuthNav(user);
  } catch (error) {
    console.error('Unable to check the current session:', error);
    renderAuthNav(null);
  }
}

document.addEventListener('click', async (event) => {
  const logoutButton = event.target.closest('[data-logout]');
  if (logoutButton) {
    logoutButton.disabled = true;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      window.location.assign('index.html');
    } catch (error) {
      logoutButton.disabled = false;
      const message = error instanceof Error ? error.message : String(error);
      console.error('Unable to log out:', message);
      window.alert(`Unable to log out: ${message}`);
    }
    return;
  }

  const toggle = event.target.closest('.nav-toggle');
  if (toggle) {
    const links = document.getElementById(toggle.getAttribute('aria-controls'));
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    links?.classList.toggle('open', open);
  }
});

supabase.auth.onAuthStateChange((_event, session) => renderAuthNav(session?.user ?? null));
initializeNavigation();
