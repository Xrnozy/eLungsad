-- Phase 05 fix — profiles for auth users + student submission RLS

-- Backfill profiles for auth users missing a row (common when users are created in Dashboard)
INSERT INTO public.profiles (id, display_name, email, role)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data ->> 'display_name', split_part(u.email, '@', 1)),
  u.email,
  'student'::public.user_role
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
  AND u.email IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- Auto-create profile on new signups
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    'student'::public.user_role
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Allow users to create their own profile once (fallback if trigger missed)
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own
  ON public.profiles FOR INSERT
  WITH CHECK (id = auth.uid());

-- Student submitter check (student or co_author)
CREATE OR REPLACE FUNCTION public.is_student_submitter()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('student'::public.user_role, 'co_author'::public.user_role)
  );
$$;

DROP POLICY IF EXISTS research_submissions_insert_student ON public.research_submissions;
CREATE POLICY research_submissions_insert_student
  ON public.research_submissions FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND student_id = auth.uid()
    AND status IN ('draft'::public.submission_status, 'co_author_pending'::public.submission_status)
    AND public.is_student_submitter()
  );
