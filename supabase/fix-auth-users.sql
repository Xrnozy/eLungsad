-- Fix demo auth users after SQL seed — GoTrue rejects NULL token columns.
-- Run in Supabase SQL Editor (or: supabase db query --linked -f supabase/fix-auth-users.sql)
-- See: https://supabase.com/docs/guides/troubleshooting/auth-error-500-database-error-querying-schema

UPDATE auth.users
SET
  confirmation_token = COALESCE(confirmation_token, ''),
  recovery_token = COALESCE(recovery_token, ''),
  email_change_token_new = COALESCE(email_change_token_new, ''),
  email_change_token_current = COALESCE(email_change_token_current, ''),
  email_change = COALESCE(email_change, ''),
  phone_change = COALESCE(phone_change, ''),
  phone_change_token = COALESCE(phone_change_token, ''),
  reauthentication_token = COALESCE(reauthentication_token, '')
WHERE id IN (
  'a0000000-0000-4000-8000-000000000001',
  'a0000000-0000-4000-8000-000000000002',
  'a0000000-0000-4000-8000-000000000003',
  'a0000000-0000-4000-8000-000000000004',
  'a0000000-0000-4000-8000-000000000005',
  'a0000000-0000-4000-8000-000000000006',
  'a0000000-0000-4000-8000-000000000007',
  'a0000000-0000-4000-8000-000000000008',
  'a0000000-0000-4000-8000-000000000009'
);

-- identity_data drives the generated email column — update that, not email directly.
UPDATE auth.identities i
SET
  identity_data = jsonb_build_object(
    'sub', i.user_id::text,
    'email', u.email,
    'email_verified', true
  ),
  provider_id = u.email
FROM auth.users u
WHERE i.user_id = u.id
  AND i.provider = 'email'
  AND i.user_id IN (
    'a0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000005',
    'a0000000-0000-4000-8000-000000000006',
    'a0000000-0000-4000-8000-000000000007',
    'a0000000-0000-4000-8000-000000000008',
    'a0000000-0000-4000-8000-000000000009'
  );
