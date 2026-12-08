const API = (() => {
  async function request(url, options = {}) {
    const config = {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      credentials: "include",
    };

    if (options.body) {
      config.body = JSON.stringify(options.body);
    }

    const response = await fetch(`/api${url}`, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(data.message || "API request failed");
      error.status = response.status;
      throw error;
    }

    return data;
  }

  return {
    // Auth
    register: (body) => request("/auth/register", { method: "POST", body }),
    login: (body) => request("/auth/login", { method: "POST", body }),
    logout: () => request("/auth/logout", { method: "POST" }),
    getMe: () => request("/auth/me"),
    getUsers: () => request("/auth/users"),

    // Products
    getProducts: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/products${query ? `?${query}` : ""}`);
    },
    getProductById: (id) => request(`/products/${id}`),
    createProduct: (body) => request("/products", { method: "POST", body }),
    updateProduct: (id, body) => request(`/products/${id}`, { method: "PUT", body }),
    deleteProduct: (id) => request(`/products/${id}`, { method: "DELETE" }),

    // Orders
    createOrder: (body) => request("/orders", { method: "POST", body }),
    getMyOrders: () => request("/orders/my-orders"),
    getAllOrders: (status = "All") =>
      request(`/orders${status !== "All" ? `?status=${encodeURIComponent(status)}` : ""}`),
    updateOrderStatus: (id, orderStatus) =>
      request(`/orders/${id}/status`, { method: "PUT", body: { orderStatus } }),
  };
})();