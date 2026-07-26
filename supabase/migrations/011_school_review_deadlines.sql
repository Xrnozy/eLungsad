-- Phase 06 extension — school review deadline notifications to org reviewers

CREATE POLICY notifications_insert_school_org_member
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.is_school_role()
    AND EXISTS (
      SELECT 1
      FROM public.research_submissions rs
      JOIN public.organization_memberships om
        ON om.organization_id = rs.organization_id
       AND om.user_id = notifications.user_id
      WHERE rs.id = (metadata ->> 'submission_id')::uuid
        AND rs.organization_id IS NOT NULL
        AND public.is_org_member(rs.organization_id)
    )
  );
