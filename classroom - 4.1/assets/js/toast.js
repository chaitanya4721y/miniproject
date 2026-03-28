
/**
 * toast.js
 * A simple toast notification system to replace browser alerts.
 */

class ToastManager {
    constructor() {
        this.container = document.createElement('div');
        this.container.id = 'toast-container';
        document.body.appendChild(this.container);

        // Add Styles dynamically
        const style = document.createElement('style');
        style.innerHTML = `
            #toast-container {
                position: fixed;
                bottom: 20px;
                right: 20px;
                z-index: 999999;
                display: flex;
                flex-direction: column;
                gap: 10px;
            }
            .toast {
                min-width: 250px;
                background: #333;
                color: #fff;
                padding: 12px 20px;
                border-radius: 4px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                font-size: 0.9rem;
                display: flex;
                align-items: center;
                gap: 10px;
                animation: slideIn 0.3s ease forwards;
                opacity: 0;
            }
            .toast.success { background: #4caf50; } /* Green */
            .toast.error { background: #f44336; }   /* Red */
            .toast.info { background: #2196f3; }    /* Blue */
            
            .toast.hiding {
                animation: fadeOut 0.3s ease forwards;
            }
            
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes fadeOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }

    show(message, type = 'info', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        // Icon based on type
        let icon = '';
        if (type === 'success') icon = '<i class="fa-solid fa-check-circle"></i>';
        if (type === 'error') icon = '<i class="fa-solid fa-exclamation-circle"></i>';
        if (type === 'info') icon = '<i class="fa-solid fa-info-circle"></i>';

        toast.innerHTML = `${icon} <span>${message}</span>`;

        this.container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('hiding');
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }, duration);
    }

    success(msg) { this.show(msg, 'success'); }
    error(msg) { this.show(msg, 'error'); }
    info(msg) { this.show(msg, 'info'); }
}

window.Toast = new ToastManager();
