/**
 * security-shield.js
 * Auto-wraps existing DOM APIs non-intrusively to add sanitization.
 */

(function () {
    'use strict';

    if (!window.SecuritySanitizer) {
        console.warn('🛡️ Shield: SecuritySanitizer not found. Shield inactive.');
        return;
    }

    // Wrap innerHTML setter
    const originalInnerHTML = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    if (originalInnerHTML) {
        Object.defineProperty(Element.prototype, 'innerHTML', {
            get: originalInnerHTML.get,
            set: function (value) {
                let safeValue = value;
                // Only sanitize if it seems malicious (to avoid breaking safe components)
                if (typeof value === 'string' && (/<script[^>]*>|javascript:/i.test(value))) {
                    console.warn('🛡️ Shield intercepted dangerous innerHTML assignment');
                    safeValue = window.SecuritySanitizer.sanitizeHTML(value);
                    if (window.SecurityLogger && typeof window.SecurityLogger.logAnomaly === 'function') {
                        window.SecurityLogger.logAnomaly('dangerous_inner_html', { snippet: value.substring(0, 100) });
                    }
                }
                originalInnerHTML.set.call(this, safeValue);
            }
        });
        console.log('🛡️ Shield: Element.innerHTML wrapped.');
    }

    // Intercept form submissions
    document.addEventListener('submit', (e) => {
        const form = e.target;
        const inputs = form.querySelectorAll('input:not([type="password"]), textarea');
        let anomaly = false;

        inputs.forEach(input => {
            const val = input.value;
            if (val && (/<[^>]*>|javascript:/i.test(val))) {
                anomaly = true;
                input.value = window.SecuritySanitizer.sanitizeHTML(val);
                console.warn(`🛡️ Shield sanitized input: ${input.name || input.id}`);
            }
        });

        if (anomaly) {
            console.warn('🛡️ Shield: Form submission intercepted and sanitized.');
            if (window.SecurityLogger) {
                window.SecurityLogger.logAnomaly('form_xss_attempt', { formId: form.id || 'unknown' });
            }
        }
    }, true); // true for capture phase

    console.log('🛡️ Security Shield activated.');
})();
