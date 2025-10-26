// redeem.js
// Example Express route to redeem a code (Postgres via node-postgres).
// Expects request body: { code: "...", userId: "..." }
// Use environment variables DATABASE_URL and CODE_PEPPER in production.

const express = require('express');
const { Pool } = require('pg');
const bodyParser = require('body-parser');
const { hashCode } = require('./generator');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const app = express();
app.use(bodyParser.json());

// Simple rate-limiting in-memory map for demo — replace with Redis or a proper rate limiter in production
const attempts = new Map();
const ATTEMPT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_ATTEMPTS_PER_WINDOW = 10;

function isRateLimited(ip) {
  const now = Date.now();
  const info = attempts.get(ip) || { count: 0, ts: now };
  if (now - info.ts > ATTEMPT_WINDOW_MS) {
    attempts.set(ip, { count: 1, ts: now });
    return false;
  }
  info.count++;
  attempts.set(ip, info);
  return info.count > MAX_ATTEMPTS_PER_WINDOW;
}

app.post('/redeem', async (req, res) => {
  const ip = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
  if (isRateLimited(ip)) {
    return res.status(429).json({ error: 'too_many_attempts' });
  }

  const { code, userId } = req.body;
  if (!code || !userId) return res.status(400).json({ error: 'code and userId required' });

  const codeHash = hashCode(code);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const q = `
      SELECT id, used, expires_at, metadata
      FROM redemption_codes
      WHERE code_hash = $1
      FOR UPDATE
    `;
    const r = await client.query(q, [codeHash]);

    if (r.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'invalid_code' });
    }

    const row = r.rows[0];

    if (row.used) {
      await client.query('ROLLBACK');
      return res.status(410).json({ error: 'code_already_used' });
    }

    if (row.expires_at && new Date(row.expires_at) < new Date()) {
      await client.query('ROLLBACK');
      return res.status(410).json({ error: 'code_expired' });
    }

    // Mark as used and audit
    await client.query(
      `UPDATE redemption_codes SET used = true, redeemed_at = now(), redeemed_by = $2 WHERE id = $1`,
      [row.id, userId]
    );

    // TODO: Apply benefit to the user (credits, subscription, etc.)
    // Example: await client.query('INSERT INTO user_credits (user_id, amount, source) VALUES ($1,$2,$3)', [...]);

    await client.query('COMMIT');
    return res.json({ success: true, metadata: row.metadata });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('redeem error', err);
    return res.status(500).json({ error: 'internal_error' });
  } finally {
    client.release();
  }
});

// For local testing
if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Redeem service listening on ${port}`));
}

module.exports = app;