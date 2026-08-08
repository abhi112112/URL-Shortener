/**
 * ============================================================================
 * REDIRECT ENDPOINT WITH REDIS CACHE-ASIDE (GET /:shortCode)
 * ============================================================================
 * 
 * INTERVIEW QUESTION:
 * -------------------
 * Q1: Why do we use HTTP 302 (Temporary Redirect) instead of HTTP 301 (Permanent Redirect)?
 * Answer: 301 redirects are cached in browser disk memory, bypassing our server on repeat visits
 * and destroying analytics tracking. 302 forces browsers to pass through our server every time.
 * 
 * Q2: How does Redis Cache-Aside work here?
 * Answer: Hot redirects check Redis RAM first. On CACHE HIT (<1ms latency), we bypass Postgres
 * query execution entirely. On CACHE MISS, we read from Postgres and write to Redis with 24h TTL.
 * ============================================================================
 */

const express = require('express');
const router = express.Router();
const useragent = require('useragent');
const db = require('../config/db');
const { getCache, setCache } = require('../config/redis');
const { redirectLimiter } = require('../middleware/rateLimiter');

/**
 * Helper function to determine device category from User-Agent string.
 */
function parseDeviceType(uaString) {
    if (!uaString) return 'Unknown';
    const agent = useragent.parse(uaString);
    const deviceStr = agent.device.toString().toLowerCase();

    if (deviceStr.includes('bot') || deviceStr.includes('crawler') || deviceStr.includes('spider')) {
        return 'Bot';
    } else if (deviceStr.includes('mobile') || deviceStr.includes('phone') || deviceStr.includes('iphone') || deviceStr.includes('android')) {
        return 'Mobile';
    } else if (deviceStr.includes('ipad') || deviceStr.includes('tablet')) {
        return 'Tablet';
    } else {
        return 'Desktop';
    }
}

/**
 * Helper function to extract referrer hostname.
 */
function parseReferrerHost(refererHeader) {
    if (!refererHeader) return 'Direct';
    try {
        const url = new URL(refererHeader);
        return url.hostname.replace('www.', '');
    } catch (e) {
        return refererHeader.substring(0, 50) || 'Direct';
    }
}

/**
 * GET /:shortCode
 * Redirects to target long_url (Redis Cache First -> Postgres Fallback -> Log Click -> 302 Redirect).
 */
router.get('/:shortCode', redirectLimiter, async (req, res, next) => {
    const { shortCode } = req.params;

    // Skip system or API paths
    if (shortCode === 'api' || shortCode === 'favicon.ico') {
        return next();
    }

    try {
        let urlId = null;
        let longUrl = null;

        // ====================================================================
        // STEP 1: REDIS CACHE-ASIDE LOOKUP (CACHE HIT vs CACHE MISS)
        // ====================================================================
        const cachedDataStr = await getCache(shortCode);

        if (cachedDataStr) {
            // CACHE HIT: High-speed RAM retrieval (< 1ms)
            const cachedData = JSON.parse(cachedDataStr);
            urlId = cachedData.id;
            longUrl = cachedData.longUrl;
        } else {
            // CACHE MISS: Query PostgreSQL database (O(log N) indexed lookup)
            const selectQuery = `
                SELECT id, long_url
                FROM urls
                WHERE short_code = $1;
            `;
            const result = await db.query(selectQuery, [shortCode]);

            if (result.rows.length === 0) {
                return res.status(404).send(`
                    <html>
                        <body style="font-family: sans-serif; text-align: center; padding-top: 50px; background-color: #0f172a; color: #f8fafc;">
                            <h1 style="font-size: 3rem; color: #ef4444;">404 - URL Not Found</h1>
                            <p style="font-size: 1.2rem; color: #94a3b8;">The short code <code>${shortCode}</code> does not exist.</p>
                            <a href="/" style="color: #38bdf8; text-decoration: underline;">Return to URL Shortener Home</a>
                        </body>
                    </html>
                `);
            }

            urlId = result.rows[0].id;
            longUrl = result.rows[0].long_url;

            // Populate Redis Cache for subsequent hot path requests (24h TTL)
            await setCache(shortCode, { id: urlId, longUrl }, 86400);
        }

        // ====================================================================
        // STEP 2: ASYNCHRONOUS CLICK ANALYTICS LOGGING
        // ====================================================================
        const userAgentHeader = req.get('user-agent');
        const refererHeader = req.get('referer') || req.get('referrer');
        const ipAddress = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

        const deviceType = parseDeviceType(userAgentHeader);
        const referrer = parseReferrerHost(refererHeader);

        // Async write to clicks table (fire & forget to maintain fast redirect response)
        const insertClickQuery = `
            INSERT INTO clicks (url_id, referrer, device_type, ip_address)
            VALUES ($1, $2, $3, $4);
        `;
        db.query(insertClickQuery, [urlId, referrer, deviceType, ipAddress]).catch(err => {
            console.error('Async click log error:', err.message);
        });

        // ====================================================================
        // STEP 3: HTTP 302 TEMPORARY REDIRECT
        // ====================================================================
        return res.redirect(302, longUrl);

    } catch (error) {
        console.error(`Error processing redirect for code '${shortCode}':`, error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to process redirect.'
        });
    }
});

module.exports = router;
