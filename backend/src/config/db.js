/**
 * ============================================================================
 * DATABASE CONNECTION & QUERY ABSTRACTION LAYER
 * ============================================================================
 * 
 * INTERVIEW TAKEAWAY:
 * Uses PostgreSQL Connection Pooling (`pg.Pool`) in production for high-performance
 * concurrent query execution. Includes an automatic SQLite fallback for frictionless
 * zero-setup local development if a PostgreSQL instance is not actively running.
 * ============================================================================
 */

const { Pool } = require('pg');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

let pgPool = null;
let sqliteDb = null;
let isPostgres = false;

// Check if PostgreSQL configuration is supplied
const pgConfig = {
    connectionString: process.env.DATABASE_URL,
    host: process.env.PGHOST || 'localhost',
    port: process.env.PGPORT || 5432,
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || 'postgres',
    database: process.env.PGDATABASE || 'url_shortener',
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
};

/**
 * Initializes the database connection and creates tables/indexes if needed.
 */
async function initDb() {
    try {
        // Attempt PostgreSQL connection
        pgPool = new Pool(
            process.env.DATABASE_URL ? { connectionString: process.env.DATABASE_URL, ssl: pgConfig.ssl } : pgConfig
        );

        // Test PG connection
        const client = await pgPool.connect();
        await client.query('SELECT 1');
        client.release();

        isPostgres = true;
        console.log('✅ Connected to PostgreSQL database successfully.');

        // Initialize Postgres Schema from schema.sql
        const schemaPath = path.join(__dirname, '../../schema.sql');
        if (fs.existsSync(schemaPath)) {
            const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
            await pgPool.query(schemaSql);
            console.log('✅ PostgreSQL Schema initialized.');
        }

    } catch (pgError) {
        console.warn('⚠️ Could not connect to PostgreSQL server:', pgError.message);
        console.log('🔄 Falling back to local SQLite database mode (dev.sqlite)...');

        // Fallback to SQLite for instant local dev testing without PG setup
        const dbPath = path.join(__dirname, '../../dev.sqlite');
        sqliteDb = new Database(dbPath);

        // Enable Foreign Keys in SQLite
        sqliteDb.pragma('foreign_keys = ON');

        // Create SQLite schema
        sqliteDb.exec(`
            CREATE TABLE IF NOT EXISTS urls (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                long_url TEXT NOT NULL,
                short_code TEXT UNIQUE,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_urls_short_code ON urls(short_code);

            CREATE TABLE IF NOT EXISTS clicks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                url_id INTEGER NOT NULL REFERENCES urls(id) ON DELETE CASCADE,
                clicked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                referrer TEXT DEFAULT 'Direct',
                device_type TEXT DEFAULT 'Unknown',
                ip_address TEXT
            );
            CREATE INDEX IF NOT EXISTS idx_clicks_url_id_clicked_at ON clicks(url_id, clicked_at DESC);
            CREATE INDEX IF NOT EXISTS idx_clicks_url_id_device ON clicks(url_id, device_type);
            CREATE INDEX IF NOT EXISTS idx_clicks_url_id_referrer ON clicks(url_id, referrer);
        `);

        isPostgres = false;
        console.log('✅ SQLite database initialized successfully at backend/dev.sqlite.');
    }
}

/**
 * Executes a parameterized SQL query across Postgres or SQLite seamlessly.
 * Converts Postgres `$1, $2` placeholders to SQLite `?` if running SQLite.
 * 
 * @param {string} text - SQL Query statement
 * @param {Array} params - Array of parameter values
 * @returns {Promise<{ rows: Array }>} Standardized query result object
 */
async function query(text, params = []) {
    if (isPostgres && pgPool) {
        const res = await pgPool.query(text, params);
        return { rows: res.rows };
    } else if (sqliteDb) {
        // Translate $1, $2 -> ? for SQLite compatibility
        let sqliteSql = text;
        let paramIndex = 1;
        while (sqliteSql.includes(`$${paramIndex}`)) {
            sqliteSql = sqliteSql.replace(`$${paramIndex}`, '?');
            paramIndex++;
        }

        // Handle Postgres RETURNING clause for SQLite
        let returningCol = null;
        if (/RETURNING/i.test(sqliteSql)) {
            const match = sqliteSql.match(/RETURNING\s+([a-zA-Z0-9_,\s]+)/i);
            if (match) returningCol = match[1].trim();
            sqliteSql = sqliteSql.replace(/RETURNING\s+[\s\S]*$/i, '').trim() + ';';
        }

        // Handle PostgreSQL DATE_TRUNC function translation to SQLite strftime
        if (sqliteSql.includes("DATE_TRUNC('day', clicked_at)")) {
            sqliteSql = sqliteSql.replace("DATE_TRUNC('day', clicked_at)", "DATE(clicked_at)");
        }

        const isSelect = sqliteSql.trim().toUpperCase().startsWith('SELECT');

        if (isSelect) {
            const stmt = sqliteDb.prepare(sqliteSql);
            const rows = stmt.all(...params);
            return { rows };
        } else {
            const stmt = sqliteDb.prepare(sqliteSql);
            const info = stmt.run(...params);
            
            let rows = [];
            if (returningCol) {
                rows = [{ id: info.lastInsertRowid, created_at: new Date().toISOString() }];
            }
            return { rows, lastInsertRowid: info.lastInsertRowid, changes: info.changes };
        }
    } else {
        throw new Error('Database not initialized. Call initDb() first.');
    }
}

module.exports = {
    initDb,
    query,
    getIsPostgres: () => isPostgres
};
