CREATE TABLE public.legacy_records (
  source_table text NOT NULL,
  legacy_id text NOT NULL,
  new_id uuid NOT NULL,
  legacy_owner_id text,
  imported_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source_table, legacy_id)
);
GRANT ALL ON public.legacy_records TO service_role;
ALTER TABLE public.legacy_records ENABLE ROW LEVEL SECURITY;
CREATE INDEX legacy_records_owner_idx ON public.legacy_records (legacy_owner_id);