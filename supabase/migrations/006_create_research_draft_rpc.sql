-- RPC for student draft creation (bypasses INSERT RLS edge cases)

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
