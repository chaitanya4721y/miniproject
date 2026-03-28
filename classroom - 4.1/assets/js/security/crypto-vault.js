/**
 * crypto-vault.js
 * Client-side AES-GCM encryption for sensitive localStorage data.
 */

(function () {
    'use strict';

    const APP_SALT = "clone-fc267-salt-2026";

    const CryptoVault = {
        _crypto: window.crypto || window.msCrypto,

        _getPassphrase: function () {
            if (window.auth && window.auth.currentUser) {
                return window.auth.currentUser.uid + '||' + APP_SALT;
            }
            return 'guest||' + APP_SALT;
        },

        _deriveKey: async function (passphrase) {
            if (!this._crypto || !this._crypto.subtle) throw new Error("Web Crypto API not supported");

            const enc = new TextEncoder();
            const keyMaterial = await this._crypto.subtle.importKey(
                "raw",
                enc.encode(passphrase),
                { name: "PBKDF2" },
                false,
                ["deriveBits", "deriveKey"]
            );

            // Note: 100k iterations is standard, lowered to 10k for front-end performance synchronously
            return await this._crypto.subtle.deriveKey(
                {
                    name: "PBKDF2",
                    salt: enc.encode(APP_SALT),
                    iterations: 10000,
                    hash: "SHA-256"
                },
                keyMaterial,
                { name: "AES-GCM", length: 256 },
                true,
                ["encrypt", "decrypt"]
            );
        },

        encrypt: async function (plaintext) {
            try {
                const key = await this._deriveKey(this._getPassphrase());
                const enc = new TextEncoder();
                const iv = this._crypto.getRandomValues(new Uint8Array(12));

                const ciphertext = await this._crypto.subtle.encrypt(
                    { name: "AES-GCM", iv: iv },
                    key,
                    enc.encode(plaintext)
                );

                const ivArray = Array.from(iv);
                const ctArray = Array.from(new Uint8Array(ciphertext));
                const combined = new Uint8Array(ivArray.length + ctArray.length);
                combined.set(ivArray);
                combined.set(ctArray, ivArray.length);

                return btoa(String.fromCharCode.apply(null, combined));
            } catch (e) {
                console.error("🛡️ CryptoVault Encryption failed", e);
                return null;
            }
        },

        decrypt: async function (encryptedBase64) {
            try {
                const key = await this._deriveKey(this._getPassphrase());
                const combinedStr = atob(encryptedBase64);
                const combined = new Uint8Array(combinedStr.length);
                for (let i = 0; i < combinedStr.length; i++) {
                    combined[i] = combinedStr.charCodeAt(i);
                }

                const iv = combined.slice(0, 12);
                const ciphertext = combined.slice(12);

                const decryptedBytes = await this._crypto.subtle.decrypt(
                    { name: "AES-GCM", iv: iv },
                    key,
                    ciphertext
                );

                const dec = new TextDecoder();
                return dec.decode(decryptedBytes);
            } catch (e) {
                return null;
            }
        },

        secureStore: async function (storageKey, data) {
            const strData = typeof data === 'string' ? data : JSON.stringify(data);
            if (this._crypto && this._crypto.subtle) {
                const encrypted = await this.encrypt(strData);
                if (encrypted) {
                    localStorage.setItem(storageKey, `ENC::${encrypted}`);
                    return;
                }
            }
            localStorage.setItem(storageKey, strData);
        },

        secureRetrieve: async function (storageKey) {
            const raw = localStorage.getItem(storageKey);
            if (!raw) return null;

            if (raw.startsWith('ENC::')) {
                const decrypted = await this.decrypt(raw.substring(5));
                if (decrypted) {
                    try { return JSON.parse(decrypted); } catch (e) { return decrypted; }
                }
            }
            try { return JSON.parse(raw); } catch (e) { return raw; }
        }
    };

    window.CryptoVault = CryptoVault;
    console.log('🛡️ CryptoVault initialized.');
})();
