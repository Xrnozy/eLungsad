-- Co-authors may read the submitter's display name for invite preview (read-only).

CREATE POLICY profiles_select_submitter_for_coauthor
  ON public.profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.research_submissions rs
      WHERE rs.student_id = profiles.id
        AND public.is_co_author_of(rs.id)
    )
  );
