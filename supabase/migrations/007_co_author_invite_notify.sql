-- Co-author invites: link user by email, notify invitee, match by email in RLS

-- Match co-authors by profile email as well as user_id
CREATE OR REPLACE FUNCTION public.is_co_author_of(p_submission_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.co_authors ca
    WHERE ca.submission_id = p_submission_id
      AND (
        ca.user_id = auth.uid()
        OR (
          auth.uid() IS NOT NULL
          AND lower(ca.email) = lower((
            SELECT p.email FROM public.profiles p WHERE p.id = auth.uid()
          ))
        )
      )
  );
$$;

-- Link user_id from profiles.email before insert
CREATE OR REPLACE FUNCTION public.co_authors_set_user_from_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS NOT NULL THEN
    NEW.email := lower(btrim(NEW.email));
  END IF;
  IF NEW.user_id IS NULL AND NEW.email IS NOT NULL THEN
    SELECT p.id INTO NEW.user_id
    FROM public.profiles p
    WHERE lower(p.email) = NEW.email
    LIMIT 1;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS co_authors_before_insert ON public.co_authors;
CREATE TRIGGER co_authors_before_insert
  BEFORE INSERT ON public.co_authors
  FOR EACH ROW
  EXECUTE FUNCTION public.co_authors_set_user_from_email();

-- Notify registered invitee (server-side — no client RLS issues)
CREATE OR REPLACE FUNCTION public.notify_co_author_invite()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_title TEXT;
BEGIN
  IF NEW.user_id IS NULL OR NEW.status <> 'pending' THEN
    RETURN NEW;
  END IF;

  SELECT rs.title INTO v_title
  FROM public.research_submissions rs
  WHERE rs.id = NEW.submission_id;

  INSERT INTO public.notifications (user_id, type, title, body, link_path, metadata)
  VALUES (
    NEW.user_id,
    'co_author',
    'Co-author confirmation requested',
    format('You were invited to co-author "%s". Open Notifications to confirm.', COALESCE(v_title, 'a research submission')),
    '/mobile/',
    jsonb_build_object('submission_id', NEW.submission_id, 'co_author_id', NEW.id)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS co_authors_after_insert_notify ON public.co_authors;
CREATE TRIGGER co_authors_after_insert_notify
  AFTER INSERT ON public.co_authors
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_co_author_invite();

-- Invitee can read their own invite rows by user_id or email
DROP POLICY IF EXISTS co_authors_select_invitee ON public.co_authors;
CREATE POLICY co_authors_select_invitee
  ON public.co_authors FOR SELECT
  USING (
    user_id = auth.uid()
    OR (
      auth.uid() IS NOT NULL
      AND lower(email) = lower((SELECT p.email FROM public.profiles p WHERE p.id = auth.uid()))
    )
  );

-- Backfill existing invites
UPDATE public.co_authors ca
SET user_id = p.id
FROM public.profiles p
WHERE ca.user_id IS NULL
  AND lower(ca.email) = lower(p.email);

-- Backfill notifications for pending invites (skip if already notified)
INSERT INTO public.notifications (user_id, type, title, body, link_path, metadata)
SELECT
  ca.user_id,
  'co_author',
  'Co-author confirmation requested',
  format('You were invited to co-author "%s". Open Notifications to confirm.', COALESCE(rs.title, 'a research submission')),
  '/mobile/',
  jsonb_build_object('submission_id', ca.submission_id, 'co_author_id', ca.id)
FROM public.co_authors ca
JOIN public.research_submissions rs ON rs.id = ca.submission_id
WHERE ca.status = 'pending'
  AND ca.user_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.notifications n
    WHERE n.user_id = ca.user_id
      AND n.type = 'co_author'
      AND n.metadata ->> 'co_author_id' = ca.id::text
  );
