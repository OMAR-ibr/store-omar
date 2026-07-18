/**
 * Unit tests for js/main.js
 * @jest-environment jsdom
 */

const main = require('../js/main.js');

describe('formatPrice', () => {
  test('formats a float to two decimals with a dollar sign', () => {
    expect(main.formatPrice(9.5)).toBe('$9.50');
  });

  test('formats an integer', () => {
    expect(main.formatPrice(10)).toBe('$10.00');
  });

  test('formats zero', () => {
    expect(main.formatPrice(0)).toBe('$0.00');
  });

  test('accepts numeric strings', () => {
    expect(main.formatPrice('19.999')).toBe('$20.00');
  });

  test('rounds to two decimals', () => {
    expect(main.formatPrice(2.345)).toBe('$2.35');
  });
});

describe('renderStars', () => {
  test('returns empty string for falsy rating', () => {
    expect(main.renderStars(0)).toBe('');
    expect(main.renderStars(undefined)).toBe('');
    expect(main.renderStars(null)).toBe('');
  });

  test('renders whole rating with empty stars', () => {
    expect(main.renderStars(3)).toBe('★★★☆☆');
  });

  test('renders a half star when fraction >= 0.5', () => {
    expect(main.renderStars(4.5)).toBe('★★★★½');
  });

  test('does not render a half star when fraction < 0.5', () => {
    expect(main.renderStars(4.2)).toBe('★★★★☆');
  });

  test('renders a full five-star rating', () => {
    expect(main.renderStars(5)).toBe('★★★★★');
  });

  test('always renders five symbols total (excluding half)', () => {
    const result = main.renderStars(2.5);
    // 2 full + half + 2 empty
    expect(result).toBe('★★½☆☆');
  });
});

describe('badgeHtml', () => {
  test('returns empty string when no badge', () => {
    expect(main.badgeHtml('')).toBe('');
    expect(main.badgeHtml(null)).toBe('');
    expect(main.badgeHtml(undefined)).toBe('');
  });

  test('applies badge-sale class (case-insensitive)', () => {
    expect(main.badgeHtml('Sale')).toBe('<span class="product-badge badge-sale">Sale</span>');
  });

  test('applies badge-new class', () => {
    expect(main.badgeHtml('new')).toBe('<span class="product-badge badge-new">new</span>');
  });

  test('applies badge-lowstock class when text includes "stock"', () => {
    expect(main.badgeHtml('Low Stock')).toBe('<span class="product-badge badge-lowstock">Low Stock</span>');
  });

  test('falls back to badge-bestseller for anything else', () => {
    expect(main.badgeHtml('Bestseller')).toBe('<span class="product-badge badge-bestseller">Bestseller</span>');
  });
});

describe('productCardHtml', () => {
  const base = {
    id: 1,
    name: 'Test Product',
    price: 100,
    stock: 5,
    image_url: 'images/local.png',
  };

  test('uses provided local image url', () => {
    const html = main.productCardHtml({ ...base, image_url: 'images/local.png' });
    expect(html).toContain('src="images/local.png"');
  });

  test('maps iPhone products to local iphone image when url is remote', () => {
    const html = main.productCardHtml({ ...base, name: 'iPhone 15 Pro', image_url: 'http://x/y.png' });
    expect(html).toContain('images/iphone-15-pro.png');
  });

  test('maps Samsung products to samsung image when url missing', () => {
    const html = main.productCardHtml({ ...base, name: 'Samsung S24 Ultra', image_url: '' });
    expect(html).toContain('images/samsung-s24-ultra.jpg');
  });

  test('maps PlayStation/PS5 products to ps5 image', () => {
    const html = main.productCardHtml({ ...base, name: 'PlayStation 5', image_url: 'http://x' });
    expect(html).toContain('images/ps5.jpg');
  });

  test('falls back to default image for unknown remote products', () => {
    const html = main.productCardHtml({ ...base, name: 'Unknown Gadget', image_url: 'http://x' });
    expect(html).toContain('images/iphone-15-pro.png');
  });

  test('renders an enabled Add to Cart button when in stock', () => {
    const html = main.productCardHtml({ ...base, stock: 3 });
    expect(html).toContain('Add to Cart');
    expect(html).toContain('addToCart(1)');
    expect(html).not.toContain('disabled');
  });

  test('renders a disabled Out of Stock button when stock is zero', () => {
    const html = main.productCardHtml({ ...base, stock: 0 });
    expect(html).toContain('Out of Stock');
    expect(html).toContain('disabled');
  });

  test('renders original price when present', () => {
    const html = main.productCardHtml({ ...base, original_price: 150 });
    expect(html).toContain('$150.00');
    expect(html).toContain('price-original');
  });

  test('renders rating stars and review count when rating present', () => {
    const html = main.productCardHtml({ ...base, rating: 4.5, review_count: 20 });
    expect(html).toContain('product-rating');
    expect(html).toContain('(20)');
  });

  test('renders brand when present', () => {
    const html = main.productCardHtml({ ...base, brand: 'Acme' });
    expect(html).toContain('product-brand');
    expect(html).toContain('Acme');
  });
});

