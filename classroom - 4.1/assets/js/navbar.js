
/**
 * navbar.js
 * Handles global navigation logic: Search, Auth Status, Cart Badge syncing
 */
document.addEventListener('DOMContentLoaded', async () => {
    console.log('[Navbar] DOMContentLoaded fired on ' + window.location.pathname);
    removeDuplicateNavbars();
    setupSearch();
    updateAuthStatus(); // Not awaiting, let it handle state change async
});

// ... Keep existing removeDuplicateNavbars and setupSearch as they are DB agnostic ...
// We can copy them from previous view_file or assume they are fine. 
// Actually, I should preserve them. I'll paste the whole content.

function removeDuplicateNavbars() {
    console.log('[Navbar] Checking for duplicates...');
    const navs = document.querySelectorAll('nav, .navbar');
    const uniqueNavs = [...new Set(navs)];
    console.log(`[Navbar] Found ${navs.length} nav elements, ${uniqueNavs.length} unique.`);

    if (uniqueNavs.length <= 1) return;

    console.warn(`Duplicate navbars detected (${uniqueNavs.length}). resolving...`);

    let currentPath = window.location.pathname.split('/').pop();
    if (!currentPath || currentPath === '') currentPath = 'index.html';

    let bestCandidate = uniqueNavs[0];
    let bestScore = -1;

    uniqueNavs.forEach((nav, index) => {
        let score = 0;
        const activeLink = nav.querySelector(`a[href="${currentPath}"]`);

        if (activeLink && (activeLink.classList.contains('active') || activeLink.className.includes('active'))) {
            score += 10;
        } else if (nav.innerHTML.includes(`href="${currentPath}"`) && nav.innerHTML.includes('active')) {
            score += 5;
        }

        if (score > bestScore) {
            bestScore = score;
            bestCandidate = nav;
        }
    });

    uniqueNavs.forEach(nav => {
        if (nav !== bestCandidate) {
            nav.remove();
        }
    });
}

const observer = new MutationObserver(() => {
    const navs = document.querySelectorAll('nav, .navbar');
    const uniqueNavs = [...new Set(navs)];
    if (uniqueNavs.length > 1) removeDuplicateNavbars();
});
observer.observe(document.documentElement, { childList: true, subtree: true });

function setupSearch() {
    const searchInput = document.querySelector('.search-input');
    const searchIcon = document.querySelector('.nav-search .search-icon');

    if (!searchInput) return;

    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            performSearch(searchInput.value);
        }
    });

    if (searchIcon) {
        searchIcon.addEventListener('click', () => {
            performSearch(searchInput.value);
        });
    }
}

function performSearch(query) {
    if (!query.trim()) return;
    window.location.href = `products.html?search=${encodeURIComponent(query.trim())}`;
}

function updateAuthStatus() {
    // Wait for Auth to be ready
    if (!window.FirebaseAuth || !window.auth) {
        // Try again shortly
        setTimeout(updateAuthStatus, 500);
        return;
    }

    const { onAuthStateChanged, signOut } = window.FirebaseAuth;

    onAuthStateChanged(window.auth, (user) => {
        // Handle complex Amazon-style navbar
        const navSignin = document.querySelector('.nav-signin') || document.querySelector('.nav-singin');
        // Handle simple navbar
        const simpleNav = document.querySelector('.navbar ul');

        if (user) {
            // User is logged in
            const name = user.displayName || user.email?.split('@')[0] || 'User';

            // 1. Update complex navbar
            if (navSignin) {
                let helloSpan = navSignin.querySelector('span');
                const navSecond = navSignin.querySelector('.nav-second');
                const linkElement = navSignin.querySelector('a');

                if (helloSpan) helloSpan.textContent = `Hello, ${name}`;
                if (navSecond) navSecond.textContent = 'Sign Out';

                if (linkElement) {
                    linkElement.removeAttribute('href');
                    linkElement.style.cursor = 'pointer';
                }
                navSignin.style.cursor = 'pointer';

                const newNavSignin = navSignin.cloneNode(true);
                navSignin.parentNode.replaceChild(newNavSignin, navSignin);

                newNavSignin.addEventListener('click', async (e) => {
                    e.preventDefault();
                    if (confirm(`Signed in as ${user.email}. Sign out?`)) {
                        await signOut(window.auth);
                        window.location.reload();
                    }
                });
            }

            // 2. Update simple navbar
            if (simpleNav) {
                const loginLink = simpleNav.querySelector('a[href="login.html"]');
                if (loginLink) {
                    loginLink.textContext = 'Sign Out'; // Typo fix: textContent
                    loginLink.textContent = 'Sign Out';
                    loginLink.href = '#';
                    loginLink.onclick = async (e) => {
                        e.preventDefault();
                        await signOut(window.auth);
                        window.location.reload();
                    };
                }
            }

            // 3. Panel Login
            const panelLogin = document.querySelector('.panel-ops a[href="login.html"]');
            if (panelLogin) {
                panelLogin.querySelector('p').textContent = 'Sign Out';
                panelLogin.href = '#';
                panelLogin.onclick = async (e) => {
                    e.preventDefault();
                    await signOut(window.auth);
                    window.location.reload();
                };
            }

        } else {
            // User is not logged in
            if (navSignin) {
                // Reset if needed (e.g. if we signed out without reload, though reload is standard)
                let helloSpan = navSignin.querySelector('span');
                const navSecond = navSignin.querySelector('.nav-second');

                if (helloSpan) helloSpan.textContent = "Hello, sign in";
                if (navSecond) navSecond.textContent = "Account & Lists";

                const newNavSignin = navSignin.cloneNode(true);
                navSignin.parentNode.replaceChild(newNavSignin, navSignin);

                newNavSignin.style.cursor = 'pointer';
                newNavSignin.addEventListener('click', () => {
                    window.location.href = 'login.html';
                });
            }
        }
    });
}
