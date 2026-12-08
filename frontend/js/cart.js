const Cart = (() => {
  const CART_KEY = "shopsphere_cart_v1";
  let items = [];

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_KEY));
      items = Array.isArray(saved) ? saved : [];
    } catch {
      items = [];
    }
    updateBadge();
  }

  function save() {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    updateBadge();
  }

  function updateBadge() {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById("nav-cart-count").textContent = count;
  }

  function getItems() {
    return items;
  }

  function clear() {
    items = [];
    save();
  }

  function addItem(product, quantity = 1) {
    const existing = items.find((i) => i.productId === product._id);
    const currentQty = existing ? existing.quantity : 0;

    if (currentQty + quantity > product.stock) {
      App.toast(`Only ${product.stock} unit(s) available in stock`, "error");
      return;
    }

    if (existing) {
      existing.quantity += quantity;
      existing.price = product.price;
      existing.stock = product.stock;
    } else {
      items.push({
        productId: product._id,
        name: product.name,
        price: product.price,
        image: product.image,
        stock: product.stock,
        quantity,
      });
    }

    save();
    App.toast(`Added "${product.name}" to cart`, "success");
  }

  function updateQuantity(productId, delta) {
    const item = items.find((i) => i.productId === productId);
    if (!item) return;

    const nextQty = item.quantity + delta;
    if (nextQty <= 0) {
      removeItem(productId);
      return;
    }

    if (nextQty > item.stock) {
      App.toast(`Maximum available stock is ${item.stock}`, "error");
      return;
    }

    item.quantity = nextQty;
    save();
    renderCart();
  }

  function removeItem(productId) {
    items = items.filter((i) => i.productId !== productId);
    save();
    renderCart();
  }

  function renderCart() {
    const container = document.getElementById("cart-content");
    container.innerHTML = "";

    if (items.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-box";
      empty.innerHTML = `<h3>Your shopping cart is empty</h3><p class="mb-20">Browse our catalog to add items to your cart.</p>`;

      const shopBtn = document.createElement("button");
      shopBtn.type = "button";
      shopBtn.className = "btn btn-primary";
      shopBtn.textContent = "Continue Shopping";
      shopBtn.addEventListener("click", () => App.switchView("catalog"));

      empty.appendChild(shopBtn);
      container.appendChild(empty);
      return;
    }

    const card = document.createElement("div");
    card.className = "card";

    let subtotal = 0;

    items.forEach((item) => {
      const lineTotal = item.price * item.quantity;
      subtotal += lineTotal;

      const row = document.createElement("div");
      row.className = "cart-row";

      const info = document.createElement("div");
      info.className = "cart-item-info";

      const img = document.createElement("img");
      img.className = "cart-thumb";
      img.src = item.image;
      img.alt = item.name;

      const meta = document.createElement("div");
      const title = document.createElement("div");
      title.style.fontWeight = "700";
      title.textContent = item.name;

      const unitPrice = document.createElement("div");
      unitPrice.style.fontSize = "0.85rem";
      unitPrice.style.color = "var(--text-muted)";
      unitPrice.textContent = `$${item.price.toFixed(2)} each`;

      meta.appendChild(title);
      meta.appendChild(unitPrice);
      info.appendChild(img);
      info.appendChild(meta);

      const qtyBox = document.createElement("div");
      qtyBox.className = "qty-box";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.textContent = "-";
      decBtn.addEventListener("click", () => updateQuantity(item.productId, -1));

      const qtyVal = document.createElement("span");
      qtyVal.textContent = item.quantity;

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.textContent = "+";
      incBtn.addEventListener("click", () => updateQuantity(item.productId, 1));

      qtyBox.appendChild(decBtn);
      qtyBox.appendChild(qtyVal);
      qtyBox.appendChild(incBtn);

      const totalCol = document.createElement("div");
      totalCol.style.fontWeight = "700";
      totalCol.style.minWidth = "80px";
      totalCol.style.textAlign = "right";
      totalCol.textContent = `$${lineTotal.toFixed(2)}`;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "Remove";
      delBtn.addEventListener("click", () => removeItem(item.productId));

      row.appendChild(info);
      row.appendChild(qtyBox);
      row.appendChild(totalCol);
      row.appendChild(delBtn);
      card.appendChild(row);
    });

    const shipping = subtotal >= 100 ? 0 : 10;
    const finalTotal = subtotal + shipping;

    const summary = document.createElement("div");
    summary.style.maxWidth = "360px";
    summary.style.marginLeft = "auto";
    summary.style.marginTop = "20px";

    summary.innerHTML = `
      <div class="summary-row"><span>Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
      <div class="summary-row"><span>Shipping (Free over $100)</span><span>${shipping === 0 ? "Free" : "$" + shipping.toFixed(2)}</span></div>
      <div class="summary-row summary-total"><span>Estimated Total</span><span>$${finalTotal.toFixed(2)}</span></div>
    `;

    const checkoutBtn = document.createElement("button");
    checkoutBtn.type = "button";
    checkoutBtn.className = "btn btn-primary btn-block mt-16";
    checkoutBtn.textContent = "Proceed to Checkout";
    checkoutBtn.addEventListener("click", () => {
      if (!Auth.getUser()) {
        App.toast("Please sign in to proceed to checkout", "error");
        App.switchView("login");
        return;
      }
      Checkout.prepareCheckout();
      App.switchView("checkout");
    });

    summary.appendChild(checkoutBtn);
    card.appendChild(summary);
    container.appendChild(card);
  }

  return {
    load,
    getItems,
    clear,
    addItem,
    renderCart,
  };
})();