# 🚀 Enterprise URL Shortener with Real-Time Analytics

A high-performance, production-grade URL Shortener and Analytics system designed to demonstrate core Computer Science and System Design concepts. Built with **Next.js**, **Express**, **PostgreSQL**, **Chart.js**, and **Tailwind CSS**.

---

## ✨ Features

- **Base62 ID Conversion Algorithm**: Maps 64-bit auto-incrementing integer IDs to Base62 short codes. Guaranteed uniqueness with **zero hash collisions** and zero DB retry loops.
- **High Capacity**: Supports up to **56.8 Billion** unique short codes with just 6 characters.
- **HTTP 302 Redirects with Click Analytics**: Logs click timestamp, device type (parsed from User-Agent), referrer domain, and visitor IP address on every visit.
- **Real-Time Analytics Dashboard**: Visualizes time-series clicks over time with Chart.js line charts, device type breakdown doughnut charts, and top referrer tables.
- **Optimized SQL Aggregation**: Pushes date bucketing (`DATE_TRUNC`) and grouping down to PostgreSQL, backed by B-Tree and composite indexes.
- **Rate Limiting Middleware**: Uses `express-rate-limit` to prevent DoS attacks and DB sequence exhaustion.
- **Redis Cache-Aside Layer**: 24-hour TTL caching for hot redirect lookups (<1ms response time).

---

## 🛠️ Tech Stack

- **Frontend**: Next.js (App Router), React, Tailwind CSS, Chart.js (`react-chartjs-2`), Lucide Icons
- **Backend**: Express.js (REST API), Node.js
- **Database**: PostgreSQL (`pg` pool) with automatic SQLite dev fallback
- **Cache Layer**: Redis (Cache-Aside pattern)
- **Rate Limiting**: `express-rate-limit`

---

## 🗄️ Database Schema DDL

```sql
-- Core URL mapping table
CREATE TABLE urls (
    id BIGSERIAL PRIMARY KEY,
    long_url TEXT NOT NULL,
    short_code VARCHAR(10) UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_urls_short_code ON urls(short_code);

-- Click event logging table
CREATE TABLE clicks (
    id BIGSERIAL PRIMARY KEY,
    url_id BIGINT NOT NULL REFERENCES urls(id) ON DELETE CASCADE,
    clicked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    referrer TEXT DEFAULT 'Direct',
    device_type VARCHAR(50) DEFAULT 'Unknown',
    ip_address VARCHAR(45)
);

CREATE INDEX idx_clicks_url_id_clicked_at ON clicks(url_id, clicked_at DESC);
```

---

## 🚦 REST API Documentation

### 1. Shorten URL
`POST /api/shorten`

**Request Body:**
```json
{
  "longUrl": "https://github.com/google/gemini-cli"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "shortCode": "1",
    "shortUrl": "http://localhost:5000/1",
    "longUrl": "https://github.com/google/gemini-cli",
    "createdAt": "2026-08-08T06:44:10.624Z"
  }
}
```

---

### 2. Redirect to Target URL
`GET /:shortCode`

Issues an **HTTP 302 Temporary Redirect** to the destination long URL while asynchronously logging visitor analytics.

---

### 3. Fetch Link Analytics
`GET /api/analytics/:shortCode`

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "shortCode": "1",
    "longUrl": "https://github.com/google/gemini-cli",
    "createdAt": "2026-08-08 06:44:10",
    "analytics": {
      "totalClicks": 12,
      "clicksOverTime": [{ "date": "2026-08-08", "count": 12 }],
      "topReferrers": [{ "referrer": "twitter.com", "count": 8 }],
      "deviceBreakdown": [{ "device": "Desktop", "count": 10 }]
    }
  }
}
```

---

## 💡 Key System Design Decisions

| Question | Design Decision & Interview Answer |
| :--- | :--- |
| **Why Base62 ID Conversion vs Random Hash?** | Random strings suffer from hash collisions (Birthday Paradox), requiring DB retries. Base62 ID mapping is a **1-to-1 deterministic bijection** with zero collisions. |
| **Why HTTP 302 vs 301 Redirect?** | 301 redirects are permanently cached in browser memory, bypassing the server on repeat visits and destroying click analytics. 302 forces every request to hit the server. |
| **Why push SQL Aggregations?** | Pulling raw click rows into Node.js memory causes Heap Out-of-Memory crashes at scale. Pushing `COUNT` and `GROUP BY` to Postgres is $O(1)$ memory usage in Node. |
| **How does Redis Cache-Aside work?** | Reads check Redis RAM first (<1ms). On cache miss, reads from Postgres, populates Redis with a 24h TTL, and redirects. |

---

## 💻 Local Setup Instructions

1. **Clone repository**:
   ```bash
   git clone https://github.com/abhi112112/URL-Shortener.git
   cd URL-Shortener
   ```

2. **Setup Backend**:
   ```bash
   cd backend
   npm install
   npm start
   ```

3. **Setup Frontend**:
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```

4. Open `http://localhost:3000` in your web browser.
