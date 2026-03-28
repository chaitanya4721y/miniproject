const { calcTotals, validatePhoneNumber } = require('../assets/js/cart.js');

describe('cart.js pure utilities', () => {
    describe('calcTotals', () => {
        it('returns 0 for empty cart', () => {
            const result = calcTotals([]);
            expect(result.subtotal).toBe(0);
            expect(result.shipping).toBe(5); // Shipping is 5 for empty or orders under 50
            expect(result.total).toBe(5);    // 0 + 5 - 0
            expect(result.qty).toBe(0);
        });

        it('calculates single item correct price with default quantity', () => {
            const items = [{ price: '₹10.50' }];
            const result = calcTotals(items);
            expect(result.subtotal).toBe(10.5);
            expect(result.qty).toBe(1);
        });

        it('calculates multiple items parsing string prices and handling quantities', () => {
            const items = [
                { price: '₹20.00', quantity: 2 },
                { price: '15.5', quantity: 1 }
            ];
            const result = calcTotals(items); // Subtotal: 40 + 15.5 = 55.5
            expect(result.subtotal).toBe(55.5);
            expect(result.shipping).toBe(0); // Over 50 = free shipping
            expect(result.total).toBe(55.5);
            expect(result.qty).toBe(3);
        });

        it('applies percentage promo correctly', () => {
            const items = [{ price: '100', quantity: 1 }];
            const promo = { type: 'percent', value: 20 };
            const result = calcTotals(items, promo);
            expect(result.discount).toBe(20);
            expect(result.total).toBe(80); // 100 + 0 shipping - 20
        });

        it('applies fixed promo correctly and limits to subtotal', () => {
            const items = [{ price: '30' }]; // Shipping: 5
            const promo = { type: 'fixed', value: 40 };
            const result = calcTotals(items, promo);
            expect(result.discount).toBe(30); // limited to subtotal (30)
            expect(result.total).toBe(5); // 30 + 5 - 30 = 5
        });
    });

    describe('validatePhoneNumber', () => {
        it('returns true for a valid phone number', () => {
            expect(validatePhoneNumber('9876501234')).toBe(true);
        });

        it('rejects empty inputs', () => {
            expect(validatePhoneNumber('')).toBe('Please enter your mobile number.');
        });

        it('rejects numbers not exactly 10 digits', () => {
            expect(validatePhoneNumber('12345')).toBe('Phone number must be exactly 10 digits.');
            expect(validatePhoneNumber('12345678901')).toBe('Phone number must be exactly 10 digits.');
        });

        it('rejects sequential digits', () => {
            expect(validatePhoneNumber('1234567890')).toBe('Please enter a valid phone number. Sequential numbers are not allowed.');
            expect(validatePhoneNumber('0987654321')).toBe('Please enter a valid phone number. Sequential numbers are not allowed.');
        });

        it('rejects all identical digits', () => {
            expect(validatePhoneNumber('9999999999')).toBe('Please enter a valid phone number. Repeated digits are not allowed.');
        });

        it('rejects repeating patterns of 2 digits', () => {
            expect(validatePhoneNumber('1212121212')).toBe('Please enter a valid phone number. Repeating patterns are not allowed.');
        });

        it('cleans non-digits before validating', () => {
            // "+91 (987) 650-1234" cleans to "919876501234" (12 digits) which fails length check!
            // In cart.js real-time typing strips non-digits before calling validate. 
            // But let's check basic stripping logic handles dashes natively: it counts them as digits being stripped.
            const val = validatePhoneNumber('987-650-1234');
            expect(val).toBe(true);
        });
    });
});
