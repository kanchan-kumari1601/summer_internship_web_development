const statusEl = document.getElementById('status');
let currentUser = null;

function showStatus(message, type = '') {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
}

function money(n) {
  return `$${Number(n).toFixed(2)}`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

// ---------- Tab navigation ----------
function switchTab(tabName) {
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === tabName));

  if (tabName === 'cart') loadCart();
  if (tabName === 'orders') loadOrders();
  if (tabName === 'admin') loadAdminProducts();
}

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.admin-panel').forEach((p) =>
      p.classList.toggle('active', p.id === btn.dataset.adminTab)
    );
    if (btn.dataset.adminTab === 'admin-orders') loadAdminOrders();
  });
});

document.querySelectorAll('.account-tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.account-tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.account-panel').forEach((p) =>
      p.classList.toggle('active', p.id === btn.dataset.accountTab)
    );
  });
});

// ---------- Auth ----------
async function refreshAccountView() {
  const loggedOut = document.getElementById('logged-out-view');
  const loggedIn = document.getElementById('logged-in-view');
  const adminBtn = document.getElementById('admin-nav-btn');

  if (!TokenStore.getAccess()) {
    currentUser = null;
    loggedOut.style.display = 'block';
    loggedIn.style.display = 'none';
    adminBtn.style.display = 'none';
    return;
  }

  try {
    const { user } = await AuthAPI.me();
    currentUser = user;
    loggedOut.style.display = 'none';
    loggedIn.style.display = 'block';
    document.getElementById('account-name').textContent = user.name;
    document.getElementById('account-email').textContent = user.email;
    document.getElementById('account-role').textContent = user.role;
    adminBtn.style.display = user.role === 'admin' ? 'inline-block' : 'none';
  } catch {
    TokenStore.clear();
    currentUser = null;
    loggedOut.style.display = 'block';
    loggedIn.style.display = 'none';
    adminBtn.style.display = 'none';
  }
}

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = new FormData(e.target);
  try {
    const data = await AuthAPI.register(form.get('name'), form.get('email'), form.get('password'));
    TokenStore.set(data.accessToken, data.refreshToken);
    showStatus('Account created! You are now logged in.', 'success');
    e.target.reset();
    await refreshAccountView();
    switchTab('products');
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
    e.target.reset();
    await refreshAccountView();
    switchTab('products');
  } catch (err) {
    showStatus(err.message, 'error');
  }
});

document.getElementById('logout-btn').addEventListener('click', async () => {
  await AuthAPI.logout();
  showStatus('Logged out.', 'success');
  await refreshAccountView();
  updateCartCount(0);
  switchTab('products');
});

function requireLogin() {
  if (!currentUser) {
    showStatus('Please log in first.', 'error');
    switchTab('account');
    return false;
  }
  return true;
}

// ---------- Products ----------
async function loadProducts() {
  const grid = document.getElementById('product-grid');
  try {
    const search = document.getElementById('search-input').value.trim();
    const category = document.getElementById('category-filter').value;
    const { products } = await ProductAPI.list({ search, category });

    // populate category filter once
    const select = document.getElementById('category-filter');
    if (select.dataset.populated !== 'true') {
      const cats = [...new Set(products.map((p) => p.category))];
      cats.forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c;
        opt.textContent = c;
        select.appendChild(opt);
      });
      select.dataset.populated = 'true';
    }

    if (products.length === 0) {
      grid.innerHTML = '<p class="empty-note">No products found.</p>';
      return;
    }

    grid.innerHTML = products
      .map(
        (p) => `
      <div class="product-card">
        <img src="${escapeHtml(p.image_url) || 'https://placehold.co/400x300?text=No+Image'}" alt="${escapeHtml(p.name)}" />
        <div class="body">
          <h4>${escapeHtml(p.name)}</h4>
          <div class="desc">${escapeHtml(p.description)}</div>
          <div class="price-row">
            <span class="price">${money(p.price)}</span>
            <span class="stock">${p.stock > 0 ? p.stock + ' in stock' : 'Out of stock'}</span>
          </div>
          <button data-add-to-cart="${p.id}" ${p.stock === 0 ? 'disabled' : ''}>
            ${p.stock === 0 ? 'Unavailable' : 'Add to cart'}
          </button>
        </div>
      </div>`
      )
      .join('');

    grid.querySelectorAll('[data-add-to-cart]').forEach((btn) => {
      btn.addEventListener('click', () => addToCart(Number(btn.dataset.addToCart)));
    });
  } catch (err) {
    showStatus(err.message, 'error');
  }
}

