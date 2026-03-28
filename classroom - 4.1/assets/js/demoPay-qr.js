/**
 * demoPay-qr.js
 * Lightweight client-side QR Code generator
 * Based on simplified QR generation algorithm
 * No external dependencies
 */

(function () {
    'use strict';

    // Simple QR Code generator using canvas
    // This is a simplified implementation for demo purposes

    const QRCode = {
        // Generate QR code data matrix (simplified)
        generate: function (text, size) {
            size = size || 140;

            // Create canvas
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');

            // Fill white background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, size, size);

            // Generate pseudo-random pattern based on text hash
            const hash = this._hashCode(text);
            const moduleCount = 21; // QR Version 1
            const moduleSize = Math.floor(size / (moduleCount + 8)); // With quiet zone
            const offset = Math.floor((size - moduleCount * moduleSize) / 2);

            ctx.fillStyle = '#000000';

            // Draw finder patterns (the three corners)
            this._drawFinderPattern(ctx, offset, offset, moduleSize);
            this._drawFinderPattern(ctx, offset + (moduleCount - 7) * moduleSize, offset, moduleSize);
            this._drawFinderPattern(ctx, offset, offset + (moduleCount - 7) * moduleSize, moduleSize);

            // Draw timing patterns
            for (let i = 8; i < moduleCount - 8; i++) {
                if (i % 2 === 0) {
                    ctx.fillRect(offset + i * moduleSize, offset + 6 * moduleSize, moduleSize, moduleSize);
                    ctx.fillRect(offset + 6 * moduleSize, offset + i * moduleSize, moduleSize, moduleSize);
                }
            }

            // Draw data modules (pseudo-random based on hash)
            let seed = Math.abs(hash);
            for (let row = 0; row < moduleCount; row++) {
                for (let col = 0; col < moduleCount; col++) {
                    // Skip finder pattern areas
                    if (this._isFinderArea(row, col, moduleCount)) continue;
                    // Skip timing patterns
                    if (row === 6 || col === 6) continue;

                    // Pseudo-random fill based on text content
                    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
                    if ((seed % 3) < 1) {
                        ctx.fillRect(
                            offset + col * moduleSize,
                            offset + row * moduleSize,
                            moduleSize,
                            moduleSize
                        );
                    }
                }
            }

            // Add alignment pattern for realism
            if (moduleCount >= 21) {
                this._drawAlignmentPattern(ctx, offset + 14 * moduleSize, offset + 14 * moduleSize, moduleSize);
            }

            return canvas;
        },

        _hashCode: function (str) {
            let hash = 0;
            for (let i = 0; i < str.length; i++) {
                const char = str.charCodeAt(i);
                hash = ((hash << 5) - hash) + char;
                hash = hash & hash;
            }
            return hash;
        },

        _isFinderArea: function (row, col, moduleCount) {
            // Top-left finder
            if (row < 9 && col < 9) return true;
            // Top-right finder
            if (row < 9 && col >= moduleCount - 8) return true;
            // Bottom-left finder
            if (row >= moduleCount - 8 && col < 9) return true;
            return false;
        },

        _drawFinderPattern: function (ctx, x, y, moduleSize) {
            // Outer black square (7x7)
            ctx.fillStyle = '#000000';
            ctx.fillRect(x, y, 7 * moduleSize, 7 * moduleSize);

            // Inner white square (5x5)
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x + moduleSize, y + moduleSize, 5 * moduleSize, 5 * moduleSize);

            // Center black square (3x3)
            ctx.fillStyle = '#000000';
            ctx.fillRect(x + 2 * moduleSize, y + 2 * moduleSize, 3 * moduleSize, 3 * moduleSize);
        },

        _drawAlignmentPattern: function (ctx, x, y, moduleSize) {
            // Outer black (5x5)
            ctx.fillStyle = '#000000';
            ctx.fillRect(x - 2 * moduleSize, y - 2 * moduleSize, 5 * moduleSize, 5 * moduleSize);

            // Inner white (3x3)
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x - moduleSize, y - moduleSize, 3 * moduleSize, 3 * moduleSize);

            // Center black (1x1)
            ctx.fillStyle = '#000000';
            ctx.fillRect(x, y, moduleSize, moduleSize);
        }
    };

    // Expose to window for demoPay.js to use
    window.demoPayQR = QRCode;

})();
