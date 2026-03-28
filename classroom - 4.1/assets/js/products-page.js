
document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.querySelector('.product-container .product-grid');
    if (!grid) return; // specific container logic

    // Basic State
    let currentPage = 1;
    const urlParams = new URLSearchParams(window.location.search);

    // Initial State from URL
    let currentFilters = {
        category: urlParams.get('category') || 'All',
        search: urlParams.get('search') || '',
        range: null, // { min, max }
        sortBy: 'newest'
    };

    // Initialize UI from URL (e.g. check correct category radio)
    initFiltersUI(currentFilters);

    // Initial Load
    await loadProducts(grid, currentPage, currentFilters);

    // --- Event Listeners for Filters ---

    // 1. Categories
    const catRadios = document.querySelectorAll('input[name="category"]');
    catRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            currentFilters.category = e.target.value;
            currentPage = 1; // reset page
            loadProducts(grid, currentPage, currentFilters);
        });
    });

    // 2. Price Range
    const minInput = document.getElementById('min-price');
    const maxInput = document.getElementById('max-price');
    const priceBtn = document.getElementById('apply-price-btn');

    if (priceBtn) {
        priceBtn.addEventListener('click', () => {
            const min = parseFloat(minInput.value) || 0;
            const max = parseFloat(maxInput.value) || 0;
            if (max > 0 || min > 0) {
                currentFilters.minPrice = min;
                if (max > 0) currentFilters.maxPrice = max;
                else delete currentFilters.maxPrice;

                currentPage = 1;
                loadProducts(grid, currentPage, currentFilters);
            }
        });
    }

    // 3. Sorting
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            currentFilters.sortBy = e.target.value;
            currentPage = 1;
            loadProducts(grid, currentPage, currentFilters);
        });
    }

    // Pagination Click Handler Integration
    window.changePage = (newPage) => {
        currentPage = newPage;
        loadProducts(grid, currentPage, currentFilters);
        // Scroll to top of grid
        const top = document.querySelector('.products-page-container');
        if (top) top.scrollIntoView({ behavior: 'smooth' });
    };
});

function initFiltersUI(filters) {
    // Check Radio
    if (filters.category) {
        const radio = document.querySelector(`input[name="category"][value="${filters.category}"]`);
        if (radio) radio.checked = true;
    }

    // Sort Select - Default 'newest' usually
}

async function loadProducts(container, page, filters) {
    // REMOVE: container.innerHTML = '<p class="loading-text">Loading...</p>';
    // We keep skeletons

    try {
        const { data, count, error } = await window.ProductService.getProducts(page, filters);

        if (error) throw error;

        // Update Results Count if we add that UI element
        // document.querySelector('.results-count').textContent = `${count} results`;

        renderProducts(data, container); // Changed to renderProducts
        renderPagination(count, page);

    } catch (err) {
        console.error('Failed to load products:', err);
        container.innerHTML = '<p class="error-text">Failed to load products. please try again.</p>';
    }
}

// Helper function for star rating (assuming this is available or will be added)
function getStarRating(rating) {
    const fullStars = Math.floor(rating || 0);
    let stars = '';
    for (let i = 0; i < 5; i++) {
        stars += i < fullStars ? '★' : '☆';
    }
    return stars;
}

