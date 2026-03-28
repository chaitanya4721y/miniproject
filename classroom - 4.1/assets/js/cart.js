// ===================== Firebase Client =====================
// Relies on window.db and window.auth from firebase-config.js
// No local initialization needed if firebase-config is loaded.
if (!window.db || !window.auth) {
  console.warn("Firebase not fully initialized when cart.js loaded.");
}

// ===================== Helpers =====================
function escapeHtml(s = "") {
  return String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

// Use getUser to read the current logged-in user (Firebase)
async function getCurrentUser() {
  try {
    if (!window.auth) return null;

    // Check if user is already loaded
    if (window.auth.currentUser) return window.auth.currentUser;

    // Wait for auth state?
    // For simpler sync usage in UI, we might return null if not ready, 
    // but ideally we await a promise if we are performing an action.
    // Here we return a promise or null. Usage sites await it?
    // The existing code acts async.

    return new Promise(resolve => {
      const unsubscribe = window.auth.onAuthStateChanged(user => {
        unsubscribe();
        resolve(user);
      });
    });

  } catch (err) {
    console.error("getCurrentUser error", err);
    return null;
  }
}

// ===================== Pure Utility Functions (Exportable for Testing) =====================
function calcTotals(items, promo = null) {
  let subtotal = 0, qty = 0;
  items.forEach(it => {
    const price = parseFloat(String(it.price || 0).replace(/[^0-9.\-]+/g, '')) || 0;
    const q = Number(it.quantity || 1) || 1;
    subtotal += price * q;
    qty += q;
  });
  let shipping = subtotal >= 50 ? 0 : 5;
  let discount = 0;
  if (promo && promo.type === 'percent') discount = subtotal * (promo.value / 100);
  if (promo && promo.type === 'fixed') discount = Math.min(promo.value, subtotal);
  const total = Math.max(0, subtotal + shipping - discount);
  return { subtotal, shipping, discount, total, qty };
}

function validatePhoneNumber(value) {
  const digits = value.replace(/[^0-9]/g, '');
  if (digits.length === 0) return 'Please enter your mobile number.';
  if (digits.length !== 10) return 'Phone number must be exactly 10 digits.';
  // Block sequential patterns like 1234567890, 0987654321
  const sequential = '1234567890';
  const reverseSeq = '0987654321';
  if (sequential.includes(digits) || reverseSeq.includes(digits)) return 'Please enter a valid phone number. Sequential numbers are not allowed.';
  // Block all same digits like 1111111111, 9999999999
  if (/^(.)\1{9}$/.test(digits)) return 'Please enter a valid phone number. Repeated digits are not allowed.';
  // Block simple repeating patterns like 1212121212, 1231231231
  const twoChar = digits.slice(0, 2);
  if (twoChar.repeat(5) === digits) return 'Please enter a valid phone number. Repeating patterns are not allowed.';
  return true; // valid
}

// Export for Jest testing (without breaking browser)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { calcTotals, validatePhoneNumber };
}



// ===================== Load Cart Items =====================
function loadCart() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const cartItemsContainer = document.getElementById("cart-items");
  if (!cartItemsContainer) return;

  cartItemsContainer.innerHTML = "";

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = "<p>Your cart is empty.</p>";
    const checkoutBtn = document.getElementById("checkout-btn");
    if (checkoutBtn) checkoutBtn.disabled = true;
    updateSummary();
    return;
  }

  cart.forEach((item, index) => {
    const productElem = document.createElement("div");
    productElem.classList.add("cart-item");
    productElem.innerHTML = `
      <img src="${escapeHtml(item.img || '')}" alt="${escapeHtml(item.name || '')}" class="cart-img">
      <div class="cart-details">
        <h3>${escapeHtml(item.name || 'Unnamed product')}</h3>
        <p class="price">${escapeHtml(item.price || '$0.00')}</p>
        <div class="quantity-controls">
          <button class="qty-btn decrease">-</button>
          <span class="qty">${item.quantity || 1}</span>
          <button class="qty-btn increase">+</button>
        </div>
        <button class="remove-btn">Remove</button>
      </div>
    `;
    cartItemsContainer.appendChild(productElem);

    // Decrease
    productElem.querySelector(".decrease").addEventListener("click", () => {
      const cartNow = JSON.parse(localStorage.getItem("cart")) || [];
      if (!cartNow[index]) return;
      if (cartNow[index].quantity > 1) cartNow[index].quantity--;
      else cartNow.splice(index, 1);
      localStorage.setItem("cart", JSON.stringify(cartNow));
      loadCart();
      updateSummary();
    });

    // Increase
    productElem.querySelector(".increase").addEventListener("click", () => {
      const cartNow = JSON.parse(localStorage.getItem("cart")) || [];
      if (!cartNow[index]) return;
      cartNow[index].quantity = (cartNow[index].quantity || 1) + 1;
      localStorage.setItem("cart", JSON.stringify(cartNow));
      loadCart();
      updateSummary();
    });

    // Remove
    productElem.querySelector(".remove-btn").addEventListener("click", () => {
      const cartNow = JSON.parse(localStorage.getItem("cart")) || [];
      cartNow.splice(index, 1);
      localStorage.setItem("cart", JSON.stringify(cartNow));
      loadCart();
      updateSummary();
    });
  });

  const checkoutBtn = document.getElementById("checkout-btn");
  if (checkoutBtn) checkoutBtn.disabled = false;
  updateSummary();
}

