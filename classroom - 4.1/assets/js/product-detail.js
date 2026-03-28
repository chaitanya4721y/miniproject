
document.addEventListener('DOMContentLoaded', async () => {
    const mainContent = document.getElementById('main-content');
    const params = new URLSearchParams(window.location.search);
    const productId = params.get('id');

    if (!productId) {
        mainContent.innerHTML = '<p class="error-text">Product not found. <a href="products.html">Browse products</a></p>';
        return;
    }

    try {
        const product = await window.ProductService.getProductById(productId);

        if (!product) {
            mainContent.innerHTML = '<p class="error-text">Product not found in our catalog.</p>';
            return;
        }

        renderProductDetail(product, mainContent);

    } catch (err) {
        console.error("Error loading product:", err);
        mainContent.innerHTML = '<p class="loading-container">Sorry, we could not load this product right now.</p>';
        return;
    }

    // --- Admin Edit Mode Check: Verify Firebase auth AND localStorage flag ---
    if (window.auth && window.auth.currentUser && window.auth.currentUser.email === 'admin@internal.store') {
        setTimeout(() => enableEditMode(productId), 500);
    }
});

function escapeHtml(text) {
    if (!text) return text;
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function renderProductDetail(product, container) {
    // Generate star rating string
    const ratingStars = getStarRating(product.avg_rating);
    const imgUrl = product.image || 'assets/images/placeholder.png';
    const isOutOfStock = product.stock_quantity <= 0;

    container.innerHTML = `
        <div class="product-detail-container">
            <div class="product-image-section">
                <img src="${imgUrl}" alt="${escapeHtml(product.title)}">
            </div>
            
            <div class="product-info-section">
                <h1>${escapeHtml(product.title)}</h1>
                <div class="meta-info">
                    <span class="brand">Brand: ${product.brand || 'Generic'}</span> | 
                    <span class="rating" id="product-header-rating"><span class="stars">☆☆☆☆☆</span> (<span class="count">0</span> reviews)</span>
                </div>
                
                <div class="price">₹${Number(product.price).toFixed(2)}</div>
                
                <div class="description">
                    <h3>About this item</h3>
                    <p>${escapeHtml(product.description)}</p>
                </div>

                ${renderSpecs(product.specifications)}
            </div>

            <div class="product-actions">
                <div class="price-box">
                    <span class="currency">₹</span><span class="amount">${Number(product.price).toFixed(2)}</span>
                </div>
                <div class="status" style="color: ${isOutOfStock ? 'red' : 'green'}; margin-bottom:10px;">
                    ${isOutOfStock ? 'Currently Unavailable' : 'In Stock'}
                </div>
                
                <button class="action-btn add-to-cart-btn" ${isOutOfStock ? 'disabled' : ''}>Add to Cart</button>
                <button class="action-btn buy-now-btn" ${isOutOfStock ? 'disabled' : ''}>Buy Now</button>
            </div>
        </div>

        </div>

        <!-- Related Products Section -->
        <div class="related-products-section" style="max-width:1200px; margin:40px auto; padding:20px;">
            <h2 style="margin-bottom:20px;">Related Products</h2>
            <div class="product-grid" id="related-grid" style="grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));">
                 <!-- 4 Skeleton Cards -->
                 <div class="product-card skeleton-card">
                   <div class="skeleton skeleton-img"></div>
                   <div class="skeleton skeleton-title"></div>
                   <div class="skeleton skeleton-price"></div>
                 </div>
                 <div class="product-card skeleton-card">
                   <div class="skeleton skeleton-img"></div>
                   <div class="skeleton skeleton-title"></div>
                   <div class="skeleton skeleton-price"></div>
                 </div>
                 <div class="product-card skeleton-card">
                   <div class="skeleton skeleton-img"></div>
                   <div class="skeleton skeleton-title"></div>
                   <div class="skeleton skeleton-price"></div>
                 </div>
                 <div class="product-card skeleton-card">
                   <div class="skeleton skeleton-img"></div>
                   <div class="skeleton skeleton-title"></div>
                   <div class="skeleton skeleton-price"></div>
                 </div>
            </div>
        </div>

        <!-- Customer Reviews Section -->
        <div class="reviews-section" style="max-width:1200px; margin:40px auto; padding:20px;">
            <div class="reviews-header" style="margin-bottom:20px; padding-bottom:10px; border-bottom:1px solid #ddd;">
                <h2>Customer Reviews</h2>
                <div id="product-review-box-rating" style="margin-top: 10px; font-size: 1.2rem;">
                    <span class="stars" style="color: #FFA41C;">☆☆☆☆☆</span> <span class="count" style="font-size: 1rem; color: #555;">(0 reviews)</span>
                </div>
            </div>
            
            <div class="reviews-layout" style="display:grid; grid-template-columns: 350px 1fr; gap:40px;">
                <div class="review-sidebar">
                    <h3>Review this product</h3>
                    <p style="color:#555; font-size:0.9rem; margin:10px 0;">Share your thoughts with other customers</p>
                    
                    <div id="review-form-auth-check" style="margin-top:20px; padding:20px; border:1px solid #ddd; border-radius:8px; text-align:center;">
                        <p style="margin-bottom:15px; color:#555;">Please sign in to write a review</p>
                        <a href="login.html" class="action-btn add-to-cart-btn" style="text-decoration:none; display:inline-block;">Sign In</a>
                    </div>

                    <form id="review-form" style="display:none; margin-top:20px; padding:20px; border:1px solid #ddd; border-radius:8px; background:#f9f9f9;">
                        <div class="form-group" style="margin-bottom:15px;">
                            <label style="display:block; font-weight:bold; margin-bottom:5px;">Overall Rating</label>
                            <select id="rating-input" required style="width:100px; padding:8px; border-radius:4px; border:1px solid #ccc;">
                                <option value="5">★★★★★ (5)</option>
                                <option value="4">★★★★☆ (4)</option>
                                <option value="3">★★★☆☆ (3)</option>
                                <option value="2">★★☆☆☆ (2)</option>
                                <option value="1">★☆☆☆☆ (1)</option>
                            </select>
                        </div>
                        <div class="form-group" style="margin-bottom:15px;">
                            <label style="display:block; font-weight:bold; margin-bottom:5px;">Add a written review</label>
                            <textarea id="comment-input" required placeholder="What did you like or dislike? What did you use this product for?" style="width:100%; height:120px; padding:10px; border-radius:4px; border:1px solid #ccc; font-family:inherit; resize:vertical;"></textarea>
                        </div>
                        <button type="submit" class="action-btn buy-now-btn" style="width:100%; border-radius:4px; margin-top:5px;">Submit Review</button>
                    </form>
                </div>
                
                <div class="reviews-content">
                    <div id="reviews-list">
                        <div class="loading-container">Loading reviews...</div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Recently Viewed Section -->
        <div id="recently-viewed-section"></div>
    `;

    // Track View
    window.RecentlyViewed.addProduct(product);
    // Render History
    window.RecentlyViewed.render('recently-viewed-section');

    // Fetch Related
    fetchRelatedProducts(product.category, product.id);

    // Initialize Reviews
    loadReviews(product.id);
    setupReviewForm(product.id);

    // Add Event Listeners
    if (!isOutOfStock) {
        const addToCartBtn = container.querySelector('.add-to-cart-btn');
        addToCartBtn.addEventListener('click', () => {
            const cartItem = {
                id: product.id,
                name: product.title,
                price: product.price,
                img: product.image,
                quantity: 1
            };
            document.dispatchEvent(new CustomEvent('add-to-cart', { detail: cartItem }));
        });

        const buyNowBtn = container.querySelector('.buy-now-btn');
        buyNowBtn.addEventListener('click', () => {
            // Add to cart and redirect to cart/checkout
            const cartItem = {
                id: product.id,
                name: product.title,
                price: product.price,
                img: product.image,
                quantity: 1
            };
            document.dispatchEvent(new CustomEvent('add-to-cart', { detail: cartItem }));

            // Small delay to allow save, then redirect
            setTimeout(() => {
                window.location.href = 'cart.html';
            }, 300);
        });
    }
}

async function loadReviews(productId) {
    const container = document.getElementById('reviews-list');
    if (!container) return;

    // container.innerHTML = '<div class="skeleton-text"></div>'; // Optional: add review skeletons later

    const reviews = await window.ReviewsService.getReviews(productId);

    if (reviews.length === 0) {
        container.innerHTML = '<p>No customer reviews yet. Be the first to review this product!</p>';
        return;
    }

    container.innerHTML = '';
    reviews.forEach(review => {
        const userName = review.user_name || 'Chaitanya Mart Customer';
        const date = new Date(review.created_at).toLocaleDateString();

        const reviewEl = document.createElement('div');
        reviewEl.className = 'review-item';
        reviewEl.innerHTML = `
            <div class="review-author">
                <div class="review-avatar">
                    <i class="fa-solid fa-user"></i> 
                </div> 
                <span>${userName}</span>
            </div>
            <div class="review-stars-date">
                <span class="review-stars">${getStarRating(review.rating)}</span>
                <span class="review-date">Reviewed on ${date}</span>
            </div>
            <div class="review-text">${escapeHtml(review.comment)}</div>
        `;
        container.appendChild(reviewEl);
    });

    // Also update the header rating summary
    const stats = await window.ReviewsService.getReviewStats(productId);

    // Update Header
    const headerRating = document.getElementById('product-header-rating');
    if (headerRating) {
        headerRating.innerHTML = `<span class="stars">${getStarRating(stats.avgRating)}</span> (<span class="count">${window.ReviewsService.formatReviewCount(stats.reviewCount)}</span> reviews)`;
    }

    // Update Review Box Header
    const reviewBoxRating = document.getElementById('product-review-box-rating');
    if (reviewBoxRating) {
        reviewBoxRating.innerHTML = `<span class="stars" style="color: #FFA41C;">${getStarRating(stats.avgRating)}</span> <span class="count" style="font-size: 1rem; color: #555;">(${window.ReviewsService.formatReviewCount(stats.reviewCount)} reviews)</span>`;
    }

    // Update RV rating if we've rendered it
    if (window.RecentlyViewed) {
        window.RecentlyViewed.updateStats(productId, stats.avgRating, stats.reviewCount);
    }
}

async function setupReviewForm(productId) {
    const authContainer = document.getElementById('review-form-auth-check');
    const form = document.getElementById('review-form');

    // Use Firebase Auth State Listener
    window.FirebaseAuth.onAuthStateChanged(window.auth, (user) => {
        if (user) {
            if (authContainer) authContainer.style.display = 'none';
            if (form) {
                form.style.display = 'block';

                // Prevent multiple listeners if auth state changes multiple times (unlikely in single session but good practice)
                if (form.getAttribute('data-listening') === 'true') return;

                form.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    // Get latest user
                    const currentUser = window.auth.currentUser;
                    if (!currentUser) {
                        alert("You must be signed in to submit a review.");
                        return;
                    }

                    const btn = form.querySelector('button');
                    const originalText = btn.textContent;
                    btn.disabled = true;
                    btn.textContent = 'Submitting...';

                    const rating = document.getElementById('rating-input').value;
                    const comment = document.getElementById('comment-input').value;

                    const reviewData = {
                        product_id: productId,
                        user_id: currentUser.uid,
                        user_name: currentUser.displayName || 'Chaitanya Mart Customer',
                        rating: parseInt(rating),
                        comment: comment
                    };

                    const { error } = await window.ReviewsService.submitReview(reviewData);

                    if (error) {
                        if (window.Toast) window.Toast.error('Error submitting review: ' + error.message);
                        else alert('Error: ' + error.message);

                        btn.textContent = originalText;
                        btn.disabled = false;
                    } else {
                        // Success
                        form.reset();
                        btn.textContent = 'Review Submitted!';

                        if (window.Toast) {
                            window.Toast.success('Review submitted successfully!');
                        } else {
                            alert('Review submitted successfully!');
                        }

                        setTimeout(() => {
                            btn.textContent = originalText;
                            btn.disabled = false;
                            // Reload reviews
                            loadReviews(productId);
                        }, 2000);
                    }
                });

                form.setAttribute('data-listening', 'true');
            }
        } else {
            // Logged out
            if (authContainer) authContainer.style.display = 'block';
            if (form) form.style.display = 'none';
        }
    });
}

