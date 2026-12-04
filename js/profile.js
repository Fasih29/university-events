import { supabase } from './supabaseClient.js';
import { getErrorMessage } from './ui.js?v=profile-analytics-20261204';

const form = document.getElementById('profile-form');
const status = document.getElementById('profile-status');
const message = document.getElementById('profile-message');
const nameInput = document.getElementById('profile-full-name');
const universityIdInput = document.getElementById('profile-university-id');
const emailInput = document.getElementById('profile-email');
let currentUser;

function showMessage(text, kind = '') {
  message.textContent = text;
  message.className = `form-message${kind ? ` ${kind}` : ''}`;
}

async function loadProfile() {
  // REST SELECT: RLS scopes this profile row to the authenticated student.
  const { data, error } = await supabase.from('students')
    .select('student_id,full_name,university_id,email')
    .eq('student_id', currentUser.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Your student profile was not found. Contact the university administrator.');
  nameInput.value = data.full_name || '';
  universityIdInput.value = data.university_id || '';
  emailInput.value = data.email || currentUser.email || '';
  form.hidden = false;
  status.textContent = '';
  status.className = 'form-message';
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const fullName = nameInput.value.trim();
  const universityId = universityIdInput.value.trim();
  if (fullName.length < 2 || fullName.length > 100) {
    showMessage('Enter a name between 2 and 100 characters.', 'error');
    return;
  }
  if (universityId.length < 2 || universityId.length > 50) {
    showMessage('Enter a university ID between 2 and 50 characters.', 'error');
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Saving…';
  showMessage('');
  try {
    // REST UPDATE: only the two profile fields granted by the database are changed.
    const { data, error } = await supabase.from('students')
      .update({ full_name: fullName, university_id: universityId })
      .eq('student_id', currentUser.id)
      .select('student_id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('No profile row was updated. Check your account permissions and try again.');
    showMessage('Your profile was updated.', 'success');
  } catch (error) {
    console.error('Unable to update the student profile:', error);
    showMessage(`Unable to update your profile: ${getErrorMessage(error)}`, 'error');
  } finally {
    button.disabled = false;
    button.innerHTML = 'Save profile <span aria-hidden="true">→</span>';
  }
});

async function initializeProfile() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  currentUser = session?.user;
  if (!currentUser) {
    window.location.replace('login.html?redirect=profile.html');
    return;
  }
  await loadProfile();
}

try {
  await initializeProfile();
} catch (error) {
  console.error('Unable to load the student profile:', error);
  status.textContent = `Unable to load your profile: ${getErrorMessage(error)}`;
  status.className = 'form-message error';
}
