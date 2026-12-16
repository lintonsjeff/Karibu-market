-- Karibu Kenya v3.20 database foundation.
-- The legacy-records table preserves every existing JSON collection without
-- losing fields while the application is incrementally moved to relational tables.
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS legacy_records (
  collection TEXT NOT NULL,
  record_id TEXT NOT NULL,
  payload JSONB NOT NULL,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (collection, record_id)
);
CREATE INDEX IF NOT EXISTS idx_legacy_records_collection ON legacy_records(collection);
CREATE INDEX IF NOT EXISTS idx_legacy_records_payload_gin ON legacy_records USING GIN(payload);

-- Core relational tables for the first normalized migration stage.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  email_normalized TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','seller','admin')),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  legacy_payload JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE TABLE IF NOT EXISTS businesses (
  id TEXT PRIMARY KEY,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  country_code CHAR(2) NOT NULL DEFAULT 'KE',
  currency_code CHAR(3) NOT NULL DEFAULT 'KES',
  legacy_payload JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY,
  business_id TEXT REFERENCES businesses(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  country_code CHAR(2) NOT NULL DEFAULT 'KE',
  currency_code CHAR(3) NOT NULL DEFAULT 'KES',
  legacy_payload JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE TABLE IF NOT EXISTS user_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  legacy_payload JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expiry ON user_sessions(expires_at);

INSERT INTO schema_migrations(version) VALUES ('00320_database_foundation')
ON CONFLICT (version) DO NOTHING;

-- v3.22 account-management fields and token/audit persistence.
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS account_status TEXT NOT NULL DEFAULT 'active'
  CHECK (account_status IN ('active','suspended'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS email_verification_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_email_verification_user ON email_verification_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_email_verification_expiry ON email_verification_tokens(expires_at);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_password_reset_user ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_expiry ON password_reset_tokens(expires_at);

CREATE TABLE IF NOT EXISTS account_audit_events (
  id TEXT PRIMARY KEY,
  actor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_account_audit_created ON account_audit_events(created_at DESC);

-- v3.25 core relational projection fields and query indexes.
ALTER TABLE users ADD COLUMN IF NOT EXISTS salt TEXT;
CREATE INDEX IF NOT EXISTS idx_users_email_normalized ON users(email_normalized);
CREATE INDEX IF NOT EXISTS idx_businesses_owner ON businesses(owner_id);
CREATE INDEX IF NOT EXISTS idx_listings_business ON listings(business_id);
CREATE INDEX IF NOT EXISTS idx_listings_country_currency ON listings(country_code,currency_code);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token_hash ON user_sessions(token_hash);
INSERT INTO schema_migrations(version) VALUES ('00325_core_relational_projection') ON CONFLICT (version) DO NOTHING;

-- v3.27 account repository query support.
CREATE INDEX IF NOT EXISTS idx_user_sessions_active_lookup ON user_sessions(token_hash,expires_at);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_expiry ON user_sessions(user_id,expires_at);
INSERT INTO schema_migrations(version) VALUES ('00327_account_repository') ON CONFLICT (version) DO NOTHING;


-- v3.60 normalized seller/business profiles and physical branches.
-- Full original objects remain available in legacy_payload during staged cutover.
CREATE TABLE IF NOT EXISTS business_profiles (
  business_id TEXT PRIMARY KEY REFERENCES businesses(id) ON DELETE CASCADE,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  category TEXT,
  description TEXT,
  phone TEXT,
  whatsapp TEXT,
  area TEXT,
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  is_open BOOLEAN NOT NULL DEFAULT FALSE,
  hours TEXT,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  followers INTEGER NOT NULL DEFAULT 0 CHECK (followers >= 0),
  legacy_payload JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_business_profiles_area ON business_profiles(area);
CREATE INDEX IF NOT EXISTS idx_business_profiles_category ON business_profiles(category);
CREATE INDEX IF NOT EXISTS idx_business_profiles_open ON business_profiles(is_open);
CREATE TABLE IF NOT EXISTS business_branches (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  area TEXT,
  address TEXT,
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  is_open BOOLEAN NOT NULL DEFAULT FALSE,
  hours TEXT,
  legacy_payload JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_business_branches_business ON business_branches(business_id);
CREATE INDEX IF NOT EXISTS idx_business_branches_area ON business_branches(area);
INSERT INTO schema_migrations(version) VALUES ('00360_business_profiles_branches') ON CONFLICT (version) DO NOTHING;