async function fetchRelatedProducts(category, currentId) {
    const grid = document.getElementById('related-grid');
    if (!grid) return;

    // REMOVE: grid.innerHTML = '<p>Loading...</p>';

    try {
        // We can use ProductService.getProducts but strictly we want filters.
        // Use ProductService with category filter for related products.

        const { data, error } = await window.ProductService.getProducts(1, { category });
        if (error) throw error;

        const related = data.filter(p => p.id !== currentId).slice(0, 4);

        if (related.length === 0) {
            grid.innerHTML = '<p>No related products found.</p>';
            return;
        }

        grid.innerHTML = '';
        related.forEach(p => {
            const card = document.createElement('div');
            card.className = 'product-card'; // Reuse styles
            card.innerHTML = `
            <a href="product-detail.html?id=${p.id}" style="text-decoration:none; color:inherit; display:block;">
                <img src="${p.image || 'assets/images/placeholder.png'}" style="height:150px; width:100%; object-fit:contain;" loading="lazy" />
                <h4 style="font-size:1rem; margin:10px 0;">${p.title}</h4>
            </a>
            <p class="price" style="color:#B12704;">₹${Number(p.price).toFixed(2)}</p>
        `;
            grid.appendChild(card);
        });

    } catch (e) {
        console.error("Related fetch error", e);
        grid.innerHTML = '';
    }
}

