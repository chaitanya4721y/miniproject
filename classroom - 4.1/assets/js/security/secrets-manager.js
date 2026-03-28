/**
 * secrets-manager.js
 * Runtime configuration loader and validator.
 */

(function () {
    'use strict';

    const SecretsManager = {
        init: function () {
            // Validate the Firebase config loaded from the gitignored firebase-env.js
            const config = window.__FIREBASE_CONFIG__;
            if (config) {
                this._validateConfig(config);
            } else {
                // If loaded early, wait for firebase-env.js to set the config
                const checker = setInterval(() => {
                    const cfg = window.__FIREBASE_CONFIG__;
                    if (cfg) {
                        clearInterval(checker);
                        this._validateConfig(cfg);
                    }
                }, 100);
            }
            console.log('🛡️ SecretsManager initialized.');
        },

        _validateConfig: function (config) {
            // Ensure required fields are present
            const requiredFields = ['apiKey', 'authDomain', 'projectId', 'appId'];
            for (const field of requiredFields) {
                if (!config[field]) {
                    console.error(`🛡️ SecretsManager: Missing required config field: ${field}`);
                    if (window.SecurityLogger) {
                        window.SecurityLogger.logAnomaly('config_incomplete', { missingField: field });
                    }
                }
            }

            // Freeze configuration objects to prevent runtime property injection
            if (typeof Object.freeze === 'function') {
                Object.freeze(config);
            }
        }
    };

    window.SecretsManager = SecretsManager;
})();
