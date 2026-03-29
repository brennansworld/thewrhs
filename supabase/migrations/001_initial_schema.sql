-- ============================================================
-- WRHS — Initial Schema Migration
-- Run this in Supabase SQL Editor to set up all tables
-- ============================================================

-- ─── Extensions ──────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── user_profiles ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id             UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  username            TEXT,
  avatar_url          TEXT,
  subscription_tier   TEXT NOT NULL DEFAULT 'free' CHECK (subscription_tier IN ('free', 'pro', 'elite')),
  stripe_customer_id  TEXT UNIQUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON public.user_profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
  ON public.user_profiles FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile"
  ON public.user_profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── break_logs ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.break_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_name  TEXT NOT NULL,
  break_date    DATE NOT NULL,
  total_cost    NUMERIC(10,2) NOT NULL DEFAULT 0,
  platform      TEXT,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.break_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users own their breaks"
  ON public.break_logs FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── card_records ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.card_records (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id             UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Core ID
  player_name         TEXT NOT NULL,
  year                INTEGER NOT NULL CHECK (year >= 1900 AND year <= 2100),
  set_name            TEXT NOT NULL,
  card_number         TEXT,
  team                TEXT,
  sport               TEXT NOT NULL DEFAULT 'baseball'
                        CHECK (sport IN ('baseball','basketball','football','hockey','soccer','other')),

  -- Variant
  parallel_name       TEXT,
  is_numbered         BOOLEAN NOT NULL DEFAULT FALSE,
  serial_number       INTEGER,
  serial_total        INTEGER,
  has_auto            BOOLEAN NOT NULL DEFAULT FALSE,
  auto_type           TEXT CHECK (auto_type IN ('on-card','sticker')),
  has_relic           BOOLEAN NOT NULL DEFAULT FALSE,
  relic_type          TEXT CHECK (relic_type IN ('jersey','patch','logo','laundry-tag','bat','other')),

  -- Condition
  is_graded           BOOLEAN NOT NULL DEFAULT FALSE,
  grading_company     TEXT CHECK (grading_company IN ('PSA','BGS','SGC','CSG','HGA','other')),
  grade               NUMERIC(3,1),
  cert_number         TEXT,
  condition_raw       TEXT CHECK (condition_raw IN ('poor','good','very-good','excellent','near-mint','mint')),

  -- Financial
  cost_basis          NUMERIC(10,2) NOT NULL DEFAULT 0,
  acquisition_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  acquisition_source  TEXT NOT NULL DEFAULT 'other'
                        CHECK (acquisition_source IN ('ebay','break','lcs','trade','personal','other')),
  current_value       NUMERIC(10,2),
  value_updated_at    TIMESTAMPTZ,

  -- Meta
  status              TEXT NOT NULL DEFAULT 'holding'
                        CHECK (status IN ('holding','watch','ready-to-sell','sold')),
  image_url           TEXT,
  notes               TEXT,
  break_id            UUID REFERENCES public.break_logs(id) ON DELETE SET NULL,

  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.card_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users own their cards"
  ON public.card_records FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Indexes for common queries
CREATE INDEX idx_card_records_user_id   ON public.card_records(user_id);
CREATE INDEX idx_card_records_player    ON public.card_records(player_name);
CREATE INDEX idx_card_records_status    ON public.card_records(status);
CREATE INDEX idx_card_records_sport     ON public.card_records(sport);
CREATE INDEX idx_card_records_break_id  ON public.card_records(break_id);

-- ─── comp_cache ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.comp_cache (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  card_fingerprint  TEXT NOT NULL UNIQUE,
  comps_json        JSONB NOT NULL,
  fetched_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at        TIMESTAMPTZ NOT NULL
);

-- comp_cache is NOT user-scoped — shared cache, no RLS needed
-- but we disable it explicitly for clarity
ALTER TABLE public.comp_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Comp cache is readable by authenticated users"
  ON public.comp_cache FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Comp cache is writable by authenticated users"
  ON public.comp_cache FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Comp cache is upsertable by authenticated users"
  ON public.comp_cache FOR UPDATE
  TO authenticated
  USING (true);

-- ─── portfolio_snapshots ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.portfolio_snapshots (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  total_value      NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_cost_basis NUMERIC(12,2) NOT NULL DEFAULT 0,
  card_count       INTEGER NOT NULL DEFAULT 0,
  snapshot_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  UNIQUE(user_id, snapshot_date)
);

ALTER TABLE public.portfolio_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users own their snapshots"
  ON public.portfolio_snapshots FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_snapshots_user_date ON public.portfolio_snapshots(user_id, snapshot_date DESC);

-- ─── Auto-update updated_at ───────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_card_records_updated_at
  BEFORE UPDATE ON public.card_records
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ─── Daily portfolio snapshot function ───────────────────────
-- Call this via pg_cron or Supabase scheduled function
CREATE OR REPLACE FUNCTION public.take_portfolio_snapshots()
RETURNS void AS $$
BEGIN
  INSERT INTO public.portfolio_snapshots (user_id, total_value, total_cost_basis, card_count, snapshot_date)
  SELECT
    user_id,
    COALESCE(SUM(current_value), 0) AS total_value,
    COALESCE(SUM(cost_basis), 0)    AS total_cost_basis,
    COUNT(*)                         AS card_count,
    CURRENT_DATE                     AS snapshot_date
  FROM public.card_records
  GROUP BY user_id
  ON CONFLICT (user_id, snapshot_date)
  DO UPDATE SET
    total_value      = EXCLUDED.total_value,
    total_cost_basis = EXCLUDED.total_cost_basis,
    card_count       = EXCLUDED.card_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
