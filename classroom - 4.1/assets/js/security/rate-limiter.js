/**
 * rate-limiter.js
 * Client-side token-bucket rate limiter wrapping window.Firestore calls.
 */

(function () {
    'use strict';

    class TokenBucket {
        constructor(capacity, fillPerMinute, storageKey = 'sec_token_bucket') {
            this.capacity = capacity;
            this.fillRate = fillPerMinute / 60000; // tokens per ms
            this.storageKey = storageKey;

            // Lightweight local caching to persist token buckets across reloads
            const cached = sessionStorage.getItem(this.storageKey);
            if (cached) {
                const parsed = JSON.parse(cached);
                this.tokens = parsed.tokens;
                this.lastFill = parsed.lastFill;
            } else {
                this.tokens = capacity;
                this.lastFill = Date.now();
            }
        }

        save() {
            sessionStorage.setItem(this.storageKey, JSON.stringify({
                tokens: this.tokens,
                lastFill: this.lastFill
            }));
        }

        consume(amount = 1) {
            this.refill();
            if (this.tokens >= amount) {
                this.tokens -= amount;
                this.save();
                return true;
            }
            return false;
        }

        refill() {
            const now = Date.now();
            const elapsed = now - this.lastFill;
            this.tokens = Math.min(this.capacity, this.tokens + (elapsed * this.fillRate));
            this.lastFill = now;
            this.save();
        }

        getWaitTime(amount = 1) {
            this.refill();
            if (this.tokens >= amount) return 0;
            const deficit = amount - this.tokens;
            return Math.ceil(deficit / this.fillRate);
        }
    }

    // Increased capacity to 50, regeneration to 100 per minute to prevent application bottlenecking
    const writeBucket = new TokenBucket(50, 100, 'sec_write_bucket');

    const SecurityRateLimiter = {
        wrapFirestore: function (firestoreObj) {
            if (!firestoreObj) return;

            const wrapAsyncWrite = (originalFn, name) => {
                return async function (...args) {
                    if (!writeBucket.consume(1)) {
                        const waitMs = writeBucket.getWaitTime(1);
                        console.warn(`🛡️ RateLimiter: Firestore ${name} rate limit exceeded. Deferring for ${waitMs}ms`);

                        if (window.SecurityLogger) {
                            window.SecurityLogger.logAnomaly('rate_limit_exceeded', { operation: name });
                        }

                        // Gentle queue: Wait until token is available
                        await new Promise(resolve => setTimeout(resolve, Math.min(waitMs, 5000)));

                        // If still failing after max 5s wait, throw
                        if (!writeBucket.consume(1)) {
                            throw new Error("Too many requests. Please try again slowly.");
                        }
                    }

                    // Pre-flight sanitization check
                    if (window.SecuritySanitizer) {
                        try {
                            const dataIndex = args.length - 1; // data is typically the last argument
                            if (args.length > 1 && typeof args[dataIndex] === 'object' && args[dataIndex] !== null) {
                                args[dataIndex] = window.SecuritySanitizer.sanitizeForFirestore(args[dataIndex]);

                                // Validate payload size
                                if (!window.SecuritySanitizer.validatePayloadSize(args[dataIndex])) {
                                    throw new Error("Payload size exceeds maximum allowed limit.");
                                }
                            }
                        } catch (e) {
                            console.error('🛡️ RateLimiter Validation Error:', e);
                            throw e;
                        }
                    }

                    return originalFn.apply(this, args);
                };
            };

            if (firestoreObj.addDoc) firestoreObj.addDoc = wrapAsyncWrite(firestoreObj.addDoc, 'addDoc');
            if (firestoreObj.setDoc) firestoreObj.setDoc = wrapAsyncWrite(firestoreObj.setDoc, 'setDoc');
            if (firestoreObj.updateDoc) firestoreObj.updateDoc = wrapAsyncWrite(firestoreObj.updateDoc, 'updateDoc');
            if (firestoreObj.deleteDoc) firestoreObj.deleteDoc = wrapAsyncWrite(firestoreObj.deleteDoc, 'deleteDoc');

            console.log('🛡️ Security Rate Limiter: Firestore API wrapped.');
        }
    };

    window.SecurityRateLimiter = SecurityRateLimiter;
})();
