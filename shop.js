let searchTimeout;

async function loadCategories() {
  const { categories } = await api.getCategories();
  const select = document.getElementById('category-filter');
  categories.forEach((cat) => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  });
}

async function loadProducts() {
  const container = document.getElementById('products-container');
  const search = document.getElementById('search-input').value.trim();
  const category = document.getElementById('category-filter').value;

  try {
    const params = {};
    if (search) params.search = search;
    if (category !== 'all') params.category = category;

    const { products } = await api.getProducts(params);

    if (products.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h2>No products found</h2>
          <p>Try a different search or category.</p>
        </div>`;
      return;
    }

    container.innerHTML = products
      .map(
        (p) => `
      <article class="product-card">
        <img src="${p.image_url}" alt="${p.name}" loading="lazy">
        <div class="product-card-body">
          <p class="product-category">${p.category}</p>
          <h3>${p.name}</h3>
          <p class="product-desc">${p.description}</p>
          <div class="product-footer">
            <span class="price">${formatPrice(p.price)}</span>
            <button class="btn btn-primary btn-sm add-to-cart" data-id="${p.id}">Add to Cart</button>
          </div>
        </div>
      </article>`
      )
      .join('');

    container.querySelectorAll('.add-to-cart').forEach((btn) => {
      btn.addEventListener('click', () => handleAddToCart(btn));
    });
  } catch (err) {
    container.innerHTML = `<p class="loading">${err.message}</p>`;
  }
}

async function handleAddToCart(btn) {
  const alertBox = document.getElementById('alert-box');
  try {
    const { user } = await api.getMe();
    if (!user) {
      window.location.href = '/login.html?redirect=/index.html';
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Adding...';
    await api.addToCart(Number(btn.dataset.id));
    showAlert(alertBox, 'Added to cart!', 'success');
    initAuthNav();
  } catch (err) {
    showAlert(alertBox, err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Add to Cart';
  }
}

document.getElementById('search-input').addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(loadProducts, 300);
});

document.getElementById('category-filter').addEventListener('change', loadProducts);

loadCategories().then(loadProducts);
