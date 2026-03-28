
document.addEventListener('DOMContentLoaded', async () => {
    const container = document.getElementById('orders-list');

    // Wait for Firebase Auth to initialize
    function waitForAuth() {
        return new Promise((resolve) => {
            if (!window.FirebaseAuth || !window.auth) {
                // Poll
                const i = setInterval(() => {
                    if (window.FirebaseAuth && window.auth) {
                        clearInterval(i);
                        resolve();
                    }
                }, 100);
            } else {
                window.FirebaseAuth.onAuthStateChanged(window.auth, (user) => {
                    resolve(user);
                });
            }
        });
    }

    const start = async () => {
        // 1. Check Auth
        let user = window.auth?.currentUser;
        if (!user) {
            // wait briefly or check onAuthStateChanged
            user = await waitForAuth();
        }

        if (!user) {
            container.innerHTML = `
                <div style="text-align:center; padding:40px;">
                    <p>Please sign in to view your orders.</p>
                    <a href="login.html" class="action-btn" style="background:#f0c14b; border:1px solid #a88734; padding:8px 20px; text-decoration:none; color:#111; display:inline-block; margin-top:10px;">Sign in</a>
                </div>
            `;
            return;
        }

        try {
            // 2. Fetch Orders
            // Note: 'items' and 'shipping_address' are in the document

            if (!window.db) {
                container.innerHTML = '<p class="loading-text">Initializing database...</p>';
                // wait for db? handled by firebase-config module usually
                await new Promise(r => setTimeout(r, 1000));
            }

            const { collection, query, where, getDocs } = window.Firestore;
            const q = query(
                collection(window.db, "orders"),
                where("user_id", "==", user.uid)
            );

            const querySnapshot = await getDocs(q);
            let orders = [];
            querySnapshot.forEach((doc) => {
                orders.push({ id: doc.id, ...doc.data() });
            });

            // Client-side sort (fixing missing index issue)
            orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

            if (orders.length === 0) {
                container.innerHTML = '<p>You have not placed any orders yet.</p>';
                return;
            }

            renderOrders(orders, container);

        } catch (err) {
            console.error("Error fetching orders:", err);
            // Index required error?
            if (err.message && err.message.includes("indexes")) {
                container.innerHTML = '<p class="error-text">System requires index setup. Please contact admin.</p>';
            } else {
                container.innerHTML = '<p class="error-text">Failed to load orders.</p>';
            }
        }
    };

    start();
});

function escapeHtml(s = "") {
    return String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

function renderOrders(orders, container) {
    container.innerHTML = '';

    orders.forEach(order => {
        const date = new Date(order.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
        const total = parseFloat(order.total_amount).toFixed(2);

        // Extract items
        let cartItems = [];
        if (order.items && order.items.cart_items) {
            cartItems = order.items.cart_items;
        } else if (Array.isArray(order.items)) {
            cartItems = order.items;
        }

        const itemsHtml = cartItems.map(item => `
            <div class="order-item">
                <img src="${escapeHtml(item.img || 'assets/images/placeholder.png')}" alt="${escapeHtml(item.name)}" loading="lazy">
                <div class="item-details">
                    <h4 onclick="window.location.href='product-detail.html?id=${escapeHtml(item.id)}'">${escapeHtml(item.name)}</h4>
                    <p>Qty: ${Number(item.quantity) || 0}</p>
                    <p style="color:#B12704; font-weight:bold;">₹${Number(item.price).toLocaleString('en-IN')}</p>
                </div>
                <div style="margin-left:auto;">
                    <!-- Could add 'Write Review' button here -->
                </div>
            </div>
        `).join('');

        const card = document.createElement('div');
        card.className = 'order-card';
        card.innerHTML = `
            <div class="order-header">
                <div class="order-header-group">
                    <div class="header-item">
                        <span>Order Placed</span>
                        <strong>${date}</strong>
                    </div>
                    <div class="header-item">
                        <span>Total</span>
                        <strong>₹${total}</strong>
                    </div>
                    <div class="header-item">
                        <span>Ship To</span>
                        <strong>${order.shipping_address ? order.shipping_address.full_name : 'Customer'}</strong>
                    </div>
                </div>
                <div class="header-item order-id">
                    <span>Order # ${order.id.slice(0, 8)}...</span>
                     <div class="status-badge status-${order.status}">${order.status.toUpperCase()}</div>
                </div>
            </div>
            <div class="order-items">
                <h3 style="font-size:1.1rem; margin-bottom:15px;">
                    ${getOrderStatusHeader(order.status)}
                </h3>
                ${itemsHtml}
                <div style="margin-top:15px; text-align:right;">
                    ${order.status === 'pending' ? `<button onclick="cancelOrder('${order.id}')" class="action-btn" style="background:#ddd; border:1px solid #ccc; font-size:0.8rem;">Cancel Order</button>` : ''}
                </div>
            </div>
        `;

        container.appendChild(card);
    });
}

window.cancelOrder = async (orderId) => {
    if (!confirm('Are you sure you want to cancel this order?')) return;

    try {
        if (!window.db) throw new Error("Database not connected");

        const { doc, getDoc, deleteDoc, setDoc } = window.Firestore;
        const orderRef = doc(window.db, "orders", orderId);
        const orderSnap = await getDoc(orderRef);

        if (!orderSnap.exists()) {
            throw new Error("Order not found");
        }

        const order = { id: orderSnap.id, ...orderSnap.data() };

        // 2. Insert into cancelled_orders (optional, good for record)
        await setDoc(doc(window.db, "cancelled_orders", orderId), {
            original_order_id: order.id,
            user_id: order.user_id,
            total_amount: order.total_amount,
            shipping_address: order.shipping_address,
            items: order.items,
            original_created_at: order.created_at || new Date().toISOString(),
            cancellation_reason: 'Cancelled by user',
            cancelled_at: new Date().toISOString()
        });

        // 3. Delete from orders table
        await deleteDoc(orderRef);

        if (window.Toast) window.Toast.success('Order cancelled successfully.');
        else alert('Order cancelled.');

        // Refresh
        setTimeout(() => location.reload(), 1000);

    } catch (err) {
        console.error(err);
        if (window.Toast) window.Toast.error('Failed to cancel order: ' + err.message);
        else alert('Failed to cancel order');
    }
};

function getOrderStatusHeader(status) {
    switch (status) {
        case 'delivered': return 'Delivered';
        case 'shipped': return 'On the way';
        case 'cancelled': return 'Cancelled';
        default: return 'Preparing your order';
    }
}