// Render products to grid
function renderProducts(products, container) { // Updated to accept container
    container.innerHTML = ''; // Clear the container

    if (products.length === 0) {
        container.innerHTML = '<div class="no-results">No products found matching your criteria.</div>';
        return;
    }

    // Check if admin is logged in via Firebase auth AND localStorage flag
    const isAdminLoggedIn = window.auth && window.auth.currentUser && window.auth.currentUser.email === 'admin@internal.store';

    function escapeHtml(text) {
        if (!text) return text;
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    products.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.setAttribute('data-id', product.id);

        let adminControls = '';
        if (isAdminLoggedIn) {
            adminControls = `<button class="admin-edit-btn" onclick="requestAnimationFrame(() => enableCardEditMode('${product.id}'))" style="position:absolute; top:5px; right:5px; z-index:10; background:rgba(0,0,0,0.7); color:white; border:none; border-radius:3px; cursor:pointer; padding:2px 5px;">✎</button>`;
        }

        const ratingStars = getStarRating(product.avg_rating || 0); // Use 0 if no rating
        const imgUrl = product.image || 'assets/images/placeholder.png';

        card.innerHTML = `
            ${adminControls}
            <a href="product-detail.html?id=${product.id}" class="product-img-container" style="display:block; cursor:pointer;">
                <img src="${imgUrl}" alt="${escapeHtml(product.title)}" class="product-img" loading="lazy">
            </a>
            <div class="product-info">
                <a href="product-detail.html?id=${product.id}" class="product-title" title="${escapeHtml(product.title)}" style="text-decoration:none; color:inherit; display:block;">${escapeHtml(product.title)}</a>
                <div class="product-rating">
                    <span class="stars" id="prod-stars-${product.id}">${ratingStars}</span>
                    <span class="count" id="prod-count-${product.id}">(${product.review_count || 0})</span>
                </div>
                <div class="product-price">
                    <span class="symbol">₹</span><span class="amount">${Number(product.price).toLocaleString('en-IN')}</span>
                </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px;">
                <button class="add-btn" style="flex:1; margin-right:5px;">Add to Cart</button>
                <label style="font-size:0.8rem; cursor:pointer; display:flex; align-items:center; gap:4px;">
                    <input type="checkbox" class="compare-checkbox" ${window.Comparison && window.Comparison.getList().find(p => p.id === product.id) ? 'checked' : ''}> Compare
                </label>
            </div>
        `;

        const btn = card.querySelector('.add-btn');
        btn.addEventListener('click', (e) => {
            const cartItem = {
                id: product.id,
                name: product.title,
                price: product.price,
                img: product.image,
                quantity: 1
            };
            document.dispatchEvent(new CustomEvent('add-to-cart', { detail: cartItem }));
        });

        const checkbox = card.querySelector('.compare-checkbox');
        checkbox.addEventListener('change', () => {
            if (window.Comparison) window.Comparison.toggle(product);
        });

        container.appendChild(card);
    });

    // Fetch live review stats for these products
    if (window.ReviewsService && products.length > 0) {
        const productIds = products.map(p => p.id);
        window.ReviewsService.getReviewStatsMulti(productIds).then(statsMap => {
            products.forEach(p => {
                const stats = statsMap[p.id];
                if (stats) {
                    const starsEl = document.getElementById(`prod-stars-${p.id}`);
                    const countEl = document.getElementById(`prod-count-${p.id}`);
                    if (starsEl) starsEl.textContent = getStarRating(stats.avgRating);
                    if (countEl) countEl.textContent = `(${window.ReviewsService.formatReviewCount(stats.reviewCount)})`;
                }
            });
        });
    }
}

function renderPagination(totalItems, currentPage) {
    const pageSize = window.ProductService.pageSize;
    const totalPages = Math.ceil(totalItems / pageSize);

    let pagContainer = document.getElementById('pagination-controls');
    if (!pagContainer) return;

    pagContainer.innerHTML = '';
    if (totalPages <= 1) return;

    // Helper for buttons
    const createBtn = (text, page, disabled, action) => {
        const btn = document.createElement('button');
        btn.textContent = text;
        btn.disabled = disabled;
        btn.onclick = action;
        return btn;
    };

    // Prev
    pagContainer.appendChild(createBtn('Previous', currentPage - 1, currentPage === 1, () => window.changePage(currentPage - 1)));

    // Info
    const info = document.createElement('span');
    info.textContent = ` Page ${currentPage} of ${totalPages} `;
    pagContainer.appendChild(info);

    // Next
    pagContainer.appendChild(createBtn('Next', currentPage + 1, currentPage === totalPages, () => window.changePage(currentPage + 1)));
}

