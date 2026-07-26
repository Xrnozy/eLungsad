-- eLunsad Phase 03 — seed data
-- Fixed UUIDs for Phase 04 demo auth accounts (documented below).
-- Run after migrations: supabase db reset (local) or supabase db seed (remote linked project).

-- ---------------------------------------------------------------------------
-- Demo account UUIDs (Phase 04 will use these emails/passwords)
-- ---------------------------------------------------------------------------
-- maria.santos@student.umak.edu.ph       a0000000-0000-4000-8000-000000000001  student
-- juan.delacruz@umak.edu.ph      a0000000-0000-4000-8000-000000000002  student / co_author
-- ana.reyes@umak.edu.ph          a0000000-0000-4000-8000-000000000003  adviser
-- research.office@umak.edu.ph    a0000000-0000-4000-8000-000000000004  research_office
-- evaluator@dost.gov.ph          a0000000-0000-4000-8000-000000000005  dost_evaluator
-- admin@dost.gov.ph              a0000000-0000-4000-8000-000000000006  dost_admin
-- planner@lgu-makati.gov.ph      a0000000-0000-4000-8000-000000000007  government
-- partner@agritech-demo.ph       a0000000-0000-4000-8000-000000000008  private_company
-- citizen@example.ph             a0000000-0000-4000-8000-000000000009  citizen
-- carlos.rivera@student.umak.edu.ph a0000000-0000-4000-8000-000000000010  student

-- Organization UUIDs
-- University of Makati           b0000000-0000-4000-8000-000000000001
-- DOST                           b0000000-0000-4000-8000-000000000002
-- LGU Makati (sample)            b0000000-0000-4000-8000-000000000003
-- AgriTech Demo Corp             b0000000-0000-4000-8000-000000000004

-- Submission UUIDs
-- Smart Irrigation               c0000000-0000-4000-8000-000000000001
-- Water Quality Sensor Network     c0000000-0000-4000-8000-000000000002
-- Deadline scenario A–G            c0000000-0000-4000-8000-000000000003 … 000009
-- Status mix (returned/compliance/co_author) c0000000-…00000a … 00000c
-- Carlos Rivera (extra student)  a0000000-0000-4000-8000-000000000010

