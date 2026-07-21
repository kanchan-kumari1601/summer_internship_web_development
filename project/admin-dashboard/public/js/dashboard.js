let charts = {};

function money(n) {
  return '$' + Number(n).toLocaleString();
}

function timeAgo(ts) {
  const diff = Math.floor((Date.now() - ts) / 60000);
  if (diff < 1) return 'just now';
  if (diff < 60) return `${diff}m ago`;
  const h = Math.floor(diff / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function switchView(viewName) {
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
  document.getElementById(`view-${viewName}`).classList.add('active');
  const nav = document.querySelector(`.nav-item[data-view="${viewName}"]`);
  if (nav) nav.classList.add('active');
  document.getElementById('viewTitle').textContent = nav ? nav.textContent : viewName;
  loadView(viewName);
}

async function loadView(viewName) {
  try {
    if (viewName === 'overview') await loadOverview();
    if (viewName === 'departments') await loadDepartments();
    if (viewName === 'team') await loadTeam();
    if (viewName === 'users') await loadUsers();
    if (viewName === 'activity') await loadActivity();
  } catch (err) {
    console.error(err);
  }
}

async function loadOverview() {
  const summary = await API.get('/api/dashboard/summary');
  document.getElementById('scopeLabel').textContent = `Scope: ${summary.scope}`;

  const cards = [
    { label: 'Total Revenue', value: money(summary.totalRevenue) },
    { label: 'Total Visits', value: summary.totalVisits.toLocaleString() },
    { label: 'Signups', value: summary.totalSignups.toLocaleString() },
  ];
  if (summary.activeUsers !== undefined) {
    cards.push({ label: 'Active Users', value: summary.activeUsers });
  }
  document.getElementById('summaryCards').innerHTML = cards.map(c => `
    <div class="card">
      <div class="label">${c.label}</div>
      <div class="value">${c.value}</div>
    </div>
  `).join('');

  const rev = await API.get('/api/dashboard/revenue');
  const ctx = document.getElementById('revenueChart');
  if (charts.revenue) charts.revenue.destroy();
  charts.revenue = new Chart(ctx, {
    type: 'line',
    data: {
      labels: rev.months,
      datasets: rev.series.map((s, i) => ({
        label: s.department,
        data: s.revenue,
        borderColor: ['#6c8cff', '#38d9c4', '#ffb454', '#ff6b6b'][i % 4],
        backgroundColor: 'transparent',
        tension: 0.35,
      })),
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: '#e7eaf3' } } },
      scales: {
        x: { ticks: { color: '#8a92aa' }, grid: { color: '#2a324a' } },
        y: { ticks: { color: '#8a92aa' }, grid: { color: '#2a324a' } },
      },
    },
  });
}

async function loadDepartments() {
  const { breakdown } = await API.get('/api/dashboard/department-breakdown');
  const ctx = document.getElementById('deptChart');
  if (charts.dept) charts.dept.destroy();
  charts.dept = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: breakdown.map(b => b.department),
      datasets: [{
        label: 'Revenue',
        data: breakdown.map(b => b.revenue),
        backgroundColor: '#6c8cff',
        borderRadius: 6,
      }],
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#8a92aa' }, grid: { display: false } },
        y: { ticks: { color: '#8a92aa' }, grid: { color: '#2a324a' } },
      },
    },
  });

  const tbody = document.querySelector('#deptTable tbody');
  tbody.innerHTML = breakdown.map(b => `
    <tr><td>${b.department}</td><td>${money(b.revenue)}</td><td>${b.visits.toLocaleString()}</td><td>${b.headcount}</td></tr>
  `).join('');
}

async function loadTeam() {
  const { team } = await API.get('/api/team');
  const tbody = document.querySelector('#teamTable tbody');
  tbody.innerHTML = team.map(u => `
    <tr><td>${u.name}</td><td>${u.username}</td><td><span class="role ${u.role}">${u.role}</span></td><td>${u.department}</td></tr>
  `).join('');
}

async function loadUsers() {
  const { users } = await API.get('/api/users');
  const me = API.getUser();
  const tbody = document.querySelector('#usersTable tbody');
  tbody.innerHTML = users.map(u => `
    <tr>
      <td>${u.name}</td><td>${u.username}</td>
      <td><span class="role ${u.role}">${u.role}</span></td>
      <td>${u.department}</td>
      <td>${u.id !== me.id ? `<button class="icon-btn" data-del="${u.id}">Delete</button>` : ''}</td>
    </tr>
  `).join('');

  tbody.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this user?')) return;
      try {
        await API.del(`/api/users/${btn.dataset.del}`);
        loadUsers();
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

async function loadActivity() {
  const { activity } = await API.get('/api/activity');
  document.getElementById('activityList').innerHTML = activity.map(a => `
    <li><span><span class="actor">${a.actor}</span> — ${a.action}</span><span class="time">${timeAgo(a.timestamp)}</span></li>
  `).join('');
}

function applyRoleVisibility(role) {
  const rules = {
    admin: ['overview', 'departments', 'team', 'users', 'activity'],
    manager: ['overview', 'departments', 'team'],
    user: ['overview'],
  };
  const allowed = rules[role] || ['overview'];
  document.querySelectorAll('.nav-item').forEach(item => {
    const view = item.dataset.view;
    if (!allowed.includes(view)) item.classList.add('hidden');
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!API.getToken()) {
    location.href = '/index.html';
    return;
  }

  let user;
  try {
    const me = await API.get('/api/auth/me');
    user = me.user;
    API.setSession(API.getToken(), user); // refresh cached copy
  } catch (err) {
    location.href = '/index.html';
    return;
  }

  document.getElementById('userName').textContent = user.name;
  document.getElementById('userRole').textContent = user.role;
  document.getElementById('userRole').className = `role ${user.role}`;
  applyRoleVisibility(user.role);

  document.querySelectorAll('.nav-item:not(.hidden)').forEach(item => {
    item.addEventListener('click', () => switchView(item.dataset.view));
  });

  document.getElementById('logoutBtn').addEventListener('click', () => {
    API.clearSession();
    location.href = '/index.html';
  });

  // User management modal
  const backdrop = document.getElementById('userModalBackdrop');
  document.getElementById('addUserBtn')?.addEventListener('click', () => backdrop.classList.add('active'));
  document.getElementById('cancelUserBtn')?.addEventListener('click', () => backdrop.classList.remove('active'));

  document.getElementById('userForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const errEl = document.getElementById('userFormError');
    errEl.textContent = '';
    const payload = {
      name: form.name.value.trim(),
      username: form.username.value.trim(),
      password: form.password.value,
      role: form.role.value,
      department: form.department.value,
    };
    try {
      await API.post('/api/users', payload);
      backdrop.classList.remove('active');
      form.reset();
      loadUsers();
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  switchView('overview');
});
