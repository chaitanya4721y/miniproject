# Chaitanya Mart - Security Guide

This project has been hardened with a zero-trust, client-side security architecture. **All implementations are 100% free and run entirely on Firebase's free tier.**

## Security Features Enabled

1. **Firestore Rules:**
   - Products database locked to admin-only writes (`admin@internal.store`).
   - Strict field-level type and size validations for reviews and orders.
2. **Input Sanitization & XSS Shield:**
   - Auto-wraps DOM APIs and form submissions to strip `<script>` tags and NoSQLi objects seamlessly.
3. **Data Encryption:**
   - Client-side AES-GCM encryption for stored user sessions and demo payment logs.
4. **Rate Limiting:**
   - Token-bucket rate limiter natively wraps Firestore `addDoc` / `setDoc` to prevent rapid spamming.
5. **Observability:**
   - Asynchronous anomaly detection logged securely to the `security_events` sink in Firestore.
6. **Network & Edge:**
   - Pre-configured Content Security Policy (CSP), anti-clickjacking, and strict cache-control headers in `firebase.json`.

## Deployment

To deploy these changes to production:

```bash
# 1. Deploy the new Firestore Security Rules
firebase deploy --only firestore:rules

# 2. Deploy the Website frontend (includes security headers)
firebase deploy --only hosting
```

## Admin Management (Mass Upload)

The mass product uploader script (`admin_scripts/seed_db.html`) has been updated to respect these new security rules.

To upload mass products:
1. Go to the main site `login.html`.
2. Login with your admin account (`admin@internal.store`).
3. Open `admin_scripts/seed_db.html` in the same browser session. The script will automatically detect your admin privileges and update the database.
