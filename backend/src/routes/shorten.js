/**
 * ============================================================================
 * SHORTEN ENDPOINT (POST /api/shorten)
 * ============================================================================
 * 
 * INTERVIEW TAKEAWAY:
 * ----------------------
 * Core Workflow:
 * 1. Validate long URL format (ensure valid HTTP/HTTPS protocol).
 * 2. INSERT into `urls` table (Postgres assigns unique auto-increment `id`).
 * 3. Encode `id` -> Base62 short code string (Deterministic, no collisions).
 * 4. UPDATE `urls` table with generated `short_code`.
 * 5. Return JSON payload containing shortCode and full shortUrl.
 * ============================================================================
 */

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { encode } = require('../utils/base62');
const { shortenLimiter } = require('../middleware/rateLimiter');

/**
 * Helper function to validate URL format using standard URL API.
 */
function isValidUrl(urlString) {
    try {
        const parsedUrl = new URL(urlString);
        return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:';
    } catch (err) {
        return false;
    }
}

/**
 * POST /api/shorten
 * Body: { longUrl: string }
 */
router.post('/shorten', shortenLimiter, async (req, res) => {
    try {
        const { longUrl } = req.body;

        // 1. Validation check
        if (!longUrl || typeof longUrl !== 'string' || !isValidUrl(longUrl.trim())) {
            return res.status(400).json({
                error: 'Invalid URL',
                message: 'Please provide a valid long URL starting with http:// or https://'
            });
        }

        const cleanLongUrl = longUrl.trim();

        // 2. Insert long URL into PostgreSQL database to generate primary key `id`
        // INTERVIEW NOTE: We insert first to get an immutable auto-increment ID.
        const insertQuery = `
            INSERT INTO urls (long_url)
            VALUES ($1)
            RETURNING id, created_at;
        `;
        
        const insertResult = await db.query(insertQuery, [cleanLongUrl]);
        const insertedRow = insertResult.rows[0];
        const numericId = insertedRow.id;

        // 3. Convert integer ID to Base62 string
        const shortCode = encode(numericId);

        // 4. Update the DB row with the computed short_code
        const updateQuery = `
            UPDATE urls
            SET short_code = $1
            WHERE id = $2;
        `;
        await db.query(updateQuery, [shortCode, numericId]);

        // 5. Construct full short URL
        const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
        const shortUrl = `${baseUrl}/${shortCode}`;

        return res.status(201).json({
            success: true,
            data: {
                id: numericId.toString(),
                shortCode,
                shortUrl,
                longUrl: cleanLongUrl,
                createdAt: insertedRow.created_at || new Date().toISOString()
            }
        });

    } catch (error) {
        console.error('Error in /api/shorten:', error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to generate shortened URL.'
        });
    }
});

module.exports = router;
