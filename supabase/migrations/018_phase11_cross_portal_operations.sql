-- Phase 11 — cross-portal operations (activity log read policies for government entities)

CREATE POLICY activity_log_select_government_need
  ON public.activity_log FOR SELECT
  USING (
    entity_type = 'government_need'
    AND public.get_user_role() = 'government'
    AND EXISTS (
      SELECT 1
      FROM public.government_needs gn
      WHERE gn.id = entity_id
        AND public.is_org_member(gn.organization_id)
    )
  );

CREATE POLICY activity_log_select_citizen_report
  ON public.activity_log FOR SELECT
  USING (
    entity_type = 'citizen_report'
    AND (
      EXISTS (
        SELECT 1
        FROM public.citizen_reports cr
        WHERE cr.id = entity_id
          AND cr.reporter_id = auth.uid()
      )
      OR (
        public.get_user_role() = 'government'
        AND EXISTS (
          SELECT 1 FROM public.citizen_reports cr WHERE cr.id = entity_id
        )
      )
    )
  );

-- ponytail: btree title index for ilike search; upgrade to pg_trgm if corpus grows
CREATE INDEX IF NOT EXISTS research_submissions_title_idx
  ON public.research_submissions (lower(title));

CREATE INDEX IF NOT EXISTS government_needs_title_idx
  ON public.government_needs (lower(title));
