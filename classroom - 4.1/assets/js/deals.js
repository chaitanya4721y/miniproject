// assets/js/deals.js
document.addEventListener('DOMContentLoaded', async () => {
    // 1. Countdown Logic
    startCountdown();

    // 2. Fetch Deals
    const grid = document.getElementById('deals-grid');
    try {
        const { data } = await window.ProductService.getProducts(1, { sortBy: 'price_asc' });

        const deals = data.filter(p => p.discount_percentage > 0 || Math.random() > 0.7); // Fallback random deals for demo

        if (deals.length === 0) {
            grid.innerHTML = '<p>No active deals right now.</p>';
        } else {
            grid.innerHTML = '';
            deals.forEach(product => {
                const discount = product.discount_percentage > 0 ? product.discount_percentage : Math.floor(Math.random() * 20) + 10;
                const originalPrice = (product.price * (1 + discount / 100)).toFixed(2);
                const imgSrc = product.image || 'https://via.placeholder.com/200x200?text=No+Image';

                const card = document.createElement('div');
                card.className = 'product-card';
                card.innerHTML = `
                     <div style="position:absolute; top:10px; left:10px; z-index:10;">
                        <span class="deal-badge">-${discount}%</span>
                        <span style="color:#cc0c39; font-weight:bold;">Limited time deal</span>
                     </div>
                     <a href="product-detail.html?id=${product.id}" style="text-decoration:none; color:inherit; display:block; margin-top:25px;">
                        <img src="${imgSrc}" loading="lazy" onerror="this.src='https://via.placeholder.com/200x200?text=No+Image'" style="height:180px; width:100%; object-fit:contain; margin-bottom:10px;">
                        <h3>${product.title}</h3>
                     </a>
                     <div style="margin-top:5px;">
                        <span style="font-size:1.2rem; font-weight:bold;">₹${Number(product.price).toFixed(2)}</span>
                        <span style="text-decoration:line-through; color:#555; font-size:0.9rem;">₹${originalPrice}</span>
                     </div>
                     <button class="add-btn" style="margin-top:10px;">Add to Cart</button>
                `;

                // Add to Cart Logic
                const btn = card.querySelector('.add-btn');
                btn.addEventListener('click', () => {
                    const cartItem = {
                        id: product.id,
                        name: product.title,
                        price: product.price,
                        img: product.image,
                        quantity: 1
                    };
                    document.dispatchEvent(new CustomEvent('add-to-cart', { detail: cartItem }));
                    if (window.Toast) window.Toast.success('Added to Cart!');
                });

                grid.appendChild(card);
            });
        }
    } catch (e) {
        console.error(e);
        grid.innerHTML = '<p>Error loading deals.</p>';
    }
});

function startCountdown() {
    const display = document.getElementById('countdown');
    let duration = 5 * 60 * 60 + 30 * 60; // 5 hours 30 mins

    const timer = setInterval(() => {
        duration--;
        const h = Math.floor(duration / 3600);
        const m = Math.floor((duration % 3600) / 60);
        const s = duration % 60;
        display.textContent = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        if (duration <= 0) clearInterval(timer);
    }, 1000);
}
