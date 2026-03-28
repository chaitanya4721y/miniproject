/**
 * sanitizer.js
 * Comprehensive input sanitization library.
 */

(function () {
    'use strict';

    const SecuritySanitizer = {
        // Deep HTML sanitization
        sanitizeHTML: function (input) {
            if (typeof input !== 'string') return input;
            // Basic sanitization
            let sanitized = input;

            // Remove script tags entirely
            sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

            // Remove inline event handlers
            sanitized = sanitized.replace(/ on\w+="[^"]*"/g, '');
            sanitized = sanitized.replace(/ on\w+='[^']*'/g, '');
            sanitized = sanitized.replace(/ on\w+=\w+/g, '');

            // Remove javascript:, data:, vbscript: links
            sanitized = sanitized.replace(/href\s*=\s*(['"]?)\s*(javascript|data|vbscript):[^'"]*\1/gi, 'href="#"');

            return sanitized;
        },

        // Block NoSQLi patterns & prototype pollution
        sanitizeForFirestore: function (input) {
            if (typeof input === 'string') return this.sanitizeHTML(input);
            if (input === null || typeof input !== 'object') return input;

            if (Array.isArray(input)) {
                return input.map(item => this.sanitizeForFirestore(item));
            }

            const cleanObj = {};
            for (const [key, value] of Object.entries(input)) {
                // Block prototype pollution & NoSQL injection keys
                if (key === '__proto__' || key === 'constructor' || key === 'prototype' || key.startsWith('$')) {
                    console.warn(`🛡️ Sanitizer: Blocked malicious key: ${key}`);
                    if (window.SecurityLogger) window.SecurityLogger.logAnomaly('injection_attempt', { key, value });
                    continue; // drop the key entirely
                }
                cleanObj[key] = this.sanitizeForFirestore(value);
            }
            return cleanObj;
        },

        // Enforce payload size constraints
        validatePayloadSize: function (data, maxBytes = 1048576) { // 1MB default
            try {
                const size = new Blob([JSON.stringify(data)]).size;
                if (size > maxBytes) {
                    console.warn(`🛡️ Sanitizer: Payload rejected due to size (${size} bytes)`);
                    if (window.SecurityLogger) window.SecurityLogger.logAnomaly('oversized_payload', { size });
                    return false;
                }
                return true;
            } catch (e) {
                return false;
            }
        }
    };

    window.SecuritySanitizer = SecuritySanitizer;
    console.log('🛡️ Security Sanitizer initialized.');
})();
