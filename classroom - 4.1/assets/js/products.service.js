/**
 * ProductService
 * Handles all interactions with Firebase Firestore for product data.
 * Implements a HYBRID pagination strategy:
 * - Pure Server-Side: Uses Firestore cursors for standard browsing (highly scalable, zero memory overhead)
 * - Pure Client-Side: Falls back to memory-filtering ONLY for complex searches/ranges (Firestore limitation)
 */
class ProductService {
    constructor() {
        this.pageSize = 12;
        this.cache = null; // Used ONLY for client-side fallback
        this.lastFetch = 0;
        this.CACHE_DURATION = 5 * 60 * 1000;

        // Pagination Cursors
        this.serverCursors = new Map(); // filterSignature -> { 1: null, 2: lastDocPage1 }
        this.serverCounts = new Map();  // filterSignature -> totalItems
    }

    async _waitForDB() {
        let attempts = 0;
        while (!window.db && attempts < 20) {
            await new Promise(resolve => setTimeout(resolve, 200));
            attempts++;
        }
        if (!window.db) throw new Error("Firebase DB timeout.");
        return window.db;
    }

    _getFilterSignature(filters) {
        return JSON.stringify({ cat: filters.category || 'All', sort: filters.sortBy || 'newest' });
    }

    /**
     * Determines if the current query can be executed natively on Firestore.
     */
    _requiresClientSideFiltering(filters) {
        // Firestore lacks substring search and multi-field inequality queries natively
        return !!(filters.search || filters.minPrice || filters.maxPrice);
    }

    async getProducts(page = 1, filters = {}) {
        await this._waitForDB();

        if (this._requiresClientSideFiltering(filters)) {
            console.warn("Using CLIENT-SIDE pagination due to complex filters (search/range).");
            return this._getProductsClientSide(page, filters);
        } else {
            console.log("Using SERVER-SIDE pagination via Firestore Cursors.");
            return this._getProductsServerSide(page, filters);
        }
    }

    async _getProductsServerSide(page, filters) {
        const { collection, getDocs, query, where, orderBy, limit, startAfter, getCountFromServer } = window.Firestore;
        const sig = this._getFilterSignature(filters);
        const pageSize = filters.pageSize || this.pageSize;

        // Ensure cursor tracking exists for this signature
        if (!this.serverCursors.has(sig)) {
            this.serverCursors.set(sig, new Map());
            this.serverCursors.get(sig).set(1, null); // Page 1 has no startAfter cursor
        }
        const cursors = this.serverCursors.get(sig);

        // 1. Calculate Total Count efficiently (Cached per signature)
        let count = 0;
        if (this.serverCounts.has(sig)) {
            count = this.serverCounts.get(sig);
        } else {
            let countConstraints = [];
            if (filters.category && filters.category !== 'All') {
                countConstraints.push(where("category", "==", filters.category));
            }
            const countQuery = query(collection(window.db, "products"), ...countConstraints);

            // Protect against SDK missing getCountFromServer backwards compatibility
            if (getCountFromServer) {
                const snapshot = await getCountFromServer(countQuery);
                count = snapshot.data().count;
            } else {
                // Fallback if imported incorrectly
                const snapshot = await getDocs(countQuery);
                count = snapshot.size;
            }
            this.serverCounts.set(sig, count);
        }

        // 2. Build Query Constraints
        let constraints = [];
        if (filters.category && filters.category !== 'All') {
            constraints.push(where("category", "==", filters.category));
        }

        switch (filters.sortBy) {
            case 'price-low': constraints.push(orderBy("price", "asc")); break;
            case 'price-high': constraints.push(orderBy("price", "desc")); break;
            case 'rating': constraints.push(orderBy("avg_rating", "desc")); break;
            case 'newest':
            default:
                constraints.push(orderBy("created_at", "desc"));
                break;
        }

        // We also need an ID tie-breaker if there's an orderBy, but let's trust default stability
        constraints.push(limit(pageSize));

        // 3. Apply Pagination Cursor
        if (page > 1) {
            const cursorDoc = cursors.get(page);
            if (!cursorDoc) {
                // Cannot jump pages directly in cursor pagination without previous cursors.
                // Fallback to client-side if a hard jump occurs that we haven't tracked.
                console.warn(`Missing cursor for page ${page}. Falling back to full load.`);
                return this._getProductsClientSide(page, filters);
            }
            constraints.push(startAfter(cursorDoc));
        }

        // 4. Fetch Results
        let snapshot;
        try {
            const q = query(collection(window.db, "products"), ...constraints);
            snapshot = await getDocs(q);
        } catch (err) {
            console.warn("Server-Side query failed (indexes likely missing or building). Falling back gracefully...", err);
            return this._getProductsClientSide(page, filters);
        }

        const data = [];
        snapshot.forEach(doc => data.push({ id: doc.id, ...doc.data() }));

        // 5. Save next page cursor
        if (!snapshot.empty) {
            const lastVisible = snapshot.docs[snapshot.docs.length - 1];
            cursors.set(page + 1, lastVisible);
        }

        return { data, count, error: null };
    }

