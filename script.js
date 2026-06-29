const STORAGE_KEY = 'shopHubCart';

function getCart() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
}

function updateCartCount() {
  const cart = getCart();
  const counts = document.querySelectorAll('.cart-count');
  counts.forEach((countEl) => {
    countEl.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
  });
}

function formatCurrency(value) {
  return `$${Number(value).toFixed(2)}`;
}

function renderProducts() {
  const grid = document.getElementById('productsGrid');
  if (!grid) return;

  grid.innerHTML = '<div class="status">Loading products...</div>';

  fetch('https://dummyjson.com/products?limit=194')
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      const products = data.products || [];
      if (!products.length) {
        grid.innerHTML = '<div class="status">No products found.</div>';
        return;
      }

      grid.innerHTML = products
        .map((product) => `
          <article class="product-card">
            <img src="${product.thumbnail}" alt="${product.title}">
            <div class="product-card-body">
              <h3 class="product-title">${product.title}</h3>
              <p class="product-meta">${product.category}</p>
              <p class="product-desc">${product.description.slice(0, 80)}...</p>
              <div class="price-row">
                <span class="price">${formatCurrency(product.price)}</span>
                <a href="Product.html?id=${product.id}" class="primary-btn">View</a>
              </div>
            </div>
          </article>
        `)
        .join('');
    })
    .catch((error) => {
      grid.innerHTML = `<div class="status">${error.message}</div>`;
    });
}

function renderProductDetail() {
  const container = document.getElementById('productDetail');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const productId = params.get('id') || '1';
  container.innerHTML = '<div class="status">Loading product details...</div>';

  fetch(`https://dummyjson.com/products/${productId}`)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      return response.json();
    })
    .then((product) => {
      container.innerHTML = `
        <img src="${product.thumbnail}" alt="${product.title}">
        <div class="product-detail-body detail-info">
          <h2>${product.title}</h2>
          <p>${product.description}</p>
          <p><strong>Category:</strong> ${product.category}</p>
          <p><strong>Brand:</strong> ${product.brand}</p>
          <p><strong>Rating:</strong> ${product.rating} / 5</p>
          <p><strong>Stock:</strong> ${product.stock}</p>
          <div class="price-row">
            <span class="price">${formatCurrency(product.price)}</span>
            <div class="detail-actions">
              <button class="primary-btn" data-action="add-cart" data-id="${product.id}">Add to Cart</button>
              <a href="cart.html" class="secondary-btn">Go to Cart</a>
            </div>
          </div>
        </div>
      `;
    })
    .catch((error) => {
      container.innerHTML = `<div class="status">${error.message}</div>`;
    });
}

function addToCart(product) {
  const cart = getCart();
  const existingItem = cart.find((item) => item.id === product.id);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      title: product.title,
      price: product.price,
      thumbnail: product.thumbnail,
      quantity: 1
    });
  }

  saveCart(cart);
  updateCartCount();
}

function renderCartPage() {
  const cartItems = document.getElementById('cartItems');
  const billSummary = document.getElementById('billSummary');
  if (!cartItems || !billSummary) return;

  const cart = getCart();

  if (!cart.length) {
    cartItems.innerHTML = '<div class="cart-empty">Your cart is empty.</div>';
    billSummary.innerHTML = `
      <h3>Bill Summary</h3>
      <div class="bill-row"><span>Subtotal</span><span>${formatCurrency(0)}</span></div>
      <div class="bill-row"><span>Shipping</span><span>${formatCurrency(0)}</span></div>
      <div class="bill-row bill-total"><span>Total</span><span>${formatCurrency(0)}</span></div>
    `;
    return;
  }

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = subtotal > 0 ? 20 : 0;
  const total = subtotal + shipping;

  cartItems.innerHTML = cart
    .map((item) => `
      <div class="cart-item">
        <img src="${item.thumbnail}" alt="${item.title}">
        <div class="cart-item-body">
          <h3>${item.title}</h3>
          <p class="product-meta">${formatCurrency(item.price)} each</p>
          <div class="quantity-controls">
            <button data-cart-action="decrease" data-id="${item.id}">-</button>
            <span>${item.quantity}</span>
            <button data-cart-action="increase" data-id="${item.id}">+</button>
          </div>
        </div>
        <div class="cart-item-body">
          <p class="price">${formatCurrency(item.price * item.quantity)}</p>
          <button class="secondary-btn" data-cart-action="remove" data-id="${item.id}">Remove</button>
        </div>
      </div>
    `)
    .join('');

  billSummary.innerHTML = `
    <h3>Bill Summary</h3>
    <div class="bill-row"><span>Subtotal</span><span>${formatCurrency(subtotal)}</span></div>
    <div class="bill-row"><span>Shipping</span><span>${formatCurrency(shipping)}</span></div>
    <div class="bill-row bill-total"><span>Total</span><span>${formatCurrency(total)}</span></div>
  `;
}

function updateCartItem(action, productId) {
  const cart = getCart();
  const updatedCart = cart
    .map((item) => {
      if (item.id === productId) {
        if (action === 'increase') {
          return { ...item, quantity: item.quantity + 1 };
        }
        if (action === 'decrease') {
          return { ...item, quantity: Math.max(0, item.quantity - 1) };
        }
      }
      return item;
    })
    .filter((item) => item.id !== productId || item.quantity > 0);

  saveCart(updatedCart);
  updateCartCount();
  renderCartPage();
}

document.addEventListener('click', (event) => {
  const addButton = event.target.closest('[data-action="add-cart"]');
  if (addButton) {
    const productId = Number(addButton.dataset.id);
    fetch(`https://dummyjson.com/products/${productId}`)
      .then((response) => response.json())
      .then((product) => addToCart(product))
      .catch((error) => console.error(error));
  }

  const cartActionButton = event.target.closest('[data-cart-action]');
  if (cartActionButton) {
    updateCartItem(cartActionButton.dataset.cartAction, Number(cartActionButton.dataset.id));
  }
});

document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  renderProducts();
  renderProductDetail();
  renderCartPage();
});


