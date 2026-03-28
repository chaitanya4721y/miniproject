
/**
 * comparison.js
 * Manages product comparison list and modal.
 */

window.Comparison = {
    MAX_ITEMS: 3,
    KEY: 'compare_list',

    getList: () => JSON.parse(localStorage.getItem(window.Comparison.KEY)) || [],

    add: (product) => {
        let list = window.Comparison.getList();
        if (list.find(p => p.id === product.id)) return; // Already exists

        if (list.length >= window.Comparison.MAX_ITEMS) {
            if (window.Toast) window.Toast.error(`You can only compare up to ${window.Comparison.MAX_ITEMS} products.`);
            else alert(`Max ${window.Comparison.MAX_ITEMS} products.`);
            return;
        }

        const minimal = {
            id: product.id,
            title: product.title,
            image: product.image,
            price: product.price,
            rating: product.avg_rating,
            brand: product.brand,
            specs: product.specifications || {}
        };

        list.push(minimal);
        localStorage.setItem(window.Comparison.KEY, JSON.stringify(list));
        window.Comparison.renderFloatingBar();
    },

    remove: (id) => {
        let list = window.Comparison.getList();
        list = list.filter(p => p.id !== id);
        localStorage.setItem(window.Comparison.KEY, JSON.stringify(list));
        window.Comparison.renderFloatingBar();
        // Refresh modal if open
        const modal = document.getElementById('compare-modal');
        if (modal && modal.style.display === 'flex') {
            window.Comparison.openModal();
        }
    },

    toggle: (product) => {
        const list = window.Comparison.getList();
        if (list.find(p => p.id === product.id)) {
            window.Comparison.remove(product.id);
        } else {
            window.Comparison.add(product);
        }
    },

    renderFloatingBar: () => {
        const list = window.Comparison.getList();
        let bar = document.getElementById('compare-bar');

        if (list.length === 0) {
            if (bar) bar.remove();
            return;
        }

        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'compare-bar';
            bar.style.cssText = `
                position: fixed; bottom: 20px; right: 20px; z-index: 9999;
                background: white; border: 1px solid #ccc; padding: 10px 20px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15); border-radius: 8px;
                display: flex; align-items: center; gap: 15px;
            `;
            document.body.appendChild(bar);
        }

        bar.innerHTML = `
            <span style="font-weight:bold; font-size:0.9rem;">Compare (${list.length})</span>
            <button onclick="window.Comparison.openModal()" style="background:#f08804; border:none; padding:8px 15px; cursor:pointer; font-weight:bold; border-radius:4px;">View Comparison</button>
            <button onclick="window.Comparison.clear()" style="background:transparent; border:none; text-decoration:underline; cursor:pointer; color:#0f1111;">Clear</button>
        `;
    },

    clear: () => {
        localStorage.removeItem(window.Comparison.KEY);
        window.Comparison.renderFloatingBar();
    },

    openModal: () => {
        const list = window.Comparison.getList();
        if (list.length < 2) {
            if (window.Toast) window.Toast.info('Select at least 2 items to compare.');
            return;
        }

        let modal = document.getElementById('compare-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'compare-modal';
            modal.style.cssText = `
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(0,0,0,0.5); z-index: 10000;
                display: flex; justify-content: center; align-items: center;
            `;
            modal.innerHTML = `
                <div style="background:white; width:90%; max-width:800px; max-height:90vh; overflow-y:auto; border-radius:8px; padding:20px; position:relative;">
                    <button onclick="document.getElementById('compare-modal').style.display='none'" style="position:absolute; top:10px; right:15px; border:none; background:transparent; font-size:1.5rem; cursor:pointer;">&times;</button>
                    <h2 style="margin-bottom:20px;">Product Comparison</h2>
                    <div id="compare-content"></div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        modal.style.display = 'flex';

        const content = document.getElementById('compare-content');

        // Build Table
        let html = '<table style="width:100%; border-collapse:collapse;">';

        // Image Row
        html += '<tr><td style="width:20%; font-weight:bold;">Product</td>';
        list.forEach(p => {
            html += `<td style="text-align:center; padding:10px; border:1px solid #eee;">
                <img src="${p.image}" style="height:100px; object-fit:contain;"><br>
                <div style="margin-top:5px; font-weight:bold;">${p.title}</div>
                <button onclick="window.Comparison.remove('${p.id}')" style="margin-top:5px; font-size:0.8rem; color:red; background:none; border:none; cursor:pointer;">Remove</button>
            </td>`;
        });
        html += '</tr>';

        // Price Row
        html += '<tr><td style="font-weight:bold; padding:10px; border:1px solid #eee;">Price</td>';
        list.forEach(p => html += `<td style="text-align:center; padding:10px; border:1px solid #eee; color:#B12704; font-weight:bold;">$${Number(p.price).toFixed(2)}</td>`);
        html += '</tr>';

        // Brand Row
        html += '<tr><td style="font-weight:bold; padding:10px; border:1px solid #eee;">Brand</td>';
        list.forEach(p => html += `<td style="text-align:center; padding:10px; border:1px solid #eee;">${p.brand || '-'}</td>`);
        html += '</tr>';

        // Rating Row
        html += '<tr><td style="font-weight:bold; padding:10px; border:1px solid #eee;">Rating</td>';
        list.forEach(p => html += `<td style="text-align:center; padding:10px; border:1px solid #eee;">${p.rating ? p.rating.toFixed(1) : '0'} ★</td>`);
        html += '</tr>';

        // Specs (Try to match keys)
        const allKeys = new Set();
        list.forEach(p => Object.keys(p.specs || {}).forEach(k => allKeys.add(k)));

        allKeys.forEach(k => {
            html += `<tr><td style="font-weight:bold; padding:10px; border:1px solid #eee; text-transform:capitalize;">${k}</td>`;
            list.forEach(p => html += `<td style="text-align:center; padding:10px; border:1px solid #eee;">${(p.specs && p.specs[k]) || '-'}</td>`);
            html += '</tr>';
        });

        html += '</table>';
        content.innerHTML = html;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.Comparison.renderFloatingBar();
});