    async _getProductsClientSide(page, filters) {
        let products = await this._getAllProductsCache();

        if (filters.category && filters.category !== 'All') {
            products = products.filter(p => p.category === filters.category);
        }
        if (filters.search) {
            const term = filters.search.toLowerCase();
            products = products.filter(p => p.title.toLowerCase().includes(term));
        }
        if (filters.minPrice) {
            products = products.filter(p => p.price >= filters.minPrice);
        }
        if (filters.maxPrice) {
            products = products.filter(p => p.price <= filters.maxPrice);
        }

        if (filters.sortBy) {
            switch (filters.sortBy) {
                case 'price-low': products.sort((a, b) => a.price - b.price); break;
                case 'price-high': products.sort((a, b) => b.price - a.price); break;
                case 'newest': products.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)); break;
                case 'rating': products.sort((a, b) => (b.rating || 0) - (a.rating || 0)); break;
            }
        }

        const count = products.length;
        const pageSize = filters.pageSize || this.pageSize;
        const from = (page - 1) * pageSize;
        const data = products.slice(from, from + pageSize);

        return { data, count, error: null };
    }

    async _getAllProductsCache() {
        const now = Date.now();
        if (this.cache && (now - this.lastFetch < this.CACHE_DURATION)) {
            return this.cache;
        }

        await this._waitForDB();
        const { collection, getDocs } = window.Firestore;
        const snapshot = await getDocs(collection(window.db, "products"));

        const products = [];
        snapshot.forEach((doc) => products.push({ id: doc.id, ...doc.data() }));

        this.cache = products;
        this.lastFetch = Date.now();
        return products;
    }

    async getFeaturedProducts(limitCount = 8) {
        await this._waitForDB();
        const { collection, getDocs, query, where, limit } = window.Firestore;

        // Attempt server-side feature extraction
        try {
            const q = query(
                collection(window.db, "products"),
                where("is_featured", "==", true),
                limit(limitCount)
            );
            const snapshot = await getDocs(q);
            const featured = [];
            snapshot.forEach(doc => featured.push({ id: doc.id, ...doc.data() }));

            if (featured.length > 0) return featured;

            // Fallback if is_featured isn't populated or indexed
            const all = await this._getAllProductsCache();
            return all.slice(0, limitCount);
        } catch (e) {
            // Index missing fallback
            const all = await this._getAllProductsCache();
            return all.filter(p => p.is_featured).slice(0, limitCount);
        }
    }

    async getProductById(id) {
        if (this.cache) {
            const p = this.cache.find(item => String(item.id) === String(id));
            if (p) return p;
        }

        try {
            await this._waitForDB();
            const { doc, getDoc } = window.Firestore;
            const docRef = doc(window.db, "products", String(id));
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) return { id: docSnap.id, ...docSnap.data() };
            return null;
        } catch (e) {
            console.error("Error getProductById:", e);
            return null;
        }
    }

    async getCategories() {
        // Categories typically change infrequently, caching all products to extract categories 
        // is acceptable, but a separate 'categories' collection is ideal for scale.
        const products = await this._getAllProductsCache();
        const unique = [...new Set(products.map(item => item.category))].filter(Boolean);
        return unique.sort();
    }
}

window.ProductService = new ProductService();