describe('getSessionId', () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(global, 'crypto', {
      value: { randomUUID: () => 'fixed-uuid-1234' },
      configurable: true,
    });
  });

  test('generates and stores a new session id when none exists', () => {
    const id = main.getSessionId();
    expect(id).toBe('fixed-uuid-1234');
    expect(localStorage.getItem('omar_session_id')).toBe('fixed-uuid-1234');
  });

  test('returns the existing session id without regenerating', () => {
    localStorage.setItem('omar_session_id', 'existing-id');
    const id = main.getSessionId();
    expect(id).toBe('existing-id');
  });
});

describe('apiFetch', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('returns parsed JSON on success', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ hello: 'world' }),
    });
    const result = await main.apiFetch('products.php');
    expect(global.fetch).toHaveBeenCalledWith('api/products.php', expect.objectContaining({
      headers: { 'Content-Type': 'application/json' },
    }));
    expect(result).toEqual({ hello: 'world' });
  });

  test('returns null for a 204 response', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 204, json: async () => ({}) });
    const result = await main.apiFetch('cart.php');
    expect(result).toBeNull();
  });

  test('throws with the response text when not ok', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => 'server error',
    });
    await expect(main.apiFetch('cart.php')).rejects.toThrow('server error');
  });
});

describe('toast', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  test('creates a toast container and message element', () => {
    main.toast('Hello');
    const container = document.getElementById('toast-container');
    expect(container).not.toBeNull();
    expect(container.querySelectorAll('.toast')).toHaveLength(1);
    expect(container.querySelector('.toast').textContent).toBe('Hello');
  });

  test('reuses an existing container for subsequent toasts', () => {
    main.toast('First');
    main.toast('Second');
    const containers = document.querySelectorAll('#toast-container');
    expect(containers).toHaveLength(1);
    expect(containers[0].querySelectorAll('.toast')).toHaveLength(2);
  });

  test('removes the toast after the timeout', () => {
    main.toast('Bye');
    expect(document.querySelectorAll('.toast')).toHaveLength(1);
    jest.advanceTimersByTime(3000);
    expect(document.querySelectorAll('.toast')).toHaveLength(0);
  });
});

describe('updateCartBadge', () => {
  beforeEach(() => {
    document.body.innerHTML = '<span id="cart-badge"></span>';
  });

  test('sets the badge text and shows it when count > 0', async () => {
    await main.updateCartBadge(3);
    const badge = document.getElementById('cart-badge');
    expect(badge.textContent).toBe('3');
    expect(badge.classList.contains('show')).toBe(true);
  });

  test('hides the badge when count is 0', async () => {
    await main.updateCartBadge(0);
    const badge = document.getElementById('cart-badge');
    expect(badge.textContent).toBe('0');
    expect(badge.classList.contains('show')).toBe(false);
  });

  test('does nothing gracefully when badge element is absent', async () => {
    document.body.innerHTML = '';
    await expect(main.updateCartBadge(5)).resolves.toBeUndefined();
  });
});

describe('addToCart', () => {
  beforeEach(() => {
    document.body.innerHTML = '<span id="cart-badge"></span>';
    localStorage.clear();
    Object.defineProperty(global, 'crypto', {
      value: { randomUUID: () => 'sess-1' },
      configurable: true,
    });
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('posts to cart.php and updates the badge on success', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ item_count: 2 }),
    });
    const cart = await main.addToCart(7, 1);
    expect(cart).toEqual({ item_count: 2 });
    const [url, options] = global.fetch.mock.calls[0];
    expect(url).toBe('api/cart.php');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ session_id: 'sess-1', product_id: 7, quantity: 1 });
    expect(document.getElementById('cart-badge').textContent).toBe('2');
  });

  test('shows a failure toast and returns undefined on error', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500, text: async () => 'boom' });
    const result = await main.addToCart(7);
    expect(result).toBeUndefined();
    expect(document.querySelector('.toast').textContent).toBe('Failed to add to cart');
  });
});

describe('initSearch', () => {
  test('returns early without error when search elements are missing', () => {
    document.body.innerHTML = '';
    expect(() => main.initSearch()).not.toThrow();
  });

  test('hides the dropdown for queries shorter than 2 characters', () => {
    document.body.innerHTML = `
      <input id="nav-search" />
      <div id="search-dropdown" class="show"></div>`;
    main.initSearch();
    const input = document.getElementById('nav-search');
    const dropdown = document.getElementById('search-dropdown');
    input.value = 'a';
    input.dispatchEvent(new Event('input'));
    expect(dropdown.classList.contains('show')).toBe(false);
  });
});