// ===================== Update Summary Box =====================
function updateSummary() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const summaryItems = document.getElementById("summary-items");
  const totalItemsElem = document.getElementById("summary-total-items");
  const subtotalElem = document.getElementById("summary-subtotal");
  const totalElem = document.getElementById("summary-total");
  const shippingElem = document.getElementById("summary-shipping");

  if (!summaryItems || !totalItemsElem || !subtotalElem || !totalElem || !shippingElem) return;

  summaryItems.innerHTML = "";

  if (cart.length === 0) {
    summaryItems.innerHTML = "<p>Your cart is empty.</p>";
    totalItemsElem.textContent = "0";
    subtotalElem.textContent = "₹0";
    shippingElem.textContent = "₹0";
    totalElem.textContent = "₹0";
    return;
  }

  let subtotal = 0;
  let totalItems = 0;

  cart.forEach(item => {
    const qty = Number(item.quantity || 1);
    const price = parseFloat(String(item.price || "0").replace(/[^0-9.\-]+/g, "")) || 0;
    const itemSubtotal = (price * qty);

    const itemDiv = document.createElement("div");
    itemDiv.classList.add("summary-item");
    itemDiv.innerHTML = `
      <img src="${escapeHtml(item.img || '')}" alt="${escapeHtml(item.name || '')}">
      <div class="summary-details">
        <h4>${escapeHtml(item.name || 'Unnamed')}</h4>
        <p>₹${price.toLocaleString('en-IN')} x ${qty} = <strong>₹${itemSubtotal.toLocaleString('en-IN')}</strong></p>
      </div>
    `;
    summaryItems.appendChild(itemDiv);

    subtotal += itemSubtotal;
    totalItems += qty;
  });

  const shipping = subtotal >= 50 ? 0 : 5;
  totalItemsElem.textContent = totalItems;
  subtotalElem.textContent = `₹${subtotal.toLocaleString('en-IN')}`;
  shippingElem.textContent = shipping === 0 ? "Free" : `₹${shipping.toLocaleString('en-IN')}`;
  totalElem.textContent = `₹${(subtotal + shipping).toLocaleString('en-IN')}`;
}

// ===================== Checkout Button wiring (will open overlay) =====================
async function handleCheckoutClick() {
  const user = await getCurrentUser();
  if (!user) {
    console.log("User not logged in, redirecting to login with return URL");
    // include redirect so login can send back
    const currentPage = encodeURIComponent(window.location.href);
    window.location.href = `login.html?redirect=${currentPage}`;
    return;
  }
  showOrderForm(user);
}