// ================= ADMIN EDIT MODE FOR PRODUCT CARDS =================

function enableCardEditMode(productId) {
    const card = document.querySelector(`.product-card[data-id="${productId}"]`);
    if (!card) {
        console.error('Card not found for product:', productId);
        return;
    }

    // Check if already in edit mode
    if (card.classList.contains('editing')) return;
    card.classList.add('editing');

    // Get current values
    const titleEl = card.querySelector('.product-title');
    const priceEl = card.querySelector('.product-price .amount');
    const imgEl = card.querySelector('.product-img');

    const currentTitle = titleEl ? titleEl.textContent : '';
    const currentPrice = priceEl ? priceEl.textContent.replace(/,/g, '') : '0';
    const currentImg = imgEl ? imgEl.src : '';

    // Create edit form overlay
    const editOverlay = document.createElement('div');
    editOverlay.className = 'card-edit-overlay';
    editOverlay.style.cssText = 'position:absolute; top:0; left:0; right:0; bottom:0; background:rgba(255,255,255,0.98); z-index:20; padding:10px; display:flex; flex-direction:column; gap:8px; overflow:auto;';

    editOverlay.innerHTML = `
        <label style="font-size:0.8rem; font-weight:bold;">Title:</label>
        <input type="text" id="edit-card-title-${productId}" value="${currentTitle.replace(/"/g, '&quot;')}" style="width:100%; padding:5px; font-size:0.9rem;">
        
        <label style="font-size:0.8rem; font-weight:bold;">Price (₹):</label>
        <input type="number" id="edit-card-price-${productId}" value="${currentPrice}" style="width:100%; padding:5px; font-size:0.9rem;">
        
        <label style="font-size:0.8rem; font-weight:bold;">Image URL:</label>
        <input type="text" id="edit-card-image-${productId}" value="${currentImg}" style="width:100%; padding:5px; font-size:0.9rem;">
        
        <div style="display:flex; gap:5px; margin-top:auto;">
            <button id="save-card-${productId}" style="flex:1; padding:8px; background:#4CAF50; color:white; border:none; border-radius:4px; cursor:pointer;">Save</button>
            <button id="cancel-card-${productId}" style="flex:1; padding:8px; background:#f44336; color:white; border:none; border-radius:4px; cursor:pointer;">Cancel</button>
        </div>
    `;

    card.style.position = 'relative';
    card.appendChild(editOverlay);

    // Save handler
    document.getElementById(`save-card-${productId}`).onclick = async () => {
        const newTitle = document.getElementById(`edit-card-title-${productId}`).value;
        const newPrice = parseFloat(document.getElementById(`edit-card-price-${productId}`).value);
        const newImage = document.getElementById(`edit-card-image-${productId}`).value;

        if (!newTitle || isNaN(newPrice) || !newImage) {
            alert('Please fill all fields correctly.');
            return;
        }

        try {
            const { doc, updateDoc } = window.Firestore;
            const productRef = doc(window.db, 'products', productId);

            await updateDoc(productRef, {
                title: newTitle,
                price: newPrice,
                image: newImage,
                updated_at: new Date().toISOString()
            });

            // Update UI directly
            if (titleEl) titleEl.textContent = newTitle;
            if (priceEl) priceEl.textContent = Number(newPrice).toLocaleString('en-IN');
            if (imgEl) imgEl.src = newImage;

            // Remove overlay
            editOverlay.remove();
            card.classList.remove('editing');

            if (window.Toast) window.Toast.success('Product updated!');
        } catch (err) {
            console.error('Error updating product:', err);
            alert('Failed to update: ' + err.message);
        }
    };

    // Cancel handler
    document.getElementById(`cancel-card-${productId}`).onclick = () => {
        editOverlay.remove();
        card.classList.remove('editing');
    };
}
