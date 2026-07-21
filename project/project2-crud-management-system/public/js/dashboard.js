// Guard: bounce to login if there's no session
if (!getToken()) {
  window.location.href = '/index.html';
}

const user = getStoredUser();
let currentTasks = [];
let editingTaskId = null;

// --- Header -----------------------------------------------------------

function initHeader() {
  document.getElementById('user-name').textContent = user.name;
  document.getElementById('user-email').textContent = user.email;
  document.getElementById('user-avatar').textContent = user.name.charAt(0).toUpperCase();
}

document.getElementById('logout-btn').addEventListener('click', () => {
  clearSession();
  window.location.href = '/index.html';
});

// --- Toast --------------------------------------------------------------

let toastTimer;
function showToast(message, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.toggle('error', isError);
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

// --- Rendering ------------------------------------------------------------

const STATUS_LABEL = { pending: 'Pending', in_progress: 'In progress', completed: 'Completed' };

function formatDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function renderStats() {
  document.getElementById('stat-total').textContent = currentTasks.length;
  document.getElementById('stat-pending').textContent = currentTasks.filter(t => t.status === 'pending').length;
  document.getElementById('stat-progress').textContent = currentTasks.filter(t => t.status === 'in_progress').length;
  document.getElementById('stat-done').textContent = currentTasks.filter(t => t.status === 'completed').length;
}

function renderLedger() {
  const container = document.getElementById('ledger-body');

  if (currentTasks.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="glyph">&#128220;</div>
        <h3>No entries yet</h3>
        <p>Add your first task to start the ledger.</p>
        <button class="btn btn-primary" onclick="openTaskModal()">+ New entry</button>
      </div>`;
    return;
  }

  container.innerHTML = currentTasks.map(task => `
    <div class="ledger-row" data-id="${task.id}">
      <span class="entry-id">#${String(task.id).padStart(4, '0')}</span>
      <div class="entry-main">
        <div class="entry-title ${task.status === 'completed' ? 'done' : ''}">${escapeHtml(task.title)}</div>
        ${task.description ? `<div class="entry-desc">${escapeHtml(task.description)}</div>` : ''}
        ${task.due_date ? `<div class="entry-due">Due ${formatDate(task.due_date)}</div>` : ''}
      </div>
      <span class="stamp priority-${task.priority}">${task.priority}</span>
      <span class="status-pill ${task.status}">${STATUS_LABEL[task.status]}</span>
      <div class="row-actions">
        <button title="Edit" onclick="openTaskModal(${task.id})">&#9998;</button>
        <button title="Delete" class="delete-btn" onclick="deleteTask(${task.id})">&#10005;</button>
      </div>
    </div>
  `).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// --- Data loading ------------------------------------------------------------

async function loadTasks() {
  const search = document.getElementById('search-input').value.trim();
  const status = document.getElementById('status-filter').value;
  const priority = document.getElementById('priority-filter').value;

  try {
    const result = await api.listTasks({ search, status, priority });
    currentTasks = result.data;
    renderStats();
    renderLedger();
  } catch (err) {
    showToast(err.message, true);
  }
}

let searchDebounce;
document.getElementById('search-input').addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(loadTasks, 300);
});
document.getElementById('status-filter').addEventListener('change', loadTasks);
document.getElementById('priority-filter').addEventListener('change', loadTasks);

// --- Modal / form ------------------------------------------------------------

const modalBackdrop = document.getElementById('task-modal-backdrop');
const taskForm = document.getElementById('task-form');

function openTaskModal(taskId = null) {
  editingTaskId = taskId;
  document.getElementById('modal-error').classList.remove('visible');
  taskForm.reset();

  if (taskId) {
    const task = currentTasks.find(t => t.id === taskId);
    document.getElementById('modal-title').textContent = 'Edit entry';
    document.getElementById('task-id').value = task.id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-description').value = task.description || '';
    document.getElementById('task-status').value = task.status;
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-due').value = task.due_date ? task.due_date.slice(0, 10) : '';
  } else {
    document.getElementById('modal-title').textContent = 'New entry';
    document.getElementById('task-id').value = '';
  }
  modalBackdrop.classList.add('open');
  document.getElementById('task-title').focus();
}

function closeTaskModal() {
  modalBackdrop.classList.remove('open');
  editingTaskId = null;
}

document.getElementById('new-task-btn').addEventListener('click', () => openTaskModal());
document.getElementById('modal-cancel').addEventListener('click', closeTaskModal);
modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeTaskModal();
});

taskForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const saveBtn = document.getElementById('modal-save');
  const payload = {
    title: document.getElementById('task-title').value.trim(),
    description: document.getElementById('task-description').value.trim(),
    status: document.getElementById('task-status').value,
    priority: document.getElementById('task-priority').value,
    due_date: document.getElementById('task-due').value || null
  };

  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving…';
  try {
    if (editingTaskId) {
      await api.updateTask(editingTaskId, payload);
      showToast('Entry updated');
    } else {
      await api.createTask(payload);
      showToast('Entry added');
    }
    closeTaskModal();
    await loadTasks();
  } catch (err) {
    const errEl = document.getElementById('modal-error');
    errEl.textContent = err.message;
    errEl.classList.add('visible');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save entry';
  }
});

async function deleteTask(id) {
  if (!confirm('Delete this entry? This cannot be undone.')) return;
  try {
    await api.deleteTask(id);
    showToast('Entry deleted');
    await loadTasks();
  } catch (err) {
    showToast(err.message, true);
  }
}

// --- Init ------------------------------------------------------------

initHeader();
loadTasks();
