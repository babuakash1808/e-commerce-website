const App = (() => {
  let adminAllOrders = [];

  function setLoading(isLoading) {
    document.getElementById("loader").classList.toggle("hidden", !isLoading);
  }

  function toast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function switchView(viewName) {
    // Guard protected views
    const user = Auth.getUser();
    if ((viewName === "orders" || viewName === "checkout") && !user) {
      toast("Please sign in to access this page", "error");
      viewName = "login";
    }
    if (viewName === "admin" && (!user || user.role !== "Admin")) {
      toast("Administrator privileges required", "error");
      viewName = "home";
    }

    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.add("hidden");
    });

    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.remove("hidden");

    document.querySelectorAll(".nav-link").forEach((link) => {
      link.classList.toggle("active", link.dataset.view === viewName);
    });

    // Trigger view-specific data loads
    if (viewName === "home") Products.loadFeatured();
    if (viewName === "catalog") Products.loadCatalog();
    if (viewName === "cart") Cart.renderCart();
    if (viewName === "orders") Checkout.loadMyOrders();
    if (viewName === "admin") loadAdminDashboard();

    window.scrollTo(0, 0);
  }

  /* ==========================================================================
     Admin Dashboard Logic
     ========================================================================== */
  async function loadAdminDashboard() {
    try {
      setLoading(true);
      const [prodRes, orderRes, userRes] = await Promise.all([
        API.getProducts(),
        API.getAllOrders(),
        API.getUsers(),
      ]);

      const products = prodRes.data || [];
      adminAllOrders = orderRes.data || [];
      const users = userRes.data || [];

      const pendingCount = adminAllOrders.filter((o) => o.orderStatus === "Pending").length;
      const deliveredCount = adminAllOrders.filter((o) => o.orderStatus === "Delivered").length;
      const totalSales = adminAllOrders
        .filter((o) => o.orderStatus !== "Cancelled")
        .reduce((sum, o) => sum + o.totalAmount, 0);

      // Render KPI Stats
      const statsGrid = document.getElementById("admin-stats-grid");
      statsGrid.innerHTML = `
        <div class="stat-tile"><span>Total Products</span><strong>${products.length}</strong></div>
        <div class="stat-tile"><span>Total Orders</span><strong>${adminAllOrders.length}</strong></div>
        <div class="stat-tile"><span>Total Users</span><strong>${users.length}</strong></div>
        <div class="stat-tile"><span>Pending Orders</span><strong>${pendingCount}</strong></div>
        <div class="stat-tile"><span>Delivered Orders</span><strong>${deliveredCount}</strong></div>
        <div class="stat-tile"><span>Valid Sales</span><strong>$${totalSales.toFixed(2)}</strong></div>
      `;

      renderAdminProducts(products);
      renderAdminOrders(adminAllOrders);
      renderAdminUsers(users);
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }

  function renderAdminProducts(products) {
    const tbody = document.getElementById("admin-products-tbody");
    tbody.innerHTML = "";

    products.forEach((p) => {
      const tr = document.createElement("tr");

      const tdName = document.createElement("td");
      tdName.textContent = p.name;

      const tdCat = document.createElement("td");
      tdCat.textContent = p.category;

      const tdPrice = document.createElement("td");
      tdPrice.textContent = `$${p.price.toFixed(2)}`;

      const tdStock = document.createElement("td");
      tdStock.textContent = p.stock;

      const tdAct = document.createElement("td");
      tdAct.style.display = "flex";
      tdAct.style.gap = "6px";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-outline btn-sm";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => {
        document.getElementById("admin-prod-form-title").textContent = "Edit Product";
        document.getElementById("admin-prod-id").value = p._id;
        document.getElementById("admin-prod-name").value = p.name;
        document.getElementById("admin-prod-category").value = p.category;
        document.getElementById("admin-prod-price").value = p.price;
        document.getElementById("admin-prod-stock").value = p.stock;
        document.getElementById("admin-prod-image").value = p.image;
        document.getElementById("admin-prod-desc").value = p.description;
        document.getElementById("admin-product-form").classList.remove("hidden");
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger btn-sm";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", async () => {
        if (!window.confirm(`Delete product "${p.name}"?`)) return;
        try {
          setLoading(true);
          await API.deleteProduct(p._id);
          toast("Product deleted", "success");
          loadAdminDashboard();
        } catch (err) {
          toast(err.message, "error");
        } finally {
          setLoading(false);
        }
      });

      tdAct.appendChild(editBtn);
      tdAct.appendChild(delBtn);

      tr.appendChild(tdName);
      tr.appendChild(tdCat);
      tr.appendChild(tdPrice);
      tr.appendChild(tdStock);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });
  }

  function renderAdminOrders(orders) {
    const container = document.getElementById("admin-orders-list");
    container.innerHTML = "";

    if (orders.length === 0) {
      container.innerHTML = `<div class="empty-box"><p>No matching orders found.</p></div>`;
      return;
    }

    orders.forEach((order) => {
      const card = document.createElement("div");
      card.className = "order-card";

      const header = document.createElement("div");
      header.className = "order-header";

      const customerName = order.user ? `${order.user.name} (${order.user.email})` : "Customer";
      const left = document.createElement("div");
      left.innerHTML = `<strong>Order #${order._id}</strong><div class="muted-note">Customer: ${customerName} &bull; Total: $${order.totalAmount.toFixed(2)}</div>`;

      const statusSelect = document.createElement("select");
      statusSelect.style.width = "auto";
      ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"].forEach((st) => {
        const opt = document.createElement("option");
        opt.value = st;
        opt.textContent = st;
        if (order.orderStatus === st) opt.selected = true;
        statusSelect.appendChild(opt);
      });

      statusSelect.addEventListener("change", async (e) => {
        try {
          setLoading(true);
          await API.updateOrderStatus(order._id, e.target.value);
          toast("Order status updated", "success");
          loadAdminDashboard();
        } catch (err) {
          toast(err.message, "error");
        } finally {
          setLoading(false);
        }
      });

      header.appendChild(left);
      header.appendChild(statusSelect);

      const addressDiv = document.createElement("div");
      addressDiv.className = "muted-note";
      const s = order.shippingDetails;
      addressDiv.textContent = `Ship to: ${s.fullName}, ${s.address}, ${s.city}, ${s.state} ${s.postalCode} | Phone: ${s.phone}`;

      card.appendChild(header);
      card.appendChild(addressDiv);
      container.appendChild(card);
    });
  }

  function renderAdminUsers(users) {
    const tbody = document.getElementById("admin-users-tbody");
    tbody.innerHTML = "";

    users.forEach((u) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td><strong>${u.role}</strong></td>
        <td>${new Date(u.createdAt).toLocaleDateString()}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  function initAdminEvents() {
    document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".admin-nav-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const tab = btn.dataset.adminTab;
        document.querySelectorAll(".admin-panel").forEach((p) => p.classList.add("hidden"));
        document.getElementById(`admin-tab-${tab}`).classList.remove("hidden");
      });
    });

    const prodForm = document.getElementById("admin-product-form");

    document.getElementById("admin-add-product-btn").addEventListener("click", () => {
      prodForm.reset();
      document.getElementById("admin-prod-id").value = "";
      document.getElementById("admin-prod-form-title").textContent = "Add New Product";
      prodForm.classList.remove("hidden");
    });

    document.getElementById("admin-cancel-prod-btn").addEventListener("click", () => {
      prodForm.classList.add("hidden");
    });

    prodForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("admin-prod-id").value;
      const payload = {
        name: document.getElementById("admin-prod-name").value.trim(),
        category: document.getElementById("admin-prod-category").value,
        price: Number(document.getElementById("admin-prod-price").value),
        stock: Number(document.getElementById("admin-prod-stock").value),
        image: document.getElementById("admin-prod-image").value.trim(),
        description: document.getElementById("admin-prod-desc").value.trim(),
      };

      try {
        setLoading(true);
        if (id) {
          await API.updateProduct(id, payload);
          toast("Product updated", "success");
        } else {
          await API.createProduct(payload);
          toast("Product created", "success");
        }
        prodForm.classList.add("hidden");
        loadAdminDashboard();
      } catch (err) {
        toast(err.message, "error");
      } finally {
        setLoading(false);
      }
    });

    // Admin Order Search & Status Filter
    function filterAdminOrders() {
      const idQuery = document.getElementById("admin-order-search").value.trim().toLowerCase();
      const statusVal = document.getElementById("admin-order-status-filter").value;

      const filtered = adminAllOrders.filter((o) => {
        const matchesId = o._id.toLowerCase().includes(idQuery);
        const matchesStatus = statusVal === "All" || o.orderStatus === statusVal;
        return matchesId && matchesStatus;
      });
      renderAdminOrders(filtered);
    }

    document.getElementById("admin-order-search").addEventListener("input", filterAdminOrders);
    document.getElementById("admin-order-status-filter").addEventListener("change", filterAdminOrders);
  }

  async function init() {
    document.getElementById("footer-year").textContent = new Date().getFullYear();

    document.body.addEventListener("click", (e) => {
      const target = e.target.closest("[data-view]");
      if (target) {
        e.preventDefault();
        switchView(target.dataset.view);
      }
    });

    Auth.init();
    Products.init();
    Cart.load();
    Checkout.init();
    initAdminEvents();

    // Restore authenticated session via HTTP-only cookie
    try {
      setLoading(true);
      const res = await API.getMe();
      Auth.setUser(res.user);
    } catch {
      Auth.setUser(null);
    } finally {
      setLoading(false);
    }

    switchView("home");
  }

  document.addEventListener("DOMContentLoaded", init);

  return {
    setLoading,
    toast,
    switchView,
  };
})();