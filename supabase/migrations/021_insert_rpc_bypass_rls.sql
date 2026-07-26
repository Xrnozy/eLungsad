-- ponytail: SECURITY DEFINER RPCs for pilot + commercialization inserts (same pattern as create_research_draft).
-- INSERT ... RETURNING was failing RLS on pilot_projects / commercialization_cases despite matching policies.

CREATE OR REPLACE FUNCTION public.create_pilot_proposal(
  p_need_id UUID,
  p_submission_id UUID,
  p_pilot_location TEXT,
  p_duration_weeks INTEGER,
  p_success_criteria TEXT,
  p_milestones JSONB DEFAULT '[]'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org_id UUID;
  v_pilot_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF public.get_user_role() <> 'government'::public.user_role THEN
    RAISE EXCEPTION 'Government account required';
  END IF;

  SELECT gn.organization_id INTO v_org_id
  FROM public.government_needs gn
  WHERE gn.id = p_need_id;

  IF v_org_id IS NULL THEN
    RAISE EXCEPTION 'Government need not found';
  END IF;

  IF NOT public.is_org_member(v_org_id) THEN
    RAISE EXCEPTION 'Your account is not linked to the agency that owns this need';
  END IF;

  IF NOT public.government_need_ready_for_pilot(p_need_id, p_submission_id, v_org_id) THEN
    RAISE EXCEPTION 'Pilot proposals require a matched need with government interest expressed';
  END IF;

  INSERT INTO public.pilot_projects (
    government_need_id,
    submission_id,
    organization_id,
    created_by,
    status,
    pilot_location,
    duration_weeks,
    success_criteria,
    milestones,
    metadata
  )
  VALUES (
    p_need_id,
    p_submission_id,
    v_org_id,
    auth.uid(),
    'proposed',
    btrim(p_pilot_location),
    p_duration_weeks,
    btrim(p_success_criteria),
    COALESCE(p_milestones, '[]'::jsonb),
    jsonb_build_object('proposed_at', now())
  )
  RETURNING id INTO v_pilot_id;

  RETURN v_pilot_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_commercialization_case(
  p_submission_id UUID,
  p_status public.commercialization_status,
  p_nda_purpose TEXT DEFAULT NULL,
  p_interest_type public.commercial_interest_type DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org_id UUID;
  v_case_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF public.get_user_role() <> 'private_company'::public.user_role THEN
    RAISE EXCEPTION 'Company account required';
  END IF;

  SELECT om.organization_id INTO v_org_id
  FROM public.organization_memberships om
  WHERE om.user_id = auth.uid()
    AND om.membership_role = 'private_company'::public.user_role
  LIMIT 1;

  IF v_org_id IS NULL THEN
    RAISE EXCEPTION 'No company organization membership found';
  END IF;

  IF NOT public.submission_discoverable_for_company(p_submission_id) THEN
    RAISE EXCEPTION 'Research is not discoverable for commercialization';
  END IF;

  INSERT INTO public.commercialization_cases (
    submission_id,
    company_org_id,
    created_by,
    status,
    nda_purpose,
    interest_type
  )
  VALUES (
    p_submission_id,
    v_org_id,
    auth.uid(),
    p_status,
    NULLIF(btrim(p_nda_purpose), ''),
    p_interest_type
  )
  RETURNING id INTO v_case_id;

  RETURN v_case_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_pilot_proposal(UUID, UUID, TEXT, INTEGER, TEXT, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_commercialization_case(UUID, public.commercialization_status, TEXT, public.commercial_interest_type) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_pilot_proposal(UUID, UUID, TEXT, INTEGER, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_commercialization_case(UUID, public.commercialization_status, TEXT, public.commercial_interest_type) TO authenticated;