// ===================== Show Checkout Form (production-grade overlay) =====================
async function showOrderForm(user) {
  // remove existing overlay if any
  const existing = document.querySelector(".checkout-overlay");
  if (existing) existing.remove();

  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  if (!cart.length) {
    alert("Your cart is empty.");
    return;
  }

  // totals calculator moved to global scope for testing

  // build overlay DOM
  const overlay = document.createElement("div");
  overlay.className = "checkout-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");

  overlay.innerHTML = `
    <div class="checkout-panel" role="document">
      <div class="checkout-header">
        <div class="checkout-title">Checkout — Review & Pay</div>
        <button class="checkout-close" aria-label="Close checkout overlay">&times;</button>
      </div>

      <div class="checkout-left">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <div class="section-title">Shipping address</div>
          <div class="small-muted">Signed in as <strong>${escapeHtml(user.email)}</strong></div>
        </div>

        <form class="checkout-form" id="checkout-form" novalidate>
          <div class="form-group" style="grid-column:1 / -1">
            <label for="co_fullname">Full name</label>
            <input id="co_fullname" name="fullName" required placeholder="${escapeHtml(user.user_metadata?.full_name || '')}" />
          </div>

          <div class="form-group">
            <label for="co_phone">Phone</label>
            <input id="co_phone" name="phone" required placeholder="Enter 10-digit mobile number" maxlength="10" inputmode="numeric" autocomplete="tel" />
            <div id="co_phone_error" style="display:none;margin-top:6px;padding:8px 12px;background:#fff0f0;border:1px solid #d0021b;border-left:4px solid #d0021b;border-radius:4px;font-size:12px;color:#c40000;display:none;"><i class="fa-solid fa-circle-exclamation" style="margin-right:6px"></i><span id="co_phone_error_text"></span></div>
          </div>

          <div class="form-group">
            <label for="co_email">Email</label>
            <input id="co_email" name="email" type="email" required value="${escapeHtml(user.email)}" />
            <div id="co_email_error" style="display:none;margin-top:6px;padding:8px 12px;background:#fff0f0;border:1px solid #d0021b;border-left:4px solid #d0021b;border-radius:4px;font-size:12px;color:#c40000;"><i class="fa-solid fa-circle-exclamation" style="margin-right:6px"></i><span id="co_email_error_text"></span></div>
          </div>

          <div class="form-group" style="grid-column:1 / -1">
            <label for="co_address">Address</label>
            <textarea id="co_address" name="address" required placeholder="House / Street / City / ZIP"></textarea>
          </div>

          <div class="form-group">
            <label for="co_city">City</label>
            <input id="co_city" name="city" placeholder="City" />
          </div>

          <div class="form-group">
            <label for="co_zip">ZIP / PIN</label>
            <input id="co_zip" name="zip" placeholder="Postal code" />
          </div>

          <div class="form-group" style="grid-column:1 / -1">
            <label>Shipping method</label>
            <div class="field-inline">
              <label><input type="radio" name="shipping" value="standard" checked/> Standard (2–5 days)</label>
              <label style="margin-left:12px"><input type="radio" name="shipping" value="express" /> Express (1–2 days +₹450)</label>
            </div>
          </div>

          <div class="coupon-row">
            <input id="co_coupon" placeholder="Promo code" />
            <button type="button" class="apply-coupon" id="apply-coupon">Apply</button>
            <div id="coupon-feedback" class="muted" style="margin-left:8px"></div>
          </div>

          <div id="payment-method-container"></div>

          <div class="checkout-actions">
            <div style="flex:1">
              <div class="small-muted">Secure checkout — your payment is encrypted</div>
            </div>
            <div style="flex-basis:320px; text-align:right">
              <div class="small-muted">Order subtotal</div>
              <div id="co_subtotal" style="font-weight:800;font-size:18px;margin-top:6px">₹0</div>
            </div>
          </div>

          <button type="submit" class="place-order-btn" id="place-order-btn" disabled>Place order • Pay</button>
        </form>
      </div>

      <aside class="checkout-right" aria-label="Order summary">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div style="font-weight:800;font-size:16px">Order summary</div>
          <div class="muted" id="co_items_count">0 items</div>
        </div>
        <div id="co_items_list" style="display:flex;flex-direction:column;gap:10px;margin-top:12px"></div>

        <div style="margin-top:12px" class="summary-block">
          <div style="color:#666">Subtotal</div><div id="co_sub_val" class="review-sub">₹0</div>
        </div>
        <div class="summary-row">
          <div style="color:#666">Shipping</div><div id="co_ship">₹0</div>
        </div>
        <div class="summary-row">
          <div style="color:#666">Discount</div><div id="co_discount">-₹0</div>
        </div>

        <div class="summary-total">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div style="font-weight:800">Total</div>
            <div id="co_total" style="font-size:20px;font-weight:900">₹0</div>
          </div>
        </div>

        <div style="margin-top:8px">
          <div class="small-muted">Have a question? <a href="mailto:ahinavechaitanya6@gmail.com">ahinavechaitanya6@gmail.com</a></div>
        </div>

      </aside>
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.classList.add("no-scroll");

  // Initialize Payment System
  if (window.PaymentSimulator) {
    window.PaymentSimulator.render('#payment-method-container');
  }

  // Initialize Demo Payment Widget (new isolated system)
  if (window.demoPay) {
    window.demoPay.init('#payment-method-container');
  }

  // Focus trap and key handling
  const focusableSelector = 'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])';
  const focusables = Array.from(overlay.querySelectorAll(focusableSelector));
  const firstFocusable = focusables[0];
  const lastFocusable = focusables[focusables.length - 1];
  if (firstFocusable) firstFocusable.focus();

  function trapFocus(e) {
    if (e.key === "Tab") {
      if (e.shiftKey) {
        if (document.activeElement === firstFocusable) { e.preventDefault(); lastFocusable.focus(); }
      } else {
        if (document.activeElement === lastFocusable) { e.preventDefault(); firstFocusable.focus(); }
      }
    } else if (e.key === "Escape") {
      closeOverlay();
    }
  }
  overlay.addEventListener("keydown", trapFocus);

  function closeOverlay() {
    overlay.removeEventListener("keydown", trapFocus);
    overlay.remove();
    document.body.classList.remove("no-scroll");
  }

  overlay.querySelector(".checkout-close").addEventListener("click", closeOverlay);
  overlay.addEventListener("click", (ev) => { if (ev.target === overlay) closeOverlay(); });

  // Render items into order review
  const itemsList = overlay.querySelector("#co_items_list");
  function renderItems() {
    itemsList.innerHTML = "";
    cart.forEach((it) => {
      const price = parseFloat(String(it.price || 0).replace(/[^0-9.\-]+/g, "")) || 0;
      const qty = Number(it.quantity || 1) || 1;
      const subtotal = (price * qty).toFixed(2);
      const itemEl = document.createElement("div");
      itemEl.className = "review-item";
      itemEl.innerHTML = `
        <img src="${escapeHtml(it.img || '')}" alt="${escapeHtml(it.name || '')}"/>
        <div class="review-details">
          <div class="name">${escapeHtml(it.name || '')}</div>
          <div class="meta">${qty} × ₹${price.toLocaleString('en-IN')}</div>
        </div>
        <div class="review-sub">₹${Number(subtotal).toLocaleString('en-IN')}</div>
      `;
      itemsList.appendChild(itemEl);
    });
  }

  let appliedPromo = null;
  function refreshTotals(shippingMethod = "standard") {
    const { subtotal, shipping, discount, total, qty } = calcTotals(cart, appliedPromo);
    let ship = shipping;
    if (shippingMethod === "express") ship += 7;
    const totalWithShip = Math.max(0, subtotal + ship - discount);

    overlay.querySelector("#co_items_count").textContent = `${qty} items`;
    overlay.querySelector("#co_sub_val").textContent = `₹${subtotal.toLocaleString('en-IN')}`;
    overlay.querySelector("#co_subtotal").textContent = `₹${subtotal.toLocaleString('en-IN')}`;
    overlay.querySelector("#co_ship").textContent = ship === 0 ? "Free" : `₹${ship.toLocaleString('en-IN')}`;
    overlay.querySelector("#co_discount").textContent = discount === 0 ? "-₹0" : `-₹${Number(discount).toLocaleString('en-IN')}`;
    overlay.querySelector("#co_total").textContent = `₹${totalWithShip.toLocaleString('en-IN')}`;

    const placeBtn = overlay.querySelector("#place-order-btn");
    const addressVal = overlay.querySelector("#co_address").value.trim();
    const phoneVal = overlay.querySelector("#co_phone").value.trim();
    const phoneValid = validatePhoneNumber(phoneVal) === true;
    if (addressVal.length >= 5 && phoneValid && cart.length > 0) placeBtn.disabled = false;
    else placeBtn.disabled = true;
  }

  renderItems();
  refreshTotals();

  // form listeners
  const form = overlay.querySelector("#checkout-form");
  form.shipping?.forEach?.((r) => r.addEventListener("change", () => refreshTotals(form.shipping.value)));

  overlay.querySelector("#apply-coupon").addEventListener("click", async () => {
    const code = overlay.querySelector("#co_coupon").value.trim().toUpperCase();
    const feedback = overlay.querySelector("#coupon-feedback");
    const applyBtn = overlay.querySelector("#apply-coupon");

    if (!code) { feedback.textContent = "Enter a code"; return; }

    applyBtn.disabled = true;
    feedback.textContent = "Verifying...";

    try {
      if (!window.db) {
        feedback.textContent = "Database not connected";
        applyBtn.disabled = false;
        return;
      }

      const { collection, query, where, getDocs, limit } = window.Firestore;

      // Simplify query to just match code (avoid index issues)
      const q = query(
        collection(window.db, 'promo_codes'),
        where('code', '==', code),
        limit(1)
      );

      const snapshot = await getDocs(q);
      let promo = snapshot.empty ? null : snapshot.docs[0].data();

      // Check active status manually
      if (promo && promo.is_active === false) {
        promo = null;
      }

      if (!promo) {
        feedback.textContent = "Invalid or expired code";
        appliedPromo = null;
      } else {
        // Check min order value
        const { subtotal } = calcTotals(cart);
        if (promo.min_order_amount && subtotal < promo.min_order_amount) {
          feedback.textContent = `Min order ₹${promo.min_order_amount} required`;
          appliedPromo = null;
        } else {
          // Valid - check expiration
          const now = new Date();
          const exp = promo.expires_at ? new Date(promo.expires_at) : null;

          if (exp && now > exp) {
            feedback.textContent = "Code expired";
            appliedPromo = null;
          } else {
            // Determine discount type and value from columns
            const discountType = promo.discount_percent > 0 ? 'percent' : 'fixed';
            const discountValue = promo.discount_percent > 0 ? promo.discount_percent : Number(promo.discount_amount);
            appliedPromo = { code: promo.code, type: discountType, value: discountValue };
            feedback.textContent = `Applied: ${promo.code}`;
            if (window.Toast) window.Toast.success(`${promo.code} Applied!`);
          }
        }
      }
    } catch (err) {
      console.error(err);
      feedback.textContent = "Error verifying code";
    } finally {
      applyBtn.disabled = false;
      refreshTotals(form.shipping.value);
    }
  });

  // Phone Validation moved to global scope for testing

  // ===================== Real-time Phone Validation =====================
  const phoneInput = overlay.querySelector('#co_phone');
  const phoneErrorDiv = overlay.querySelector('#co_phone_error');
  const phoneErrorText = overlay.querySelector('#co_phone_error_text');
  const otherFields = ['#co_email', '#co_address', '#co_city', '#co_zip'];

  function showPhoneError(msg) {
    phoneErrorDiv.style.display = 'block';
    phoneErrorText.textContent = msg;
    phoneInput.style.border = '2px solid #d0021b';
    phoneInput.style.boxShadow = '0 0 4px rgba(208,2,27,0.3)';
    // Disable other form fields
    otherFields.forEach(sel => {
      const el = overlay.querySelector(sel);
      if (el) { el.disabled = true; el.style.opacity = '0.5'; el.style.pointerEvents = 'none'; }
    });
  }

  function clearPhoneError() {
    phoneErrorDiv.style.display = 'none';
    phoneErrorText.textContent = '';
    phoneInput.style.border = '';
    phoneInput.style.boxShadow = '';
    // Enable other form fields
    otherFields.forEach(sel => {
      const el = overlay.querySelector(sel);
      if (el) { el.disabled = false; el.style.opacity = '1'; el.style.pointerEvents = ''; }
    });
  }

  // Only allow digits in phone field
  phoneInput.addEventListener('keypress', (e) => {
    if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'Tab' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') {
      e.preventDefault();
    }
  });

  phoneInput.addEventListener('input', () => {
    // Strip any non-digit characters
    phoneInput.value = phoneInput.value.replace(/[^0-9]/g, '');
    const val = phoneInput.value;
    if (val.length === 0) {
      clearPhoneError();
      // Still disable other fields since phone is required
      otherFields.forEach(sel => {
        const el = overlay.querySelector(sel);
        if (el) { el.disabled = true; el.style.opacity = '0.5'; el.style.pointerEvents = 'none'; }
      });
    } else if (val.length === 10) {
      // Only validate fully when 10 digits are entered
      const result = validatePhoneNumber(val);
      if (result === true) {
        clearPhoneError();
      } else {
        showPhoneError(result);
      }
    } else {
      // While still typing (less than 10 digits), clear any previous error and keep fields disabled
      clearPhoneError();
      otherFields.forEach(sel => {
        const el = overlay.querySelector(sel);
        if (el) { el.disabled = true; el.style.opacity = '0.5'; el.style.pointerEvents = 'none'; }
      });
    }
    refreshTotals(form.shipping.value);
  });

  // Validate on blur too
  phoneInput.addEventListener('blur', () => {
    const val = phoneInput.value.trim();
    if (val.length > 0) {
      const result = validatePhoneNumber(val);
      if (result !== true) showPhoneError(result);
    } else if (val.length === 0) {
      showPhoneError('Please enter your mobile number.');
    }
  });

  // Initially disable other fields until phone is valid
  otherFields.forEach(sel => {
    const el = overlay.querySelector(sel);
    if (el && !phoneInput.value.trim()) { el.disabled = true; el.style.opacity = '0.5'; el.style.pointerEvents = 'none'; }
  });

  ["#co_address", "#co_fullname"].forEach(sel => {
    const el = overlay.querySelector(sel);
    if (el) el.addEventListener("input", () => refreshTotals(form.shipping.value));
  });

  // ===================== Email Validation =====================
  const emailInput = overlay.querySelector('#co_email');
  const emailErrorDiv = overlay.querySelector('#co_email_error');
  const emailErrorText = overlay.querySelector('#co_email_error_text');

  function showEmailError(msg) {
    emailErrorDiv.style.display = 'block';
    emailErrorText.textContent = msg;
    emailInput.style.border = '2px solid #d0021b';
    emailInput.style.boxShadow = '0 0 4px rgba(208,2,27,0.3)';
  }

  function clearEmailError() {
    emailErrorDiv.style.display = 'none';
    emailErrorText.textContent = '';
    emailInput.style.border = '';
    emailInput.style.boxShadow = '';
  }

  function validateEmail(val) {
    val = val.trim().toLowerCase();
    if (!val) return 'Please enter your email address.';
    if (val === 'admin@internal.store') return true;
    if (!val.endsWith('@gmail.com')) return 'Only @gmail.com email addresses are allowed.';
    if (val === '@gmail.com') return 'Please enter a valid email address.';
    return true;
  }

  emailInput.addEventListener('input', () => {
    const val = emailInput.value.trim();
    if (val.length > 0) {
      const result = validateEmail(val);
      if (result === true) {
        clearEmailError();
      } else {
        showEmailError(result);
      }
    } else {
      clearEmailError();
    }
  });

  emailInput.addEventListener('blur', () => {
    const val = emailInput.value.trim();
    if (val.length > 0) {
      const result = validateEmail(val);
      if (result !== true) showEmailError(result);
    }
  });

  // submit
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    console.log('=== FORM SUBMIT HANDLER TRIGGERED ===');

    // --- Validate Phone Number (must be valid 10-digit mobile, no sequential/repeated) ---
    const phoneVal = overlay.querySelector("#co_phone").value.trim();
    const phoneResult = validatePhoneNumber(phoneVal);
    if (phoneResult !== true) {
      showPhoneError(phoneResult);
      overlay.querySelector("#co_phone").focus();
      return;
    }

    // --- Validate Email (only @gmail.com allowed, except admin@internal.store) ---
    const emailVal = overlay.querySelector("#co_email").value.trim().toLowerCase();
    const emailResult = validateEmail(emailVal);
    if (emailResult !== true) {
      showEmailError(emailResult);
      overlay.querySelector("#co_email").focus();
      return;
    }

    // Check if user is still logged in before proceeding
    // This catches cases where session might have expired while form was open
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      alert("Your session has expired. Please log in again to place your order.");
      const currentPage = encodeURIComponent(window.location.href);
      window.location.href = `login.html?redirect=${currentPage}`;
      return;
    }

    // Check if demoPay is handling Card/UPI - if so, it already intercepted the button click
    // This form submit should only run for COD or when demoPay is not present
    const demoPayMethod = window.demoPay?.getSelectedMethod?.();
    console.log('demoPayMethod from window.demoPay:', demoPayMethod);

    if (demoPayMethod && (demoPayMethod === 'card' || demoPayMethod === 'upi')) {
      console.log('demoPay is handling Card/UPI payment, skipping form submit');
      return;
    }

    // Determine if this is a COD order FIRST (before any validation)
    const isCOD = demoPayMethod === 'cod';
    console.log('Form submitted - payment method:', demoPayMethod, 'isCOD:', isCOD);

    // 1. Validate Payment (for old PaymentSimulator if still used) - SKIP for COD
    if (!isCOD && window.PaymentSimulator && !window.PaymentSimulator.validate()) {
      console.log('PaymentSimulator validation failed');
      return;
    }

    console.log('Form submitted - starting checkout process (COD or legacy flow)');

    const placeBtn = overlay.querySelector("#place-order-btn");
    placeBtn.disabled = true;
    placeBtn.textContent = "Placing Order...";


    // 2. Simulate Payment Process (Delay) - Skip for COD
    let paymentResult = null;

    if (!isCOD && window.PaymentSimulator) {
      paymentResult = await window.PaymentSimulator.processPayment();
      if (!paymentResult || !paymentResult.success) {
        placeBtn.disabled = false;
        placeBtn.textContent = "Place order • Pay";
        alert("Payment failed. Please try again.");
        return;
      }
    }

    placeBtn.textContent = "Finalizing Order...";


    // Validate Firebase client
    if (!window.db) {
      console.error('Firebase DB not initialized');
      alert("Database connection error. Please refresh the page and try again.");
      placeBtn.disabled = false;
      placeBtn.textContent = "Place order • Pay";
      return;
    }

    const calcResult = (() => {
      const { subtotal, shipping, discount } = calcTotals(cart, appliedPromo);
      const ship = form.shipping.value === "express" ? shipping + 7 : shipping;
      return { subtotal, shipping: ship, discount, total: Math.max(0, subtotal + ship - discount) };
    })();

    // Build complete payload with ALL fields the database might need
    const fullName = overlay.querySelector("#co_fullname").value.trim();
    const email = overlay.querySelector("#co_email").value.trim();
    const phone = overlay.querySelector("#co_phone").value.trim();
    const address = overlay.querySelector("#co_address").value.trim();
    const city = overlay.querySelector("#co_city").value.trim();
    const zip = overlay.querySelector("#co_zip").value.trim();

    // Double check user_id is present
    if (!currentUser.uid) {
      alert("User ID missing. Please log in again.");
      return;
    }

    const payload = {
      user_id: currentUser.uid, // Explicitly use the fresh user ID
      total_amount: calcResult.total,
      status: 'pending',
      // JSONB field for shipping address
      shipping_address: {
        full_name: fullName,
        email: email,
        phone: phone,
        address: address,
        city: city,
        zip: zip
      },
      created_at: new Date().toISOString(),
      // JSONB field for order items and metadata
      items: {
        cart_items: cart,
        shipping_method: form.shipping.value,
        payment_method: 'cod', // Mark as COD payment
        promo: appliedPromo ? appliedPromo.code : null,
        totals: calcResult
      }
    };

    console.log('Submitting order payload:', payload);

    try {
      const { collection, addDoc } = window.Firestore;
      const docRef = await addDoc(collection(window.db, "orders"), payload);

      // Add ID to payload for display
      const data = [{ ...payload, id: docRef.id }];

      console.log('Order placed successfully:', docRef.id);

      // Award Points
      if (window.Loyalty) {
        window.Loyalty.addPoints(payload.total_amount);
      }

      // 3. Show Success Modal via PaymentSimulator (only for non-COD methods with paymentResult)
      if (!isCOD && window.PaymentSimulator && paymentResult) {
        window.PaymentSimulator.showSuccess({
          transactionId: paymentResult.transactionId,
          timestamp: paymentResult.timestamp
        }, () => {
          localStorage.removeItem("cart");
          closeOverlay();
          window.location.href = "index.html";
        });
        return;
      }

      // For COD: Show the original success UI (no processing overlay was shown)
      console.log('COD order success - showing fallback success UI');

      // Reset demoPay state if it exists
      if (window.demoPay) {
        const demoPayState = window.demoPay.getState?.();
        if (demoPayState?.isProcessing) {
          console.log('Resetting demoPay isProcessing state');
        }
      }

      // success UI (Fallback)
      const panel = overlay.querySelector(".checkout-panel");
      console.log('Found checkout panel for success UI:', !!panel);

      panel.innerHTML = `
        <div class="co-success">
          <div class="tick">✓</div>
          <h3>Order placed!</h3>
          <p>Thank you — we've emailed an order confirmation to <strong>${escapeHtml(payload.shipping_address.email)}</strong>.</p>
          <div style="margin-top:8px;color:#555">Order total: <strong>₹${payload.total_amount.toLocaleString('en-IN')}</strong></div>
          <button id="continue-btn" style="margin-top:18px;padding:12px 18px;border-radius:10px;background:#f08804;color:#111;border:none;font-weight:700;cursor:pointer">Continue shopping</button>
        </div>
      `;

      console.log('Success UI rendered, setting up continue button handler');

      // Award Points
      if (window.Loyalty) {
        window.Loyalty.addPoints(payload.total_amount);
      }

      document.getElementById("continue-btn").addEventListener("click", () => {
        localStorage.removeItem("cart");
        closeOverlay();
        window.location.href = "index.html";
      });
    } catch (err) {
      console.error('Error placing order:', err);

      let niceMsg = "Unknown error";
      if (err.message) niceMsg = err.message;
      if (typeof err === "string") niceMsg = err;

      alert("Error placing order: " + niceMsg);

      placeBtn.disabled = false;
      placeBtn.textContent = "Place order • Pay";
    }
  });

  // expose refreshTotals to external callers (if needed)
  overlay.refreshTotals = refreshTotals;

  return overlay;
}

// ===================== Initialize =====================
document.addEventListener("DOMContentLoaded", () => {
  loadCart();
  updateSummary();

  const checkoutBtn = document.getElementById("checkout-btn");
  if (checkoutBtn) checkoutBtn.removeEventListener && checkoutBtn.addEventListener("click", handleCheckoutClick);
});

// ===================== Event Listener for Add to Cart (Global) =====================
document.addEventListener('add-to-cart', (e) => {
  const newItem = e.detail;
  if (!newItem) return;

  const cart = JSON.parse(localStorage.getItem('cart')) || [];

  // check if exists
  const existingIndex = cart.findIndex(item => item.id === newItem.id);

  if (existingIndex > -1) {
    cart[existingIndex].quantity = (cart[existingIndex].quantity || 1) + 1;
  } else {
    cart.push(newItem);
  }

  localStorage.setItem('cart', JSON.stringify(cart));

  // Refresh UI if we are on cart page
  const cartContainer = document.getElementById("cart-items");
  if (cartContainer) {
    loadCart();
  }

  // Dispatch a badge update event for cart-badge.js
  document.dispatchEvent(new Event('cart-updated'));

  if (window.Toast) {
    window.Toast.success(`${newItem.name} added to cart!`);
  } else {
    console.log('Item added to cart');
  }
});

// ===================== Handle demoPay Order Confirmation =====================
// When demoPay completes a Card/UPI payment, save the order to Firestore
document.addEventListener('demoPay:orderConfirmed', async (e) => {
  console.log('demoPay:orderConfirmed event received', e.detail);

  const user = await getCurrentUser();
  if (!user) {
    document.dispatchEvent(new CustomEvent('demoPay:orderSaveFailed', {
      detail: { error: 'No user found' }
    }));
    return;
  }

  const cart = JSON.parse(localStorage.getItem('cart')) || [];
  if (!cart.length) {
    document.dispatchEvent(new CustomEvent('demoPay:orderSaveFailed', {
      detail: { error: 'Cart is empty' }
    }));
    return;
  }

  const overlay = document.querySelector('.checkout-overlay');

  const fullName = overlay?.querySelector('#co_fullname')?.value?.trim() || user.displayName || 'Guest';
  const email = overlay?.querySelector('#co_email')?.value?.trim() || user.email || '';
  const phone = overlay?.querySelector('#co_phone')?.value?.trim() || '';
  const address = overlay?.querySelector('#co_address')?.value?.trim() || '';
  const city = overlay?.querySelector('#co_city')?.value?.trim() || '';
  const zip = overlay?.querySelector('#co_zip')?.value?.trim() || '';

  let subtotal = 0;
  cart.forEach(item => {
    const price = parseFloat(String(item.price || 0).replace(/[^0-9.\-]+/g, '')) || 0;
    const qty = Number(item.quantity || 1) || 1;
    subtotal += price * qty;
  });
  const shipping = subtotal >= 50 ? 0 : 5;
  const total = subtotal + shipping;

  const payload = {
    user_id: user.uid,
    total_amount: e.detail?.amount || total,
    status: 'pending',
    shipping_address: {
      full_name: fullName,
      email: email,
      phone: phone,
      address: address,
      city: city,
      zip: zip
    },
    created_at: new Date().toISOString(),
    items: {
      cart_items: cart,
      payment_method: e.detail?.method || 'unknown',
      payment_txn_id: e.detail?.txnId || null,
      totals: { subtotal, shipping, total }
    }
  };

  try {
    if (!window.db) {
      document.dispatchEvent(new CustomEvent('demoPay:orderSaveFailed', {
        detail: { error: 'Firebase DB not initialized' }
      }));
      return;
    }

    const { collection, addDoc } = window.Firestore;
    const docRef = await addDoc(collection(window.db, "orders"), payload);

    // Award loyalty points if available
    if (window.Loyalty) {
      window.Loyalty.addPoints(payload.total_amount);
    }

    document.dispatchEvent(new CustomEvent('demoPay:orderSaved', {
      detail: { orderId: docRef.id, order: { id: docRef.id, ...payload } }
    }));
  } catch (err) {
    console.error('Error saving order:', err);
    document.dispatchEvent(new CustomEvent('demoPay:orderSaveFailed', {
      detail: { error: err.message || 'Unknown error' }
    }));
  }
});

