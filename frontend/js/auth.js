const Auth = (() => {
  let currentUser = null;

  function getUser() {
    return currentUser;
  }

  function setUser(user) {
    currentUser = user;
    updateNavbarAuth();
  }

  function updateNavbarAuth() {
    const guestActions = document.getElementById("guest-actions");
    const userActions = document.getElementById("user-actions");
    const navUserName = document.getElementById("nav-user-name");

    document.querySelectorAll(".auth-only").forEach((el) => {
      el.classList.toggle("hidden", !currentUser);
    });

    document.querySelectorAll(".admin-only").forEach((el) => {
      el.classList.toggle("hidden", !(currentUser && currentUser.role === "Admin"));
    });

    if (currentUser) {
      guestActions.classList.add("hidden");
      userActions.classList.remove("hidden");
      navUserName.textContent = `${currentUser.name} (${currentUser.role})`;
    } else {
      guestActions.classList.remove("hidden");
      userActions.classList.add("hidden");
    }
  }

  function init() {
    const authTabs = document.querySelectorAll(".auth-tab");
    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");

    authTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        authTabs.forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        const mode = tab.dataset.authMode;
        loginForm.classList.toggle("hidden", mode !== "login");
        registerForm.classList.toggle("hidden", mode !== "register");
      });
    });

    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("login-email").value.trim();
      const password = document.getElementById("login-password").value;

      try {
        App.setLoading(true);
        const res = await API.login({ email, password });
        setUser(res.user);
        loginForm.reset();
        App.toast(`Welcome back, ${res.user.name}!`, "success");
        App.switchView(res.user.role === "Admin" ? "admin" : "catalog");
      } catch (err) {
        App.toast(err.message, "error");
      } finally {
        App.setLoading(false);
      }
    });

    registerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("reg-name").value.trim();
      const email = document.getElementById("reg-email").value.trim();
      const password = document.getElementById("reg-password").value;
      const confirmPassword = document.getElementById("reg-confirm").value;

      if (password !== confirmPassword) {
        App.toast("Passwords do not match", "error");
        return;
      }

      try {
        App.setLoading(true);
        const res = await API.register({ name, email, password, confirmPassword });
        setUser(res.user);
        registerForm.reset();
        App.toast("Registration successful!", "success");
        App.switchView("catalog");
      } catch (err) {
        App.toast(err.message, "error");
      } finally {
        App.setLoading(false);
      }
    });

    document.getElementById("logout-btn").addEventListener("click", async () => {
      try {
        App.setLoading(true);
        await API.logout();
        setUser(null);
        App.toast("Signed out successfully", "success");
        App.switchView("login");
      } catch (err) {
        App.toast(err.message, "error");
      } finally {
        App.setLoading(false);
      }
    });
  }

  return {
    init,
    getUser,
    setUser,
  };
})();