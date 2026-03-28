/**
 * security-logger.js
 * Asynchronous security event logging and anomaly detection.
 */

(function () {
    'use strict';

    const FLUSH_INTERVAL_MS = 30000; // 30 seconds

    class SecurityLogger {
        constructor() {
            this.buffer = [];
            this.flushTimer = null;
            this.sessionFingerprint = this._generateFingerprint();
            this.recentAuthFailures = 0;
            this.authFailTimer = null;

            this._startFlushTimer();
            window.addEventListener('beforeunload', () => this._flushSync());
        }

        _generateFingerprint() {
            return btoa(navigator.userAgent + '|' + screen.width + 'x' + screen.height + '|' + new Date().getTimezoneOffset());
        }

        _startFlushTimer() {
            if (this.flushTimer) clearInterval(this.flushTimer);
            this.flushTimer = setInterval(() => this.flush(), FLUSH_INTERVAL_MS);
        }

        // Add event to buffer
        logEvent(type, details = {}) {
            const event = {
                type: type,
                details: JSON.stringify(details).substring(0, 500), // Prevent massive payloads
                timestamp: new Date().toISOString(),
                userAgent: navigator.userAgent.substring(0, 200),
                fingerprint: this.sessionFingerprint,
                url: window.location.href.substring(0, 200)
            };

            this.buffer.push(event);

            if (this.buffer.length >= 20) {
                this.flush();
            }
        }

        logCSPViolation(violationDetails) {
            this.logEvent('csp_violation', violationDetails);
        }

        logAuthFailure(email) {
            this.logEvent('auth_failure', { email });

            // Anomaly logic: >3 failures in 1 minute
            this.recentAuthFailures++;
            if (this.recentAuthFailures > 3) {
                this.logAnomaly('brute_force_auth_attempt', { email, count: this.recentAuthFailures });
            }

            if (!this.authFailTimer) {
                this.authFailTimer = setTimeout(() => {
                    this.recentAuthFailures = 0;
                    this.authFailTimer = null;
                }, 60000);
            }
        }

        logAnomaly(anomalyType, context) {
            this.logEvent('anomaly_detected', { anomalyType, ...context });
            console.warn(`🛡️ Logger: Anomaly Detected [${anomalyType}]`);
        }

        // Async flush via Firebase
        async flush() {
            if (this.buffer.length === 0) return;
            if (!window.db || !window.Firestore) return;

            const eventsToSend = [...this.buffer];
            this.buffer = [];

            try {
                const { collection, addDoc } = window.Firestore;
                // Fully asynchronous, non-blocking to the main thread using requestIdleCallback
                const performLogTask = () => {
                    eventsToSend.forEach(ev => {
                        addDoc(collection(window.db, 'security_events'), ev).catch(() => { });
                    });
                };

                if (window.requestIdleCallback) {
                    window.requestIdleCallback(performLogTask);
                } else {
                    setTimeout(performLogTask, 0);
                }
            } catch (e) {
                // Silent catch
                this.buffer = [...eventsToSend, ...this.buffer].slice(0, 100); // cap at 100
            }
        }

        // Flush on unload
        _flushSync() {
            if (this.buffer.length > 0 && window.db) {
                this.flush();
            }
        }
    }

    // Expose globally
    window.SecurityLogger = new SecurityLogger();
    console.log('🛡️ Security Logger initialized.');
})();
