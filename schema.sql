-- schema.sql
-- Postgres table for single-use redemption codes

CREATE TABLE IF NOT EXISTS redemption_codes (
  id SERIAL PRIMARY KEY,
  code_hash VARCHAR(128) NOT NULL UNIQUE,
  metadata JSONB DEFAULT '{}'::jsonb,    -- e.g. {"credit":100,"plan":"pro"}
  expires_at TIMESTAMPTZ,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT now(),
  redeemed_at TIMESTAMPTZ,
  redeemed_by UUID                          -- change type to integer if your users use int IDs
);

CREATE INDEX IF NOT EXISTS idx_redemption_codes_code_hash ON redemption_codes (code_hash);
CREATE INDEX IF NOT EXISTS idx_redemption_codes_used ON redemption_codes (used);