async function fetchProducts(){
  const res = await fetch('/assets/products.json');
  return res.json();
}

function updateCartCount(){
  const cart = JSON.parse(localStorage.getItem('shopx_cart') || '[]');
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const el = document.getElementById('cart-count');
  if(el) el.textContent = count;
}

function wireSearchRedirect(){
  const input = document.getElementById('search-input');
  const btn = document.getElementById('search-btn');
  if(!input || !btn) return;
  btn.addEventListener('click', () => {
    const q = input.value.trim();
    const url = new URL(location.origin + '/products.html');
    if(q) url.searchParams.set('q', q);
    location.href = url.toString();
  });
}

function applyQueryFilters(products, { category, sort, filterTag }){
  const params = new URLSearchParams(location.search);
  const q = params.get('q') || '';

  let list = [...products];
  if(filterTag){
    list = list.filter(p => p.tags && p.tags.includes(filterTag));
  }
  if(category){
    list = list.filter(p => p.category === category);
  }
  if(q){
    const ql = q.toLowerCase();
    list = list.filter(p =>
      p.title.toLowerCase().includes(ql) ||
      p.description.toLowerCase().includes(ql)
    );
  }
  if(sort === 'price-asc') list.sort((a,b)=>a.price-b.price);
  if(sort === 'price-desc') list.sort((a,b)=>b.price-a.price);
  if(sort === 'rating-desc') list.sort((a,b)=>b.rating-a.rating);
  return list;
}

async function loadProducts({ mountId, limit=null, category='', sort='', filterTag='' } = {}){
  const el = document.getElementById(mountId || 'products-grid');
  if(!el) return;
  el.innerHTML = '<p class="muted">Loading products…</p>';
  const products = await fetchProducts();
  let list = applyQueryFilters(products, { category, sort, filterTag });
  if(limit) list = list.slice(0, limit);

  el.innerHTML = list.map(p => `
    <div class="product-card">
      <a href="/product.html?id=${p.id}">
        <div class="product-thumb"><img alt="${p.title}" src="${p.images[0]}"/></div>
      </a>
      <div class="product-body">
        <a href="/product.html?id=${p.id}"><strong>${p.title}</strong></a>
        <div class="muted">${p.category}</div>
        <div class="rating">★ ${p.rating.toFixed(1)}</div>
        <div class="price">৳ ${p.price}</div>
        <button class="btn" onclick="addToCart(${p.id})">Add to cart</button>
      </div>
    </div>
  `).join('');
}

async function renderProductDetail(id, mountId){
  const el = document.getElementById(mountId);
  const products = await fetchProducts();
  const p = products.find(x => String(x.id) === String(id));
  if(!p){ el.innerHTML = '<p>Product not found.</p>'; return; }

  el.innerHTML = `
    <div class="gallery">
      <img src="${p.images[0]}" alt="${p.title}"/>
    </div>
    <div class="info">
      <h2>${p.title}</h2>
      <div class="muted">${p.brand} • ${p.category}</div>
      <div class="rating">★ ${p.rating.toFixed(1)}</div>
      <div class="price">৳ ${p.price}</div>
      <p>${p.description}</p>
      <div>
        <label>Quantity</label>
        <div class="qty">
          <button onclick="changeDetailQty(-1)">-</button>
          <span id="detail-qty">1</span>
          <button onclick="changeDetailQty(1)">+</button>
        </div>
      </div>
      <div style="display:flex;gap:10px;margin-top:10px">
        <button class="btn" onclick="addToCart(${p.id}, getDetailQty())">Add to cart</button>
        <a class="btn btn-secondary" href="/cart.html">Go to cart</a>
      </div>
      <p class="muted">Delivery: Dhaka 1–3 days • Returns within 7 days</p>
    </div>
  `;
}

function getDetailQty(){
  const el = document.getElementById('detail-qty');
  return parseInt(el?.textContent || '1', 10);
}

function changeDetailQty(delta){
  const el = document.getElementById('detail-qty');
  let q = parseInt(el.textContent, 10) + delta;
  q = Math.max(1, q);
  el.textContent = q;
}

