/**
 * loyalty.js
 * Manages user loyalty points using Firestore
 */

window.Loyalty = {
    // Fetch points from Firestore
    getPoints: async () => {
        const user = window.auth.currentUser;
        if (!user) return 0;

        try {
            const { doc, getDoc } = window.Firestore;
            const userRef = doc(window.db, "users", user.uid);
            const userSnap = await getDoc(userRef);

            if (userSnap.exists()) {
                return userSnap.data().loyalty_points || 0;
            }
            return 0;
        } catch (error) {
            console.error('Error fetching points:', error);
            return 0;
        }
    },

    // Add points (Called after purchase)
    addPoints: async (amount, description = 'Bonus') => {
        const user = window.auth.currentUser;
        if (!user) return;

        try {
            const { doc, setDoc, getDoc, updateDoc } = window.Firestore;
            const userRef = doc(window.db, "users", user.uid);

            // Check if doc exists first to decide between set (merge) or update
            // Ideally setDoc with merge is safer if doc might not exist
            await setDoc(userRef, {
                loyalty_points: window.Firestore.increment ? window.Firestore.increment(Math.floor(amount)) : (await window.Loyalty.getPoints() + Math.floor(amount))
            }, { merge: true });

            // Note: window.Firestore definition in index.html might not include 'increment'
            // If checking index.html, it only exposed specific functions. 
            // Let's re-verify if 'increment' was exposed. It wasn't in the list I saw.
            // fallback: read + write if increment is missing (less atomic but functional for now)

            if (window.Toast) window.Toast.info(`You earned ${Math.floor(amount)} loyalty points!`);
            window.Loyalty.render(); // Refresh UI

        } catch (error) {
            console.error('Error adding points:', error);
            if (window.Toast) window.Toast.error("Failed to update loyalty points.");
        }
    },

    render: async () => {
        const user = window.auth.currentUser;
        if (user) {
            const points = await window.Loyalty.getPoints();

            // Loyalty badge display disabled as per user request
            /*
            // Update or Create badge
            let badge = document.getElementById('loyalty-badge');
            if (!badge) {
                badge = document.createElement('span');
                badge.id = 'loyalty-badge';
                badge.style.color = '#ffd814'; // Amazon Orange/Yellow
                badge.style.marginLeft = '5px';
                badge.style.fontSize = '0.8rem';
                badge.style.fontWeight = 'bold';

                // Try to find the best place to insert
                const container = document.querySelector('.nav-signin') || document.querySelector('.nav-singin');
                if (container) {
                    const p = container.querySelector('p.nav-second');
                    if (p) p.appendChild(badge);
                }
            }
            if (badge) badge.textContent = `(${points} pts)`;
            */
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    // Wait for Auth to be ready
    window.FirebaseAuth.onAuthStateChanged(window.auth, (user) => {
        if (user) {
            window.Loyalty.render();
        }
    });
});
