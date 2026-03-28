
document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.getElementById('product-grid') || document.querySelector('.product-grid');

    if (!grid) {
        console.error("Product grid container not found!");
        return;
    }

    // REMOVE: grid.innerHTML = '...loading...'; 
    // We keep the skeleton HTML structure already in index.html

    // Category titles matching the standardized categories
    const categories = [
        // Row 1
        { title: 'Clothes', filter: 'Clothes' },
        { title: 'Health Care', filter: 'Health Care' },
        { title: 'Furniture', filter: 'Furniture' },
        { title: 'Electronics', filter: 'Electronics' },
        // Row 2
        { title: 'Beauty Products', filter: 'Beauty Products' },
        { title: 'Pet Care', filter: 'Pet Care' },
        { title: 'Toys', filter: 'Toys' },
        { title: 'Fashion', filter: 'Fashion' },
        // Row 3
        { title: 'School Accessories', filter: 'School Accessories' },
        { title: 'Cameras', filter: 'Cameras' },
        { title: 'Home & Kitchen', filter: 'Home & Kitchen' },
        { title: 'Sports & Fitness', filter: 'Sports & Fitness' },
        // Row 4
        { title: 'Books & Media', filter: 'Books & Media' },
        { title: 'Garden & Outdoor', filter: 'Garden & Outdoor' },
        { title: 'Office Supplies', filter: 'Office Supplies' },
        { title: 'Baby Products', filter: 'Baby Products' }
    ];

    try {
        // Fetch one product from each category to ensure correct image mapping
        const categoryProducts = {};

        // Use Promise.all but don't block render? 
        // We can render row by row or just wait. 
        // For "instant structure", the skeletons are there.
        // Once data arrives, we replace content.

        await Promise.all(categories.map(async (cat) => {
            const result = await window.ProductService.getProducts(1, {
                category: cat.filter,
                pageSize: 1
            });
            if (result.data && result.data.length > 0) {
                categoryProducts[cat.filter] = result.data[0];
            }
        }));

        if (Object.keys(categoryProducts).length === 0) {
            grid.innerHTML = '<p>No products found.</p>';
            return;
        }

        renderAmazonStyleBoxes(categories, categoryProducts, grid);

    } catch (error) {
        console.error("Home page error:", error);
        grid.innerHTML = '<p class="error-text">Failed to load products. Please try again later.</p>';
    }
});

function renderAmazonStyleBoxes(categories, categoryProducts, container) {
    // Clear skeletons
    container.innerHTML = '';

    categories.forEach((category) => {
        const box = document.createElement('div');
        box.classList.add('box');

        const title = document.createElement('h2');
        title.textContent = category.title;
        box.appendChild(title);

        // Get the product from the same category
        const product = categoryProducts[category.filter];
        const imgContainer = document.createElement('div');
        imgContainer.classList.add('box-img-container');

        if (product) {
            imgContainer.onclick = () => window.location.href = `product-detail.html?id=${product.id}`;

            const img = document.createElement('img');
            img.src = product.image || 'https://via.placeholder.com/280x280?text=No+Image';
            img.alt = product.title;
            img.loading = 'lazy';
            img.classList.add('box-single-img');
            img.onerror = function () { this.src = 'https://via.placeholder.com/280x280?text=No+Image'; };

            // Fade in effect
            img.style.opacity = '0';
            img.onload = () => img.style.opacity = '1';

            imgContainer.appendChild(img);
        } else {
            const img = document.createElement('img');
            img.src = 'https://via.placeholder.com/280x280?text=No+Image';
            img.alt = category.title;
            img.classList.add('box-single-img');
            imgContainer.appendChild(img);
        }

        box.appendChild(imgContainer);

        // Add "See more" link - redirects to products page with category filter
        const boxContent = document.createElement('div');
        boxContent.classList.add('box-content');
        const seeMore = document.createElement('p');
        seeMore.textContent = 'See more';
        seeMore.style.cursor = 'pointer';
        seeMore.addEventListener('click', () => {
            window.location.href = `products.html?category=${encodeURIComponent(category.filter)}`;
        });
        boxContent.appendChild(seeMore);
        box.appendChild(boxContent);

        container.appendChild(box);
    });
}

// Hero Slider Logic
document.addEventListener('DOMContentLoaded', () => {
    const slides = document.querySelectorAll('.hero-slide');
    if (slides.length === 0) return;

    let currentSlide = 0;

    // Ensure first slide is active
    slides[0].classList.add('active');

    function showSlide(index) {
        slides.forEach((slide) => slide.classList.remove('active'));
        slides[index].classList.add('active');
    }

    setInterval(() => {
        currentSlide = (currentSlide + 1) % slides.length;
        showSlide(currentSlide);
    }, 5000); // 5 seconds

    // Countdown Logic for Home Banner
    const homeCountdown = document.getElementById('home-countdown');
    if (homeCountdown) {
        let duration = 5 * 60 * 60 + 30 * 60; // 5h 30m
        setInterval(() => {
            duration--;
            if (duration < 0) duration = 0;
            const h = Math.floor(duration / 3600);
            const m = Math.floor((duration % 3600) / 60);
            const s = duration % 60;
            homeCountdown.textContent = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        }, 1000);
    }

    // Render Recently Viewed
    if (window.RecentlyViewed) {
        window.RecentlyViewed.render('home-recently-viewed');
    }
});
