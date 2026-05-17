async function loadCart() {
  const itemsEl = document.getElementById('cart-items');
  const summaryEl = document.getElementById('cart-summary');
  const alertBox = document.getElementById('alert-box');

  try {
    const { user } = await api.getMe();
    if (!user) {
      window.location.href = '/login.html?redirect=/cart.html';
      return;
    }

    const { items, total } = await api.getCart();

    if (items.length === 0) {
      summaryEl.classList.add('hidden');
      itemsEl.innerHTML = `
        <div class="empty-state">
          <h2>Your cart is empty</h2>
          <p><a href="/index.html">Continue shopping</a></p>
        </div>`;
      return;
    }

    summaryEl.classList.remove('hidden');
    document.getElementById('subtotal').textContent = formatPrice(total);
    document.getElementById('total').textContent = formatPrice(total);

    itemsEl.innerHTML = items
      .map(
        (item) => `
      <div class="cart-item" data-id="${item.id}">
        <img src="${item.image_url}" alt="${item.name}">
        <div class="cart-item-info">
          <h3>${item.name}</h3>
          <p class="price">${formatPrice(item.price)} each</p>
          <div class="qty-controls">
            <button class="qty-minus" aria-label="Decrease">−</button>
            <span class="qty-value">${item.quantity}</span>
            <button class="qty-plus" aria-label="Increase">+</button>
            <button class="btn btn-outline btn-sm remove-item" style="margin-left: auto;">Remove</button>
          </div>
        </div>
        <p class="price">${formatPrice(item.price * item.quantity)}</p>
      </div>`
      )
      .join('');

    itemsEl.querySelectorAll('.cart-item').forEach((row) => {
      const id = row.dataset.id;
      const qtyEl = row.querySelector('.qty-value');

      row.querySelector('.qty-minus').addEventListener('click', async () => {
        const qty = Number(qtyEl.textContent) - 1;
        await updateQty(id, qty, alertBox);
      });
      row.querySelector('.qty-plus').addEventListener('click', async () => {
        const qty = Number(qtyEl.textContent) + 1;
        await updateQty(id, qty, alertBox);
      });
      row.querySelector('.remove-item').addEventListener('click', async () => {
        await api.removeCartItem(id);
        loadCart();
        initAuthNav();
      });
    });
  } catch (err) {
    itemsEl.innerHTML = `<p class="loading">${err.message}</p>`;
  }
}

async function updateQty(id, qty, alertBox) {
  try {
    await api.updateCartItem(id, qty);
    loadCart();
    initAuthNav();
  } catch (err) {
    showAlert(alertBox, err.message, 'error');
  }
}

document.getElementById('checkout-btn').addEventListener('click', async () => {
  const alertBox = document.getElementById('alert-box');
  const btn = document.getElementById('checkout-btn');
  btn.disabled = true;
  btn.textContent = 'Redirecting...';

  try {
    const { publishableKey } = await api.getCheckoutConfig();
    if (!publishableKey) {
      showAlert(
        alertBox,
        'Stripe not configured. Use Demo Checkout or add keys to .env',
        'error'
      );
      return;
    }

    const { url } = await api.createCheckoutSession();
    window.location.href = url;
  } catch (err) {
    showAlert(alertBox, err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Proceed to Checkout';
  }
});

document.getElementById('demo-checkout-btn').addEventListener('click', async () => {
  const alertBox = document.getElementById('alert-box');
  const btn = document.getElementById('demo-checkout-btn');
  btn.disabled = true;
  btn.textContent = 'Processing...';

  try {
    const { orderId } = await api.demoOrder();
    window.location.href = `/checkout-success.html?order=${orderId}`;
  } catch (err) {
    showAlert(alertBox, err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Demo Checkout (no Stripe)';
  }
});

loadCart();
