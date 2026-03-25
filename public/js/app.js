/* =============================================
   Karnavati University — Client-Side Application Logic
   ============================================= */

const API_BASE = '/api';

// ---- State ----
let token = localStorage.getItem('token') || null;
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');
let items = [];

// ---- DOM Elements ----
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const authSection = $('#authSection');
const dashboardSection = $('#dashboardSection');
const navUser = $('#navUser');
const userGreeting = $('#userGreeting');
const logoutBtn = $('#logoutBtn');

const loginTab = $('#loginTab');
const registerTab = $('#registerTab');
const tabIndicator = $('#tabIndicator');
const loginForm = $('#loginForm');
const registerForm = $('#registerForm');
const authMessage = $('#authMessage');

const addItemForm = $('#addItemForm');
const itemTitle = $('#itemTitle');
const itemDescription = $('#itemDescription');
const itemsList = $('#itemsList');
const emptyState = $('#emptyState');
const searchInput = $('#searchInput');
const totalItemsEl = $('#totalItems');
const todayItemsEl = $('#todayItems');

const editModal = $('#editModal');
const editItemForm = $('#editItemForm');
const editItemId = $('#editItemId');
const editTitle = $('#editTitle');
const editDescription = $('#editDescription');
const modalClose = $('#modalClose');
const modalCancelBtn = $('#modalCancelBtn');

const toastContainer = $('#toastContainer');

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
  if (token && currentUser) {
    showDashboard();
  } else {
    showAuth();
  }
  setupEventListeners();
});

function setupEventListeners() {
  // Auth tabs
  loginTab.addEventListener('click', () => switchTab('login'));
  registerTab.addEventListener('click', () => switchTab('register'));

  // Auth forms
  loginForm.addEventListener('submit', handleLogin);
  registerForm.addEventListener('submit', handleRegister);

  // Logout
  logoutBtn.addEventListener('click', handleLogout);

  // CRUD
  addItemForm.addEventListener('submit', handleAddItem);
  searchInput.addEventListener('input', handleSearch);

  // Edit modal
  editItemForm.addEventListener('submit', handleEditItem);
  modalClose.addEventListener('click', closeModal);
  modalCancelBtn.addEventListener('click', closeModal);
  editModal.addEventListener('click', (e) => {
    if (e.target === editModal) closeModal();
  });

  // Escape key to close modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !editModal.classList.contains('hidden')) {
      closeModal();
    }
  });
}

// ---- Tab Switching ----
function switchTab(tab) {
  if (tab === 'login') {
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    tabIndicator.classList.remove('right');
  } else {
    registerTab.classList.add('active');
    loginTab.classList.remove('active');
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    tabIndicator.classList.add('right');
  }
  hideAuthMessage();
}

// ---- View Switching ----
function showAuth() {
  authSection.classList.remove('hidden');
  dashboardSection.classList.add('hidden');
  navUser.style.display = 'none';
}

function showDashboard() {
  authSection.classList.add('hidden');
  dashboardSection.classList.remove('hidden');
  navUser.style.display = 'flex';
  userGreeting.textContent = `Hello, ${currentUser.name}`;
  fetchItems();
}

// ---- Auth Message ----
function showAuthMessage(msg, type = 'error') {
  authMessage.textContent = msg;
  authMessage.className = `auth-message ${type}`;
}

function hideAuthMessage() {
  authMessage.className = 'auth-message';
  authMessage.style.display = 'none';
}

// ---- Toast ----
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-exit');
    toast.addEventListener('animationend', () => toast.remove());
  }, 3000);
}

// ---- Button Loading ----
function setLoading(btn, loading) {
  const text = btn.querySelector('.btn-text');
  const loader = btn.querySelector('.btn-loader');
  if (loading) {
    text.style.display = 'none';
    loader.style.display = 'inline-block';
    btn.disabled = true;
  } else {
    text.style.display = 'inline';
    loader.style.display = 'none';
    btn.disabled = false;
  }
}

// ---- API Helper ----
async function apiRequest(endpoint, method = 'GET', body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(`${API_BASE}${endpoint}`, options);
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong');
  }

  return data;
}

