// generator.js
// Usage: node generator.js [count]
// Generates cryptographically-random, base62 redemption codes and prints them with their SHA-256 hash (use the hash to store in DB).
// Requires: Node.js 14+
// Set environment variable CODE_PEPPER to a secret value before using (never commit it).

const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
function base62FromBytes(bytes) {
  let num = BigInt('0x' + bytes.toString('hex'));
  let out = '';
  while (num > 0n) {
    const idx = Number(num % BigInt(ALPHABET.length));
    out = ALPHABET[idx] + out;
    num = num / BigInt(ALPHABET.length);
  }
  return out || '0';
}

function generateCode(length = 16) {
  // generate length bytes then encode to base62 and slice to length characters
  const bytes = crypto.randomBytes(length);
  return base62FromBytes(bytes).slice(0, length);
}

function hashCode(code) {
  const pepper = process.env.CODE_PEPPER;
  if (!pepper) {
    console.warn('WARNING: CODE_PEPPER is not set. Use a strong secret in production.');
  }
  return crypto.createHash('sha256').update(code + (pepper || '')).digest('hex');
}

if (require.main === module) {
  const count = Number(process.argv[2] || 10);
  const length = Number(process.argv[3] || 16);
  for (let i = 0; i < count; i++) {
    const code = generateCode(length);
    const hashed = hashCode(code);
    console.log(`${code}  ${hashed}`); // Insert hashed into DB
  }
}

module.exports = { generateCode, hashCode };