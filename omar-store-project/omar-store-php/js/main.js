// Omar Store - Main JS

const API = 'api';

// Session ID
function getSessionId() {
  let id = localStorage.getItem('omar_session_id');
  if (!id) { id = crypto.randomUUID(); localStorage.setItem('omar_session_id', id); }
  return id;
}

// API helpers
async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}/${path}`, { headers: { 'Content-Type': 'application/json' }, ...options });
  if (!res.ok) {
    const body = await res.text();
    let message = body;
    try { message = JSON.parse(body).error || message; } catch { /* body was not JSON */ }
    const err = new Error(message || `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return null;
  return res.json();
}

// Toast
function toast(msg, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// Stars
function renderStars(rating) {
  if (!rating) return '';
  const full = Math.floor(rating);
  const half = rating - full >= 0.5 ? 1 : 0;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(5 - full - half);
}

// Format price
function formatPrice(p) { return '$' + Number(p).toFixed(2); }

// Badge HTML
function badgeHtml(badge) {
  if (!badge) return '';
  const cls = badge.toLowerCase() === 'sale' ? 'badge-sale' : badge.toLowerCase() === 'new' ? 'badge-new' : badge.toLowerCase().includes('stock') ? 'badge-lowstock' : 'badge-bestseller';
  return `<span class="product-badge ${cls}">${badge}</span>`;
}

// Product card
function productCardHtml(p) {
  // Map remote URLs to local images if available
  let img = p.image_url;
  if (!img || img.startsWith('http')) {
    const name = p.name.toLowerCase();
    if (name.includes('iphone')) img = 'images/iphone-15-pro.png';
    else if (name.includes('samsung')) img = 'images/samsung-s24-ultra.jpg';
    else if (name.includes('macbook')) img = 'images/macbook-pro.jpg';
    else if (name.includes('dell')) img = 'images/dell-xps.jpg';
    else if (name.includes('sony') && name.includes('wh')) img = 'images/sony-headphones.jpg';
    else if (name.includes('airpods')) img = 'images/airpods-pro.jpg';
    else if (name.includes('sony') && name.includes('alpha')) img = 'images/sony-camera.jpg';
    else if (name.includes('playstation') || name.includes('ps5')) img = 'images/ps5.jpg';
    else img = 'images/iphone-15-pro.png'; // Default
  }

  return `
  <div class="product-card" onclick="window.location='product.html?id=${p.id}'">
    <div class="product-card-img">
      <img src="${img}" alt="${p.name}" loading="lazy">
      ${badgeHtml(p.badge)}
    </div>
    <div class="product-card-body">
      ${p.brand ? `<div class="product-brand">${p.brand}</div>` : ''}
      <div class="product-name">${p.name}</div>
      ${p.rating ? `<div class="product-rating"><span class="stars">${renderStars(p.rating)}</span>${p.rating} (${p.review_count})</div>` : ''}
      <div class="product-price">
        <span class="price-current">${formatPrice(p.price)}</span>
        ${p.original_price ? `<span class="price-original">${formatPrice(p.original_price)}</span>` : ''}
      </div>
      <button class="add-to-cart-btn ${p.stock === 0 ? 'out-of-stock' : ''}"
        onclick="event.stopPropagation(); ${p.stock > 0 ? `addToCart(${p.id})` : ''}"
        ${p.stock === 0 ? 'disabled' : ''}>
        ${p.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
      </button>
    </div>
  </div>`;
}

// Add to cart
async function addToCart(productId, qty = 1) {
  try {
    const cart = await apiFetch('cart.php', {
      method: 'POST',
      body: JSON.stringify({ session_id: getSessionId(), product_id: productId, quantity: qty })
    });
    updateCartBadge(cart.item_count);
    toast('Added to cart!');
    return cart;
  } catch (e) {
    console.error('addToCart failed:', e);
    toast(e.message || 'Failed to add to cart', 'error');
    throw e;
  }
}

// Update cart badge
async function updateCartBadge(count) {
  if (count === undefined) {
    try {
      const cart = await apiFetch(`cart.php?session_id=${getSessionId()}`);
      count = cart.item_count;
    } catch (e) {
      console.error('Failed to load cart count:', e);
      count = 0;
    }
  }
  const badge = document.getElementById('cart-badge');
  if (badge) {
    badge.textContent = count;
    badge.classList.toggle('show', count > 0);
  }
}

// Navbar search
function initSearch() {
  const input = document.getElementById('nav-search');
  const dropdown = document.getElementById('search-dropdown');
  if (!input || !dropdown) return;

  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) { dropdown.classList.remove('show'); return; }
    timer = setTimeout(async () => {
      try {
        const products = await apiFetch(`products.php?search=${encodeURIComponent(q)}`);
        const top = products.slice(0, 5);
        dropdown.innerHTML = top.map(p => `
          <div class="search-item" onclick="window.location='product.html?id=${p.id}'">
            <img src="${p.image_url || 'https://placehold.co/40'}" alt="${p.name}">
            <div class="search-item-info">
              <div class="name">${p.name}</div>
              <div class="price">${formatPrice(p.price)}</div>
            </div>
          </div>`).join('') +
          (top.length ? `<div class="search-all" onclick="window.location='products.html?search=${encodeURIComponent(q)}'">&#128269; See all results for "${q}"</div>` : '<div class="search-all">No products found</div>');
        dropdown.classList.add('show');
      } catch (e) {
        console.error('Search failed:', e);
        dropdown.innerHTML = '<div class="search-all">Search is unavailable right now</div>';
        dropdown.classList.add('show');
      }
    }, 300);
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && input.value.trim()) {
      window.location = `products.html?search=${encodeURIComponent(input.value.trim())}`;
    }
  });

  document.addEventListener('click', e => {
    if (!input.contains(e.target) && !dropdown.contains(e.target)) dropdown.classList.remove('show');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initSearch();
  updateCartBadge();
});
