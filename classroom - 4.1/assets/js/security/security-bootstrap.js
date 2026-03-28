/**
 * security-bootstrap.js
 * Initializes all security modules in the correct order.
 */

(function () {
    'use strict';

    console.log('🛡️ Starting Security Bootstrap Sequence...');

    const loadScript = (src) => {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.async = false; // Maintain order
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    };

    const initSecurity = async () => {
        try {
            // Load modules in dependency order
            const basePath = 'assets/js/security/';
            await loadScript(basePath + 'error-handler.js');
            await loadScript(basePath + 'csp-enforcer.js');
            await loadScript(basePath + 'secrets-manager.js');
            await loadScript(basePath + 'sanitizer.js');
            await loadScript(basePath + 'rate-limiter.js');
            await loadScript(basePath + 'security-logger.js');
            await loadScript(basePath + 'crypto-vault.js');
            await loadScript(basePath + 'security-shield.js');

            // Initialize components that require explicit init
            if (window.SecretsManager) window.SecretsManager.init();

            // Wrap Firestore once it's available
            const wrapFirestoreWhenReady = () => {
                if (window.Firestore && window.SecurityRateLimiter) {
                    window.SecurityRateLimiter.wrapFirestore(window.Firestore);
                } else {
                    setTimeout(wrapFirestoreWhenReady, 100);
                }
            };
            wrapFirestoreWhenReady();

            console.log('✅ 🛡️ Security Bootstrap Complete');
        } catch (e) {
            console.error('❌ 🛡️ Security Bootstrap Failed:', e);
        }
    };

    // Execute immediately
    initSecurity();
})();
