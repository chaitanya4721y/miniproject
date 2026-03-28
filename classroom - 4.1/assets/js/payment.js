/**
 * Payment Simulation Module
 * purely frontend for academic demonstration
 */

const PaymentSimulator = {
    state: {
        method: 'card', // 'card', 'debit', 'upi'
        isValid: false
    },

    // Render the payment UI into a container
    render: function (containerId) {
        const container = document.querySelector(containerId);
        if (!container) return;

        const html = `
            <div class="payment-section">
                <div class="payment-title">Payment Method</div>
                <div class="payment-methods">
                    
                    <!-- Credit/Debit Card Option -->
                    <div class="payment-method-option selected" data-method="card">
                        <label class="payment-method-header">
                            <input type="radio" name="pay_method" value="card" checked>
                            <span>Credit / Debit Card</span>
                            <div class="payment-icons">
                                <i class="fa-brands fa-cc-visa" style="font-size:24px;color:#1a1f71"></i>
                                <i class="fa-brands fa-cc-mastercard" style="font-size:24px;color:#eb001b"></i>
                            </div>
                        </label>
                        <div class="payment-details">
                            <div class="card-form">
                                <div class="card-input-group full-width">
                                    <label>Card Number</label>
                                    <input type="text" id="ps_card_num" placeholder="0000 0000 0000 0000" maxlength="19">
                                </div>
                                <div class="card-input-group full-width">
                                    <label>Name on Card</label>
                                    <input type="text" id="ps_card_name" placeholder="John Doe">
                                </div>
                                <div class="card-input-group">
                                    <label>Expiry Date</label>
                                    <input type="text" id="ps_card_exp" placeholder="MM/YY" maxlength="5">
                                </div>
                                <div class="card-input-group">
                                    <label>CVV</label>
                                    <input type="password" id="ps_card_cvv" placeholder="123" maxlength="3">
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- UPI Option -->
                    <div class="payment-method-option" data-method="upi">
                        <label class="payment-method-header">
                            <input type="radio" name="pay_method" value="upi">
                            <span>UPI / QR Code</span>
                            <div class="payment-icons">
                                <i class="fa-solid fa-qrcode" style="font-size:20px;"></i>
                            </div>
                        </label>
                        <div class="payment-details">
                            <div class="upi-container">
                                <div class="upi-qr-wrapper">
                                    <!-- Using an API to generate a real-looking QR or a CSS placeholder -->
                                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=demo@upi&pn=DemoMerchant" 
                                         alt="UPI QR" style="width:150px;height:150px;display:block;">
                                </div>
                                <div class="upi-id-display">UPI ID: demo-merchant@upi</div>
                                <p style="font-size:12px;color:#666">Scan with any UPI app to pay (Simulated)</p>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        `;

        container.innerHTML = html;
        this.attachListeners(container);
        this.formatInputs();
    },

    attachListeners: function (container) {
        const options = container.querySelectorAll('.payment-method-option');
        const radios = container.querySelectorAll('input[name="pay_method"]');

        radios.forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.state.method = e.target.value;
                // Update UI classes
                options.forEach(opt => {
                    if (opt.dataset.method === this.state.method ||
                        (this.state.method === 'card' && opt.dataset.method === 'card')) { // simplified for demo
                        opt.classList.add('selected');
                        // ensure radio is checked if clicked via parent
                        opt.querySelector('input').checked = true;
                    } else {
                        opt.classList.remove('selected');
                    }
                });
            });
        });

        // Also allow clicking on the header to select
        options.forEach(opt => {
            opt.querySelector('.payment-method-header').addEventListener('click', (e) => {
                // let default radio behavior handle it if clicked on label
            });
        });
    },

    formatInputs: function () {
        const numInput = document.getElementById('ps_card_num');
        const expInput = document.getElementById('ps_card_exp');

        if (numInput) {
            numInput.addEventListener('input', (e) => {
                let val = e.target.value.replace(/\D/g, '');
                val = val.substring(0, 16);
                let formatted = val.match(/.{1,4}/g)?.join(' ') || val;
                e.target.value = formatted;
            });
        }

        if (expInput) {
            expInput.addEventListener('input', (e) => {
                let val = e.target.value.replace(/\D/g, '');
                if (val.length >= 2) {
                    val = val.substring(0, 2) + '/' + val.substring(2, 4);
                }
                e.target.value = val;
            });
        }
    },

    // Validate current method inputs
    validate: function () {
        if (this.state.method === 'upi') return true; // QR is always valid for demo

        // Card validation
        const num = document.getElementById('ps_card_num').value.replace(/\s/g, '');
        const name = document.getElementById('ps_card_name').value.trim();
        const exp = document.getElementById('ps_card_exp').value;
        const cvv = document.getElementById('ps_card_cvv').value;

        if (num.length < 16) { alert('Please enter a valid card number'); return false; }
        if (name.length < 3) { alert('Please enter name on card'); return false; }
        if (exp.length < 5) { alert('Please enter expiry date (MM/YY)'); return false; }
        if (cvv.length < 3) { alert('Please enter CVV'); return false; }

        return true;
    },

    // Simulate processing
    processPayment: function (amount) {
        return new Promise((resolve) => {
            // Show Overlay
            const overlay = document.createElement('div');
            overlay.className = 'payment-processing-overlay';
            overlay.innerHTML = `
                <div class="spinner"></div>
                <div class="processing-text">Processing Payment...</div>
                <div class="processing-subtext">Securely contacting bank servers</div>
            `;
            document.body.appendChild(overlay);

            // Delays for realism
            setTimeout(() => {
                overlay.querySelector('.processing-text').textContent = "Verifying Credentials...";
            }, 1500);

            setTimeout(() => {
                overlay.querySelector('.processing-text').textContent = "Authorizing Transaction...";
            }, 2500);

            setTimeout(() => {
                document.body.removeChild(overlay);
                resolve({
                    success: true,
                    transactionId: 'TXN_' + Math.random().toString(36).substr(2, 9).toUpperCase(),
                    timestamp: new Date().toLocaleString()
                });
            }, 3500); // 3.5s total delay
        });
    },

    // Show Success Modal
    showSuccess: function (details, onFinish) {
        const modal = document.createElement('div');
        modal.className = 'payment-success-modal';

        let methodText = this.state.method === 'upi' ? 'UPI / QR Scan' : 'Credit / Debit Card';

        modal.innerHTML = `
            <div class="success-icon-circle">
                <i class="fa-solid fa-check"></i>
            </div>
            <div class="success-title">Payment Successful!</div>
            <p>Your order has been placed successfully.</p>

            <div class="transaction-details">
                <div class="transaction-row">
                    <span class="transaction-label">Transaction ID</span>
                    <span class="transaction-value">${details.transactionId}</span>
                </div>
                <div class="transaction-row">
                    <span class="transaction-label">Payment Method</span>
                    <span class="transaction-value">${methodText}</span>
                </div>
                <div class="transaction-row">
                    <span class="transaction-label">Time</span>
                    <span class="transaction-value">${details.timestamp}</span>
                </div>
                <div class="transaction-row">
                    <span class="transaction-label">Amount</span>
                    <span class="transaction-value">Paid</span>
                </div>
            </div>

            <div class="academic-disclaimer">
                This is a simulated transaction for academic purposes. 
                No actual money was deducted.
            </div>

            <button id="finish-payment-btn" style="
                margin-top: 20px;
                padding: 12px 25px;
                background: #f08804;
                color: #111;
                border: none;
                border-radius: 8px;
                font-weight: 700;
                cursor: pointer;
                width: 100%;
            ">Done</button>
        `;

        // Add Overlay background for the modal
        const backdrop = document.createElement('div');
        backdrop.style.cssText = "position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.7);z-index:9999;";

        document.body.appendChild(backdrop);
        document.body.appendChild(modal);

        document.getElementById('finish-payment-btn').addEventListener('click', () => {
            document.body.removeChild(modal);
            document.body.removeChild(backdrop);
            if (onFinish) onFinish();
        });
    }
};

window.PaymentSimulator = PaymentSimulator;
