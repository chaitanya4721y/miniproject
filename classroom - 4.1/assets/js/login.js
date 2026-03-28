// login.js
// Firebase Auth handling
// Dependency: firebase-config.js must be loaded as module before this or expose globals

(() => {
  // === Grab DOM elements ===
  const emailEl = document.getElementById("email");
  const pwdEl = document.getElementById("password");
  const spinnerEl = document.getElementById("spinner");
  const errorEl = document.getElementById("error");
  const loginBtn = document.getElementById("loginBtn");

  // --- helpers ---
  const setLoading = (isLoading) => {
    if (spinnerEl) spinnerEl.style.display = isLoading ? "block" : "none";
    if (loginBtn) {
      loginBtn.disabled = isLoading;
      loginBtn.innerText = isLoading ? "Signing in..." : "Sign in";
    }
  };

  const showError = (msg) => {
    if (!errorEl) return;
    if (!msg) {
      errorEl.style.display = "none";
      errorEl.innerHTML = "";
      return;
    }
    errorEl.style.display = "block";

    // Amazon style error header
    errorEl.innerHTML = `
        <h4><i class="fa-solid fa-circle-exclamation"></i> There was a problem</h4>
        <span>${msg}</span>
    `;
  };

  const sanitize = (s) => (s || "").trim();

  // Toggle password
  window.togglePassword = function () {
    if (!pwdEl) return;
    const isHidden = pwdEl.type === "password";
    pwdEl.type = isHidden ? "text" : "password";
    const btn = document.querySelector(".toggle-password");
    if (btn) btn.textContent = isHidden ? "Hide" : "Show";
  }

  // Redirect preference
  function getRedirectTarget() {
    const fromSession = sessionStorage.getItem("redirectAfterLogin");
    if (fromSession) return fromSession;
    const url = new URL(window.location.href);
    const q = url.searchParams.get("redirect");
    return q || "index.html";
  }

  async function doLogin() {
    showError("");
    setLoading(true);

    if (!window.auth) {
      setLoading(false);
      alert("System Error: Firebase not initialized. Please refresh.");
      return;
    }

    let email = sanitize(emailEl && emailEl.value);
    const password = sanitize(pwdEl && pwdEl.value);

    // --- Admin Credential Mapping ---
    if (email === 'admin') {
      email = 'admin@internal.store'; // Map 'admin' to hidden email
    }

    if (!email || !password) {
      setLoading(false);
      showError("Please enter your email and password.");
      return;
    }

    try {
      // Firebase Sign In
      const { signInWithEmailAndPassword } = window.FirebaseAuth;
      const userCredential = await signInWithEmailAndPassword(window.auth, email, password);
      const user = userCredential.user;

      setLoading(false);

      // Store session info (Firebase handles this automatically, but for compatibility...)
      localStorage.setItem("sb-user", JSON.stringify({
        id: user.uid,
        email: user.email,
        user_metadata: { full_name: user.displayName }
      }));

      // Redirect
      const target = getRedirectTarget();
      sessionStorage.removeItem("redirectAfterLogin");
      window.location.href = target;

    } catch (error) {
      setLoading(false);
      console.error("Login error:", error);

      let msg = (error.message || "").toLowerCase();
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        showError("We cannot find an account with that email address, or the password is incorrect.");
      } else if (error.code === 'auth/too-many-requests') {
        showError("Too many failed attempts. Please try again later.");
      } else {
        showError(error.message || "An unexpected error occurred.");
      }
    }
  }

  if (loginBtn) {
    loginBtn.addEventListener("click", doLogin);
  }

  window.login = doLogin;

  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const active = document.activeElement;
      if (active === emailEl || active === pwdEl) {
        doLogin();
      }
    }
  });
})();
