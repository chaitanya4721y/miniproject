class ReviewsService {
    constructor() {
        // Firestore is exposed via window.db and window.Firestore in firebase-config.js
        // We access them lazily because the firebase script (module) might initialize after this script loads.
    }

    async getReviews(productId) {
        const db = window.db;
        const Firestore = window.Firestore;

        if (!db || !Firestore) {
            console.error("Firebase Firestore not initialized when getReviews called");
            return [];
        }

        try {
            const reviewsRef = Firestore.collection(db, 'reviews');
            const q = Firestore.query(
                reviewsRef,
                Firestore.where('product_id', '==', productId),
                Firestore.orderBy('created_at', 'desc')
            );

            const querySnapshot = await Firestore.getDocs(q);
            const reviews = [];

            querySnapshot.forEach((doc) => {
                reviews.push({ id: doc.id, ...doc.data() });
            });

            return reviews;
        } catch (error) {
            console.error('Error fetching reviews:', error);
            // If the query fails (e.g., missing index), return empty array
            return [];
        }
    }

    async submitReview(review) {
        // review: { product_id, user_id, user_name, rating, comment }
        const db = window.db;
        const Firestore = window.Firestore;

        if (!db || !Firestore) {
            return { error: { message: "Firebase not initialized. Please refresh the page." } };
        }

        try {
            const reviewData = {
                ...review,
                created_at: new Date().toISOString()
            };

            const docRef = await Firestore.addDoc(Firestore.collection(db, 'reviews'), reviewData);
            return { data: { id: docRef.id, ...reviewData }, error: null };
        } catch (error) {
            console.error('Error submitting review:', error);
            return { error };
        }
    }
    async getReviewStats(productId) {
        const reviews = await this.getReviews(productId);

        if (!reviews || reviews.length === 0) {
            return { avgRating: 0, reviewCount: 0 };
        }

        const sum = reviews.reduce((acc, review) => acc + (review.rating || 0), 0);
        const avgRating = sum / reviews.length;

        return {
            avgRating: Math.round(avgRating * 10) / 10, // Round to 1 decimal place
            reviewCount: reviews.length
        };
    }

    async getReviewStatsMulti(productIds) {
        // Fetch stats for multiple products
        // Ideally we would use a simpler query, but for now we fetch each
        // To avoid Firebase "in" query limits (max 10), we map over them
        const statsMap = {};

        if (!productIds || productIds.length === 0) return statsMap;

        const promises = productIds.map(async (id) => {
            statsMap[id] = await this.getReviewStats(id);
        });

        await Promise.all(promises);
        return statsMap;
    }

    formatReviewCount(count) {
        if (!count || count === 0) return '0';
        if (count < 1000) return count.toString();

        if (count >= 1000000) {
            return (count / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
        }
        if (count >= 1000) {
            return (count / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
        }
        return count.toString();
    }
}

window.ReviewsService = new ReviewsService();