// ---- Auth Handlers ----
async function handleLogin(e) {
  e.preventDefault();
  const btn = $('#loginSubmitBtn');
  setLoading(btn, true);
  hideAuthMessage();

  try {
    const data = await apiRequest('/auth/login', 'POST', {
      email: $('#loginEmail').value.trim(),
      password: $('#loginPassword').value
    });

    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));

    showToast('Welcome back! 🎉', 'success');
    loginForm.reset();
    showDashboard();
  } catch (err) {
    showAuthMessage(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const btn = $('#registerSubmitBtn');
  setLoading(btn, true);
  hideAuthMessage();

  try {
    const data = await apiRequest('/auth/register', 'POST', {
      name: $('#registerName').value.trim(),
      email: $('#registerEmail').value.trim(),
      password: $('#registerPassword').value
    });

    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));

    showToast('Account created! Welcome! 🚀', 'success');
    registerForm.reset();
    showDashboard();
  } catch (err) {
    showAuthMessage(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

function handleLogout() {
  token = null;
  currentUser = null;
  items = [];
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  showToast('Logged out successfully', 'info');
  showAuth();
  switchTab('login');
}

// ---- CRUD Handlers ----
async function fetchItems() {
  try {
    items = await apiRequest('/items');
    renderItems(items);
    updateStats();
  } catch (err) {
    if (err.message.includes('token') || err.message.includes('denied') || err.message.includes('401')) {
      handleLogout();
    } else {
      showToast(err.message, 'error');
    }
  }
}

async function handleAddItem(e) {
  e.preventDefault();
  const btn = $('#addItemBtn');
  setLoading(btn, true);

  try {
    const data = await apiRequest('/items', 'POST', {
      title: itemTitle.value.trim(),
      description: itemDescription.value.trim()
    });

    items.unshift(data.item);
    renderItems(items);
    updateStats();
    addItemForm.reset();
    showToast('Item created! ✨', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

async function handleEditItem(e) {
  e.preventDefault();
  const btn = $('#editSubmitBtn');
  setLoading(btn, true);

  try {
    const id = editItemId.value;
    const data = await apiRequest(`/items/${id}`, 'PUT', {
      title: editTitle.value.trim(),
      description: editDescription.value.trim()
    });

    const idx = items.findIndex(i => i._id === id);
    if (idx !== -1) items[idx] = data.item;

    renderItems(items);
    closeModal();
    showToast('Item updated! ✅', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    setLoading(btn, false);
  }
}

async function handleDeleteItem(id) {
  if (!confirm('Are you sure you want to delete this item?')) return;

  try {
    await apiRequest(`/items/${id}`, 'DELETE');
    items = items.filter(i => i._id !== id);
    renderItems(items);
    updateStats();
    showToast('Item deleted', 'info');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ---- Render Items ----
function renderItems(list) {
  const searchTerm = searchInput.value.toLowerCase().trim();
  let filtered = list;

  if (searchTerm) {
    filtered = list.filter(item =>
      item.title.toLowerCase().includes(searchTerm) ||
      (item.description && item.description.toLowerCase().includes(searchTerm))
    );
  }

  if (filtered.length === 0) {
    itemsList.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">${searchTerm ? '🔍' : '📦'}</span>
        <p>${searchTerm ? 'No items match your search' : 'No items yet. Create your first one above!'}</p>
      </div>
    `;
    return;
  }

  itemsList.innerHTML = filtered.map(item => `
    <div class="item-card" data-id="${item._id}">
      <div class="item-info">
        <div class="item-title">${escapeHtml(item.title)}</div>
        ${item.description ? `<div class="item-desc">${escapeHtml(item.description)}</div>` : ''}
        <div class="item-date">${formatDate(item.createdAt)}</div>
      </div>
      <div class="item-actions">
        <button class="btn btn-ghost btn-sm" onclick="openEditModal('${item._id}')">✏️ Edit</button>
        <button class="btn btn-danger btn-sm" onclick="handleDeleteItem('${item._id}')">🗑️ Delete</button>
      </div>
    </div>
  `).join('');
}

function handleSearch() {
  renderItems(items);
}

// ---- Stats ----
function updateStats() {
  totalItemsEl.textContent = items.length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayCount = items.filter(item => new Date(item.createdAt) >= today).length;
  todayItemsEl.textContent = todayCount;
}

// ---- Modal ----
function openEditModal(id) {
  const item = items.find(i => i._id === id);
  if (!item) return;

  editItemId.value = item._id;
  editTitle.value = item.title;
  editDescription.value = item.description || '';
  editModal.classList.remove('hidden');
  editTitle.focus();
}

function closeModal() {
  editModal.classList.add('hidden');
  editItemForm.reset();
}

// ---- Utilities ----
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now - date;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  });
}

// Expose to global scope for inline onclick handlers
window.handleDeleteItem = handleDeleteItem;
window.openEditModal = openEditModal;
