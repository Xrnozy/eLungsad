-- Phase 05 — student submission writes (queues on verify, co-author invites)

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

CREATE POLICY notifications_insert_from_student
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'student'
    AND EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.student_id = auth.uid()
    )
  );

CREATE POLICY co_authors_delete_owner
  ON public.co_authors FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.research_submissions rs
      WHERE rs.id = submission_id AND rs.student_id = auth.uid()
    )
  );
