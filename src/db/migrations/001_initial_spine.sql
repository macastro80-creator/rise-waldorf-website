-- =============================================================================
-- RISE Waldorf School (crwaldorf.org) — PostgreSQL 18 Architecture Spine DDL
-- Migration: 001_initial_spine.sql
-- Governed by: ARCHITECTURE-SPINE.md (AD-1 through AD-7, FR-1 through FR-28)
-- Isolation rule (AD-7.1): Runs on dedicated rws_prod / rws_staging instances,
-- strictly isolated from any RISE real-estate database.
-- =============================================================================

BEGIN;

-- 1. MEDIA_ASSETS (AD-6.2: Media Release & Responsive Derivative Gate)
CREATE TABLE IF NOT EXISTS media_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_key TEXT NOT NULL UNIQUE,
  variants_jsonb JSONB NOT NULL DEFAULT '{}'::jsonb,
  alt_translations_jsonb JSONB NOT NULL DEFAULT '{"en": "", "es": ""}'::jsonb,
  photo_release_verified BOOLEAN NOT NULL DEFAULT FALSE,
  photo_release_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_media_alt_locales CHECK (
    alt_translations_jsonb ? 'en' AND alt_translations_jsonb ? 'es'
  )
);

-- 2. TEACHER_PROFILES (AD-6.1: Single Owner for Home & /our-teachers/)
CREATE TABLE IF NOT EXISTS teacher_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  translations_jsonb JSONB NOT NULL,
  photo_asset_id UUID REFERENCES media_assets(id) ON DELETE SET NULL,
  review_date DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 100,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_teacher_locales CHECK (
    translations_jsonb ? 'en' AND translations_jsonb ? 'es'
  )
);

CREATE INDEX IF NOT EXISTS idx_teacher_profiles_active_order
  ON teacher_profiles (is_active, sort_order);

-- 3. PAGE_REVISIONS (AD-1: Locked Blueprint Slot Revisions & Rollback Ledger)
CREATE TABLE IF NOT EXISTS page_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  page_key TEXT NOT NULL,
  locale TEXT NOT NULL CHECK (locale IN ('en', 'es')),
  slug TEXT NOT NULL,
  slots_jsonb JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  leadership_approved_by TEXT,
  published_by TEXT,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_page_revisions_lookup
  ON page_revisions (page_key, locale, status, published_at DESC);

-- 4. NEWS_ITEMS (AD-1.4, AD-6.1: Auto-Partitioned Upcoming vs Past Archive)
CREATE TABLE IF NOT EXISTS news_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  translations_jsonb JSONB NOT NULL,
  editor_name TEXT NOT NULL,
  archive_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_news_locales CHECK (
    translations_jsonb ? 'en' AND translations_jsonb ? 'es'
  )
);

CREATE INDEX IF NOT EXISTS idx_news_items_status_archive
  ON news_items (status, archive_at DESC);

-- 5. JOB_OPENINGS (AD-6.1: Leadership Approval Gate for /work-with-us/)
CREATE TABLE IF NOT EXISTS job_openings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_slug TEXT NOT NULL UNIQUE,
  translations_jsonb JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'hold', 'approved_live', 'closed')),
  leadership_approved_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_job_approved_requires_approver CHECK (
    status <> 'approved_live' OR (leadership_approved_by IS NOT NULL AND length(trim(leadership_approved_by)) > 0)
  ),
  CONSTRAINT chk_job_locales CHECK (
    translations_jsonb ? 'en' AND translations_jsonb ? 'es'
  )
);

CREATE INDEX IF NOT EXISTS idx_job_openings_status
  ON job_openings (status);

-- 6. HUB_RESOURCES (AD-5: Scoped Parent & Teacher Operational Resources)
CREATE TABLE IF NOT EXISTS hub_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hub_scope TEXT NOT NULL CHECK (hub_scope IN ('parent', 'teacher')),
  category TEXT NOT NULL,
  grade_band TEXT NOT NULL DEFAULT 'all',
  translations_jsonb JSONB NOT NULL,
  external_url TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 100,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_hub_resource_locales CHECK (
    translations_jsonb ? 'en' AND translations_jsonb ? 'es'
  )
);

CREATE INDEX IF NOT EXISTS idx_hub_resources_scope_cat
  ON hub_resources (hub_scope, category, sort_order);

