
/**
 * recently-viewed.js
 * Manages recently viewed products using localStorage.
 */

const RV_KEY = 'recently_viewed';
const MAX_RV = 10;

window.RecentlyViewed = {
    addProduct: (product) => {
        let list = JSON.parse(localStorage.getItem(RV_KEY)) || [];
        // Remove tracking of duplicate if exists to bump it to top
        list = list.filter(p => p.id !== product.id);

        // Add minimal data to top
        const minimal = {
            id: product.id,
            title: product.title,
            image: product.image,
            price: product.price,
            rating: product.avg_rating || 0,
            reviews: product.review_count || 0
        };

        list.unshift(minimal);

        // Trim
        if (list.length > MAX_RV) list = list.slice(0, MAX_RV);

        localStorage.setItem(RV_KEY, JSON.stringify(list));
    },

    getProducts: () => {
        return JSON.parse(localStorage.getItem(RV_KEY)) || [];
    },

    render: (containerId) => {
        const container = document.getElementById(containerId);
        if (!container) return;

        const products = window.RecentlyViewed.getProducts();
        if (products.length === 0) {
            container.style.display = 'none';
            return;
        }

        container.style.display = 'block';

        // Basic carousel/grid style
        let html = `
            <div class="rv-container" style="background:white; padding:20px; margin-top:20px; border-top:1px solid #ddd;">
                <h3 style="font-size:1.5rem; margin-bottom:15px;">Your Recently Viewed Items</h3>
                <div class="rv-grid" style="display:flex; gap:20px; overflow-x:auto; padding-bottom:10px;">
        `;

        products.forEach(p => {
            html += `
                <div class="rv-card" style="min-width:160px; max-width:160px; flex-shrink:0;">
                    <a href="product-detail.html?id=${p.id}" style="text-decoration:none; color:inherit;">
                        <img src="${p.image || 'assets/images/placeholder.png'}" style="width:100%; height:160px; object-fit:contain; margin-bottom:5px;" loading="lazy">
                        <div style="color:#007185; font-size:0.9rem; height:2.4em; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical;">${p.title}</div>
                        <div style="color:#B12704; font-weight:bold; margin-top:5px;">₹${Number(p.price).toLocaleString('en-IN')}</div>
                        <div style="font-size:0.8rem; color:#555;"><span id="rv-stars-${p.id}">${getStarRating(p.rating)}</span> (<span id="rv-count-${p.id}">${p.reviews}</span>)</div>
                    </a>
                </div>
             `;
        });

        html += `   </div>
            </div>
        `;

        container.innerHTML = html;

        // Fetch and update actual stats
        if (window.ReviewsService) {
            const productIds = products.map(p => p.id);
            window.ReviewsService.getReviewStatsMulti(productIds).then(statsMap => {
                products.forEach(p => {
                    const stats = statsMap[p.id];
                    if (stats) {
                        const starsEl = document.getElementById(`rv-stars-${p.id}`);
                        const countEl = document.getElementById(`rv-count-${p.id}`);
                        if (starsEl) starsEl.textContent = getStarRating(stats.avgRating);
                        if (countEl) countEl.textContent = window.ReviewsService.formatReviewCount(stats.reviewCount);

                        // Update cache so next render is faster
                        p.rating = stats.avgRating;
                        p.reviews = stats.reviewCount;
                    }
                });
                localStorage.setItem(RV_KEY, JSON.stringify(products));
            });
        }
    },

    updateStats: (productId, avgRating, reviewCount) => {
        let list = JSON.parse(localStorage.getItem(RV_KEY)) || [];
        const index = list.findIndex(p => p.id === productId);
        if (index > -1) {
            list[index].rating = avgRating;
            list[index].reviews = reviewCount;
            localStorage.setItem(RV_KEY, JSON.stringify(list));
        }
    }
};

// Helper if not globally available
function getStarRating(rating) {
    const fullStars = Math.floor(rating || 0);
    let stars = '';
    for (let i = 0; i < 5; i++) {
        stars += i < fullStars ? '★' : '☆';
    }
    return stars;
}
