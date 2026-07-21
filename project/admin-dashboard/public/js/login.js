document.addEventListener('DOMContentLoaded', () => {
  // Already logged in? go straight to dashboard.
  if (API.getToken()) {
    location.href = '/dashboard.html';
    return;
  }

  const form = document.getElementById('loginForm');
  const errorMsg = document.getElementById('errorMsg');
  const btn = document.getElementById('loginBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorMsg.textContent = '';
    btn.disabled = true;
    btn.textContent = 'Signing in…';

    const username = form.username.value.trim();
    const password = form.password.value;

    try {
      const data = await API.post('/api/auth/login', { username, password });
      API.setSession(data.token, data.user);
      location.href = '/dashboard.html';
    } catch (err) {
      errorMsg.textContent = err.message || 'Login failed';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });
});
