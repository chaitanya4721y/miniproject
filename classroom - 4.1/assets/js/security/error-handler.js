/**
 * error-handler.js
 * Global error handler — catches uncaught errors and unhandled promise rejections.
 * Logs to SecurityLogger if available, prevents silent production failures.
 */
(function () {
    'use strict';

    // 1. Initialize Sentry (Placeholder DSN)
    const SENTRY_DSN = 'https://PLACEHOLDER_KEY@o0.ingest.sentry.io/0';

    // Dynamically load Sentry script to avoid modifying every HTML file
    const script = document.createElement('script');
    script.src = 'https://js.sentry-cdn.com/7.100.0/bundle.min.js';
    script.crossOrigin = 'anonymous';
    script.onload = () => {
        if (window.Sentry) {
            window.Sentry.init({
                dsn: SENTRY_DSN,
                integrations: [new window.Sentry.BrowserTracing()],
                tracesSampleRate: 1.0,
            });
            console.log('🛡️ Sentry initialized.');
        }
    };
    document.head.appendChild(script);

    const MAX_ERRORS_PER_SESSION = 50;
    let errorCount = 0;

    function handleError(type, message, source, line, col, errorObj) {
        if (errorCount >= MAX_ERRORS_PER_SESSION) return;
        errorCount++;

        const payload = {
            type: type,
            message: String(message || '').substring(0, 500),
            source: String(source || '').substring(0, 200),
            line: line || 0,
            col: col || 0,
            stack: errorObj?.stack ? String(errorObj.stack).substring(0, 1000) : '',
            url: window.location.href.substring(0, 200),
            timestamp: new Date().toISOString()
        };

        // Log to SecurityLogger if available (flushes to Firestore)
        if (window.SecurityLogger) {
            window.SecurityLogger.logEvent('client_error', payload);
        }

        // Log to Sentry if initialized
        if (window.Sentry) {
            window.Sentry.captureException(errorObj || new Error(message), {
                extra: payload
            });
        }

        // Always log to console in development
        console.error(`[ErrorHandler] ${type}:`, message, payload);
    }

    // Catch synchronous errors
    window.onerror = function (message, source, line, col, error) {
        handleError('uncaught_error', message, source, line, col, error);
        // Return false to allow default browser error handling
        return false;
    };

    // Catch unhandled promise rejections
    window.addEventListener('unhandledrejection', function (event) {
        const reason = event.reason;
        const message = reason instanceof Error ? reason.message : String(reason);
        const stack = reason instanceof Error ? reason.stack : '';
        handleError('unhandled_rejection', message, '', 0, 0, { stack });
    });

    console.log('🛡️ Global Error Handler initialized.');
})();
