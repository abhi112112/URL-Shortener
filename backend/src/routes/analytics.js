/**
 * ============================================================================
 * ANALYTICS ENDPOINT (GET /api/analytics/:shortCode)
 * ============================================================================
 * 
 * INTERVIEW TAKEAWAY:
 * ----------------------
 * Q: How do aggregate queries work here, and why avoid fetching raw click rows into Node.js?
 * 
 * Answer:
 * - If a short link gets 1,000,000 clicks, fetching raw rows into memory (`SELECT * FROM clicks`)
 *   would crash Node.js process memory (Heap Out of Memory) and transfer gigabytes over the network.
 * - Instead, we push computation down to the Database engine using SQL aggregation:
 *   - `COUNT(*)` for total metrics.
 *   - `GROUP BY` + `DATE_TRUNC('day', clicked_at)` to bucket clicks by calendar date.
 *   - `ORDER BY count DESC LIMIT 5` to compute top referrers.
 * - The composite index `idx_clicks_url_id_clicked_at` allows Postgres to execute these
 *   grouping queries with index scans instead of full table scans.
 * ============================================================================
 */

const express = require('express');
const router = express.Router();
const db = require('../config/db');

/**
 * GET /api/analytics/:shortCode
 * Returns aggregated click analytics payload.
 */
router.get('/analytics/:shortCode', async (req, res) => {
    const { shortCode } = req.params;

    try {
        // 1. Fetch URL details by short_code
        const urlQuery = `
            SELECT id, long_url, short_code, created_at
            FROM urls
            WHERE short_code = $1;
        `;
        const urlResult = await db.query(urlQuery, [shortCode]);

        if (urlResult.rows.length === 0) {
            return res.status(404).json({
                error: 'Not Found',
                message: `Short code '${shortCode}' does not exist.`
            });
        }

        const urlData = urlResult.rows[0];
        const urlId = urlData.id;

        // 2. Aggregate Query 1: Total Click Count
        const totalClicksQuery = `
            SELECT COUNT(*) AS total
            FROM clicks
            WHERE url_id = $1;
        `;
        const totalResult = await db.query(totalClicksQuery, [urlId]);
        const totalClicks = parseInt(totalResult.rows[0].total, 10) || 0;

        // 3. Aggregate Query 2: Clicks Over Time (Bucket by Date)
        // Uses Postgres DATE_TRUNC('day', clicked_at)
        const clicksOverTimeQuery = `
            SELECT 
                DATE_TRUNC('day', clicked_at) AS date,
                COUNT(*) AS count
            FROM clicks
            WHERE url_id = $1
            GROUP BY 1
            ORDER BY 1 ASC;
        `;
        const timeResult = await db.query(clicksOverTimeQuery, [urlId]);

        // Format dates into clean string format (YYYY-MM-DD)
        const clicksOverTime = timeResult.rows.map(row => ({
            date: row.date ? new Date(row.date).toISOString().split('T')[0] : 'Today',
            count: parseInt(row.count, 10)
        }));

        // 4. Aggregate Query 3: Top Referrers Breakdown
        const referrersQuery = `
            SELECT 
                referrer,
                COUNT(*) AS count
            FROM clicks
            WHERE url_id = $1
            GROUP BY referrer
            ORDER BY count DESC
            LIMIT 5;
        `;
        const referrerResult = await db.query(referrersQuery, [urlId]);
        const topReferrers = referrerResult.rows.map(row => ({
            referrer: row.referrer || 'Direct',
            count: parseInt(row.count, 10)
        }));

        // 5. Aggregate Query 4: Device Breakdown
        const devicesQuery = `
            SELECT 
                device_type AS device,
                COUNT(*) AS count
            FROM clicks
            WHERE url_id = $1
            GROUP BY device_type
            ORDER BY count DESC;
        `;
        const deviceResult = await db.query(devicesQuery, [urlId]);
        const deviceBreakdown = deviceResult.rows.map(row => ({
            device: row.device || 'Unknown',
            count: parseInt(row.count, 10)
        }));

        // Construct final analytical response
        return res.status(200).json({
            success: true,
            data: {
                shortCode: urlData.short_code,
                longUrl: urlData.long_url,
                createdAt: urlData.created_at,
                analytics: {
                    totalClicks,
                    clicksOverTime,
                    topReferrers,
                    deviceBreakdown
                }
            }
        });

    } catch (error) {
        console.error(`Error fetching analytics for code '${shortCode}':`, error);
        return res.status(500).json({
            error: 'Internal Server Error',
            message: 'Failed to compute URL analytics.'
        });
    }
});

module.exports = router;
