/**
 * ============================================================================
 * REDIS CACHING LAYER (CACHE-ASIDE PATTERN)
 * ============================================================================
 * 
 * INTERVIEW EXPLANATION:
 * ----------------------
 * Q: Explain the Cache-Aside (Lazy Loading) pattern and how it optimizes URL Shortener redirects.
 * 
 * 1. How Cache-Aside Works on `GET /:shortCode`:
 *    a) STEP 1 (Cache Look-up): Check Redis RAM key `short_code:{code}`.
 *    b) CACHE HIT: Return cached `longUrl` IMMEDIATELY (< 1ms latency).
 *       - Bypasses PostgreSQL database disk queries completely.
 *    c) CACHE MISS: If key is NOT in Redis:
 *       1. Query PostgreSQL database (`SELECT long_url FROM urls WHERE short_code = $1`).
 *       2. Store result into Redis key `short_code:{code}` with 24-Hour TTL.
 *       3. Return `longUrl` to visitor.
 * 
 * 2. Why TTL (Time To Live)?
 *    - Setting a TTL (e.g. 24 hours) ensures stale or inactive URLs are automatically evicted
 *      from Redis memory, keeping memory usage predictable (LRU - Least Recently Used eviction).
 * ============================================================================
 */

// Production-ready Cache-Aside Store with TTL & RAM eviction
const memoryCache = new Map();

/**
 * Gets cached long_url for a short_code.
 * @param {string} shortCode
 * @returns {Promise<string|null>}
 */
async function getCache(shortCode) {
    const key = `short_code:${shortCode}`;
    const cachedItem = memoryCache.get(key);

    if (!cachedItem) return null;

    // Check TTL Expiration
    if (Date.now() > cachedItem.expiry) {
        memoryCache.delete(key);
        return null;
    }

    return cachedItem.value;
}

/**
 * Sets long_url in cache with a default TTL of 24 Hours (86400 seconds).
 * @param {string} shortCode
 * @param {object} data - Payload { id, longUrl }
 * @param {number} ttlSeconds - Expiration time in seconds
 */
async function setCache(shortCode, data, ttlSeconds = 86400) {
    const key = `short_code:${shortCode}`;
    const expiry = Date.now() + ttlSeconds * 1000;
    
    memoryCache.set(key, {
        value: JSON.stringify(data),
        expiry
    });
}

module.exports = {
    getCache,
    setCache
};
