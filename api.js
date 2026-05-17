const API = '/api';

async function request(url, options = {}) {
  const res = await fetch(`${API}${url}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Something went wrong.');
  }
  return data;
}

const api = {
  getMe: () => request('/auth/me'),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request('/auth/logout', { method: 'POST' }),

  getProducts: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/products${q ? `?${q}` : ''}`);
  },
  getCategories: () => request('/products/categories'),

  getCart: () => request('/cart'),
  addToCart: (productId, quantity = 1) =>
    request('/cart', { method: 'POST', body: JSON.stringify({ productId, quantity }) }),
  updateCartItem: (id, quantity) =>
    request(`/cart/${id}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }),
  removeCartItem: (id) => request(`/cart/${id}`, { method: 'DELETE' }),

  getCheckoutConfig: () => request('/checkout/config'),
  createCheckoutSession: () => request('/checkout/create-session', { method: 'POST' }),
  demoOrder: () => request('/checkout/demo-order', { method: 'POST' }),
  demoCompleteOrder: (orderId) =>
    request('/checkout/demo-complete', { method: 'POST', body: JSON.stringify({ orderId }) }),
  getOrders: () => request('/checkout/orders'),
};

function formatPrice(amount) {
  return `$${Number(amount).toFixed(2)}`;
}

function showAlert(container, message, type = 'error') {
  if (!container) return;
  container.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
}

async function initAuthNav() {
  const userEl = document.getElementById('user-nav');
  const cartBadge = document.getElementById('cart-count');
  if (!userEl) return;

  try {
    const { user } = await api.getMe();
    if (user) {
      userEl.innerHTML = `
        <span class="nav-user">Hi, ${user.name}</span>
        <a href="#" id="logout-btn">Logout</a>
      `;
      document.getElementById('logout-btn')?.addEventListener('click', async (e) => {
        e.preventDefault();
        await api.logout();
        window.location.href = '/index.html';
      });

      if (cartBadge) {
        const { items } = await api.getCart();
        const count = items.reduce((s, i) => s + i.quantity, 0);
        cartBadge.textContent = count;
        cartBadge.classList.toggle('hidden', count === 0);
      }
    } else {
      userEl.innerHTML = `
        <a href="/login.html">Login</a>
        <a href="/register.html">Register</a>
      `;
      if (cartBadge) cartBadge.classList.add('hidden');
    }
  } catch {
    userEl.innerHTML = `<a href="/login.html">Login</a>`;
  }
}

document.addEventListener('DOMContentLoaded', initAuthNav);
