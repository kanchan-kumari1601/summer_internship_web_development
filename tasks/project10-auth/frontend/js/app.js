const statusEl = document.getElementById('status');

function showStatus(message, type = '') {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === tabName));
  if (tabName === 'dashboard') loadDashboard();
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = new FormData(e.target);
  try {
    const data = await AuthAPI.register(form.get('name'), form.get('email'), form.get('password'));
    TokenStore.set(data.accessToken, data.refreshToken);
    showStatus('Account created! You are now logged in.', 'success');
    switchTab('dashboard');
    e.target.reset();
  } catch (err) {
    showStatus(err.details ? err.details.map((d) => d.message).join(', ') : err.message, 'error');
  }
});

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = new FormData(e.target);
  try {
    const data = await AuthAPI.login(form.get('email'), form.get('password'));
    TokenStore.set(data.accessToken, data.refreshToken);
    showStatus('Logged in successfully.', 'success');
    switchTab('dashboard');
    e.target.reset();
  } catch (err) {
    showStatus(err.message, 'error');
  }
});

document.getElementById('logout-btn').addEventListener('click', async () => {
  await AuthAPI.logout();
  showStatus('Logged out.', 'success');
  loadDashboard();
});

async function loadDashboard() {
  const content = document.getElementById('dashboard-content');
  const logoutBtn = document.getElementById('logout-btn');

  if (!TokenStore.getAccess()) {
    content.innerHTML = '<p>Not logged in.</p>';
    logoutBtn.style.display = 'none';
    return;
  }

  try {
    const { user } = await AuthAPI.me();
    content.innerHTML = `
      <p><strong>Name:</strong> ${user.name}</p>
      <p><strong>Email:</strong> ${user.email}</p>
      <p><strong>Role:</strong> ${user.role}</p>
      <p><strong>Joined:</strong> ${new Date(user.created_at).toLocaleDateString()}</p>
    `;
    logoutBtn.style.display = 'block';
  } catch (err) {
    content.innerHTML = '<p>Session expired. Please log in again.</p>';
    logoutBtn.style.display = 'none';
  }
}

// On load, if tokens exist, jump straight to dashboard.
if (TokenStore.getAccess()) switchTab('dashboard');
