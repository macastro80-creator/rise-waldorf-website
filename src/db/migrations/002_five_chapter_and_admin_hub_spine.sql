-- =============================================================================
-- RISE Waldorf School (crwaldorf.org) — PostgreSQL 18 Migration Spine v2
-- Migration: 002_five_chapter_and_admin_hub_spine.sql
-- Evolves 001_initial_spine.sql idempotently for the 5-Chapter Digital Book,
-- Dynamic Teacher/Calendar/Tuition Hydration, Multi-Child Admissions CRM,
-- Native Two-Day Trial SOP, Proactive 1-Click Alerts & 12 Monthly Letters.
-- Governed by: architecture.md (AD-1 through AD-8, AR-3).
-- =============================================================================

BEGIN;

-- 1. SCHOOL_GRADES (Dynamic Combine/Split/Open Grades — FR-18, AD-7)
CREATE TABLE IF NOT EXISTS school_grades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  grade_levels INT[] NOT NULL,
  min_age_years NUMERIC(4, 1) NOT NULL,
  max_age_years NUMERIC(4, 1) NOT NULL,
  translations_jsonb JSONB NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_school_grades_locales CHECK (
    translations_jsonb ? 'en' AND translations_jsonb ? 'es'
  )
);

CREATE INDEX IF NOT EXISTS idx_school_grades_active_order
  ON school_grades (is_active, sort_order);

-- 2. EVOLVE TEACHER_PROFILES (FR-8, FR-19, AD-3, AD-5, AD-7)
ALTER TABLE teacher_profiles
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS assigned_grade_id UUID REFERENCES school_grades(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS photo_url TEXT;

UPDATE teacher_profiles
  SET full_name = name
  WHERE full_name IS NULL;

-- 3. TEACHER_GRADE_ASSIGNMENTS (Lead & Specialty Teachers <-> Grades)
CREATE TABLE IF NOT EXISTS teacher_grade_assignments (
  teacher_profile_id UUID NOT NULL REFERENCES teacher_profiles(id) ON DELETE CASCADE,
  grade_id UUID NOT NULL REFERENCES school_grades(id) ON DELETE CASCADE,
  is_lead BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (teacher_profile_id, grade_id)
);

-- 4. SCHOOL_CALENDAR_EVENTS (Chapter 4, /visit/ & Conflict Checks — FR-9, FR-20B, AD-6, AD-7)
CREATE TABLE IF NOT EXISTS school_calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  event_category TEXT NOT NULL CHECK (
    event_category IN ('academic_term', 'holiday_break', 'festival', 'field_trip', 'community')
  ),
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (
    visibility IN ('public', 'internal_only')
  ),
  translations_jsonb JSONB NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_calendar_dates CHECK (end_date >= start_date),
  CONSTRAINT chk_calendar_locales CHECK (
    translations_jsonb ? 'en' AND translations_jsonb ? 'es'
  )
);

CREATE INDEX IF NOT EXISTS idx_calendar_visibility_dates
  ON school_calendar_events (visibility, start_date ASC);

-- 5. TUITION_SCHEDULES (Chapter 5 Dynamic Mobile-Safe Costs — FR-10, FR-20C, AD-7)
CREATE TABLE IF NOT EXISTS tuition_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grade_id UUID NOT NULL UNIQUE REFERENCES school_grades(id) ON DELETE CASCADE,
  annual_tuition NUMERIC(10, 2) NOT NULL,
  semester_tuition NUMERIC(10, 2) NOT NULL,
  materials_fee NUMERIC(10, 2) NOT NULL,
  trial_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  translations_jsonb JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_tuition_locales CHECK (
    translations_jsonb ? 'en' AND translations_jsonb ? 'es'
  )
);