async function addToCart(productId) {
  if (!requireLogin()) return;
  try {
    await CartAPI.addItem(productId, 1);
    showStatus('Added to cart.', 'success');
    await refreshCartCount();
  } catch (err) {
    showStatus(err.message, 'error');
  }
}

document.getElementById('search-input').addEventListener('input', debounce(loadProducts, 300));
document.getElementById('category-filter').addEventListener('change', loadProducts);

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

// ---------- Cart ----------
function updateCartCount(n) {
  document.getElementById('cart-count').textContent = n;
}

async function refreshCartCount() {
  if (!currentUser) return updateCartCount(0);
  try {
    const { items } = await CartAPI.get();
    updateCartCount(items.reduce((s, i) => s + i.quantity, 0));
  } catch {
    updateCartCount(0);
  }
}

async function loadCart() {
  const list = document.getElementById('cart-list');
  if (!requireLogin()) return;

  try {
    const { items, total } = await CartAPI.get();
    updateCartCount(items.reduce((s, i) => s + i.quantity, 0));
    document.getElementById('cart-total').textContent = money(total);

    if (items.length === 0) {
      list.innerHTML = '<p class="empty-note">Your cart is empty.</p>';
      return;
    }

    list.innerHTML = items
      .map(
        (i) => `
      <div class="list-item cart-item">
        <div>
          <strong>${escapeHtml(i.name)}</strong><br />
          <span class="empty-note">${money(i.price)} each</span>
        </div>
        <div class="qty-controls">
          <button data-qty-minus="${i.product_id}">−</button>
          <span>${i.quantity}</span>
          <button data-qty-plus="${i.product_id}" ${i.quantity >= i.stock ? 'disabled' : ''}>+</button>
          <button class="danger" data-remove="${i.product_id}">Remove</button>
        </div>
      </div>`
      )
      .join('');

    list.querySelectorAll('[data-qty-minus]').forEach((btn) =>
      btn.addEventListener('click', () => changeQty(Number(btn.dataset.qtyMinus), -1))
    );
    list.querySelectorAll('[data-qty-plus]').forEach((btn) =>
      btn.addEventListener('click', () => changeQty(Number(btn.dataset.qtyPlus), 1))
    );
    list.querySelectorAll('[data-remove]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        await CartAPI.removeItem(Number(btn.dataset.remove));
        loadCart();
      })
    );
  } catch (err) {
    showStatus(err.message, 'error');
  }
}

async function changeQty(productId, delta) {
  try {
    const { items } = await CartAPI.get();
    const item = items.find((i) => i.product_id === productId);
    if (!item) return;
    await CartAPI.updateItem(productId, item.quantity + delta);
    loadCart();
  } catch (err) {
    showStatus(err.message, 'error');
  }
}

document.getElementById('checkout-btn').addEventListener('click', async () => {
  if (!requireLogin()) return;
  try {
    await OrderAPI.checkout();
    showStatus('Order placed! Check your Orders tab.', 'success');
    await refreshCartCount();
    switchTab('orders');
  } catch (err) {
    showStatus(err.message, 'error');
  }
});

// ---------- Orders ----------
function orderCardHtml(order, { withCustomer = false, withAdminControls = false } = {}) {
  const itemsHtml = order.items
    .map((i) => `<li>${i.quantity} × ${escapeHtml(i.name)} (${money(i.price)})</li>`)
    .join('');
  const customerHtml = withCustomer
    ? `<div class="empty-note">${escapeHtml(order.customer_name)} — ${escapeHtml(order.customer_email)}</div>`
    : '';
  const controlsHtml = withAdminControls
    ? `<select data-order-status="${order.id}">
        ${['pending', 'confirmed', 'completed', 'cancelled']
          .map((s) => `<option value="${s}" ${s === order.status ? 'selected' : ''}>${s}</option>`)
          .join('')}
      </select>`
    : '';

  return `
    <div class="list-item order-card">
      <div class="price-row">
        <strong>Order #${order.id}</strong>
        <span class="order-status ${order.status}">${order.status}</span>
      </div>
      ${customerHtml}
      <ul class="items">${itemsHtml}</ul>
      <div class="price-row">
        <span>Total: <strong>${money(order.total)}</strong></span>
        <span class="empty-note">${new Date(order.created_at).toLocaleString()}</span>
      </div>
      ${controlsHtml}
    </div>`;
}