-- ---------------------------------------------------------------------------
-- Auth users (local dev / db reset only)
-- Password placeholder: Demo@eLunsad2026 (set in Phase 04)
-- ---------------------------------------------------------------------------
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data
)
VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000001',
    'authenticated',
    'authenticated',
    'maria.santos@student.umak.edu.ph',
    crypt('Demo@eLunsad2026', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Maria Santos"}'
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000002',
    'authenticated',
    'authenticated',
    'juan.delacruz@umak.edu.ph',
    crypt('Demo@eLunsad2026', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Juan Dela Cruz"}'
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000003',
    'authenticated',
    'authenticated',
    'ana.reyes@umak.edu.ph',
    crypt('Demo@eLunsad2026', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Dr. Ana Reyes"}'
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000004',
    'authenticated',
    'authenticated',
    'research.office@umak.edu.ph',
    crypt('Demo@eLunsad2026', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"UMAK Research Office"}'
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000005',
    'authenticated',
    'authenticated',
    'evaluator@dost.gov.ph',
    crypt('Demo@eLunsad2026', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Dr. Mendoza"}'
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000006',
    'authenticated',
    'authenticated',
    'admin@dost.gov.ph',
    crypt('Demo@eLunsad2026', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"DOST Administrator"}'
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000007',
    'authenticated',
    'authenticated',
    'planner@lgu-makati.gov.ph',
    crypt('Demo@eLunsad2026', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"LGU Makati Planner"}'
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000008',
    'authenticated',
    'authenticated',
    'partner@agritech-demo.ph',
    crypt('Demo@eLunsad2026', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"AgriTech Demo Corp"}'
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000009',
    'authenticated',
    'authenticated',
    'citizen@example.ph',
    crypt('Demo@eLunsad2026', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Community Reporter"}'
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000010',
    'authenticated',
    'authenticated',
    'carlos.rivera@student.umak.edu.ph',
    crypt('Demo@eLunsad2026', gen_salt('bf')),
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}',
    '{"display_name":"Carlos Rivera"}'
  )
ON CONFLICT (id) DO NOTHING;

-- GoTrue expects empty strings, not NULL, on token columns (SQL-seeded users).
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
  'a0000000-0000-4000-8000-000000000009',
  'a0000000-0000-4000-8000-000000000010'
);

-- Auth identities for email login
INSERT INTO auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
SELECT
  gen_random_uuid(),
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email',
  u.email,
  now(),
  now(),
  now()
FROM auth.users u
WHERE u.id IN (
  'a0000000-0000-4000-8000-000000000001',
  'a0000000-0000-4000-8000-000000000002',
  'a0000000-0000-4000-8000-000000000003',
  'a0000000-0000-4000-8000-000000000004',
  'a0000000-0000-4000-8000-000000000005',
  'a0000000-0000-4000-8000-000000000006',
  'a0000000-0000-4000-8000-000000000007',
  'a0000000-0000-4000-8000-000000000008',
  'a0000000-0000-4000-8000-000000000009',
  'a0000000-0000-4000-8000-000000000010'
)
ON CONFLICT DO NOTHING;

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
    'a0000000-0000-4000-8000-000000000009',
    'a0000000-0000-4000-8000-000000000010'
  );

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
INSERT INTO public.profiles (id, display_name, email, role)
VALUES
  ('a0000000-0000-4000-8000-000000000001', 'Maria Santos', 'maria.santos@student.umak.edu.ph', 'student'),
  ('a0000000-0000-4000-8000-000000000002', 'Juan Dela Cruz', 'juan.delacruz@umak.edu.ph', 'student'),
  ('a0000000-0000-4000-8000-000000000003', 'Dr. Ana Reyes', 'ana.reyes@umak.edu.ph', 'adviser'),
  ('a0000000-0000-4000-8000-000000000004', 'UMAK Research Office', 'research.office@umak.edu.ph', 'research_office'),
  ('a0000000-0000-4000-8000-000000000005', 'Dr. Mendoza', 'evaluator@dost.gov.ph', 'dost_evaluator'),
  ('a0000000-0000-4000-8000-000000000006', 'DOST Administrator', 'admin@dost.gov.ph', 'dost_admin'),
  ('a0000000-0000-4000-8000-000000000007', 'LGU Makati Planner', 'planner@lgu-makati.gov.ph', 'government'),
  ('a0000000-0000-4000-8000-000000000008', 'AgriTech Demo Corp', 'partner@agritech-demo.ph', 'private_company'),
  ('a0000000-0000-4000-8000-000000000009', 'Community Reporter', 'citizen@example.ph', 'citizen'),
  ('a0000000-0000-4000-8000-000000000010', 'Carlos Rivera', 'carlos.rivera@student.umak.edu.ph', 'student')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Organizations
-- ---------------------------------------------------------------------------
INSERT INTO public.organizations (id, name, org_type, slug, location)
VALUES
  ('b0000000-0000-4000-8000-000000000001', 'University of Makati', 'school', 'umak', 'Makati City, Metro Manila'),
  ('b0000000-0000-4000-8000-000000000002', 'Department of Science and Technology', 'dost', 'dost', 'Taguig City, Metro Manila'),
  ('b0000000-0000-4000-8000-000000000003', 'City Government of Makati — LGU', 'government', 'lgu-makati', 'Makati City, Metro Manila'),
  ('b0000000-0000-4000-8000-000000000004', 'AgriTech Demo Corporation', 'private_company', 'agritech-demo', 'Philippines')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Organization memberships
-- ---------------------------------------------------------------------------
INSERT INTO public.organization_memberships (organization_id, user_id, membership_role, is_primary)
VALUES
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'student', true),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002', 'student', true),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000010', 'student', true),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003', 'adviser', true),
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000004', 'research_office', true),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000005', 'dost_evaluator', true),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000006', 'dost_admin', true),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000007', 'government', true),
  ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000008', 'private_company', true)
