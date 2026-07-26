-- Government users must read submissions matched to their agency's needs (any visibility).

CREATE OR REPLACE FUNCTION public.can_view_submission(p_submission_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role;
  v_rec public.research_submissions%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT * INTO v_rec FROM public.research_submissions WHERE id = p_submission_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  v_role := public.get_user_role();

  IF v_rec.student_id = auth.uid() OR public.is_co_author_of(p_submission_id) THEN
    RETURN true;
  END IF;

  IF v_rec.adviser_id = auth.uid() THEN
    RETURN true;
  END IF;

  IF v_rec.organization_id IS NOT NULL
     AND public.is_org_member(v_rec.organization_id)
     AND v_role IN ('adviser', 'research_office')
     AND v_rec.status NOT IN ('draft', 'withdrawn') THEN
    RETURN true;
  END IF;

  IF public.is_dost_role() AND EXISTS (
    SELECT 1
    FROM public.review_queues rq
    WHERE rq.submission_id = p_submission_id
      AND rq.queue_type IN ('dost_screening', 'dost_evaluation', 'dost_matching', 'commercialization')
  ) THEN
    RETURN true;
  END IF;

  IF public.is_dost_role() AND public.submission_in_dost_pipeline(v_rec.status) THEN
    RETURN true;
  END IF;

  -- ponytail: matched to this agency's need — visibility may still be confidential_review
  IF v_role = 'government'
     AND EXISTS (
       SELECT 1
       FROM public.government_needs gn
       WHERE (gn.metadata ->> 'matched_submission_id')::uuid = p_submission_id
         AND gn.status IN ('matched', 'in_pilot', 'fulfilled')
         AND public.is_org_member(gn.organization_id)
     ) THEN
    RETURN true;
  END IF;

  IF v_role = 'government'
     AND v_rec.status IN ('shortlisted', 'matched', 'pilot', 'adopted', 'eligible')
     AND v_rec.visibility IN ('public_summary', 'full_public', 'protected_access') THEN
    RETURN true;
  END IF;

  IF v_role = 'private_company'
     AND v_rec.status IN ('eligible', 'shortlisted', 'matched', 'pilot', 'adopted')
     AND v_rec.visibility IN ('public_summary', 'full_public', 'protected_access') THEN
    RETURN true;
  END IF;

  IF v_rec.visibility = 'full_public'
     AND v_rec.status NOT IN ('draft', 'withdrawn') THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$$;