-- 6. FAMILIES (Normalized Prospect & Enrolled Families — FR-12, FR-13, FR-16, FR-17, AD-4)
CREATE TABLE IF NOT EXISTS families (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  parent_names TEXT NOT NULL,
  email TEXT NOT NULL,
  whatsapp_phone TEXT NOT NULL,
  intentions TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  notes TEXT,
  preferred_locale TEXT NOT NULL DEFAULT 'en' CHECK (preferred_locale IN ('en', 'es')),
  status TEXT NOT NULL DEFAULT 'new' CHECK (
    status IN (
      'new',
      'visit_scheduled',
      'visited',
      'in_trial',
      'enrolled',
      'waitlist',
      'discarded_by_family',
      'discarded_by_school'
    )
  ),
  archive_reason TEXT,
  admissions_alerts_halted BOOLEAN NOT NULL DEFAULT FALSE,
  tentative_visit_date DATE,
  trial_start_date DATE,
  trial_end_date DATE,
  amanda_interview_completed_at TIMESTAMPTZ,
  visit_approved_at TIMESTAMPTZ,
  invoice_sent_at TIMESTAMPTZ,
  payment_confirmed_at TIMESTAMPTZ,
  payment_confirmed_by TEXT,
  teachers_notified_at TIMESTAMPTZ,
  kitchen_notified_at TIMESTAMPTZ,
  faculty_agenda_added_at TIMESTAMPTZ,
  day_of_checklist_jsonb JSONB NOT NULL DEFAULT '{}'::jsonb,
  next_alert_at TIMESTAMPTZ,
  lot_lead_sent_at TIMESTAMPTZ,
  unsubscribed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_families_status_next_alert
  ON families (status, next_alert_at)
  WHERE admissions_alerts_halted = FALSE;

-- 7. FAMILY_CHILDREN (1..N Children per Family with B-Tree Birth-Date Index — NFR-3, AD-4)
CREATE TABLE IF NOT EXISTS family_children (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  child_name TEXT NOT NULL,
  birth_date DATE NOT NULL,
  calculated_age_years NUMERIC(4, 1),
  estimated_grade_id UUID REFERENCES school_grades(id) ON DELETE SET NULL,
  assigned_grade_id UUID REFERENCES school_grades(id) ON DELETE SET NULL,
  is_future_grade_waitlist BOOLEAN NOT NULL DEFAULT FALSE,
  allergies_dietary TEXT,
  student_background_notes TEXT,
  application_completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_family_children_birth_waitlist
  ON family_children (birth_date, is_future_grade_waitlist);

-- 8. TEACHER_OBSERVATIONS (Native Tokenized Trial Observation Form — AD-6)
CREATE TABLE IF NOT EXISTS teacher_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  child_id UUID REFERENCES family_children(id) ON DELETE SET NULL,
  teacher_name TEXT NOT NULL,
  observation_jsonb JSONB NOT NULL DEFAULT '{}'::jsonb,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. HUB_USERS (Role-Isolated Admin, Parent & Teacher Accounts — FR-21, AD-5)
CREATE TABLE IF NOT EXISTS hub_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'parent', 'teacher')),
  teacher_profile_id UUID REFERENCES teacher_profiles(id) ON DELETE SET NULL,
  family_id UUID REFERENCES families(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  session_version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. ACTION_TOKENS (Single-Use HMAC-Signed 1-Click Alerts & Feedback — FR-17, AD-6, NFR-7)
CREATE TABLE IF NOT EXISTS action_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT NOT NULL UNIQUE,
  family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  action_category TEXT NOT NULL,
  action_value TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. VISIT_FEEDBACKS (Post-Visit / Post-Trial Family Reflections — FR-17, AD-6)
CREATE TABLE IF NOT EXISTS visit_feedbacks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  experience_reflection TEXT,
  children_impression TEXT,
  interested_in_trial BOOLEAN NOT NULL DEFAULT FALSE,
  interested_in_lots BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. ASPIRATIONAL_LETTERS (Welcome Letter + 12 Monthly Rhythm Letters — FR-14, FR-20, AD-7)
CREATE TABLE IF NOT EXISTS aspirational_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_number INTEGER NOT NULL UNIQUE,
  calendar_month INTEGER CHECK (calendar_month IS NULL OR calendar_month BETWEEN 1 AND 12),
  festival_milestone TEXT,
  translations_jsonb JSONB NOT NULL,
  send_cadence_days INTEGER NOT NULL DEFAULT 30,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_aspirational_letters_locales CHECK (
    translations_jsonb ? 'en' AND translations_jsonb ? 'es'
  )
);

-- 13. LETTER_DELIVERIES (Scheduled & Sent Audit for Welcome/Monthly/Broadcast Letters)
CREATE TABLE IF NOT EXISTS letter_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  letter_id UUID REFERENCES aspirational_letters(id) ON DELETE SET NULL,
  locale TEXT NOT NULL CHECK (locale IN ('en', 'es')),
  delivery_status TEXT NOT NULL DEFAULT 'scheduled' CHECK (
    delivery_status IN ('scheduled', 'sent', 'failed', 'cancelled')
  ),
  scheduled_for TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. ADMISSIONS_EVENTS (Immutable Lifecycle Audit Trail — AR-5, AD-8)
CREATE TABLE IF NOT EXISTS admissions_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'system',
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admissions_events_family
  ON admissions_events (family_id, occurred_at ASC);

COMMIT;
