const Checkout = (() => {
  const STATUS_STEPS = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered"];

  function prepareCheckout() {
    const user = Auth.getUser();
    if (user) {
      document.getElementById("ship-name").value = user.name;
    }

    const items = Cart.getItems();
    const summary = document.getElementById("checkout-summary");
    summary.innerHTML = "<h3>Order Summary</h3>";

    let subtotal = 0;
    items.forEach((item) => {
      const line = item.price * item.quantity;
      subtotal += line;

      const row = document.createElement("div");
      row.className = "summary-row";
      const label = document.createElement("span");
      label.textContent = `${item.name} × ${item.quantity}`;
      const val = document.createElement("span");
      val.textContent = `$${line.toFixed(2)}`;
      row.appendChild(label);
      row.appendChild(val);
      summary.appendChild(row);
    });

    const shipping = subtotal >= 100 ? 0 : 10;
    const total = subtotal + shipping;

    const totalsDiv = document.createElement("div");
    totalsDiv.innerHTML = `
      <div class="summary-row"><span>Subtotal</span><span>$${subtotal.toFixed(2)}</span></div>
      <div class="summary-row"><span>Shipping</span><span>${shipping === 0 ? "Free" : "$" + shipping.toFixed(2)}</span></div>
      <div class="summary-row summary-total"><span>Total Payable</span><span>$${total.toFixed(2)}</span></div>
    `;
    summary.appendChild(totalsDiv);
  }

  function renderConfirmation(order) {
    const box = document.getElementById("order-confirmation-box");
    box.innerHTML = "";

    const title = document.createElement("h2");
    title.style.color = "var(--success)";
    title.textContent = "Order Confirmed!";

    const orderId = document.createElement("p");
    orderId.className = "mt-16";
    orderId.innerHTML = `Order Reference ID: <strong>${order._id}</strong>`;

    const total = document.createElement("p");
    total.textContent = `Total Charged: $${order.totalAmount.toFixed(2)} (${order.paymentMethod})`;

    const trackBtn = document.createElement("button");
    trackBtn.type = "button";
    trackBtn.className = "btn btn-primary mt-16";
    trackBtn.textContent = "View My Orders & Track Status";
    trackBtn.addEventListener("click", () => App.switchView("orders"));

    box.appendChild(title);
    box.appendChild(orderId);
    box.appendChild(total);
    box.appendChild(trackBtn);
  }

  async function loadMyOrders() {
    const container = document.getElementById("my-orders-list");
    container.innerHTML = "";

    try {
      App.setLoading(true);
      const res = await API.getMyOrders();
      const orders = res.data || [];

      if (orders.length === 0) {
        container.innerHTML = `<div class="empty-box"><h3>No orders placed yet</h3><p>Your completed purchases and live delivery tracking will appear here.</p></div>`;
        return;
      }

      orders.forEach((order) => {
        const card = document.createElement("article");
        card.className = "order-card";

        const header = document.createElement("div");
        header.className = "order-header";

        const left = document.createElement("div");
        left.innerHTML = `<strong>Order #${order._id}</strong><div class="muted-note">Placed on ${new Date(order.createdAt).toLocaleString()}</div>`;

        const right = document.createElement("div");
        right.style.textAlign = "right";
        const statusPill = document.createElement("span");
        statusPill.className = "status-pill";
        statusPill.textContent = order.orderStatus;
        const totalEl = document.createElement("div");
        totalEl.style.fontWeight = "800";
        totalEl.style.marginTop = "4px";
        totalEl.textContent = `$${order.totalAmount.toFixed(2)}`;
        right.appendChild(statusPill);
        right.appendChild(totalEl);

        header.appendChild(left);
        header.appendChild(right);
        card.appendChild(header);

        // Visual Status Tracker
        if (order.orderStatus !== "Cancelled") {
          const tracker = document.createElement("div");
          tracker.className = "tracker-bar";
          const currentIndex = STATUS_STEPS.indexOf(order.orderStatus);

          STATUS_STEPS.forEach((step, idx) => {
            const stepEl = document.createElement("div");
            stepEl.className = `track-step ${idx <= currentIndex ? "done" : ""}`;
            stepEl.textContent = step;
            tracker.appendChild(stepEl);
          });
          card.appendChild(tracker);
        }

        // Items list
        const itemsList = document.createElement("div");
        order.items.forEach((item) => {
          const line = document.createElement("div");
          line.style.fontSize = "0.88rem";
          line.style.padding = "4px 0";
          line.textContent = `${item.name} × ${item.quantity} — $${(item.price * item.quantity).toFixed(2)}`;
          itemsList.appendChild(line);
        });
        card.appendChild(itemsList);

        container.appendChild(card);
      });
    } catch (err) {
      App.toast(err.message, "error");
    } finally {
      App.setLoading(false);
    }
  }

  function init() {
    document.getElementById("checkout-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const cartItems = Cart.getItems();
      if (cartItems.length === 0) {
        App.toast("Your cart is empty", "error");
        return;
      }

      const payload = {
        items: cartItems.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
        shippingDetails: {
          fullName: document.getElementById("ship-name").value.trim(),
          phone: document.getElementById("ship-phone").value.trim(),
          address: document.getElementById("ship-address").value.trim(),
          city: document.getElementById("ship-city").value.trim(),
          state: document.getElementById("ship-state").value.trim(),
          postalCode: document.getElementById("ship-zip").value.trim(),
        },
        paymentMethod: document.getElementById("ship-payment").value,
      };

      try {
        App.setLoading(true);
        const res = await API.createOrder(payload);
        Cart.clear();
        document.getElementById("checkout-form").reset();
        renderConfirmation(res.data);
        App.switchView("order-success");
      } catch (err) {
        App.toast(err.message, "error");
      } finally {
        App.setLoading(false);
      }
    });
  }

  return {
    init,
    prepareCheckout,
    loadMyOrders,
  };
})();