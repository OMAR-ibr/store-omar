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
  if (!res.ok) throw new Error(await res.text());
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

// Resolve a product's image URL, mapping remote/missing URLs to local images
const DEFAULT_PRODUCT_IMAGE = 'images/iphone-15-pro.png';
function resolveProductImage(p) {
  const img = p.image_url;
  if (img && !img.startsWith('http')) return img;
  const name = (p.name || '').toLowerCase();
  if (name.includes('iphone')) return 'images/iphone-15-pro.png';
  if (name.includes('samsung')) return 'images/samsung-s24-ultra.jpg';
  if (name.includes('macbook')) return 'images/macbook-pro.jpg';
  if (name.includes('dell')) return 'images/dell-xps.jpg';
  if (name.includes('sony') && name.includes('wh')) return 'images/sony-headphones.jpg';
  if (name.includes('airpods')) return 'images/airpods-pro.jpg';
  if (name.includes('sony') && name.includes('alpha')) return 'images/sony-camera.jpg';
  if (name.includes('playstation') || name.includes('ps5')) return 'images/ps5.jpg';
  return DEFAULT_PRODUCT_IMAGE;
}

// Product card
function productCardHtml(p) {
  const img = resolveProductImage(p);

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
  } catch(e) { toast('Failed to add to cart'); }
}

// Update cart badge
async function updateCartBadge(count) {
  if (count === undefined) {
    try {
      const cart = await apiFetch(`cart.php?session_id=${getSessionId()}`);
      count = cart.item_count;
    } catch { count = 0; }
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
      } catch {}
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

// Shared site chrome (navbar + footer) injected into placeholders on every page
function renderNavbar() {
  const mount = document.getElementById('site-header');
  if (!mount) return;
  const page = (location.pathname.split('/').pop() || 'index.html');
  const link = (href, label) => `<a href="${href}"${page === href ? ' class="active"' : ''}>${label}</a>`;
  mount.innerHTML = `
  <header class="navbar">
    <a href="index.html" class="navbar-brand">&#9889; OMAR<span>STORE</span></a>
    <nav class="navbar-nav">
      ${link('products.html', 'All Products')}
      ${link('orders.html', 'Orders')}
    </nav>
    <div class="navbar-search">
      <span class="search-icon">&#128269;</span>
      <input id="nav-search" type="text" placeholder="Search products...">
      <div id="search-dropdown" class="search-dropdown"></div>
    </div>
    <a href="cart.html" class="cart-btn">&#128722;<span id="cart-badge" class="cart-badge">0</span></a>
  </header>`;
}

function renderFooter() {
  const mount = document.getElementById('site-footer');
  if (!mount) return;
  const full = mount.dataset.variant === 'full';
  mount.innerHTML = `
  <footer>
    ${full ? `<div class="footer-grid">
      <div>
        <div class="footer-brand">&#9889; OMAR STORE</div>
        <div class="footer-desc">The premier destination for high-end electronics and the latest tech gadgets.</div>
      </div>
      <div class="footer-col">
        <h4>Shop</h4>
        <a href="products.html">All Products</a>
        <a href="products.html?featured=1">Featured</a>
        <a href="orders.html">My Orders</a>
      </div>
      <div class="footer-col">
        <h4>Support</h4>
        <a href="#">Shipping Info</a>
        <a href="#">Returns</a>
        <a href="#">Contact Us</a>
      </div>
    </div>` : ''}
    <div class="footer-bottom">&copy; 2025 Omar Store. All rights reserved.</div>
  </footer>`;
}

document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
  renderFooter();
  initSearch();
  updateCartBadge();
});
