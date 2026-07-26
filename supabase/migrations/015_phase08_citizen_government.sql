-- Phase 08 — citizen report and government need notifications

CREATE POLICY notifications_insert_from_government_citizen
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'government'
    AND EXISTS (
      SELECT 1
      FROM public.citizen_reports cr
      WHERE cr.id = (metadata ->> 'citizen_report_id')::uuid
        AND cr.reporter_id = notifications.user_id
    )
  );

CREATE POLICY notifications_insert_from_government_match
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'government'
    AND EXISTS (
      SELECT 1
      FROM public.government_needs gn
      JOIN public.research_submissions rs
        ON rs.id = (gn.metadata ->> 'matched_submission_id')::uuid
      WHERE gn.id = (notifications.metadata ->> 'government_need_id')::uuid
        AND public.is_org_member(gn.organization_id)
        AND rs.student_id = notifications.user_id
        AND gn.status = 'matched'
    )
  );