ON CONFLICT (organization_id, user_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Research submissions (matches Phase 02 UI demo data)
-- ---------------------------------------------------------------------------
INSERT INTO public.research_submissions (
  id, title, abstract, field_of_study, student_id, organization_id, adviser_id,
  status, visibility, track, submitted_at, metadata
)
VALUES
  (
    'c0000000-0000-4000-8000-000000000001',
    'Smart Irrigation for Smallholder Farms',
    'IoT-enabled irrigation scheduling using soil moisture sensors and weather forecasts for rice farmers in Central Luzon.',
    'Agricultural Engineering',
    'a0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000003',
    'school_review',
    'confidential_review',
    'institutional',
    '2026-07-18T08:00:00Z',
    '{"defended":"2026-03-15","adviser_status":"not_acknowledged","school_review":{"started_at":"2026-07-18","deadline_at":"2026-07-28","assigned_reviewer_id":"a0000000-0000-4000-8000-000000000003","assigned_reviewer_role":"adviser","escalation_level":"teacher","escalated_at":null,"escalation_deadline_at":null,"reminders_sent":[],"independent_eligible_at":null}}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-000000000002',
    'Low-Cost Water Quality Sensor Network',
    'Affordable multi-node water quality monitoring for barangay-level deployment with LoRa backhaul.',
    'Electronics Engineering',
    'a0000000-0000-4000-8000-000000000002',
    'b0000000-0000-4000-8000-000000000001',
    NULL,
    'dost_review',
    'public_summary',
    'institutional',
    '2026-06-01T10:00:00Z',
    '{"endorsed_date":"2026-07-12","trl":"4-5"}'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

UPDATE public.research_submissions
SET endorsed_at = '2026-07-12T14:00:00Z'
WHERE id = 'c0000000-0000-4000-8000-000000000002';

-- ---------------------------------------------------------------------------
-- Research versions
-- ---------------------------------------------------------------------------
INSERT INTO public.research_versions (
  id, submission_id, version_number, document_hash, paper_file_path, prototype_url, created_by
)
VALUES
  (
    'd0000000-0000-4000-8000-000000000001',
    'c0000000-0000-4000-8000-000000000001',
    1,
    'sha256:demo-smart-irrigation-v1-placeholder',
    'c0000000-0000-4000-8000-000000000001/1/smart-irrigation-v1.pdf',
    'https://demo.elunsad.ph/prototypes/smart-irrigation',
    'a0000000-0000-4000-8000-000000000001'
  ),
  (
    'd0000000-0000-4000-8000-000000000002',
    'c0000000-0000-4000-8000-000000000002',
    1,
    'sha256:demo-water-sensor-v1-placeholder',
    'c0000000-0000-4000-8000-000000000002/1/water-sensor-v1.pdf',
    NULL,
    'a0000000-0000-4000-8000-000000000002'
  )
ON CONFLICT (submission_id, version_number) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Co-authors
-- ---------------------------------------------------------------------------
INSERT INTO public.co_authors (submission_id, user_id, email, display_name, status, invited_at)
VALUES
  (
    'c0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    'juan.delacruz@umak.edu.ph',
    'Juan Dela Cruz',
    'pending',
    '2026-07-19T09:00:00Z'
  )
ON CONFLICT (submission_id, email) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Review queues
-- ---------------------------------------------------------------------------
INSERT INTO public.review_queues (
  submission_id, queue_type, assigned_to, organization_id, priority, due_at, status, metadata
)
VALUES
  (
    'c0000000-0000-4000-8000-000000000001',
    'school_verification',
    'a0000000-0000-4000-8000-000000000003',
    'b0000000-0000-4000-8000-000000000001',
    1,
    (now() + interval '3 days'),
    'pending',
    '{"labels":["co_author_pending","awaiting_adviser"]}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-000000000002',
    'school_compliance',
    NULL,
    'b0000000-0000-4000-8000-000000000001',
    2,
    NULL,
    'in_progress',
    '{"labels":["compliance_review"]}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-000000000002',
    'dost_evaluation',
    'a0000000-0000-4000-8000-000000000005',
    'b0000000-0000-4000-8000-000000000002',
    1,
    NULL,
    'in_progress',
    '{"labels":["technical_review","evaluator_assigned"]}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-000000000001',
    'dost_screening',
    NULL,
    'b0000000-0000-4000-8000-000000000002',
    3,
    NULL,
    'pending',
    '{"labels":["completeness_screening"],"track":"independent"}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-000000000001',
    'school_escalation',
    NULL,
    'b0000000-0000-4000-8000-000000000001',
    1,
    NULL,
    'pending',
    '{"reason":"adviser_non_response_14_days","labels":["escalated"]}'::jsonb
  );

-- ---------------------------------------------------------------------------
-- School review deadline scenarios (sim date baseline: 2026-07-25)
-- See docs/test-cases-school-deadlines.md for scenario mapping.
-- ---------------------------------------------------------------------------
INSERT INTO public.research_submissions (
  id, title, abstract, field_of_study, student_id, organization_id, adviser_id,
  status, visibility, track, submitted_at, metadata
)
VALUES
  (
    'c0000000-0000-4000-8000-000000000003',
    'Solar-Powered Soil Nutrient Analyzer',
    'Low-cost NPK sensing for urban community gardens using photovoltaic-powered probes.',
    'Agricultural Engineering',
    'a0000000-0000-4000-8000-000000000010',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000003',
    'school_review',
    'confidential_review',
    'institutional',
    '2026-07-25T09:00:00Z',
    '{"seed_scenario":"A","school_review":{"started_at":"2026-07-25","deadline_at":"2026-08-04","assigned_reviewer_id":"a0000000-0000-4000-8000-000000000003","assigned_reviewer_role":"adviser","escalation_level":"teacher","escalated_at":null,"escalation_deadline_at":null,"reminders_sent":[],"independent_eligible_at":null}}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-000000000004',
    'Barangay Flood Early Warning Mesh',
    'LoRa mesh of water-level nodes with SMS gateway for flood-prone alleys.',
    'Electronics Engineering',
    'a0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000003',
    'school_review',
    'confidential_review',
    'institutional',
    '2026-07-20T10:00:00Z',
    '{"seed_scenario":"B","school_review":{"started_at":"2026-07-20","deadline_at":"2026-07-30","assigned_reviewer_id":"a0000000-0000-4000-8000-000000000003","assigned_reviewer_role":"adviser","escalation_level":"teacher","escalated_at":null,"escalation_deadline_at":null,"reminders_sent":[],"independent_eligible_at":null}}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-000000000005',
    'Municipal Waste Sorting Assist Robot',
    'Vision-guided bin for segregating plastics and organics in campus cafeterias.',
    'Computer Engineering',
    'a0000000-0000-4000-8000-000000000002',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000003',
    'school_review',
    'confidential_review',
    'institutional',
    '2026-07-17T11:00:00Z',
    '{"seed_scenario":"C","school_review":{"started_at":"2026-07-17","deadline_at":"2026-07-27","assigned_reviewer_id":"a0000000-0000-4000-8000-000000000003","assigned_reviewer_role":"adviser","escalation_level":"teacher","escalated_at":null,"escalation_deadline_at":null,"reminders_sent":[5],"independent_eligible_at":null}}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-000000000006',
    'Coastal Erosion Drone Survey',
    'UAV photogrammetry pipeline for quarterly shoreline loss estimates.',
    'Geodetic Engineering',
    'a0000000-0000-4000-8000-000000000010',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000003',
    'school_review',
    'confidential_review',
    'institutional',
    '2026-07-15T08:30:00Z',
    '{"seed_scenario":"D","school_review":{"started_at":"2026-07-15","deadline_at":"2026-07-25","assigned_reviewer_id":"a0000000-0000-4000-8000-000000000003","assigned_reviewer_role":"adviser","escalation_level":"teacher","escalated_at":null,"escalation_deadline_at":null,"reminders_sent":[5,8],"independent_eligible_at":null}}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-000000000007',
    'Aquaponics pH Auto-Balancer',
    'Closed-loop dosing for classroom aquaponics labs using affordable probes.',
    'Biotechnology',
    'a0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000003',
    'school_review',
    'confidential_review',
    'institutional',
    '2026-07-14T14:00:00Z',
    '{"seed_scenario":"E","school_review":{"started_at":"2026-07-14","deadline_at":"2026-07-24","assigned_reviewer_id":"a0000000-0000-4000-8000-000000000003","assigned_reviewer_role":"adviser","escalation_level":"teacher","escalated_at":null,"escalation_deadline_at":null,"reminders_sent":[5,8,10],"independent_eligible_at":null}}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-000000000008',
    'Heritage Building Moisture Sensors',
    'Wireless humidity logging for adaptive preservation of campus heritage structures.',
    'Civil Engineering',
    'a0000000-0000-4000-8000-000000000002',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000003',
    'school_review',
    'confidential_review',
    'institutional',
    '2026-07-05T09:00:00Z',
    '{"seed_scenario":"F","school_review":{"started_at":"2026-07-05","deadline_at":"2026-07-15","assigned_reviewer_id":"a0000000-0000-4000-8000-000000000004","assigned_reviewer_role":"research_office","escalation_level":"school_head","escalated_at":"2026-07-16","escalation_deadline_at":"2026-07-23","reminders_sent":[5,8,10],"independent_eligible_at":null}}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-000000000009',
    'Open Campus Air Quality Network',
    'Student-built PM2.5 mesh with open API for Makati microclimate studies.',
    'Environmental Science',
    'a0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000003',
    'school_review',
    'public_summary',
    'institutional',
    '2026-07-08T10:00:00Z',
    '{"seed_scenario":"G","school_review":{"started_at":"2026-07-08","deadline_at":"2026-07-18","assigned_reviewer_id":"a0000000-0000-4000-8000-000000000004","assigned_reviewer_role":"research_office","escalation_level":"independent_eligible","escalated_at":"2026-07-18","escalation_deadline_at":"2026-07-25","reminders_sent":[5,8,10],"independent_eligible_at":"2026-07-25"}}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-00000000000a',
    'Bamboo Bike Frame Stress Tester',
    'Bench rig for cyclic load testing of bamboo composite bicycle frames.',
    'Mechanical Engineering',
    'a0000000-0000-4000-8000-000000000002',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000003',
    'returned_for_correction',
    'confidential_review',
    'institutional',
    '2026-07-10T08:00:00Z',
    '{"seed_scenario":"returned","return_reason":"Missing adviser endorsement letter","school_review":{"started_at":"2026-07-10","deadline_at":"2026-07-20","assigned_reviewer_id":"a0000000-0000-4000-8000-000000000003","assigned_reviewer_role":"adviser","escalation_level":"teacher","escalated_at":null,"escalation_deadline_at":null,"reminders_sent":[5,8],"independent_eligible_at":null}}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-00000000000b',
    'Micro-Hydro Generator for Schools',
    'Pico-hydro kit design for off-grid barangay learning centers.',
    'Electrical Engineering',
    'a0000000-0000-4000-8000-000000000010',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000003',
    'compliance_review',
    'confidential_review',
    'institutional',
    '2026-06-28T09:00:00Z',
    '{"seed_scenario":"compliance","adviser_status":"acknowledged","school_review":{"started_at":"2026-06-20","deadline_at":"2026-06-30","assigned_reviewer_id":"a0000000-0000-4000-8000-000000000003","assigned_reviewer_role":"adviser","escalation_level":"teacher","escalated_at":null,"escalation_deadline_at":null,"reminders_sent":[5,8,10],"independent_eligible_at":null}}'::jsonb
  ),
  (
    'c0000000-0000-4000-8000-00000000000c',
    'Indigenous Plant Database App',
    'Mobile field guide for native medicinal plants with community photo uploads.',
    'Information Technology',
    'a0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000003',
    'co_author_pending',
    'confidential_review',
    'institutional',
    '2026-07-24T16:00:00Z',
    '{"seed_scenario":"co_author_pending","adviser_status":"not_acknowledged"}'::jsonb
  )
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  abstract = EXCLUDED.abstract,
  status = EXCLUDED.status,
  metadata = EXCLUDED.metadata,
  submitted_at = EXCLUDED.submitted_at;

INSERT INTO public.research_versions (
  id, submission_id, version_number, document_hash, paper_file_path, prototype_url, created_by
)
VALUES
  ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000003', 1, 'sha256:seed-scenario-a', 'c0000000-0000-4000-8000-000000000003/1/paper.pdf', NULL, 'a0000000-0000-4000-8000-000000000010'),
  ('d0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000004', 1, 'sha256:seed-scenario-b', 'c0000000-0000-4000-8000-000000000004/1/paper.pdf', NULL, 'a0000000-0000-4000-8000-000000000001'),
  ('d0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000005', 1, 'sha256:seed-scenario-c', 'c0000000-0000-4000-8000-000000000005/1/paper.pdf', NULL, 'a0000000-0000-4000-8000-000000000002'),
  ('d0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000006', 1, 'sha256:seed-scenario-d', 'c0000000-0000-4000-8000-000000000006/1/paper.pdf', NULL, 'a0000000-0000-4000-8000-000000000010'),
  ('d0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000007', 1, 'sha256:seed-scenario-e', 'c0000000-0000-4000-8000-000000000007/1/paper.pdf', NULL, 'a0000000-0000-4000-8000-000000000001'),
  ('d0000000-0000-4000-8000-000000000008', 'c0000000-0000-4000-8000-000000000008', 1, 'sha256:seed-scenario-f', 'c0000000-0000-4000-8000-000000000008/1/paper.pdf', NULL, 'a0000000-0000-4000-8000-000000000002'),
  ('d0000000-0000-4000-8000-000000000009', 'c0000000-0000-4000-8000-000000000009', 1, 'sha256:seed-scenario-g', 'c0000000-0000-4000-8000-000000000009/1/paper.pdf', NULL, 'a0000000-0000-4000-8000-000000000001'),
  ('d0000000-0000-4000-8000-00000000000a', 'c0000000-0000-4000-8000-00000000000a', 1, 'sha256:seed-returned', 'c0000000-0000-4000-8000-00000000000a/1/paper.pdf', NULL, 'a0000000-0000-4000-8000-000000000002'),
  ('d0000000-0000-4000-8000-00000000000b', 'c0000000-0000-4000-8000-00000000000b', 1, 'sha256:seed-compliance', 'c0000000-0000-4000-8000-00000000000b/1/paper.pdf', NULL, 'a0000000-0000-4000-8000-000000000010'),
  ('d0000000-0000-4000-8000-00000000000c', 'c0000000-0000-4000-8000-00000000000c', 1, 'sha256:seed-coauthor', 'c0000000-0000-4000-8000-00000000000c/1/paper.pdf', NULL, 'a0000000-0000-4000-8000-000000000001')
ON CONFLICT (submission_id, version_number) DO NOTHING;

INSERT INTO public.co_authors (submission_id, user_id, email, display_name, status, invited_at)
VALUES
  (
    'c0000000-0000-4000-8000-00000000000c',
    'a0000000-0000-4000-8000-000000000002',
    'juan.delacruz@umak.edu.ph',
    'Juan Dela Cruz',
    'pending',
    '2026-07-24T16:30:00Z'
  )
ON CONFLICT (submission_id, email) DO NOTHING;

INSERT INTO public.review_queues (
  id, submission_id, queue_type, assigned_to, organization_id, priority, due_at, status, metadata
)
VALUES
  ('f0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000003', 'school_verification', 'a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 1, '2026-08-04T23:59:59Z', 'pending', '{"labels":["seed_scenario_A"],"scenario":"A"}'::jsonb),
  ('f0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000004', 'school_verification', 'a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 2, '2026-07-30T23:59:59Z', 'pending', '{"labels":["seed_scenario_B"],"scenario":"B"}'::jsonb),
  ('f0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000005', 'school_verification', 'a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 3, '2026-07-27T23:59:59Z', 'pending', '{"labels":["seed_scenario_C"],"scenario":"C"}'::jsonb),
  ('f0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000006', 'school_verification', 'a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 4, '2026-07-25T23:59:59Z', 'pending', '{"labels":["seed_scenario_D","deadline_today"],"scenario":"D"}'::jsonb),
  ('f0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000007', 'school_verification', 'a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 5, '2026-07-24T23:59:59Z', 'pending', '{"labels":["seed_scenario_E","overdue"],"scenario":"E"}'::jsonb),
  ('f0000000-0000-4000-8000-000000000008', 'c0000000-0000-4000-8000-000000000008', 'school_verification', 'a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 6, '2026-07-15T23:59:59Z', 'completed', '{"decision":"auto_escalated","completed_at":"2026-07-16T08:00:00Z","scenario":"F"}'::jsonb),
  ('f0000000-0000-4000-8000-00000000000f', 'c0000000-0000-4000-8000-000000000008', 'school_escalation', 'a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000001', 1, '2026-07-23T23:59:59Z', 'pending', '{"reason":"adviser_non_response","escalated_at":"2026-07-16","labels":["seed_scenario_F"],"scenario":"F"}'::jsonb),
  ('f0000000-0000-4000-8000-000000000009', 'c0000000-0000-4000-8000-000000000009', 'school_verification', 'a0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 7, '2026-07-18T23:59:59Z', 'completed', '{"decision":"auto_escalated","completed_at":"2026-07-18T08:00:00Z","scenario":"G"}'::jsonb),
  ('f0000000-0000-4000-8000-00000000000e', 'c0000000-0000-4000-8000-000000000009', 'school_escalation', 'a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000001', 2, '2026-07-25T23:59:59Z', 'pending', '{"reason":"adviser_non_response","escalated_at":"2026-07-18","labels":["seed_scenario_G","independent_eligible"],"scenario":"G"}'::jsonb),
  ('f0000000-0000-4000-8000-00000000000b', 'c0000000-0000-4000-8000-00000000000b', 'school_compliance', 'a0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000001', 2, NULL, 'in_progress', '{"labels":["compliance_review","seed_scenario"]}'::jsonb)
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  assigned_to = EXCLUDED.assigned_to,
  due_at = EXCLUDED.due_at,
  metadata = EXCLUDED.metadata;

-- ---------------------------------------------------------------------------
-- Government needs
-- ---------------------------------------------------------------------------
INSERT INTO public.government_needs (
  id, organization_id, created_by, title, description, location, urgency, status
)
VALUES
  (
    'e0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000007',
    'Crop monitoring for smallholder rice farmers',
    'Operational need for affordable crop health monitoring in rain-fed rice areas of Metro Manila periphery barangays.',
    'Makati City periphery barangays',
    'medium',
    'open'
  )
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  organization_id = EXCLUDED.organization_id,
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  location = EXCLUDED.location,
  urgency = EXCLUDED.urgency;

-- ---------------------------------------------------------------------------
-- Citizen reports (foundation stub)
-- ---------------------------------------------------------------------------
INSERT INTO public.citizen_reports (
  reporter_id, reporter_email, title, description, location, status
)
VALUES
  (
    'a0000000-0000-4000-8000-000000000009',
    'citizen@example.ph',
    'Frequent flooding after heavy rain near public market',
    'Drainage appears blocked along Rizal Street. Not an emergency dispatch request — community problem report for government review.',
    'Barangay Poblacion, Makati',
    'submitted'
  );

-- ---------------------------------------------------------------------------
-- Notifications (Maria Santos demo)
-- ---------------------------------------------------------------------------
INSERT INTO public.notifications (user_id, type, title, body, metadata)
VALUES
  (
    'a0000000-0000-4000-8000-000000000001',
    'co_author',
    'Co-author confirmation pending',
    'Juan Dela Cruz has not responded · 3 days left',
    '{"submission_id":"c0000000-0000-4000-8000-000000000001"}'::jsonb
  ),
  (
    'a0000000-0000-4000-8000-000000000001',
    'deadline',
    'Adviser review reminder',
    'Dr. Ana Reyes · School of Engineering',
    '{"submission_id":"c0000000-0000-4000-8000-000000000001"}'::jsonb
  );

-- ---------------------------------------------------------------------------
-- Activity log samples
-- ---------------------------------------------------------------------------
INSERT INTO public.activity_log (actor_id, entity_type, entity_id, action, details)
VALUES
  (
    'a0000000-0000-4000-8000-000000000001',
    'research_submission',
    'c0000000-0000-4000-8000-000000000001',
    'submitted_for_verification',
    '{"version":1,"timestamp":"2026-07-18T08:00:00Z"}'::jsonb
  ),
  (
    'a0000000-0000-4000-8000-000000000001',
    'research_submission',
    'c0000000-0000-4000-8000-000000000001',
    'co_author_invitation_sent',
    '{"co_author":"juan.delacruz@umak.edu.ph"}'::jsonb
  ),
  (
    NULL,
    'research_submission',
    'c0000000-0000-4000-8000-000000000002',
    'endorsed_to_dost',
    '{"organization":"University of Makati","date":"2026-07-12"}'::jsonb
  );

-- ---------------------------------------------------------------------------
-- Phase 07 — DOST screening demo (endorsed, awaiting completeness screening)
-- ---------------------------------------------------------------------------
INSERT INTO public.research_submissions (
  id, title, abstract, field_of_study, student_id, organization_id, adviser_id,
  status, visibility, track, submitted_at, endorsed_at, metadata
)
VALUES (
  'c0000000-0000-4000-8000-00000000000d',
  'Portable UV Water Purifier for Disaster Shelters',
  'Battery-backed UV-C module with pre-filter cartridge for emergency drinking water in evacuation centers.',
  'Environmental Engineering',
  'a0000000-0000-4000-8000-000000000010',
  'b0000000-0000-4000-8000-000000000001',
  'a0000000-0000-4000-8000-000000000003',
  'dost_screening',
  'confidential_review',
  'institutional',
  '2026-07-01T09:00:00Z',
  '2026-07-22T10:00:00Z',
  '{"seed_scenario":"dost_screening","adviser_status":"affirmed","endorsed_at":"2026-07-22T10:00:00Z"}'::jsonb
)
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  endorsed_at = EXCLUDED.endorsed_at,
  metadata = EXCLUDED.metadata;

INSERT INTO public.research_versions (
  id, submission_id, version_number, document_hash, paper_file_path, prototype_url, created_by
)
VALUES (
  'd0000000-0000-4000-8000-00000000000d',
  'c0000000-0000-4000-8000-00000000000d',
  1,
  'sha256:seed-dost-screening',
  'c0000000-0000-4000-8000-00000000000d/1/paper.pdf',
  'https://demo.elunsad.ph/prototypes/uv-purifier',
  'a0000000-0000-4000-8000-000000000010'
)
ON CONFLICT (submission_id, version_number) DO NOTHING;

INSERT INTO public.review_queues (
  id, submission_id, queue_type, assigned_to, organization_id, priority, status, metadata
)
VALUES (
  'f0000000-0000-4000-8000-00000000000d',
  'c0000000-0000-4000-8000-00000000000d',
  'dost_screening',
  NULL,
  'b0000000-0000-4000-8000-000000000002',
  2,
  'pending',
  '{"labels":["seed_scenario","dost_screening"],"source":"school_endorsement"}'::jsonb
)
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  metadata = EXCLUDED.metadata;

-- ---------------------------------------------------------------------------
-- Phase 10 — commercialization discovery demo
-- ---------------------------------------------------------------------------
-- ponytail: demo commercialization cases belong to Maria Santos (maria.santos@student.umak.edu.ph)
UPDATE public.research_submissions
SET
  student_id = 'a0000000-0000-4000-8000-000000000001',
  status = 'eligible'
WHERE id = 'c0000000-0000-4000-8000-000000000002';

UPDATE public.research_submissions
SET
  student_id = 'a0000000-0000-4000-8000-000000000001',
  status = 'eligible',
  visibility = 'protected_access'
WHERE id = 'c0000000-0000-4000-8000-00000000000d';
