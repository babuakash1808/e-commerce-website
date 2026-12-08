const Products = (() => {
  let cachedProducts = [];

  function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const imgWrap = document.createElement("div");
    imgWrap.className = "product-img-wrap";

    const img = document.createElement("img");
    img.className = "product-img";
    img.src = product.image;
    img.alt = product.name;
    img.loading = "lazy";
    img.onerror = function () {
      this.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='100%' height='100%' fill='%23e2e8f0'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%2364748b'>Image Unavailable</text></svg>";
    };

    const catPill = document.createElement("span");
    catPill.className = "cat-pill";
    catPill.textContent = product.category;

    imgWrap.appendChild(img);
    imgWrap.appendChild(catPill);

    const body = document.createElement("div");
    body.className = "product-body";

    const title = document.createElement("h3");
    title.className = "product-title";
    title.textContent = product.name;

    const stock = document.createElement("div");
    stock.className = `stock-tag ${product.stock > 0 ? "in-stock" : "out-stock"}`;
    stock.textContent = product.stock > 0 ? `In Stock (${product.stock} available)` : "Out of Stock";

    const foot = document.createElement("div");
    foot.className = "product-foot";

    const price = document.createElement("span");
    price.className = "price-text";
    price.textContent = `$${product.price.toFixed(2)}`;

    const btns = document.createElement("div");
    btns.className = "card-btns";

    const detailBtn = document.createElement("button");
    detailBtn.type = "button";
    detailBtn.className = "btn btn-outline btn-sm";
    detailBtn.textContent = "Details";
    detailBtn.addEventListener("click", () => viewProductDetails(product._id));

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-primary btn-sm";
    addBtn.textContent = "Add";
    addBtn.disabled = product.stock <= 0;
    addBtn.addEventListener("click", () => Cart.addItem(product, 1));

    btns.appendChild(detailBtn);
    btns.appendChild(addBtn);

    foot.appendChild(price);
    foot.appendChild(btns);

    body.appendChild(title);
    body.appendChild(stock);
    body.appendChild(foot);

    card.appendChild(imgWrap);
    card.appendChild(body);
    return card;
  }

  async function loadCatalog() {
    const search = document.getElementById("catalog-search").value.trim();
    const category = document.getElementById("catalog-category").value;
    const sort = document.getElementById("catalog-sort").value;

    try {
      App.setLoading(true);
      const res = await API.getProducts({ search, category, sort });
      cachedProducts = res.data || [];

      const grid = document.getElementById("catalog-grid");
      const empty = document.getElementById("catalog-empty");
      grid.innerHTML = "";

      if (cachedProducts.length === 0) {
        empty.classList.remove("hidden");
      } else {
        empty.classList.add("hidden");
        cachedProducts.forEach((p) => grid.appendChild(createProductCard(p)));
      }
    } catch (err) {
      App.toast(err.message, "error");
    } finally {
      App.setLoading(false);
    }
  }

  async function loadFeatured() {
    try {
      const res = await API.getProducts();
      const featuredGrid = document.getElementById("featured-grid");
      featuredGrid.innerHTML = "";
      (res.data || []).slice(0, 4).forEach((p) => {
        featuredGrid.appendChild(createProductCard(p));
      });
    } catch (err) {
      console.error("Failed to load featured products:", err.message);
    }
  }

  async function viewProductDetails(productId) {
    try {
      App.setLoading(true);
      const res = await API.getProductById(productId);
      const product = res.data;

      const container = document.getElementById("product-detail-container");
      container.innerHTML = "";

      const card = document.createElement("div");
      card.className = "card detail-grid";

      const img = document.createElement("img");
      img.className = "detail-img";
      img.src = product.image;
      img.alt = product.name;

      const info = document.createElement("div");
      info.style.display = "flex";
      info.style.flexDirection = "column";
      info.style.gap = "14px";

      const cat = document.createElement("span");
      cat.className = "hero-badge";
      cat.style.width = "fit-content";
      cat.textContent = product.category;

      const title = document.createElement("h2");
      title.textContent = product.name;

      const price = document.createElement("div");
      price.style.fontSize = "1.8rem";
      price.style.fontWeight = "800";
      price.textContent = `$${product.price.toFixed(2)}`;

      const stock = document.createElement("div");
      stock.className = `stock-tag ${product.stock > 0 ? "in-stock" : "out-stock"}`;
      stock.textContent = product.stock > 0 ? `Available Stock: ${product.stock}` : "Currently Out of Stock";

      const desc = document.createElement("p");
      desc.style.color = "var(--text-muted)";
      desc.textContent = product.description;

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn btn-primary";
      addBtn.textContent = product.stock > 0 ? "Add to Shopping Cart" : "Out of Stock";
      addBtn.disabled = product.stock <= 0;
      addBtn.addEventListener("click", () => Cart.addItem(product, 1));

      info.appendChild(cat);
      info.appendChild(title);
      info.appendChild(price);
      info.appendChild(stock);
      info.appendChild(desc);
      info.appendChild(addBtn);

      card.appendChild(img);
      card.appendChild(info);
      container.appendChild(card);

      App.switchView("product-detail");
    } catch (err) {
      App.toast(err.message, "error");
    } finally {
      App.setLoading(false);
    }
  }

  function init() {
    let searchTimer;
    document.getElementById("catalog-search").addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(loadCatalog, 250);
    });

    document.getElementById("catalog-category").addEventListener("change", loadCatalog);
    document.getElementById("catalog-sort").addEventListener("change", loadCatalog);

    document.getElementById("catalog-reset").addEventListener("click", () => {
      document.getElementById("catalog-search").value = "";
      document.getElementById("catalog-category").value = "All";
      document.getElementById("catalog-sort").value = "newest";
      loadCatalog();
    });
  }

  return {
    init,
    loadCatalog,
    loadFeatured,
  };
})();