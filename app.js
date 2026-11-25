/* FreshBite Campus Mart — Application Logic */
(function () {
  "use strict";

  const DATA = window.FRESHBITE_DATA;
  const app = document.getElementById("app");
  const toastEl = document.getElementById("toast");

  // ---------- State (persisted in localStorage) ----------
  const store = {
    get(key, def) {
      try {
        const v = localStorage.getItem("freshbite_" + key);
        return v ? JSON.parse(v) : def;
      } catch {
        return def;
      }
    },
    set(key, val) {
      localStorage.setItem("freshbite_" + key, JSON.stringify(val));
    }
  };

  let state = {
    user: store.get("user", null),
    cart: store.get("cart", []),
    orders: store.get("orders", []),
    checkoutData: null
  };

  // Validate loaded state; reset if corrupted
  if (!Array.isArray(state.cart)) state.cart = [];
  if (!Array.isArray(state.orders)) state.orders = [];

  function saveState() {
    try {
      store.set("user", state.user);
      store.set("cart", state.cart);
      store.set("orders", state.orders);
    } catch (e) {
      console.warn("Could not persist state to localStorage:", e);
      showToast("Warning: could not save cart (storage blocked). Your cart will reset on refresh.", "error");
    }
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function formatPrice(cents) {
    return "UGX " + cents.toLocaleString();
  }

  // Curated Unsplash food photographs (loaded directly from the image CDN).
  const PRODUCT_PHOTOS = {
    1: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=900&auto=format&fit=crop&q=85",
    2: "https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=900&auto=format&fit=crop&q=85",
    3: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=900&auto=format&fit=crop&q=85",
    4: "https://images.unsplash.com/photo-1528736235302-52922df5c122?w=900&auto=format&fit=crop&q=85",
    5: "https://images.unsplash.com/photo-1629203851122-3726ecdf080e?w=900&auto=format&fit=crop&q=85",
    6: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=900&auto=format&fit=crop&q=85",
    7: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=900&auto=format&fit=crop&q=85",
    8: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900&auto=format&fit=crop&q=85",
    9: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=900&auto=format&fit=crop&q=85",
    10: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=900&auto=format&fit=crop&q=85",
    11: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=900&auto=format&fit=crop&q=85",
    12: "https://images.unsplash.com/photo-1564419320461-6870880221ad?w=900&auto=format&fit=crop&q=85"
  };

  function productPhoto(product, className) {
    const url = PRODUCT_PHOTOS[product.id];
    return `<img class="${className || 'product-photo'}" src="${url}" alt="${escapeHtml(product.name)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'" /><span class="photo-fallback" aria-hidden="true">${product.emoji}</span>`;
  }

  function showToast(msg, type) {
    toastEl.textContent = msg;
    toastEl.className = "toast show" + (type ? " " + type : "");
    setTimeout(() => { toastEl.className = "toast"; }, 3000);
  }

  // ---------- Cart helpers ----------
  function cartTotal() {
    return state.cart.reduce((sum, item) => {
      const p = DATA.products.find(x => x.id === item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);
  }

  function cartCount() {
    return state.cart.reduce((s, i) => s + i.qty, 0);
  }

  function addToCart(productId, qty) {
    const product = DATA.products.find(p => p.id === productId);
    if (!product) return;
    if (product.stock < qty) { showToast("Not enough stock available", "error"); return; }
    const existing = state.cart.find(i => i.id === productId);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({ id: productId, qty });
    }
    saveState();
    showToast(`${product.emoji} ${product.name} added to cart`);
    updateNav();
    render();
  }

  function updateCartQty(productId, delta) {
    const item = state.cart.find(i => i.id === productId);
    if (!item) return;
    const product = DATA.products.find(p => p.id === productId);
    const newQty = item.qty + delta;
    if (newQty <= 0) {
      state.cart = state.cart.filter(i => i.id !== productId);
    } else if (product && newQty > product.stock) {
      showToast("Not enough stock", "error");
      return;
    } else {
      item.qty = newQty;
    }
    saveState();
    updateNav();
    render();
  }

  function clearCart() {
    state.cart = [];
    saveState();
    updateNav();
    render();
  }

  // ---------- Mock payment ----------
  function mockPayment(cardNumber, method) {
    cardNumber = (cardNumber || "").replace(/\s+/g, "");
    if (cardNumber === DATA.testCards.success.replace(/\s+/g, "")) {
      return { success: true, ref: "TXN-" + Math.floor(100000 + Math.random() * 900000) };
    }
    if (cardNumber === DATA.testCards.decline.replace(/\s+/g, "")) {
      return { success: false, error: "Card declined by issuer" };
    }
    if (cardNumber === DATA.testCards.invalid.replace(/\s+/g, "")) {
      return { success: false, error: "Invalid card number" };
    }
    // Default: any 16-digit number succeeds
    if (/^\d{16}$/.test(cardNumber)) {
      return { success: true, ref: "TXN-" + Math.floor(100000 + Math.random() * 900000) };
    }
    return { success: false, error: "Invalid card number" };
  }

  // ---------- Router ----------
  function getRoute() {
    const hash = window.location.hash.slice(1) || "/";
    const parts = hash.split("/").filter(Boolean);
    return { path: "/" + (parts[0] || ""), param: parts[1] };
  }

  function navigate(path) {
    window.location.hash = path;
  }

  function updateNav() {
    const route = getRoute();
    document.querySelectorAll("[data-nav]").forEach(a => {
      a.classList.toggle("active", a.dataset.nav === route.path.slice(1) ||
        (route.path === "/" && a.dataset.nav === "home"));
    });
    const cartLink = document.querySelector('[data-nav="cart"]');
    const cartCountEl = document.getElementById("cart-count");
    if (cartCountEl) cartCountEl.textContent = cartCount();
    if (cartLink) cartLink.classList.toggle("has-items", cartCount() > 0);
    const loginLink = document.querySelector('[data-nav="login"]');
    if (state.user) {
      loginLink.textContent = state.user.name.split(" ")[0] + " ▾";
      loginLink.href = "#/logout";
    } else {
      loginLink.textContent = "Login";
      loginLink.href = "#/login";
    }
  }

  // ---------- Views ----------
  function renderHome() {
    const search = (state.searchTerm || "").toLowerCase();
    const cat = state.categoryFilter || "All";
    const products = DATA.products.filter(p => {
      const matchCat = cat === "All" || p.category === cat;
      const matchSearch = !search || p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search);
      return matchCat && matchSearch;
    });

    app.innerHTML = `
      <div class="card">
        <h2>🛒 Campus Menu</h2>
        <p class="mb-2">Order ahead, skip the queue. Pickup at FreshBite Campus Mart kiosk.</p>
        <div class="toolbar">
          <input type="search" class="search-input" id="search" placeholder="Search products..." value="${escapeHtml(state.searchTerm || "")}" aria-label="Search products" />
          <select class="filter-select" id="category" aria-label="Filter by category">
            ${DATA.categories.map(c => `<option value="${c}" ${c === cat ? "selected" : ""}>${c}</option>`).join("")}
          </select>
        </div>
        <div class="product-grid">
          ${products.map(p => {
            const stockClass = p.stock === 0 ? "stock-out" : p.stock <= 10 ? "stock-low" : "stock-in";
            const stockText = p.stock === 0 ? "Out of stock" : p.stock <= 10 ? `Only ${p.stock} left` : `${p.stock} in stock`;
            const disabled = p.stock === 0 ? "disabled" : "";
            return `
              <div class="product-card">
                <div class="product-img">${productPhoto(p, "product-photo")}<span class="photo-fallback" aria-hidden="true">${p.emoji}</span></div>
                <div class="product-body">
                  <div class="product-cat">${escapeHtml(p.category)}</div>
                  <div class="product-name">${escapeHtml(p.name)}</div>
                  <div class="product-price">${formatPrice(p.price)}</div>
                  <div class="product-stock ${stockClass}">${p.emoji} ${stockText}</div>
                  <button class="btn btn-primary btn-sm" ${disabled} data-add="${p.id}">Add to Cart</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
        ${products.length === 0 ? '<p class="text-center mt-2" style="color:var(--gray-600)">No products found.</p>' : ""}
      </div>
    `;

    app.querySelectorAll("[data-add]").forEach(btn => {
      btn.addEventListener("click", () => addToCart(parseInt(btn.dataset.add, 10), 1));
    });
    const searchInput = document.getElementById("search");
    const catSelect = document.getElementById("category");
    searchInput.addEventListener("input", e => { state.searchTerm = e.target.value; render(); });
    catSelect.addEventListener("change", e => { state.categoryFilter = e.target.value; render(); });
  }

  function renderCart() {
    if (state.cart.length === 0) {
      app.innerHTML = `
        <div class="card text-center">
          <h2>🛒 Your Cart</h2>
          <p class="mt-1" style="color:var(--gray-600)">Your cart is empty. Browse the menu to add items.</p>
          <a href="#/" class="btn btn-primary mt-2">Browse Menu</a>
        </div>
      `;
      return;
    }

    app.innerHTML = `
      <div class="card">
        <h2>🛒 Your Cart (${cartCount()} items)</h2>
        <ul class="cart-items">
          ${state.cart.map(item => {
            const p = DATA.products.find(x => x.id === item.id);
            if (!p) return "";
            return `
              <li class="cart-item">
                <div class="cart-thumb">${productPhoto(p, "cart-photo")}</div>
                <div class="cart-item-info">
                  <div class="cart-item-name">${escapeHtml(p.name)}</div>
                  <div class="cart-item-price">${formatPrice(p.price)} each</div>
                </div>
                <div class="qty-control">
                  <button data-dec="${p.id}" aria-label="Decrease quantity">−</button>
                  <span>${item.qty}</span>
                  <button data-inc="${p.id}" aria-label="Increase quantity">+</button>
                </div>
                <div style="font-weight:700;min-width:90px;text-align:right">${formatPrice(p.price * item.qty)}</div>
              </li>
            `;
          }).join("")}
        </ul>
        <div class="cart-total">
          <span>Total</span>
          <span>${formatPrice(cartTotal())}</span>
        </div>
        <div class="flex justify-between mt-2">
          <a href="#/" class="btn btn-secondary">Continue Shopping</a>
          <button class="btn btn-primary" id="checkout-btn">Proceed to Checkout</button>
        </div>
      </div>
    `;

    app.querySelectorAll("[data-inc]").forEach(b => b.addEventListener("click", () => updateCartQty(parseInt(b.dataset.inc, 10), 1)));
    app.querySelectorAll("[data-dec]").forEach(b => b.addEventListener("click", () => updateCartQty(parseInt(b.dataset.dec, 10), -1)));
    const checkoutBtn = document.getElementById("checkout-btn");
    if (checkoutBtn) {
      checkoutBtn.addEventListener("click", () => {
        try {
          if (state.cart.length === 0) { showToast("Your cart is empty", "error"); return; }
          if (!state.user) { showToast("Please login to checkout", "error"); navigate("/login"); return; }
          navigate("/checkout");
        } catch (e) {
          console.error("Checkout button error:", e);
          showToast("Could not start checkout: " + e.message, "error");
        }
      });
    }
  }

  function renderCheckout() {
    if (state.cart.length === 0) { navigate("/cart"); return; }

    app.innerHTML = `
      <div class="card">
        <h2>📋 Checkout</h2>
        <form id="checkout-form">
          <div class="form-row">
            <div class="form-group">
              <label for="fname">Full Name</label>
              <input class="form-control" id="fname" value="${escapeHtml(state.user ? state.user.name : "")}" required />
            </div>
            <div class="form-group">
              <label for="phone">Phone (mock)</label>
              <input class="form-control" id="phone" placeholder="0770 000 000" required />
            </div>
          </div>
          <div class="form-group">
            <label for="slot">Pickup Time Slot</label>
            <select class="form-control" id="slot" required>
              <option value="">Select a slot</option>
              ${DATA.pickupSlots.map(s => `<option value="${s}">${s}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="notes">Order Notes (optional)</label>
            <input class="form-control" id="notes" placeholder="e.g. No onions" />
          </div>
          <h3>Order Summary</h3>
          <ul class="cart-items">
            ${state.cart.map(item => {
              const p = DATA.products.find(x => x.id === item.id);
              return p ? `<li class="cart-item"><div class="cart-thumb">${productPhoto(p, "cart-photo")}</div><div class="cart-item-info"><div class="cart-item-name">${escapeHtml(p.name)} × ${item.qty}</div></div><div style="font-weight:700">${formatPrice(p.price * item.qty)}</div></li>` : "";
            }).join("")}
          </ul>
          <div class="cart-total"><span>Total</span><span>${formatPrice(cartTotal())}</span></div>
          <div class="flex justify-between mt-2">
            <a href="#/cart" class="btn btn-secondary">Back to Cart</a>
            <button type="submit" class="btn btn-primary">Go to Payment</button>
          </div>
        </form>
      </div>
    `;

    const checkoutForm = document.getElementById("checkout-form");
    if (checkoutForm) {
      checkoutForm.addEventListener("submit", e => {
        e.preventDefault();
        try {
          const fname = document.getElementById("fname");
          const phone = document.getElementById("phone");
          const slot = document.getElementById("slot");
          const notes = document.getElementById("notes");
          if (!fname || !phone || !slot) { showToast("Form fields missing", "error"); return; }
          const name = fname.value.trim();
          const phoneVal = phone.value.trim();
          const slotVal = slot.value;
          if (!name || !phoneVal || !slotVal) { showToast("Please fill in all required fields", "error"); return; }
          state.checkoutData = {
            name: name,
            phone: phoneVal,
            slot: slotVal,
            notes: notes ? notes.value.trim() : ""
          };
          navigate("/payment");
        } catch (e) {
          console.error("Checkout form error:", e);
          showToast("Could not proceed to payment: " + e.message, "error");
        }
      });
    }
  }

  function renderPayment() {
    if (!state.checkoutData || state.cart.length === 0) { navigate("/cart"); return; }

    app.innerHTML = `
      <div class="card" style="max-width:520px;margin:0 auto">
        <h2>💳 Mock Payment</h2>
        <p class="mb-2" style="color:var(--gray-600)">Sandbox only — no real money is charged.</p>
        <div class="card" style="background:var(--gray-50);margin-bottom:1rem">
          <strong>Order Total: ${formatPrice(cartTotal())}</strong>
          <div class="mt-1">Pickup: ${escapeHtml(state.checkoutData.slot)}</div>
        </div>
        <form id="payment-form">
          <div class="form-group">
            <label for="method">Payment Method</label>
            <select class="form-control" id="method">
              ${DATA.paymentMethods.map(m => `<option value="${m}">${m}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="card">Card Number (16 digits)</label>
            <input class="form-control" id="card" placeholder="4242 4242 4242 4242" inputmode="numeric" maxlength="19" />
            <div class="form-hint">Try: <code>4242 4242 4242 4242</code> (success) · <code>4000 0000 0000 0002</code> (decline)</div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="exp">Expiry</label>
              <input class="form-control" id="exp" placeholder="MM/YY" maxlength="5" />
            </div>
            <div class="form-group">
              <label for="cvc">CVC</label>
              <input class="form-control" id="cvc" placeholder="123" maxlength="3" inputmode="numeric" />
            </div>
          </div>
          <div class="flex justify-between mt-2">
            <a href="#/checkout" class="btn btn-secondary">Back</a>
            <button type="submit" class="btn btn-success">Pay ${formatPrice(cartTotal())}</button>
          </div>
        </form>
      </div>
    `;

    // Auto-format card number
    const cardInput = document.getElementById("card");
    cardInput.addEventListener("input", e => {
      let v = e.target.value.replace(/\D/g, "").slice(0, 16);
      e.target.value = v.replace(/(.{4})/g, "$1 ").trim();
    });

    document.getElementById("payment-form").addEventListener("submit", e => {
      e.preventDefault();
      const card = document.getElementById("card").value;
      const method = document.getElementById("method").value;
      const result = mockPayment(card, method);
      if (result.success) {
        createOrder(result.ref);
        showToast("Payment successful! Order placed.", "success");
        navigate("/orders");
      } else {
        showToast(result.error, "error");
      }
    });
  }

  function createOrder(txnRef) {
    const order = {
      id: "ORD-" + Date.now().toString().slice(-6),
      userId: state.user.id,
      userName: state.checkoutData.name,
      phone: state.checkoutData.phone,
      slot: state.checkoutData.slot,
      notes: state.checkoutData.notes,
      items: state.cart.map(i => {
        const p = DATA.products.find(x => x.id === i.id);
        return { id: p.id, name: p.name, emoji: p.emoji, price: p.price, qty: i.qty };
      }),
      total: cartTotal(),
      status: "paid",
      paymentRef: txnRef,
      createdAt: new Date().toISOString()
    };
    // Decrement stock
    state.cart.forEach(i => {
      const p = DATA.products.find(x => x.id === i.id);
      if (p) p.stock = Math.max(0, p.stock - i.qty);
    });
    state.orders.unshift(order);
    clearCart();
    state.checkoutData = null;
    saveState();
  }

  function renderOrders() {
    if (!state.user) { navigate("/login"); return; }
    const myOrders = state.orders.filter(o => o.userId === state.user.id);

    if (myOrders.length === 0) {
      app.innerHTML = `
        <div class="card text-center">
          <h2>📦 My Orders</h2>
          <p class="mt-1" style="color:var(--gray-600)">You have no orders yet. Place your first order!</p>
          <a href="#/" class="btn btn-primary mt-2">Browse Menu</a>
        </div>
      `;
      return;
    }

    app.innerHTML = `
      <div class="card">
        <h2>📦 My Orders</h2>
        <table class="table">
          <thead><tr><th>Order</th><th>Items</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${myOrders.map(o => `
              <tr>
                <td><strong>${o.id}</strong><br><small style="color:var(--gray-600)">${escapeHtml(o.slot)}</small></td>
                <td>${o.items.map(i => `${i.emoji} ${i.name}×${i.qty}`).join(", ")}</td>
                <td>${formatPrice(o.total)}</td>
                <td><span class="order-status status-${o.status}">${o.status}</span></td>
                <td><a href="#/order/${o.id}" class="btn btn-sm btn-secondary">Track</a></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderOrderDetail(orderId) {
    const order = state.orders.find(o => o.id === orderId);
    if (!order) { app.innerHTML = '<div class="card"><h2>Order not found</h2><a href="#/orders" class="btn btn-secondary mt-2">Back to Orders</a></div>'; return; }

    const steps = ["pending", "paid", "preparing", "ready", "completed"];
    const labels = { pending: "Order Placed", paid: "Payment Confirmed", preparing: "Preparing", ready: "Ready for Pickup", completed: "Completed" };
    const currentIdx = Math.max(0, steps.indexOf(order.status));

    app.innerHTML = `
      <div class="card" style="max-width:720px;margin:0 auto">
        <h2>Order ${order.id}</h2>
        <p class="mb-1"><strong>Customer:</strong> ${escapeHtml(order.userName)} · <strong>Phone:</strong> ${escapeHtml(order.phone)}</p>
        <p class="mb-2"><strong>Pickup Slot:</strong> ${escapeHtml(order.slot)} ${order.notes ? `· <em>${escapeHtml(order.notes)}</em>` : ""}</p>
        <p class="mb-2"><strong>Payment Ref:</strong> ${order.paymentRef} · <strong>Total:</strong> ${formatPrice(order.total)}</p>

        <h3>Items</h3>
        <ul class="cart-items">
          ${order.items.map(i => `<li class="cart-item"><div class="cart-thumb"><img class="cart-photo" src="${PRODUCT_PHOTOS[i.id] || ""}" alt="${escapeHtml(i.name)}" loading="lazy" /></div><div class="cart-item-info"><div class="cart-item-name">${escapeHtml(i.name)} × ${i.qty}</div><div class="cart-item-price">${formatPrice(i.price)} each</div></div><div style="font-weight:700">${formatPrice(i.price * i.qty)}</div></li>`).join("")}
        </ul>

        <h3 class="mt-2">Order Status</h3>
        <div class="timeline">
          ${steps.map((s, idx) => `
            <div class="timeline-step ${idx < currentIdx ? "done" : ""} ${idx === currentIdx ? "current" : ""}">
              <div class="timeline-dot">${idx < currentIdx ? "✓" : idx + 1}</div>
              <div><div class="timeline-label">${labels[s]}</div></div>
            </div>
          `).join("")}
        </div>

        ${order.status === "completed" ? `
          <div class="card" style="background:var(--gray-50);margin-top:1rem">
            <h3>Rate your experience</h3>
            <div class="flex gap-1">
              ${[1,2,3,4,5].map(n => `<button class="btn btn-secondary btn-sm star-btn" data-rate="${n}">★</button>`).join("")}
            </div>
            <div id="rating-msg" class="mt-1" style="display:none;color:var(--green)"></div>
          </div>
        ` : ""}

        <a href="#/orders" class="btn btn-secondary mt-2">Back to Orders</a>
      </div>
    `;

    app.querySelectorAll(".star-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        btn.parentElement.querySelectorAll("button").forEach(b => b.classList.remove("btn-success"));
        btn.classList.add("btn-success");
        document.getElementById("rating-msg").style.display = "block";
        document.getElementById("rating-msg").textContent = `Thank you! You rated ${btn.dataset.rate} star(s).`;
      });
    });
  }

  function renderKiosk() {
    if (!state.user || state.user.role !== "operator") {
      app.innerHTML = `
        <div class="card text-center">
          <h2>🏪 Kiosk Dashboard</h2>
          <p class="mt-1" style="color:var(--gray-600)">Operator login required.</p>
          <a href="#/login" class="btn btn-primary mt-2">Login</a>
        </div>
      `;
      return;
    }

    const activeOrders = state.orders.filter(o => ["paid", "preparing", "ready"].includes(o.status));

    app.innerHTML = `
      <div class="card">
        <h2>🏪 Kiosk Dashboard</h2>
        <p class="mb-2">Manage incoming orders. ${activeOrders.length} active order(s).</p>
        ${activeOrders.length === 0 ? '<p style="color:var(--gray-600)">No active orders. Waiting for new orders...</p>' : `
          <table class="table">
            <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Slot</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${activeOrders.map(o => `
                <tr>
                  <td><strong>${o.id}</strong></td>
                  <td>${escapeHtml(o.userName)}<br><small>${escapeHtml(o.phone)}</small></td>
                  <td>${o.items.map(i => `${i.emoji} ${i.name}×${i.qty}`).join("<br>")}</td>
                  <td>${escapeHtml(o.slot)}</td>
                  <td><span class="order-status status-${o.status}">${o.status}</span></td>
                  <td>
                    ${o.status === "paid" ? `<button class="btn btn-sm btn-primary" data-act="prepare" data-id="${o.id}">Start Preparing</button>` : ""}
                    ${o.status === "preparing" ? `<button class="btn btn-sm btn-success" data-act="ready" data-id="${o.id}">Mark Ready</button>` : ""}
                    ${o.status === "ready" ? `<button class="btn btn-sm btn-secondary" data-act="complete" data-id="${o.id}">Complete Pickup</button>` : ""}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `}
      </div>
    `;

    app.querySelectorAll("[data-act]").forEach(btn => {
      btn.addEventListener("click", () => {
        const order = state.orders.find(o => o.id === btn.dataset.id);
        if (!order) return;
        const acts = { prepare: "preparing", ready: "ready", complete: "completed" };
        order.status = acts[btn.dataset.act];
        saveState();
        showToast(`Order ${order.id} → ${order.status}`, "success");
        render();
      });
    });
  }

  function renderAdmin() {
    if (!state.user || state.user.role !== "admin") {
      app.innerHTML = `
        <div class="card text-center">
          <h2>⚙️ Admin Panel</h2>
          <p class="mt-1" style="color:var(--gray-600)">Admin login required.</p>
          <a href="#/login" class="btn btn-primary mt-2">Login</a>
        </div>
      `;
      return;
    }

    const totalRevenue = state.orders.filter(o => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);

    app.innerHTML = `
      <div class="card">
        <h2>⚙️ Admin Panel</h2>
        <div class="flex gap-1" style="flex-wrap:wrap;margin-bottom:1rem">
          <div class="card" style="flex:1;min-width:150px;background:var(--gray-50)">
            <div style="font-size:0.85rem;color:var(--gray-600)">Total Orders</div>
            <div style="font-size:1.8rem;font-weight:700">${state.orders.length}</div>
          </div>
          <div class="card" style="flex:1;min-width:150px;background:var(--gray-50)">
            <div style="font-size:0.85rem;color:var(--gray-600)">Revenue</div>
            <div style="font-size:1.8rem;font-weight:700">${formatPrice(totalRevenue)}</div>
          </div>
          <div class="card" style="flex:1;min-width:150px;background:var(--gray-50)">
            <div style="font-size:0.85rem;color:var(--gray-600)">Products</div>
            <div style="font-size:1.8rem;font-weight:700">${DATA.products.length}</div>
          </div>
        </div>

        <h3>Products & Inventory</h3>
        <table class="table">
          <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>
          <tbody>
            ${DATA.products.map(p => `
              <tr>
                <td>${p.emoji} ${escapeHtml(p.name)}</td>
                <td>${escapeHtml(p.category)}</td>
                <td>${formatPrice(p.price)}</td>
                <td>${p.stock}</td>
                <td>
                  <button class="btn btn-sm btn-secondary" data-stock="${p.id}" data-delta="-5">−5</button>
                  <button class="btn btn-sm btn-primary" data-stock="${p.id}" data-delta="5">+5</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <h3 class="mt-2">All Orders</h3>
        <table class="table">
          <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Time</th></tr></thead>
          <tbody>
            ${state.orders.map(o => `
              <tr>
                <td><strong>${o.id}</strong></td>
                <td>${escapeHtml(o.userName)}</td>
                <td>${formatPrice(o.total)}</td>
                <td><span class="order-status status-${o.status}">${o.status}</span></td>
                <td><small>${new Date(o.createdAt).toLocaleString()}</small></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    app.querySelectorAll("[data-stock]").forEach(btn => {
      btn.addEventListener("click", () => {
        const p = DATA.products.find(x => x.id === parseInt(btn.dataset.stock, 10));
        if (p) {
          p.stock = Math.max(0, p.stock + parseInt(btn.dataset.delta, 10));
          saveState();
          render();
        }
      });
    });
  }

  function renderLogin() {
    app.innerHTML = `
      <div class="card" style="max-width:420px;margin:0 auto">
        <h2>🔐 Login</h2>
        
        
        <form id="login-form">
          <div class="form-group">
            <label for="email">Email</label>
            <input class="form-control" id="email" type="email" required placeholder="Enter your email.." />
          </div>
          <div class="form-group">
            <label for="password">Password</label>
            <input class="form-control" id="password" type="password" required placeholder="Enter your password.." />
          </div>
          <div id="login-error" class="form-error hidden"></div>
          <button type="submit" class="btn btn-primary mt-2" style="width:100%">Login</button>
        </form>
        </div>
        <p class="mt-1 text-center"><a href="#/">← Back to shop</a></p>
      </div>
    `;

    document.getElementById("login-form").addEventListener("submit", e => {
      e.preventDefault();
      const email = document.getElementById("email").value;
      const password = document.getElementById("password").value;
      const user = DATA.users.find(u => u.email === email && u.password === password);
      if (user) {
        state.user = user;
        saveState();
        showToast(`Welcome, ${user.name}!`, "success");
        updateNav();
        navigate("/");
      } else {
        const err = document.getElementById("login-error");
        err.textContent = "Invalid email or password";
        err.classList.remove("hidden");
      }
    });
  }

  function renderLogout() {
    state.user = null;
    saveState();
    showToast("Logged out", "success");
    updateNav();
    navigate("/");
  }

  // ---------- Main render ----------
  function render() {
    try {
      const route = getRoute();
      updateNav();
      switch (route.path) {
        case "/": renderHome(); break;
        case "/cart": renderCart(); break;
        case "/checkout": renderCheckout(); break;
        case "/payment": renderPayment(); break;
        case "/orders": renderOrders(); break;
        case "/order": renderOrderDetail(route.param); break;
        case "/kiosk": renderKiosk(); break;
        case "/admin": renderAdmin(); break;
        case "/login": renderLogin(); break;
        case "/logout": renderLogout(); break;
        default: app.innerHTML = '<div class="card"><h2>404</h2><p>Page not found.</p></div>';
      }
      window.scrollTo(0, 0);
    } catch (err) {
      console.error("Render error:", err);
      app.innerHTML = '<div class="card"><h2>⚠️ Error</h2><p>' + escapeHtml(err.message) + '</p><a href="#/" class="btn btn-primary mt-2">Go to Home</a></div>';
      showToast("An error occurred. Check console for details.", "error");
    }
  }

  // ---------- Global error handling ----------
  window.addEventListener("error", (e) => {
    console.error("Global error:", e.message, e.error);
    showToast("A runtime error occurred. Please refresh the page.", "error");
  });

  // ---------- Init ----------
  window.addEventListener("hashchange", render);
  render();
})();