async function loadOrders() {
  const list = document.getElementById('orders-list');
  if (!requireLogin()) return;
  try {
    const { orders } = await OrderAPI.mine();
    list.innerHTML = orders.length
      ? orders.map((o) => orderCardHtml(o)).join('')
      : '<p class="empty-note">No orders yet.</p>';
  } catch (err) {
    showStatus(err.message, 'error');
  }
}

// ---------- Admin: products ----------
const productForm = document.getElementById('product-form');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = new FormData(productForm);
  const id = form.get('id');
  const payload = {
    name: form.get('name'),
    description: form.get('description'),
    price: parseFloat(form.get('price')),
    stock: parseInt(form.get('stock'), 10),
    category: form.get('category') || 'general',
    imageUrl: form.get('imageUrl'),
  };

  try {
    if (id) {
      await ProductAPI.update(id, payload);
      showStatus('Product updated.', 'success');
    } else {
      await ProductAPI.create(payload);
      showStatus('Product created.', 'success');
    }
    resetProductForm();
    loadAdminProducts();
  } catch (err) {
    showStatus(err.details ? err.details.map((d) => d.message).join(', ') : err.message, 'error');
  }
});

cancelEditBtn.addEventListener('click', resetProductForm);

function resetProductForm() {
  productForm.reset();
  productForm.elements.id.value = '';
  cancelEditBtn.style.display = 'none';
}

async function loadAdminProducts() {
  if (!currentUser || currentUser.role !== 'admin') return;
  const list = document.getElementById('admin-product-list');
  try {
    const { products } = await ProductAPI.listAdmin();
    list.innerHTML = products
      .map(
        (p) => `
      <div class="list-item">
        <div class="price-row">
          <strong>${escapeHtml(p.name)}</strong>
          <span>${money(p.price)} · stock: ${p.stock} · ${p.is_active ? 'active' : 'delisted'}</span>
        </div>
        <div class="form-actions" style="margin-top:8px;">
          <button class="secondary" data-edit-product="${p.id}">Edit</button>
          <button class="secondary" data-toggle-product="${p.id}" data-active="${p.is_active}">
            ${p.is_active ? 'Delist' : 'Relist'}
          </button>
          <button class="danger" data-delete-product="${p.id}">Delete</button>
        </div>
      </div>`
      )
      .join('');

    list.querySelectorAll('[data-edit-product]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const p = products.find((x) => x.id === Number(btn.dataset.editProduct));
        productForm.elements.id.value = p.id;
        productForm.elements.name.value = p.name;
        productForm.elements.description.value = p.description;
        productForm.elements.price.value = p.price;
        productForm.elements.stock.value = p.stock;
        productForm.elements.category.value = p.category;
        productForm.elements.imageUrl.value = p.image_url;
        cancelEditBtn.style.display = 'inline-block';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      })
    );

    list.querySelectorAll('[data-toggle-product]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const isActive = btn.dataset.active === '1';
        await ProductAPI.update(btn.dataset.toggleProduct, { isActive: !isActive });
        loadAdminProducts();
      })
    );

    list.querySelectorAll('[data-delete-product]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this product permanently?')) return;
        await ProductAPI.remove(btn.dataset.deleteProduct);
        loadAdminProducts();
      })
    );
  } catch (err) {
    showStatus(err.message, 'error');
  }
}

// ---------- Admin: orders ----------
async function loadAdminOrders() {
  if (!currentUser || currentUser.role !== 'admin') return;
  const list = document.getElementById('admin-orders-list');
  try {
    const { orders } = await OrderAPI.listAdmin();
    list.innerHTML = orders.length
      ? orders.map((o) => orderCardHtml(o, { withCustomer: true, withAdminControls: true })).join('')
      : '<p class="empty-note">No orders yet.</p>';

    list.querySelectorAll('[data-order-status]').forEach((select) =>
      select.addEventListener('change', async () => {
        try {
          await OrderAPI.updateStatus(select.dataset.orderStatus, select.value);
          showStatus('Order status updated.', 'success');
          loadAdminOrders();
        } catch (err) {
          showStatus(err.message, 'error');
        }
      })
    );
  } catch (err) {
    showStatus(err.message, 'error');
  }
}

// ---------- Init ----------
(async function init() {
  await refreshAccountView();
  await refreshCartCount();
  await loadProducts();
})();
