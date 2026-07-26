-- eLunsad Phase 03 — Storage buckets and RLS
-- Buckets: research-papers, evidence, prototypes, pilot-files, agreements

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('research-papers', 'research-papers', false, 52428800, ARRAY['application/pdf']::text[]),
  ('evidence', 'evidence', false, 26214400, NULL),
  ('prototypes', 'prototypes', false, 26214400, NULL),
  ('pilot-files', 'pilot-files', false, 52428800, NULL),
  ('agreements', 'agreements', false, 52428800, ARRAY['application/pdf']::text[])
ON CONFLICT (id) DO NOTHING;

-- Path convention: {submission_id}/{version_or_context}/{filename}
-- First folder segment is submission UUID for ownership checks.

CREATE OR REPLACE FUNCTION public.storage_submission_id(object_name TEXT)
RETURNS UUID
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT NULLIF(split_part(object_name, '/', 1), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION public.can_access_storage_object(
  p_bucket TEXT,
  p_object_name TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_submission_id UUID;
  v_role public.user_role;
  v_visibility public.visibility_level;
  v_status public.submission_status;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  v_submission_id := public.storage_submission_id(p_object_name);
  IF v_submission_id IS NULL THEN
    RETURN false;
  END IF;

  IF public.can_view_submission(v_submission_id) THEN
    -- Agreements: private company + DOST + owners only
    IF p_bucket = 'agreements' THEN
      v_role := public.get_user_role();
      RETURN v_role IN (
        'student', 'co_author', 'adviser', 'research_office',
        'dost_evaluator', 'dost_admin', 'private_company'
      );
    END IF;

    -- Confidential files: block private_company unless protected_access or better
    IF p_bucket IN ('research-papers', 'evidence') THEN
      SELECT visibility, status INTO v_visibility, v_status
      FROM public.research_submissions WHERE id = v_submission_id;

      IF public.get_user_role() = 'private_company'
         AND v_visibility = 'confidential_review' THEN
        RETURN false;
      END IF;
    END IF;

    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- SELECT (download)
CREATE POLICY storage_objects_select
  ON storage.objects FOR SELECT
  USING (
    bucket_id IN ('research-papers', 'evidence', 'prototypes', 'pilot-files', 'agreements')
    AND public.can_access_storage_object(bucket_id, name)
  );

-- INSERT (upload) — students upload to own submissions; school/DOST for pilot/agreements
CREATE POLICY storage_objects_insert
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('research-papers', 'evidence', 'prototypes', 'pilot-files', 'agreements')
    AND (
      (
        bucket_id IN ('research-papers', 'evidence', 'prototypes')
        AND EXISTS (
          SELECT 1 FROM public.research_submissions rs
          WHERE rs.id = public.storage_submission_id(name)
            AND rs.student_id = auth.uid()
        )
      )
      OR (
        bucket_id = 'pilot-files'
        AND public.get_user_role() IN ('government', 'dost_evaluator', 'dost_admin', 'student')
        AND public.can_view_submission(public.storage_submission_id(name))
      )
      OR (
        bucket_id = 'agreements'
        AND public.get_user_role() IN ('dost_evaluator', 'dost_admin', 'private_company', 'student', 'research_office')
        AND public.can_view_submission(public.storage_submission_id(name))
      )
    )
  );

-- UPDATE
CREATE POLICY storage_objects_update
  ON storage.objects FOR UPDATE
  USING (public.can_access_storage_object(bucket_id, name));

-- DELETE — owner student only for research files; restricted elsewhere
CREATE POLICY storage_objects_delete
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('research-papers', 'evidence', 'prototypes')
    AND EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = public.storage_submission_id(name)
        AND rs.student_id = auth.uid()
        AND rs.status IN ('draft', 'returned_for_correction', 'revision_requested')
    )
  );
