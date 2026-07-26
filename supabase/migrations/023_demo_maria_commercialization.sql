-- Assign demo commercialization + matched-research records to Maria Santos
-- so the student Opportunities tab shows government matches and rights verification.
-- ponytail: idempotent; safe to re-run on projects that already applied seed.sql tail UPDATE.

UPDATE public.research_submissions
SET student_id = 'a0000000-0000-4000-8000-000000000001'
WHERE id = 'c0000000-0000-4000-8000-000000000002';

UPDATE public.research_submissions
SET
  student_id = 'a0000000-0000-4000-8000-000000000001',
  visibility = 'protected_access'
WHERE id = 'c0000000-0000-4000-8000-00000000000d';
