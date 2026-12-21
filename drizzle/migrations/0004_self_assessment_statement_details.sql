ALTER TABLE public.self_assessment_statements
  ADD COLUMN code text NOT NULL DEFAULT '',
  ADD COLUMN dimension text NOT NULL DEFAULT '',
  ADD COLUMN criterion text NOT NULL DEFAULT '',
  ADD COLUMN statement_type text NOT NULL DEFAULT 'C',
  ADD COLUMN reverse_scored boolean NOT NULL DEFAULT false;