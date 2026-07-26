-- Run this in Supabase Dashboard → SQL Editor (one shot fix for student submissions)
-- Safe to re-run (uses IF NOT EXISTS / OR REPLACE / ON CONFLICT)

-- 1. Backfill profiles for auth users missing a row
INSERT INTO public.profiles (id, display_name, email, role)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data ->> 'display_name', split_part(u.email, '@', 1)),
  u.email,
  'student'::public.user_role
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
  AND u.email IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- 2. Allow users to create their own profile once
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own
  ON public.profiles FOR INSERT
  WITH CHECK (id = auth.uid());

-- 3. Student submitter helper + insert policy
CREATE OR REPLACE FUNCTION public.is_student_submitter()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('student'::public.user_role, 'co_author'::public.user_role)
  );
$$;

DROP POLICY IF EXISTS research_submissions_insert_student ON public.research_submissions;
CREATE POLICY research_submissions_insert_student
  ON public.research_submissions FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND student_id = auth.uid()
    AND status IN ('draft'::public.submission_status, 'co_author_pending'::public.submission_status)
    AND public.is_student_submitter()
  );

-- 4. Trusted draft creation (bypasses insert RLS edge cases)
CREATE OR REPLACE FUNCTION public.create_research_draft(
  p_title TEXT,
  p_abstract TEXT DEFAULT NULL,
  p_field_of_study TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
  v_org UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF NOT public.is_student_submitter() THEN
    RAISE EXCEPTION 'Student account required';
  END IF;

  IF p_title IS NULL OR btrim(p_title) = '' THEN
    RAISE EXCEPTION 'Title is required';
  END IF;

  SELECT om.organization_id INTO v_org
  FROM public.organization_memberships om
  WHERE om.user_id = auth.uid()
    AND om.is_primary = true
  LIMIT 1;

  INSERT INTO public.research_submissions (
    title, abstract, field_of_study, student_id, organization_id, status, visibility
  )
  VALUES (
    btrim(p_title),
    NULLIF(btrim(p_abstract), ''),
    NULLIF(btrim(p_field_of_study), ''),
    auth.uid(),
    v_org,
    'draft',
    'confidential_review'
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_research_draft(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_research_draft(TEXT, TEXT, TEXT) TO authenticated;

-- 5. Phase 05 queue / notification policies (if missing)
DROP POLICY IF EXISTS review_queues_insert_student_verification ON public.review_queues;
CREATE POLICY review_queues_insert_student_verification
  ON public.review_queues FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'student'
    AND queue_type = 'school_verification'
    AND EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = submission_id
        AND rs.student_id = auth.uid()
        AND rs.status = 'school_review'
    )
  );

DROP POLICY IF EXISTS notifications_insert_from_student ON public.notifications;
CREATE POLICY notifications_insert_from_student
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'student'
    AND EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS co_authors_delete_owner ON public.co_authors;
CREATE POLICY co_authors_delete_owner
  ON public.co_authors FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = submission_id AND rs.student_id = auth.uid()
    )
  );

-- Co-author invite + notify (migration 007)
CREATE OR REPLACE FUNCTION public.is_co_author_of(p_submission_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.co_authors ca WHERE ca.submission_id = p_submission_id
      AND (ca.user_id = auth.uid() OR (auth.uid() IS NOT NULL AND lower(ca.email) = lower((SELECT p.email FROM public.profiles p WHERE p.id = auth.uid()))))
  );
$$;

CREATE OR REPLACE FUNCTION public.co_authors_set_user_from_email()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.email IS NOT NULL THEN NEW.email := lower(btrim(NEW.email)); END IF;
  IF NEW.user_id IS NULL AND NEW.email IS NOT NULL THEN
    SELECT p.id INTO NEW.user_id FROM public.profiles p WHERE lower(p.email) = NEW.email LIMIT 1;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS co_authors_before_insert ON public.co_authors;
CREATE TRIGGER co_authors_before_insert BEFORE INSERT ON public.co_authors
  FOR EACH ROW EXECUTE FUNCTION public.co_authors_set_user_from_email();

CREATE OR REPLACE FUNCTION public.notify_co_author_invite()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_title TEXT;
BEGIN
  IF NEW.user_id IS NULL OR NEW.status <> 'pending' THEN RETURN NEW; END IF;
  SELECT rs.title INTO v_title FROM public.research_submissions rs WHERE rs.id = NEW.submission_id;
  INSERT INTO public.notifications (user_id, type, title, body, link_path, metadata) VALUES (
    NEW.user_id, 'co_author', 'Co-author confirmation requested',
    format('You were invited to co-author "%s". Open Notifications to confirm.', COALESCE(v_title, 'a research submission')),
    '/mobile/', jsonb_build_object('submission_id', NEW.submission_id, 'co_author_id', NEW.id));
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS co_authors_after_insert_notify ON public.co_authors;
CREATE TRIGGER co_authors_after_insert_notify AFTER INSERT ON public.co_authors
  FOR EACH ROW EXECUTE FUNCTION public.notify_co_author_invite();

DROP POLICY IF EXISTS co_authors_select_invitee ON public.co_authors;
CREATE POLICY co_authors_select_invitee ON public.co_authors FOR SELECT USING (
  user_id = auth.uid() OR (auth.uid() IS NOT NULL AND lower(email) = lower((SELECT p.email FROM public.profiles p WHERE p.id = auth.uid())))
);

UPDATE public.co_authors ca SET user_id = p.id FROM public.profiles p
WHERE ca.user_id IS NULL AND lower(ca.email) = lower(p.email);

INSERT INTO public.notifications (user_id, type, title, body, link_path, metadata)
SELECT ca.user_id, 'co_author', 'Co-author confirmation requested',
  format('You were invited to co-author "%s". Open Notifications to confirm.', COALESCE(rs.title, 'a research submission')),
  '/mobile/', jsonb_build_object('submission_id', ca.submission_id, 'co_author_id', ca.id)
FROM public.co_authors ca JOIN public.research_submissions rs ON rs.id = ca.submission_id
WHERE ca.status = 'pending' AND ca.user_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.notifications n WHERE n.user_id = ca.user_id AND n.type = 'co_author' AND n.metadata ->> 'co_author_id' = ca.id::text);
