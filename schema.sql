-- Foydalanuvchilar
CREATE TABLE IF NOT EXISTS users (
  id BIGINT PRIMARY KEY, -- telegram user id
  username TEXT,
  first_name TEXT,
  referred_by BIGINT REFERENCES users(id),
  referral_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Xizmatlar sozlamasi (PPT, REFERAT, MUSTAQIL, ESSE, TEST)
CREATE TABLE IF NOT EXISTS services (
  key TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  daily_limit INTEGER NOT NULL DEFAULT 5
);

-- Foydalanish tarixi / statistika
CREATE TABLE IF NOT EXISTS usage_history (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id),
  service_key TEXT NOT NULL REFERENCES services(key),
  topic TEXT,
  meta JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_usage_user ON usage_history(user_id);
CREATE INDEX IF NOT EXISTS idx_usage_service ON usage_history(service_key);
CREATE INDEX IF NOT EXISTS idx_usage_created ON usage_history(created_at);

-- Boshlang'ich xizmatlar
INSERT INTO services (key, title, is_paid, price, daily_limit) VALUES
  ('PPT', 'PPT Tayyorlash', false, 0, 5),
  ('REFERAT', 'Referat Yozish', false, 0, 5),
  ('MUSTAQIL', 'Mustaqil Ish Yozish', false, 0, 5),
  ('ESSE', 'Esse Yozish', false, 0, 5),
  ('TEST', 'Test Tuzish', false, 0, 5)
ON CONFLICT (key) DO NOTHING;
