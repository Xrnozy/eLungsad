-- Optional verification metadata for co-author eGov simulation flow.
ALTER TABLE public.co_authors
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;