function addToCart(productId, qty=1){
  qty = Math.max(1, parseInt(qty,10));
  const cart = JSON.parse(localStorage.getItem('shopx_cart') || '[]');
  const idx = cart.findIndex(i => i.id === productId);
  if(idx >= 0){ cart[idx].qty += qty; }
  else { cart.push({ id: productId, qty }); }
  localStorage.setItem('shopx_cart', JSON.stringify(cart));
  updateCartCount();
  alert('Added to cart');
}

async function renderCart(itemsId, summaryId){
  const itemsEl = document.getElementById(itemsId);
  const summaryEl = document.getElementById(summaryId);
  const products = await fetchProducts();
  const cart = JSON.parse(localStorage.getItem('shopx_cart') || '[]');

  if(cart.length === 0){
    itemsEl.innerHTML = '<p>Your cart is empty.</p>';
    summaryEl.innerHTML = '';
    return;
  }

  const detailed = cart.map(item => {
    const p = products.find(x => x.id === item.id);
    return { ...p, qty: item.qty };
  });

  itemsEl.innerHTML = detailed.map(p => `
    <div class="cart-item">
      <img src="${p.images[0]}" alt="${p.title}" style="width:80px;height:80px;object-fit:cover;border-radius:8px"/>
      <div>
        <strong>${p.title}</strong>
        <div class="muted">${p.brand} • ${p.category}</div>
      </div>
      <div class="qty">
        <button onclick="updateQty(${p.id}, -1)">-</button>
        <span>${p.qty}</span>
        <button onclick="updateQty(${p.id}, 1)">+</button>
      </div>
      <div>৳ ${(p.price * p.qty).toFixed(0)}</div>
      <button class="btn btn-danger" onclick="removeFromCart(${p.id})">Remove</button>
    </div>
  `).join('');

  const subtotal = detailed.reduce((sum, p) => sum + p.price * p.qty, 0);
  const shipping = subtotal > 3000 ? 0 : 120;
  const total = subtotal + shipping;

  summaryEl.innerHTML = `
    <div>Subtotal: ৳ ${subtotal.toFixed(0)}</div>
    <div>Shipping: ৳ ${shipping.toFixed(0)} <span class="muted">(Free over ৳3000)</span></div>
    <div>Total: ৳ ${total.toFixed(0)}</div>
  `;
}

function updateQty(productId, delta){
  const cart = JSON.parse(localStorage.getItem('shopx_cart') || '[]');
  const idx = cart.findIndex(i => i.id === productId);
  if(idx < 0) return;
  cart[idx].qty += delta;
  if(cart[idx].qty <= 0) cart.splice(idx,1);
  localStorage.setItem('shopx_cart', JSON.stringify(cart));
  renderCart('cart-items','cart-summary');
  updateCartCount();
}

function removeFromCart(productId){
  const cart = JSON.parse(localStorage.getItem('shopx_cart') || '[]');
  const next = cart.filter(i => i.id !== productId);
  localStorage.setItem('shopx_cart', JSON.stringify(next));
  renderCart('cart-items','cart-summary');
  updateCartCount();
}

async function renderCheckoutSummary(mountId){
  const el = document.getElementById(mountId);
  const products = await fetchProducts();
  const cart = JSON.parse(localStorage.getItem('shopx_cart') || '[]');

  if(cart.length === 0){
    el.innerHTML = '<p>Your cart is empty. <a href="/products.html">Add products</a></p>';
    return;
  }

  const detailed = cart.map(item => {
    const p = products.find(x => x.id === item.id);
    return { ...p, qty: item.qty };
  });

  const subtotal = detailed.reduce((sum, p) => sum + p.price * p.qty, 0);
  const shipping = subtotal > 3000 ? 0 : 120;
  const total = subtotal + shipping;

  el.innerHTML = `
    ${detailed.map(p => `
      <div style="display:flex;justify-content:space-between;margin:6px 0">
        <span>${p.title} × ${p.qty}</span>
        <span>৳ ${(p.price * p.qty).toFixed(0)}</span>
      </div>
    `).join('')}
    <hr/>
    <div style="display:flex;justify-content:space-between"><strong>Subtotal</strong><span>৳ ${subtotal.toFixed(0)}</span></div>
    <div style="display:flex;justify-content:space-between"><strong>Shipping</strong><span>৳ ${shipping.toFixed(0)}</span></div>
    <div style="display:flex;justify-content:space-between"><strong>Total</strong><span>৳ ${total.toFixed(0)}</span></div>
  `;
}