-- 7. ENQUIRIES (AD-4: Phase 1 Visit Enquiry Pipeline + Phase 2-4 Pre-Planted CRM Spine)
CREATE TABLE IF NOT EXISTS enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  parent_name TEXT NOT NULL,
  email TEXT NOT NULL,
  preferred_dates TEXT NOT NULL,
  question TEXT,
  child_age_range TEXT,
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'es')),
  first_landing_page TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_term TEXT,
  utm_content TEXT,
  opt_in_newsletters BOOLEAN NOT NULL DEFAULT FALSE,
  consent_version TEXT NOT NULL DEFAULT 'v1.0-2026-10',
  consent_recorded_at TIMESTAMPTZ,
  notification_status TEXT NOT NULL DEFAULT 'pending' CHECK (notification_status IN ('pending', 'sent', 'failed')),
  acknowledged_at TIMESTAMPTZ,
  -- Phase 2-4 Pre-Planted CRM & AI Columns (nullable in Phase 1 MVP)
  pipeline_stage TEXT DEFAULT 'new_enquiry' CHECK (
    pipeline_stage IS NULL OR pipeline_stage IN (
      'new_enquiry',
      'visit_scheduled',
      'visit_completed',
      'application_invited',
      'enrolled',
      'closed'
    )
  ),
  warmth_rating TEXT CHECK (
    warmth_rating IS NULL OR warmth_rating IN ('warm', 'hot', 'nurture', 'archived')
  ),
  visit_focus TEXT DEFAULT 'school_and_community_lot' CHECK (
    visit_focus IS NULL OR visit_focus IN ('school_enrollment', 'school_and_community_lot', 'exploring_both')
  ),
  owner_id UUID,
  next_action_date DATE,
  ai_profile_summary_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_created_at
  ON enquiries (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_enquiries_notification_health
  ON enquiries (notification_status, created_at)
  WHERE notification_status <> 'sent';

CREATE INDEX IF NOT EXISTS idx_enquiries_pipeline_stage
  ON enquiries (pipeline_stage);

-- 8. ENQUIRY_EVENTS (AD-4.1: Immutable Lifecycle Audit Trail)
CREATE TABLE IF NOT EXISTS enquiry_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  enquiry_id UUID NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'system',
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiry_events_enquiry
  ON enquiry_events (enquiry_id, occurred_at ASC);

-- 9. REDIRECTS (AD-6.4: Active HTTP 301 Legacy Redirects)
CREATE TABLE IF NOT EXISTS redirects (
  source_path TEXT PRIMARY KEY,
  target_path TEXT NOT NULL,
  status_code INTEGER NOT NULL DEFAULT 301 CHECK (status_code IN (301, 302, 307, 308)),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. FUNNEL_EVENTS (AD-7.2: Zero-PII Anonymous Aggregate Telemetry)
-- INVARIANT: Never stores IP addresses, user-agent strings, cookies, names, or emails.
CREATE TABLE IF NOT EXISTS funnel_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_date DATE NOT NULL DEFAULT CURRENT_DATE,
  event_type TEXT NOT NULL,
  page_key TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'es')),
  utm_source TEXT,
  utm_campaign TEXT,
  viewport_class TEXT CHECK (
    viewport_class IS NULL OR viewport_class IN ('mobile', 'tablet', 'desktop', 'unknown')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_funnel_events_date_type
  ON funnel_events (event_date DESC, event_type);

-- 11. SITE_CONFIG (AD-2.4: Parameterized Brand & Operational Constants)
CREATE TABLE IF NOT EXISTS site_config (
  config_key TEXT PRIMARY KEY,
  config_value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. FEATURE_FLAGS (Phased Delivery Gates for Milestones 1C and Phases 2-4)
CREATE TABLE IF NOT EXISTS feature_flags (
  flag_key TEXT PRIMARY KEY,
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- SEED DATA: Legacy 301 Redirects, Site Config & Feature Flags
-- =============================================================================

INSERT INTO redirects (source_path, target_path, status_code, is_active)
VALUES
  ('/about/', '/#story', 301, TRUE),
  ('/about-us/', '/#story', 301, TRUE),
  ('/lets-connect/', '/visit/', 301, TRUE),
  ('/our-school-2/', '/', 301, TRUE)
ON CONFLICT (source_path) DO UPDATE
  SET target_path = EXCLUDED.target_path,
      status_code = EXCLUDED.status_code,
      is_active = EXCLUDED.is_active;

INSERT INTO site_config (config_key, config_value)
VALUES
  ('school_name', '"RISE Waldorf School"'::jsonb),
  ('school_short_name', '"RISE Waldorf"'::jsonb),
  ('domain', '"https://crwaldorf.org"'::jsonb),
  ('grades_currently_offered', '{"en": "Currently Offering: Early Childhood (Kindergarten) & Grades 1–6", "es": "Grados Actuales: Primera Infancia (Kínder) y Grados 1–6"}'::jsonb),
  ('waldorf_full_progression', '{"en": "Full Waldorf Developmental Journey: Early Childhood through Grade 8", "es": "Camino Evolutivo Waldorf Completo: Primera Infancia hasta 8.º Grado"}'::jsonb),
  ('contact', '{"email": "admissions@crwaldorf.org", "privacy_email": "privacy@crwaldorf.org", "phone_display": "+506 8888-0000", "whatsapp_url": "https://wa.me/50688880000"}'::jsonb),
  ('external_links', '{"application_jotform_path": "/apply/", "application_jotform_target": "https://form.jotform.com/risewaldorf/application"}'::jsonb),
  ('admissions_sla_hours', '48'::jsonb)
ON CONFLICT (config_key) DO UPDATE
  SET config_value = EXCLUDED.config_value,
      updated_at = NOW();

INSERT INTO feature_flags (flag_key, is_enabled, description)
VALUES
  ('milestone_1c_blueprint_editor', FALSE, 'Milestone 1C locked-layout Editing Area (/admin/)'),
  ('phase_2_crm_kanban', FALSE, 'Phase 2 Admissions CRM Kanban & Warmth Pipeline'),
  ('phase_2_newsletter_drip', FALSE, 'Phase 2 Opt-in Newsletter Drip Scheduler'),
  ('phase_3_individual_hub_accounts', FALSE, 'Phase 3 Per-Parent & Per-Teacher Account Sessions'),
  ('phase_4_whatsapp_enquiry_agent', FALSE, 'Phase 4 Grounded Bilingual WhatsApp Assistant')
ON CONFLICT (flag_key) DO NOTHING;

COMMIT;
