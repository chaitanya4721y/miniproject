/**
 * demoPay.js
 * Frontend-Only Simulated Payment System for Academic Demonstration
 * 
 * ============================================================================
 * TEST CHECKLIST (Manual Testing):
 * ============================================================================
 * 1. Select UPI → Click "Simulate Scan" → Expect: Loading overlay → Success modal → Redirect
 * 2. Select UPI → Click global Place Order button → Expect: Same success flow
 * 3. Select Card → Fill dummy data (4242... / 12/25 / 123) → Click Place Order → Expect: Success
 * 4. Select COD → Click Place Order → Expect: Original order flow (no processing overlay)
 * 5. Check localStorage key "demoPay_history" → Should contain transaction records
 * 6. Check console for "demoPay:" prefixed logs
 * ============================================================================
 * 
 * SELECTOR CUSTOMIZATION:
 * If your site uses different selectors for the Place Order button, modify
 * the SELECTORS array in the _findPlaceOrderButtons() function below.
 * ============================================================================
 */

(function () {
    'use strict';

    // ========== Configuration ==========
    const CONFIG = {
        defaultAmount: 499.00,
        currency: 'INR',
        upiId: 'demo@upi',
        merchantName: 'DemoStore',
        processingDelayMs: 3000,
        storageKey: 'demoPay_history',
        redirectUrl: 'index.html'
    };

    // ========== State ==========
    const state = {
        selectedMethod: 'card', // 'card', 'upi', 'cod'
        amount: CONFIG.defaultAmount,
        isProcessing: false,
        attachedButtons: [],
        lastTxnId: null,
        originalFormSubmitHandler: null
    };

    // ========== Utilities ==========
    const log = (msg, ...args) => console.log(`demoPay: ${msg}`, ...args);

    const generateTxnId = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let id = 'DEMO_TXN_';
        for (let i = 0; i < 8; i++) {
            id += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return id;
    };

    const formatTimestamp = () => {
        const now = new Date();
        return now.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    const saveToHistory = (record) => {
        try {
            const history = JSON.parse(localStorage.getItem(CONFIG.storageKey) || '[]');
            history.push(record);
            localStorage.setItem(CONFIG.storageKey, JSON.stringify(history));
            log('Transaction saved to localStorage', record);
        } catch (e) {
            log('Failed to save to localStorage', e);
        }
    };

    const clearCart = () => {
        try {
            localStorage.removeItem('cart');
            log('Cart cleared');
        } catch (e) {
            log('Failed to clear cart', e);
        }
    };

    const redirectToHome = () => {
        log('Redirecting to home page');
        window.location.href = CONFIG.redirectUrl;
    };

    // ========== Try to detect amount from page ==========
    const detectAmount = () => {
        // Common selectors for total amount
        const selectors = [
            '#co_total', '#summary-total', '.total-amount', '.order-total',
            '[data-total]', '.cart-total', '#cart-total'
        ];

        for (const sel of selectors) {
            const el = document.querySelector(sel);
            if (el) {
                const text = el.textContent || el.innerText;
                const match = text.replace(/[^0-9.]/g, '');
                if (match) {
                    const num = parseFloat(match);
                    if (!isNaN(num) && num > 0) {
                        log('Detected amount:', num);
                        return num;
                    }
                }
            }
        }
        log('Using default amount:', CONFIG.defaultAmount);
        return CONFIG.defaultAmount;
    };

    // ========== Find Place Order Buttons ==========
    const _findPlaceOrderButtons = () => {
        // CUSTOMIZE THESE SELECTORS for your site if needed
        const SELECTORS = [
            '#place-order-btn',
            '#placeOrder',
            '.place-order',
            '.place-order-btn',
            'button[data-action="place-order"]',
            '.checkout-btn',
            '#checkout-btn'
        ];

        const buttons = [];
        for (const sel of SELECTORS) {
            const els = document.querySelectorAll(sel);
            els.forEach(el => {
                if (el && !buttons.includes(el)) {
                    buttons.push(el);
                }
            });
        }
        return buttons;
    };

    // ========== Render Widget ==========
    const renderWidget = (containerId) => {
        const container = document.querySelector(containerId);
        if (!container) {
            log('Container not found:', containerId);
            return null;
        }

        state.amount = detectAmount();

        const html = `
      <div class="demoPay-widget" role="region" aria-label="Payment Method Selection">
        <div class="demoPay-title">
          Select Payment Method
          <span class="demoPay-badge"></span>
        </div>
        
        <div class="demoPay-options">
          <!-- Card Option -->
          <div class="demoPay-option demoPay-selected" data-method="card" tabindex="0" role="radio" aria-checked="true">
            <div class="demoPay-option-header">
              <input type="radio" name="demoPay_method" value="card" checked id="demoPay_card">
              <label class="demoPay-option-label" for="demoPay_card">Credit / Debit Card</label>
              <div class="demoPay-option-icons">💳</div>
            </div>
            <div class="demoPay-details">
              <div class="demoPay-card-form">
                <div class="demoPay-input-group demoPay-full">
                  <label for="demoPay_cardNum">Card Number</label>
                  <input type="text" id="demoPay_cardNum" placeholder="4242 4242 4242 4242" maxlength="19" aria-label="Card Number">
                </div>
                <div class="demoPay-input-group demoPay-full">
                  <label for="demoPay_cardName">Name on Card</label>
                  <input type="text" id="demoPay_cardName" placeholder="John Doe" aria-label="Name on Card">
                </div>
                <div class="demoPay-input-group">
                  <label for="demoPay_cardExp">Expiry</label>
                  <input type="text" id="demoPay_cardExp" placeholder="MM/YY" maxlength="5" aria-label="Expiry Date">
                </div>
                <div class="demoPay-input-group">
                  <label for="demoPay_cardCvv">CVV</label>
                  <input type="password" id="demoPay_cardCvv" placeholder="123" maxlength="4" aria-label="CVV">
                </div>
              </div>
            </div>
          </div>
          
          <!-- UPI Option -->
          <div class="demoPay-option" data-method="upi" tabindex="0" role="radio" aria-checked="false">
            <div class="demoPay-option-header">
              <input type="radio" name="demoPay_method" value="upi" id="demoPay_upi">
              <label class="demoPay-option-label" for="demoPay_upi">UPI / QR Code</label>
              <div class="demoPay-option-icons">📱</div>
            </div>
            <div class="demoPay-details">
              <div class="demoPay-upi-container">
                <div class="demoPay-qr-wrapper" id="demoPay_qrContainer" aria-label="Demo UPI QR Code">
                  <!-- QR will be inserted here -->
                </div>
                <div class="demoPay-upi-id">UPI ID: ${CONFIG.upiId}</div>
                <div class="demoPay-qr-label">Demo UPI QR (Simulation Only)</div>
                <button type="button" class="demoPay-simulate-btn" id="demoPay_simulateScan" aria-label="Simulate QR Scan">
                  ✓ Simulate Scan
                </button>
              </div>
            </div>
          </div>
          
          <!-- COD Option -->
          <div class="demoPay-option" data-method="cod" tabindex="0" role="radio" aria-checked="false">
            <div class="demoPay-option-header">
              <input type="radio" name="demoPay_method" value="cod" id="demoPay_cod">
              <label class="demoPay-option-label" for="demoPay_cod">Cash on Delivery</label>
              <div class="demoPay-option-icons">💵</div>
            </div>
            <div class="demoPay-details">
              <div class="demoPay-cod-info">
                <div class="demoPay-cod-icon">🚚</div>
                <p>Pay with cash when your order is delivered.</p>
                <p style="font-size:12px;color:#888;">No advance payment required.</p>
              </div>
            </div>
          </div>
        </div>
        
        <button type="button" class="demoPay-pay-btn" id="demoPay_payBtn" aria-label="Complete Payment">
          Pay Now ₹${state.amount.toLocaleString('en-IN')}
        </button>
        
        <div class="demoPay-debug" id="demoPay_debug">
          <button type="button" class="demoPay-debug-toggle" aria-label="Toggle Debug Info">▶ Debug Info</button>
          <div class="demoPay-debug-content">
            <div>Method: <span id="demoPay_debugMethod">card</span></div>
          </div>
        </div>
      </div>
    `;

        container.innerHTML = html;
        _attachWidgetListeners(container);
        _generateQR();
        _attachToPlaceOrderButtons();

        log('Widget rendered in', containerId);
        return container;
    };

    // ========== Attach Widget Event Listeners ==========
    const _attachWidgetListeners = (container) => {
        // Method selection
        const options = container.querySelectorAll('.demoPay-option');
        const radios = container.querySelectorAll('input[name="demoPay_method"]');

        const selectMethod = (method) => {
            state.selectedMethod = method;
            options.forEach(opt => {
                const isSelected = opt.dataset.method === method;
                opt.classList.toggle('demoPay-selected', isSelected);
                opt.setAttribute('aria-checked', isSelected);
            });
            radios.forEach(r => r.checked = (r.value === method));
            _updateDebug();
            _updatePlaceOrderButtonText();
            log('Method selected:', method);
        };

        options.forEach(opt => {
            opt.addEventListener('click', () => selectMethod(opt.dataset.method));
            opt.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectMethod(opt.dataset.method);
                }
            });
        });

        radios.forEach(r => {
            r.addEventListener('change', () => selectMethod(r.value));
        });

        // Card input formatting
        const cardNum = container.querySelector('#demoPay_cardNum');
        if (cardNum) {
            cardNum.addEventListener('input', (e) => {
                let val = e.target.value.replace(/\D/g, '').substring(0, 16);
                e.target.value = val.match(/.{1,4}/g)?.join(' ') || val;
            });
        }

        const cardExp = container.querySelector('#demoPay_cardExp');
        if (cardExp) {
            cardExp.addEventListener('input', (e) => {
                let val = e.target.value.replace(/\D/g, '');
                if (val.length >= 2) {
                    val = val.substring(0, 2) + '/' + val.substring(2, 4);
                }
                e.target.value = val;
            });
        }

        // Simulate Scan button
        const simulateBtn = container.querySelector('#demoPay_simulateScan');
        if (simulateBtn) {
            simulateBtn.addEventListener('click', () => {
                log('UPI simulated scan clicked');
                _startPaymentFlow('upi');
            });
        }

        // Widget Pay button
        const payBtn = container.querySelector('#demoPay_payBtn');
        if (payBtn) {
            payBtn.addEventListener('click', () => {
                log('Widget pay button clicked, method:', state.selectedMethod);

                // For COD: Submit the form naturally
                if (state.selectedMethod === 'cod') {
                    const form = document.getElementById('checkout-form');
                    if (form) {
                        log('COD selected - triggering native form submit');

                        // Check form validity first
                        if (form.checkValidity && !form.checkValidity()) {
                            log('Form validation failed, showing validation messages');
                            form.reportValidity();
                            return;
                        }

                        // Use requestSubmit() if available (modern browsers), otherwise use submit()
                        if (form.requestSubmit) {
                            log('Using form.requestSubmit()');
                            try {
                                form.requestSubmit();
                                log('form.requestSubmit() called successfully');
                            } catch (err) {
                                log('requestSubmit failed:', err);
                                // Fallback to dispatching event
                                const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
                                form.dispatchEvent(submitEvent);
                            }
                        } else {
                            log('requestSubmit not available, using dispatchEvent fallback');
                            // Fallback: trigger submit event that cart.js listens for
                            const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
                            if (!form.dispatchEvent(submitEvent)) {
                                // If preventDefault was called, the event was canceled
                                log('Form submission was prevented');
                            } else {
                                log('Submit event dispatched successfully');
                            }
                        }
                    } else {
                        log('ERROR: checkout-form not found!');
                    }
                } else {
                    // For Card/UPI: Run simulated payment flow
                    _startPaymentFlow(state.selectedMethod);
                }
            });
        }

        // Debug toggle
        const debugPanel = container.querySelector('#demoPay_debug');
        const debugToggle = container.querySelector('.demoPay-debug-toggle');
        if (debugToggle && debugPanel) {
            debugToggle.addEventListener('click', () => {
                debugPanel.classList.toggle('demoPay-open');
                debugToggle.textContent = debugPanel.classList.contains('demoPay-open')
                    ? '▼ Debug Info' : '▶ Debug Info';
            });
        }
    };

    // ========== Generate QR Code ==========
    const _generateQR = () => {
        const container = document.getElementById('demoPay_qrContainer');
        if (!container) return;

        const upiString = `upi://pay?pa=${CONFIG.upiId}&pn=${CONFIG.merchantName}&am=${state.amount}&cu=${CONFIG.currency}`;

        // Use our QR generator if available
        if (window.demoPayQR) {
            const canvas = window.demoPayQR.generate(upiString, 140);
            container.innerHTML = '';
            container.appendChild(canvas);
            log('QR generated for:', upiString);
        } else {
            // Fallback to placeholder
            container.innerHTML = `
        <div style="width:140px;height:140px;background:#f0f0f0;display:flex;align-items:center;justify-content:center;font-size:11px;color:#666;text-align:center;border:1px solid #ddd;">
          QR Code<br>(Load demoPay-qr.js)
        </div>
      `;
        }
    };

    // ========== Attach to Existing Place Order Buttons ==========
    const _attachToPlaceOrderButtons = () => {
        const buttons = _findPlaceOrderButtons();

        if (buttons.length === 0) {
            log('No place order buttons found, widget pay button is primary');
            return;
        }

        buttons.forEach((btn, idx) => {
            if (state.attachedButtons.includes(btn)) return;

            // Store original text
            btn._demoPayOriginalText = btn.textContent || btn.innerText;

            // Add our listener (non-destructive, runs in capture phase)
            btn.addEventListener('click', _handlePlaceOrderClick, true);

            state.attachedButtons.push(btn);
            log(`Attached to button #${idx}:`, btn.id || btn.className || 'button');
        });

        _updatePlaceOrderButtonText();
    };

    // ========== Handle Place Order Button Click ==========
    const _handlePlaceOrderClick = (e) => {
        // Only intercept if our widget is present and not already processing
        const widget = document.querySelector('.demoPay-widget');
        if (!widget || state.isProcessing) return;

        log('Place order button clicked, method:', state.selectedMethod);

        // For COD: Don't intercept - let the original form flow handle it
        if (state.selectedMethod === 'cod') {
            log('COD selected - allowing original order flow');
            // Don't prevent default - let the form submit naturally
            return;
        }

        // For Card/UPI: Prevent default and run our simulated flow
        e.preventDefault();
        e.stopPropagation();

        // Start our simulated flow
        _startPaymentFlow(state.selectedMethod);
    };

    // ========== Update Place Order Button Text ==========
    const _updatePlaceOrderButtonText = () => {
        const methodLabels = {
            card: 'Pay Now (Card)',
            upi: 'Pay Now (UPI)',
            cod: 'Place Order (COD)'
        };

        state.attachedButtons.forEach(btn => {
            if (!state.isProcessing) {
                btn.textContent = methodLabels[state.selectedMethod] || 'Place Order';
                btn.disabled = false;
            }
        });

        // Update widget button too
        const widgetBtn = document.getElementById('demoPay_payBtn');
        if (widgetBtn && !state.isProcessing) {
            if (state.selectedMethod === 'cod') {
                widgetBtn.textContent = `Place Order (COD)`;
            } else {
                widgetBtn.textContent = `Pay Now ₹${state.amount.toLocaleString('en-IN')}`;
            }
        }
    };

    // ========== Update Debug Panel ==========
    const _updateDebug = () => {
        const methodEl = document.getElementById('demoPay_debugMethod');
        const txnEl = document.getElementById('demoPay_lastTxn');
        if (methodEl) methodEl.textContent = state.selectedMethod;
        if (txnEl) txnEl.textContent = state.lastTxnId || 'None';
    };

    // ========== Validate Card (Basic) ==========
    const _validateCard = () => {
        const num = document.getElementById('demoPay_cardNum')?.value.replace(/\s/g, '') || '';
        const name = document.getElementById('demoPay_cardName')?.value.trim() || '';
        const exp = document.getElementById('demoPay_cardExp')?.value || '';
        const cvv = document.getElementById('demoPay_cardCvv')?.value || '';

        if (num.length < 13) {
            alert('Please enter a valid card number (at least 13 digits)');
            return false;
        }
        if (name.length < 2) {
            alert('Please enter the name on card');
            return false;
        }
        if (exp.length < 4) {
            alert('Please enter expiry date (MM/YY)');
            return false;
        }
        if (cvv.length < 3) {
            alert('Please enter CVV');
            return false;
        }
        return true;
    };

    // ========== Trigger Original Order Submission ==========
    const _triggerOriginalOrderSubmission = async () => {
        log('Triggering original order submission to Firestore...');

        // Return a Promise that resolves when the order is saved
        return new Promise((resolve, reject) => {
            // Set up event listeners for success/failure
            const successHandler = (e) => {
                log('Order saved successfully:', e.detail);
                document.removeEventListener('demoPay:orderSaved', successHandler);
                document.removeEventListener('demoPay:orderSaveFailed', failureHandler);
                resolve(e.detail);
            };

            const failureHandler = (e) => {
                log('Order save failed:', e.detail);
                document.removeEventListener('demoPay:orderSaved', successHandler);
                document.removeEventListener('demoPay:orderSaveFailed', failureHandler);
                reject(new Error(e.detail?.error || 'Failed to save order'));
            };

            // Add event listeners
            document.addEventListener('demoPay:orderSaved', successHandler);
            document.addEventListener('demoPay:orderSaveFailed', failureHandler);

            // Dispatch the order confirmation event that cart.js listens for
            const event = new CustomEvent('demoPay:orderConfirmed', {
                detail: {
                    method: state.selectedMethod,
                    txnId: state.lastTxnId,
                    amount: state.amount
                }
            });
            document.dispatchEvent(event);
            log('Dispatched demoPay:orderConfirmed event');

            // Safety timeout - reject if no response after 5 seconds
            setTimeout(() => {
                document.removeEventListener('demoPay:orderSaved', successHandler);
                document.removeEventListener('demoPay:orderSaveFailed', failureHandler);
                reject(new Error('Order save timeout - no response after 5 seconds'));
            }, 5000);
        });
    };

    // ========== Start Payment Flow ==========
    const _startPaymentFlow = (method) => {
        if (state.isProcessing) {
            log('Already processing, ignoring');
            return;
        }

        // For COD: Don't interfere - just return and let the form submit naturally
        // The click handler already returns early for COD (line 394-398), so this should not be reached
        // But we keep this check as a safety net
        if (method === 'cod') {
            log('COD flow - this should not be reached if form is submitting naturally');
            return;
        }

        // Validate card if needed
        if (method === 'card' && !_validateCard()) {
            return;
        }

        log('Starting simulated payment flow:', method);
        state.isProcessing = true;

        // Disable buttons
        const widgetBtn = document.getElementById('demoPay_payBtn');
        if (widgetBtn) {
            widgetBtn.disabled = true;
            widgetBtn.textContent = 'Processing...';
        }
        state.attachedButtons.forEach(btn => {
            btn.disabled = true;
            btn.textContent = 'Processing...';
        });

        // Show processing overlay (only for Card/UPI)
        _showProcessingOverlay();

        // Simulate processing delay
        const steps = [
            { delay: 0, text: 'Processing Payment...' },
            { delay: 1200, text: 'Verifying Details...' },
            { delay: 2200, text: 'Authorizing Transaction...' }
        ];

        steps.forEach(step => {
            setTimeout(() => {
                const textEl = document.querySelector('.demoPay-overlay-text');
                if (textEl) textEl.textContent = step.text;
            }, step.delay);
        });

        // Complete after delay
        setTimeout(() => {
            _hideProcessingOverlay();
            _showSuccessModal(method);
            state.isProcessing = false;

            // Restore buttons
            if (widgetBtn) {
                widgetBtn.disabled = false;
                widgetBtn.textContent = `Pay Now ₹${state.amount.toLocaleString('en-IN')}`;
            }
            _updatePlaceOrderButtonText();
        }, CONFIG.processingDelayMs);
    };

    // ========== Processing Overlay ==========
    const _showProcessingOverlay = () => {
        const overlay = document.createElement('div');
        overlay.className = 'demoPay-overlay';
        overlay.id = 'demoPay_processingOverlay';
        overlay.setAttribute('role', 'alert');
        overlay.setAttribute('aria-live', 'polite');
        overlay.innerHTML = `
      <div class="demoPay-spinner"></div>
      <div class="demoPay-overlay-text">Processing Payment...</div>
      <div class="demoPay-overlay-subtext">Please wait, do not refresh</div>
    `;
        document.body.appendChild(overlay);
    };

    const _hideProcessingOverlay = () => {
        const overlay = document.getElementById('demoPay_processingOverlay');
        if (overlay) overlay.remove();
    };

    // ========== Success Modal ==========
    const _showSuccessModal = (method) => {
        const txnId = generateTxnId();
        const timestamp = formatTimestamp();
        state.lastTxnId = txnId;
        _updateDebug();

        const methodLabels = {
            card: 'Credit / Debit Card',
            upi: 'UPI / QR Code',
            cod: 'Cash on Delivery'
        };

        // Save to history
        const record = {
            txnId,
            method: methodLabels[method],
            amount: state.amount,
            currency: CONFIG.currency,
            timestamp,
            createdAt: new Date().toISOString()
        };
        saveToHistory(record);

        // Create modal
        const backdrop = document.createElement('div');
        backdrop.className = 'demoPay-modal-backdrop';
        backdrop.id = 'demoPay_successModal';
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        backdrop.setAttribute('aria-labelledby', 'demoPay_successTitle');

        backdrop.innerHTML = `
      <div class="demoPay-modal">
        <div class="demoPay-success-icon" aria-hidden="true"></div>
        <h2 id="demoPay_successTitle">Payment Successful!</h2>
        <p>Your order has been confirmed.</p>
        
        <div class="demoPay-txn-details">
          <div class="demoPay-txn-row">
            <span class="demoPay-txn-label">Transaction ID</span>
            <span class="demoPay-txn-value">${txnId}</span>
          </div>
          <div class="demoPay-txn-row">
            <span class="demoPay-txn-label">Payment Method</span>
            <span class="demoPay-txn-value">${methodLabels[method]}</span>
          </div>
          <div class="demoPay-txn-row">
            <span class="demoPay-txn-label">Amount</span>
            <span class="demoPay-txn-value">₹${state.amount.toLocaleString('en-IN')}</span>
          </div>
          <div class="demoPay-txn-row">
            <span class="demoPay-txn-label">Time</span>
            <span class="demoPay-txn-value">${timestamp}</span>
          </div>
        </div>
        
        <p class="demoPay-disclaimer">
          This is a simulated transaction for academic purposes.<br>
          No real payment was processed.
        </p>
        
        <button type="button" class="demoPay-modal-btn" id="demoPay_doneBtn" aria-label="Close and Continue">
          Done
        </button>
      </div>
    `;

        document.body.appendChild(backdrop);

        // Focus trap
        const doneBtn = document.getElementById('demoPay_doneBtn');
        if (doneBtn) {
            doneBtn.focus();

            doneBtn.addEventListener('click', () => {
                _onPaymentComplete();
            });
        }

        // Close on Escape
        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                _onPaymentComplete();
                document.removeEventListener('keydown', handleEsc);
            }
        };
        document.addEventListener('keydown', handleEsc);

        // Close on backdrop click
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) {
                _onPaymentComplete();
            }
        });

        log('Success modal shown, TXN:', txnId);
    };

    const _closeSuccessModal = () => {
        const modal = document.getElementById('demoPay_successModal');
        if (modal) modal.remove();
        log('Success modal closed');
    };

    // ========== On Payment Complete (for Card/UPI) ==========
    const _onPaymentComplete = async () => {
        log('Payment complete - saving order, clearing cart and redirecting');

        // Close modal
        _closeSuccessModal();

        // Close any checkout overlay
        const checkoutOverlay = document.querySelector('.checkout-overlay');
        if (checkoutOverlay) {
            checkoutOverlay.remove();
            document.body.classList.remove('no-scroll');
        }

        // Trigger original order submission and WAIT for it to complete
        // This ensures the order data is saved to Firestore before we redirect
        try {
            log('Waiting for order to be saved to database...');
            await _triggerOriginalOrderSubmission();
            log('Order saved successfully, proceeding with cart clear and redirect');
        } catch (error) {
            log('Error saving order:', error);
            alert('There was an error saving your order. Please contact support with your transaction ID: ' + state.lastTxnId);
            // Don't clear cart or redirect on error so user can retry
            return;
        }

        // Clear cart only after successful save
        clearCart();

        // Redirect to home
        redirectToHome();
    };

    // ========== Public API ==========
    const init = (containerId) => {
        log('Initializing...');
        renderWidget(containerId || '#demoPay-container');
    };

    const simulatePaymentFor = (method) => {
        if (['card', 'upi', 'cod'].includes(method)) {
            state.selectedMethod = method;
            _startPaymentFlow(method);
        } else {
            log('Invalid method:', method);
        }
    };

    const getSelectedMethod = () => state.selectedMethod;

    // ========== Expose Global API ==========
    window.demoPay = {
        init,
        simulatePaymentFor,
        getSelectedMethod,
        getState: () => ({ ...state }),
        getHistory: () => JSON.parse(localStorage.getItem(CONFIG.storageKey) || '[]')
    };

    log('Module loaded. Call demoPay.init("#containerId") to render widget.');

})();
