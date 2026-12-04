import { supabase } from './supabaseClient.js';
import { getErrorMessage } from './ui.js?v=profile-analytics-20261204';

const messageElement = document.getElementById('form-message');

function showFormMessage(message, kind = 'error') {
  if (!messageElement) {
    console.error('The authentication form message element is missing.');
    return;
  }
  messageElement.textContent = message;
  messageElement.className = `form-message ${kind}`;
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

const registerForm = document.getElementById('register-form');
if (registerForm) {
  // Validate client-side for usability; Supabase/database policies remain authoritative.
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(registerForm);
    const fullName = String(formData.get('full_name') || '').trim();
    const universityId = String(formData.get('university_id') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');

    if (fullName.length < 2 || fullName.length > 100) return showFormMessage('Enter a name between 2 and 100 characters.');
    if (universityId.length < 2 || universityId.length > 50) return showFormMessage('Enter a university ID between 2 and 50 characters.');
    if (!validEmail(email) || email.length > 254) return showFormMessage('Enter a valid email address.');
    if (password.length < 8 || password.length > 128) return showFormMessage('Your password must be between 8 and 128 characters.');

    const button = registerForm.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = 'Creating account…';
    messageElement.textContent = '';
    messageElement.className = 'form-message';
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, university_id: universityId } },
      });
      if (error) {
        showFormMessage(error.message);
      } else if (data.session) {
        window.location.assign('events.html');
      } else {
        showFormMessage('Account created. Check your email to confirm your address, then log in.', 'success');
        registerForm.reset();
      }
    } catch (error) {
      showFormMessage(`Unable to create your account: ${getErrorMessage(error)}`);
    } finally {
      button.disabled = false;
      button.innerHTML = 'Create account <span aria-hidden="true">→</span>';
    }
  });
}

const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(loginForm);
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');

    if (!validEmail(email)) return showFormMessage('Enter a valid email address.');
    if (!password) return showFormMessage('Enter your password.');

    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = 'Logging in…';
    messageElement.textContent = '';
    messageElement.className = 'form-message';
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        showFormMessage(error.message);
      } else {
        const redirect = new URLSearchParams(window.location.search).get('redirect');
        const safeRedirects = new Set(['events.html', 'my-events.html', 'profile.html']);
        window.location.assign(safeRedirects.has(redirect) ? redirect : 'events.html');
      }
    } catch (error) {
      showFormMessage(`Unable to log in: ${getErrorMessage(error)}`);
    } finally {
      button.disabled = false;
      button.innerHTML = 'Log in <span aria-hidden="true">→</span>';
    }
  });
}
