// Minimal demo backend for local testing of the HTML page.
// WARNING: This is an in-memory demo. Do NOT use this as production code.
// To run:
// 1) npm init -y
// 2) npm install express cors
// 3) node server.js
//
// It exposes POST /redeem which accepts JSON { code, name }.

const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Removed: Demo in-memory "database" of single-use codes
// Removed: Preloaded sample codes

app.post('/redeem', (req, res) => {
  const { code, name } = req.body || {};
  
  // Basic code validation remains to ensure 'code' is present
  if (!code || typeof code !== 'string' || code.trim().length < 4) {
    return res.status(400).json({ error: 'invalid_code', message: 'Code is required and appears invalid.' });
  }
  
  // Removed: Code lookup, usage check, expiry check.

  // Mock success data (always returns this data)
  const mockMetadata = { credit: 100, note: 'Mock Success' };
  const redeemedBy = name || 'anonymous';
  const redeemedAt = new Date().toISOString();

  // Return success + metadata
  return res.json({
    message: 'Redeemed successfully (Mock).',
    metadata: mockMetadata,
    redeemedBy: redeemedBy,
    redeemedAt: redeemedAt
  });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Demo redeem server listening on http://localhost:${port}`);
  // Removed: Sample codes log
});
