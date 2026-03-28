/**
 * router.js
 * Implements a DOM-caching SPA router.
 * Supports http/https via fetch and file:// via iframe fallback.
 */

(function () {
    // 1. Stop if running inside the hidden iframe helper
    try {
        if (window.self !== window.top) return;
    } catch (e) {
        return; // recursive protection
    }

    // 2. Prevent recursive execution in main window
    if (window.SPA_ROUTER_ACTIVE) return;
    window.SPA_ROUTER_ACTIVE = true;

    const EXCLUDED_PATHS = ['login.html', 'signup.html'];
    const CONTAINER_ID_PREFIX = 'spa-page-';
    const SCROLL_CACHE = new Map();

    console.log('[Router] Initialized');

    // --- Helper: Fetch Content (handles file:// protocol) ---
    function fetchContent(url) {
        return new Promise((resolve, reject) => {
            // Use Fetch for HTTP/HTTPS
            if (window.location.protocol.startsWith('http')) {
                fetch(url)
                    .then(res => {
                        if (!res.ok) throw new Error('HTTP Error ' + res.status);
                        return res.text();
                    })
                    .then(resolve)
                    .catch(reject);
                return;
            }

            // Use Iframe for file:// (or fallback)
            console.log('[Router] Using Iframe fallback for file protocol');
            const iframe = document.createElement('iframe');
            iframe.style.display = 'none';
            iframe.src = url;

            iframe.onload = () => {
                try {
                    // Try to access content
                    const doc = iframe.contentDocument || iframe.contentWindow.document;
                    if (!doc) throw new Error('Cannot access iframe document');

                    // We need the full HTML to properly parse head/body usually, 
                    // but doc.documentElement.outerHTML gives us everything
                    const html = doc.documentElement.outerHTML;

                    // Cleanup
                    setTimeout(() => {
                        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
                    }, 0);

                    resolve(html);
                } catch (e) {
                    console.error('[Router] Iframe access error:', e);
                    reject(e);
                }
            };

            iframe.onerror = (e) => {
                console.error('[Router] Iframe load error');
                reject(e);
            };

            document.body.appendChild(iframe);
        });
    }

    // --- Core Logic ---

    function getPageId(url) {
        try {
            const path = new URL(url, window.location.origin).pathname;
            let pageName = path.split('/').pop();
            // Handle root / -> index.html
            if (!pageName || pageName === '/' || path.endsWith('/')) pageName = 'index.html';
            return CONTAINER_ID_PREFIX + pageName.replace(/[^a-zA-Z0-9-]/g, '_');
        } catch (e) {
            return CONTAINER_ID_PREFIX + 'err';
        }
    }

    function initCurrentPage() {
        const currentUrl = window.location.href;
        const pageId = getPageId(currentUrl);

        if (document.getElementById(pageId)) return;

        const container = document.createElement('div');
        container.id = pageId;
        container.className = 'spa-page active';

        while (document.body.firstChild) {
            container.appendChild(document.body.firstChild);
        }

        document.body.appendChild(container);
        SCROLL_CACHE.set(pageId, 0);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initCurrentPage);
    } else {
        initCurrentPage();
    }

    window.addEventListener('popstate', (e) => {
        const url = window.location.href;
        showPage(url, false);
    });

    document.addEventListener('click', (e) => {
        const link = e.target.closest('a');
        if (!link) return;

        const href = link.getAttribute('href');
        if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

        // Check origin? for file:// origin is 'file://', so matching is fine.
        // But some browsers return null origin for file://. 
        // Safer to check if href is absolute and matches, or relative.
        // If relative, it's fine.

        // Exclusions
        const targetPath = href.split('?')[0].split('/').pop() || 'index.html';
        if (EXCLUDED_PATHS.includes(targetPath)) return;

        // If it's an anchor on same page
        if (link.href === window.location.href) {
            e.preventDefault();
            return;
        }

        e.preventDefault();
        navigateTo(link.href);
    });

    async function navigateTo(url) {
        await showPage(url, true);
    }

    async function showPage(url, pushState) {
        const targetId = getPageId(url);

        const activePage = document.querySelector('.spa-page.active');
        if (activePage) {
            SCROLL_CACHE.set(activePage.id, window.scrollY);
            activePage.style.display = 'none';
            activePage.classList.remove('active');
        }

        let targetPage = document.getElementById(targetId);

        if (targetPage) {
            console.log(`[Router] Restoring ${targetId} from cache`);
            targetPage.style.display = 'block';
            targetPage.classList.add('active');

            const scrollY = SCROLL_CACHE.get(targetId) || 0;
            window.scrollTo(0, scrollY);

            // Dispatch page-view event if needed?
            return;
        }

        // Fetch New
        console.log(`[Router] Fetching ${url}`);

        // Show loading indicator? 
        // document.body.style.cursor = 'wait';

        try {
            const html = await fetchContent(url);

            // Create container
            targetPage = document.createElement('div');
            targetPage.id = targetId;
            targetPage.className = 'spa-page active';

            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');

            document.title = doc.title;

            // Append Styles
            const newLinks = doc.head.querySelectorAll('link[rel="stylesheet"], style');
            newLinks.forEach(node => {
                document.head.appendChild(node.cloneNode(true));
            });

            // Move Body
            Array.from(doc.body.childNodes).forEach(node => {
                if (node.tagName === 'SCRIPT') {
                    // skip
                } else {
                    targetPage.appendChild(node.cloneNode(true));
                }
            });

            document.body.appendChild(targetPage);

            // Execute Scripts
            const scripts = doc.body.querySelectorAll('script');
            for (const script of scripts) {
                const srcName = script.src ? script.src.split('/').pop() : '';

                // Skip common libs
                if (srcName.includes('firebase') || srcName.includes('config') || srcName.includes('service') || srcName.includes('router')) continue;

                // Scoped Init
                if (srcName.includes('navbar')) {
                    if (window.setupNavbar) window.setupNavbar(targetPage);
                    continue;
                }
                if (srcName.includes('newsletter')) {
                    if (window.setupNewsletter) window.setupNewsletter(targetPage);
                    continue;
                }

                const newScript = document.createElement('script');
                Array.from(script.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
                if (script.innerHTML) newScript.innerHTML = script.innerHTML;
                targetPage.appendChild(newScript);
            }

            window.scrollTo(0, 0);

            if (pushState) {
                window.history.pushState({ path: url }, document.title, url);
            }

        } catch (error) {
            console.error('[Router] Load failed', error);
            // Fallback to full reload
            window.location.href = url;
            return;
        } finally {
            // document.body.style.cursor = 'default';
        }
    }

})();
