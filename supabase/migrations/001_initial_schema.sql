-- eLunsad Phase 03 — initial schema
-- Ordered migration: enums, tables, indexes, triggers

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
CREATE TYPE public.user_role AS ENUM (
  'student',
  'co_author',
  'adviser',
  'research_office',
  'dost_evaluator',
  'dost_admin',
  'government',
  'private_company',
  'citizen'
);

CREATE TYPE public.org_type AS ENUM (
  'school',
  'dost',
  'government',
  'private_company'
);

CREATE TYPE public.submission_status AS ENUM (
  'draft',
  'co_author_pending',
  'school_review',
  'returned_for_correction',
  'compliance_review',
  'endorsed',
  'independent_track',
  'dost_screening',
  'dost_review',
  'revision_requested',
  'eligible',
  'shortlisted',
  'matched',
  'pilot',
  'adopted',
  'withdrawn'
);

CREATE TYPE public.visibility_level AS ENUM (
  'public_summary',
  'protected_access',
  'confidential_review',
  'full_public'
);

CREATE TYPE public.co_author_status AS ENUM (
  'pending',
  'confirmed',
  'disputed',
  'declined'
);

CREATE TYPE public.queue_type AS ENUM (
  'school_verification',
  'school_compliance',
  'school_escalation',
  'dost_screening',
  'dost_evaluation',
  'dost_matching',
  'government_matching',
  'commercialization'
);

CREATE TYPE public.queue_status AS ENUM (
  'pending',
  'in_progress',
  'completed',
  'cancelled'
);

CREATE TYPE public.notification_type AS ENUM (
  'general',
  'action_required',
  'deadline',
  'co_author',
  'review_comment',
  'match',
  'pilot'
);

CREATE TYPE public.citizen_report_status AS ENUM (
  'submitted',
  'under_review',
  'validated',
  'converted_to_need',
  'rejected',
  'closed'
);

CREATE TYPE public.government_need_status AS ENUM (
  'draft',
  'open',
  'matched',
  'in_pilot',
  'fulfilled',
  'closed'
);

-- ---------------------------------------------------------------------------
-- Utility: updated_at trigger
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (links to auth.users — populated in seed / Phase 04 auth)
-- ---------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role public.user_role NOT NULL DEFAULT 'student',
  avatar_url TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX profiles_role_idx ON public.profiles (role);
CREATE INDEX profiles_email_idx ON public.profiles (email);

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Organizations
-- ---------------------------------------------------------------------------
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  org_type public.org_type NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  location TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX organizations_org_type_idx ON public.organizations (org_type);

CREATE TRIGGER organizations_set_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Organization memberships
-- ---------------------------------------------------------------------------
CREATE TABLE public.organization_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  membership_role public.user_role NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

CREATE INDEX organization_memberships_user_idx ON public.organization_memberships (user_id);
CREATE INDEX organization_memberships_org_idx ON public.organization_memberships (organization_id);

-- ---------------------------------------------------------------------------
-- Research submissions
-- ---------------------------------------------------------------------------
CREATE TABLE public.research_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  abstract TEXT,
  field_of_study TEXT,
  student_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE RESTRICT,
  organization_id UUID REFERENCES public.organizations (id) ON DELETE SET NULL,
  adviser_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  status public.submission_status NOT NULL DEFAULT 'draft',
  visibility public.visibility_level NOT NULL DEFAULT 'confidential_review',
  track TEXT NOT NULL DEFAULT 'institutional'
    CHECK (track IN ('institutional', 'independent')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  submitted_at TIMESTAMPTZ,
  endorsed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX research_submissions_student_idx ON public.research_submissions (student_id);
CREATE INDEX research_submissions_org_idx ON public.research_submissions (organization_id);
CREATE INDEX research_submissions_status_idx ON public.research_submissions (status);
CREATE INDEX research_submissions_visibility_idx ON public.research_submissions (visibility);

CREATE TRIGGER research_submissions_set_updated_at
  BEFORE UPDATE ON public.research_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Research versions (immutable version history)
-- ---------------------------------------------------------------------------
CREATE TABLE public.research_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.research_submissions (id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL CHECK (version_number > 0),
  document_hash TEXT,
  paper_file_path TEXT,
  evidence_file_paths JSONB NOT NULL DEFAULT '[]'::jsonb,
  prototype_url TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (submission_id, version_number)
);

CREATE INDEX research_versions_submission_idx ON public.research_versions (submission_id);

-- ---------------------------------------------------------------------------
-- Co-authors
-- ---------------------------------------------------------------------------
CREATE TABLE public.co_authors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.research_submissions (id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  email TEXT,
  display_name TEXT NOT NULL,
  status public.co_author_status NOT NULL DEFAULT 'pending',
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at TIMESTAMPTZ,
  UNIQUE (submission_id, email)
);

CREATE INDEX co_authors_submission_idx ON public.co_authors (submission_id);
CREATE INDEX co_authors_user_idx ON public.co_authors (user_id);

-- ---------------------------------------------------------------------------
-- Review queues (school / DOST / government / commercialization)
-- ---------------------------------------------------------------------------
CREATE TABLE public.review_queues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.research_submissions (id) ON DELETE CASCADE,
  queue_type public.queue_type NOT NULL,
  assigned_to UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  organization_id UUID REFERENCES public.organizations (id) ON DELETE SET NULL,
  priority INTEGER NOT NULL DEFAULT 0,
  due_at TIMESTAMPTZ,
  status public.queue_status NOT NULL DEFAULT 'pending',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX review_queues_type_status_idx ON public.review_queues (queue_type, status);
CREATE INDEX review_queues_org_idx ON public.review_queues (organization_id);
CREATE INDEX review_queues_assigned_idx ON public.review_queues (assigned_to);
CREATE INDEX review_queues_submission_idx ON public.review_queues (submission_id);

CREATE TRIGGER review_queues_set_updated_at
  BEFORE UPDATE ON public.review_queues
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Government needs (foundation)
-- ---------------------------------------------------------------------------
CREATE TABLE public.government_needs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  urgency TEXT,
  status public.government_need_status NOT NULL DEFAULT 'draft',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX government_needs_org_idx ON public.government_needs (organization_id);
CREATE INDEX government_needs_status_idx ON public.government_needs (status);

CREATE TRIGGER government_needs_set_updated_at
  BEFORE UPDATE ON public.government_needs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Citizen reports (foundation)
-- ---------------------------------------------------------------------------
CREATE TABLE public.citizen_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  reporter_email TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT,
  status public.citizen_report_status NOT NULL DEFAULT 'submitted',
  validated_by UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  converted_need_id UUID REFERENCES public.government_needs (id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX citizen_reports_status_idx ON public.citizen_reports (status);
CREATE INDEX citizen_reports_reporter_idx ON public.citizen_reports (reporter_id);

CREATE TRIGGER citizen_reports_set_updated_at
  BEFORE UPDATE ON public.citizen_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  type public.notification_type NOT NULL DEFAULT 'general',
  title TEXT NOT NULL,
  body TEXT,
  link_path TEXT,
  read_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX notifications_user_idx ON public.notifications (user_id);
CREATE INDEX notifications_unread_idx ON public.notifications (user_id) WHERE read_at IS NULL;

-- ---------------------------------------------------------------------------
-- Activity log (audit trail foundation)
-- ---------------------------------------------------------------------------
CREATE TABLE public.activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  action TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX activity_log_entity_idx ON public.activity_log (entity_type, entity_id);
CREATE INDEX activity_log_actor_idx ON public.activity_log (actor_id);
CREATE INDEX activity_log_created_idx ON public.activity_log (created_at DESC);
