-- ============================================================================
-- URL SHORTENER DATABASE SCHEMA (PostgreSQL DDL)
-- ============================================================================
-- INTERVIEW TAKEAWAY:
-- We separate concerns into two primary tables:
-- 1. `urls` - Core URL mapping table with auto-increment BIGSERIAL primary key.
-- 2. `clicks` - Time-series log table for click analytics with foreign key to `urls`.
-- ============================================================================

-- Drop existing tables if re-initializing (Order matters due to Foreign Keys)
-- DROP TABLE IF EXISTS clicks;
-- DROP TABLE IF EXISTS urls;

-- ----------------------------------------------------------------------------
-- 1. URL Mapping Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS urls (
    -- BIGSERIAL: 64-bit auto-incrementing integer (1 to 9,223,372,036,854,775,807).
    -- Provides guaranteed unique integer IDs that map 1-to-1 to Base62 short codes.
    id BIGSERIAL PRIMARY KEY,
    
    -- long_url: Original target URL destination.
    long_url TEXT NOT NULL,
    
    -- short_code: Base62 encoded string of the `id`. Max length 10 characters.
    -- UNIQUE constraint ensures duplicate short codes can never exist.
    short_code VARCHAR(10) UNIQUE,
    
    -- Timestamp when the shortened URL was generated.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- B-TREE INDEX ON short_code
-- WHY? The redirect hot path `GET /:shortCode` queries `WHERE short_code = $1`.
-- Without an index, Postgres performs an O(N) Sequential Scan over all rows.
-- A B-Tree index reduces lookup time to O(log N).
CREATE INDEX IF NOT EXISTS idx_urls_short_code ON urls(short_code);


-- ----------------------------------------------------------------------------
-- 2. Click Analytics Tracking Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clicks (
    id BIGSERIAL PRIMARY KEY,
    
    -- Foreign Key referencing the parent URL.
    -- ON DELETE CASCADE: If a short URL is deleted, automatically purge its click logs.
    url_id BIGINT NOT NULL REFERENCES urls(id) ON DELETE CASCADE,
    
    -- Event timestamp: Essential for time-series charts (clicks per day / hour).
    clicked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- HTTP Referer header (e.g., 'twitter.com', 'linkedin.com', or 'Direct').
    referrer TEXT DEFAULT 'Direct',
    
    -- Parsed User-Agent device type (e.g., 'Desktop', 'Mobile', 'Tablet', 'Bot').
    device_type VARCHAR(50) DEFAULT 'Unknown',
    
    -- Anonymized IPv4/IPv6 address of the visitor.
    ip_address VARCHAR(45)
);

-- COMPOSITE & TARGETED INDEXES FOR ANALYTICS AGGREGATION
-- Composite index (url_id + clicked_at DESC) speeds up date bucketing:
-- SELECT DATE_TRUNC('day', clicked_at), COUNT(*) FROM clicks WHERE url_id = $1 GROUP BY 1;
CREATE INDEX IF NOT EXISTS idx_clicks_url_id_clicked_at ON clicks(url_id, clicked_at DESC);
CREATE INDEX IF NOT EXISTS idx_clicks_url_id_device ON clicks(url_id, device_type);
CREATE INDEX IF NOT EXISTS idx_clicks_url_id_referrer ON clicks(url_id, referrer);
