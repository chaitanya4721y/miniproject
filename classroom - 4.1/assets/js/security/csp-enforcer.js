/**
 * csp-enforcer.js
 * Injects CSP meta tag as defense-in-depth and logs violations.
 */

(function () {
    'use strict';

    // Inject CSP Meta Tag if it doesn't exist
    const injectCSP = () => {
        if (!document.querySelector('meta[http-equiv="Content-Security-Policy"]')) {
            const meta = document.createElement('meta');
            meta.httpEquiv = "Content-Security-Policy";
            // Allow 'unsafe-inline' because the current application heavily relies on inline config scripts
            meta.content = "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.gstatic.com https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com; img-src * 'self' data: https://m.media-amazon.com; font-src 'self' https://cdnjs.cloudflare.com; connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com;";

            // Insert early in the head
            if (document.head.firstChild) {
                document.head.insertBefore(meta, document.head.firstChild);
            } else {
                document.head.appendChild(meta);
            }
            console.log('🛡️ CSP Enforcer: Meta tag injected');
        }
    };

    // Listen for CSP violations
    document.addEventListener("securitypolicyviolation", (e) => {
        console.warn(`🛡️ CSP Violation Blocked: ${e.violatedDirective} on ${e.blockedURI}`);

        // Log to security logger if available globally
        if (window.SecurityLogger && typeof window.SecurityLogger.logCSPViolation === 'function') {
            window.SecurityLogger.logCSPViolation({
                directive: e.violatedDirective,
                blockedUri: e.blockedURI,
                documentUri: e.documentURI,
                line: e.lineNumber
            });
        }
    });

    injectCSP();
})();