function renderSpecs(specs) {
    if (!specs || Object.keys(specs).length === 0) return '';

    let html = '<div class="specifications" style="margin-top:20px;"><h3>Specifications</h3><ul style="list-style:none; padding:0;">';
    for (const [key, value] of Object.entries(specs)) {
        html += `<li style="margin-bottom:5px;"><strong>${key}:</strong> ${value}</li>`;
    }
    html += '</ul></div>';
    return html;
}

function getStarRating(rating) {
    const fullStars = Math.floor(rating || 0);
    let stars = '';
    for (let i = 0; i < 5; i++) {
        stars += i < fullStars ? '★' : '☆';
    }
    return stars;
}

// ================= ADMIN EDIT MODES =================

function enableEditMode(productId) {
    const container = document.querySelector('.product-info-section');
    if (!container) return;

    // Create Edit Button
    const editBtn = document.createElement('button');
    editBtn.innerText = "✎ Edit Product";
    editBtn.className = "action-btn";
    editBtn.style.cssText = "background:#333; color:white; margin-bottom:15px; width:auto; padding:8px 15px;";

    // Convert text to inputs on click
    editBtn.onclick = () => {
        if (editBtn.innerText === "Save Changes") {
            saveProductChanges(productId);
            return;
        }

        // 1. Title
        const titleEl = container.querySelector('h1');
        const currentTitle = titleEl.innerText;
        titleEl.innerHTML = `<input type="text" id="edit-title" value="${currentTitle.replace(/"/g, '&quot;')}" style="width:100%; font-size:1.5rem; padding:5px;">`;

        // 2. Price
        const priceEl = container.querySelector('.price');
        const currentPrice = priceEl.innerText.replace(/[^0-9.]/g, '');
        priceEl.innerHTML = `₹<input type="number" id="edit-price" value="${currentPrice}" style="font-size:1.2rem; padding:5px; width:100px;">`;

        // 3. Description
        const descEl = container.querySelector('.description p');
        const currentDesc = descEl.innerText;
        descEl.innerHTML = `<textarea id="edit-desc" style="width:100%; height:150px; padding:10px;">${currentDesc}</textarea>`;

        // 4. Image URL (New)
        const imgEl = document.querySelector('.product-image-section img');
        const currentImg = imgEl ? imgEl.src : '';
        const imgContainer = document.querySelector('.product-image-section');
        // Insert input above image
        const imgInput = document.createElement('div');
        imgInput.innerHTML = `<label style="display:block; font-weight:bold; margin-bottom:5px;">Image URL:</label>
                              <input type="text" id="edit-image" value="${currentImg}" style="width:100%; padding:5px; margin-bottom:10px;">`;
        imgContainer.insertBefore(imgInput, imgEl);

        // Change button to Save
        editBtn.innerText = "Save Changes";
        editBtn.style.background = "#4CAF50"; // Green
    };

    container.insertBefore(editBtn, container.firstChild);
}

async function saveProductChanges(productId) {
    const newTitle = document.getElementById('edit-title').value;
    const newPrice = parseFloat(document.getElementById('edit-price').value);
    const newDesc = document.getElementById('edit-desc').value;
    const newImage = document.getElementById('edit-image').value;

    if (!newTitle || !newPrice || !newDesc || !newImage) {
        alert("Please fill all fields.");
        return;
    }

    try {
        const { doc, updateDoc } = window.Firestore;
        const productRef = doc(window.db, "products", productId);

        await updateDoc(productRef, {
            title: newTitle,
            price: newPrice,
            description: newDesc,
            image: newImage,
            updated_at: new Date().toISOString()
        });

        alert("Product updated successfully!");
        window.location.reload();

    } catch (err) {
        console.error("Error updating product:", err);
        alert("Failed to update product: " + err.message);
    }
}
