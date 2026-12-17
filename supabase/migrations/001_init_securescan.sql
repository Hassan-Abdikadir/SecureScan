-- SecureScan PRO — Supabase PostgreSQL Initial Schema & RLS Security Migration
-- Engineered by Hassan Abdikadir
-- Note: RLS is enabled on all public tables with no anon policies so Supabase Data API
-- cannot be queried publicly; FastAPI connects via the privileged Postgres pooler URI.

CREATE TABLE IF NOT EXISTS public.scans (
    id VARCHAR(36) PRIMARY KEY,
    target_url VARCHAR(2048) NOT NULL,
    hostname VARCHAR(255) NOT NULL,
    api_endpoint VARCHAR(2048),
    status VARCHAR(32) NOT NULL DEFAULT 'completed',
    overall_score INTEGER NOT NULL DEFAULT 0,
    grade VARCHAR(4) NOT NULL DEFAULT 'F',
    critical_count INTEGER NOT NULL DEFAULT 0,
    high_count INTEGER NOT NULL DEFAULT 0,
    medium_count INTEGER NOT NULL DEFAULT 0,
    low_count INTEGER NOT NULL DEFAULT 0,
    info_count INTEGER NOT NULL DEFAULT 0,
    report_json TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scans_hostname ON public.scans (hostname);
CREATE INDEX IF NOT EXISTS idx_scans_created_at ON public.scans (created_at DESC);

CREATE TABLE IF NOT EXISTS public.app_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    request_timeout_seconds DOUBLE PRECISION NOT NULL DEFAULT 10.0,
    allow_private_networks BOOLEAN NOT NULL DEFAULT FALSE,
    authorized_domains_csv TEXT NOT NULL DEFAULT '',
    strict_allowlist_mode BOOLEAN NOT NULL DEFAULT FALSE,
    webhook_url VARCHAR(2048) NOT NULL DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'analyst',
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (email);

CREATE TABLE IF NOT EXISTS public.watchlist (
    id VARCHAR(36) PRIMARY KEY,
    target_url VARCHAR(2048) NOT NULL,
    hostname VARCHAR(255) NOT NULL,
    interval_minutes INTEGER NOT NULL DEFAULT 60,
    min_score_threshold INTEGER NOT NULL DEFAULT 80,
    last_score INTEGER,
    last_grade VARCHAR(4),
    last_scan_id VARCHAR(36),
    alert_status VARCHAR(32) NOT NULL DEFAULT 'pending',
    last_checked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_watchlist_hostname ON public.watchlist (hostname);

CREATE TABLE IF NOT EXISTS public.api_keys (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    key_prefix VARCHAR(24) NOT NULL,
    key_hash VARCHAR(64) UNIQUE NOT NULL,
    created_by VARCHAR(255) NOT NULL DEFAULT 'admin@securescan.local',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id VARCHAR(36) PRIMARY KEY,
    actor VARCHAR(255) NOT NULL DEFAULT 'system',
    action VARCHAR(64) NOT NULL,
    target VARCHAR(512) NOT NULL DEFAULT '',
    detail TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC);

-- Enable Row Level Security (RLS) on every exposed public table
ALTER TABLE public.scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
