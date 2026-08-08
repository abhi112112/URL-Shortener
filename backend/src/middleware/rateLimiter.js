/**
 * ============================================================================
 * RATE LIMITING MIDDLEWARE (express-rate-limit)
 * ============================================================================
 * 
 * INTERVIEW TAKEAWAY:
 * ----------------------
 * Q: What attacks does rate limiting protect against, and how were these limits chosen?
 * 
 * 1. Shorten Endpoint (`POST /api/shorten`):
 *    - Limit: 10 requests per 15 minutes per IP address.
 *    - Protection: Prevents bad actors from spamming URL creation, filling up PostgreSQL
 *      storage (DB exhaustion), or consuming auto-increment sequence IDs.
 * 
 * 2. Redirect Endpoint (`GET /:shortCode`):
 *    - Limit: 100 requests per 1 minute per IP address.
 *    - Protection: Prevents automated bot scraping, denial of service (DoS) attacks on
 *      hot redirect paths, and short code brute-force enumeration scans.
 * ============================================================================
 */

const rateLimit = require('express-rate-limit');

// Rate limiter for short URL generation (Strict limit)
const shortenLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes window
    max: 10, // Limit each IP to 10 shorten requests per windowMs
    standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
    legacyHeaders: false, // Disable `X-RateLimit-*` headers
    message: {
        error: 'Too Many Requests',
        message: 'Rate limit exceeded: You can only shorten 10 URLs per 15 minutes.'
    }
});

// Rate limiter for link redirects (Generous limit for high traffic)
const redirectLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute window
    max: 100, // Limit each IP to 100 redirects per minute
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        error: 'Too Many Requests',
        message: 'Rate limit exceeded: Too many redirect requests from this IP address.'
    }
});

module.exports = {
    shortenLimiter,
    redirectLimiter
};
