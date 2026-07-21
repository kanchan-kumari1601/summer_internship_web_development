// Redirect straight to the dashboard if already signed in
if (getToken()) {
  window.location.href = '/dashboard.html';
}

const loginView = document.getElementById('login-view');
const registerView = document.getElementById('register-view');

document.getElementById('show-register').addEventListener('click', () => {
  loginView.style.display = 'none';
  registerView.style.display = 'block';
});

document.getElementById('show-login').addEventListener('click', () => {
  registerView.style.display = 'none';
  loginView.style.display = 'block';
});

function showError(elId, message) {
  const el = document.getElementById(elId);
  el.textContent = message;
  el.classList.add('visible');
}

function clearError(elId) {
  const el = document.getElementById(elId);
  el.classList.remove('visible');
}

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearError('login-error');
  const submitBtn = document.getElementById('login-submit');
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Signing in…';
  try {
    const { user, token } = await api.login(email, password);
    setSession(token, user);
    window.location.href = '/dashboard.html';
  } catch (err) {
    showError('login-error', err.message);
    submitBtn.disabled = false;
    submitBtn.textContent = 'Sign in';
  }
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  clearError('register-error');
  const submitBtn = document.getElementById('register-submit');
  const name = document.getElementById('register-name').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Creating account…';
  try {
    const { user, token } = await api.register(name, email, password);
    setSession(token, user);
    window.location.href = '/dashboard.html';
  } catch (err) {
    showError('register-error', err.message);
    submitBtn.disabled = false;
    submitBtn.textContent = 'Create account';
  }
});
