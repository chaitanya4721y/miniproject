/**
 * newsletter.js
 * Handles newsletter subscription interactions.
 * Supports scoped initialization for SPA.
 */

window.setupNewsletter = function (root = document) {
    const input = root.querySelector('.newsletter-input');
    const btn = root.querySelector('.newsletter-btn');

    if (input && btn) {
        // Clone button to remove old listeners
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);

        newBtn.addEventListener('click', () => {
            const email = input.value.trim();
            if (!email || !email.includes('@')) {
                if (window.Toast) window.Toast.error('Please enter a valid email.');
                else alert('Please enter a valid email.');
                return;
            }

            if (window.Toast) window.Toast.success('Thanks for subscribing!');
            else alert('Thanks for subscribing!');

            input.value = '';
            localStorage.setItem('newsletter_sub', email);
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.setupNewsletter(document);
});
