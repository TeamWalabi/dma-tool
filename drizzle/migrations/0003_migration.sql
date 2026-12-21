CREATE TABLE public.self_assessment_statements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position integer NOT NULL DEFAULT 0,
  text_nl text NOT NULL,
  text_en text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.self_assessment_statements TO authenticated;
GRANT ALL ON public.self_assessment_statements TO service_role;
ALTER TABLE public.self_assessment_statements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Invited users read statements" ON public.self_assessment_statements FOR SELECT TO authenticated
  USING (public.is_allowed_dma_email(auth.jwt() ->> 'email'));
CREATE POLICY "Admins manage statements" ON public.self_assessment_statements FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.self_assessment_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(24), 'hex'),
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  organisation text NOT NULL,
  revoked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.self_assessment_links TO authenticated;
GRANT ALL ON public.self_assessment_links TO service_role;
ALTER TABLE public.self_assessment_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners manage own links" ON public.self_assessment_links FOR ALL TO authenticated
  USING (owner_id = auth.uid() AND public.is_allowed_dma_email(auth.jwt() ->> 'email'))
  WITH CHECK (owner_id = auth.uid() AND public.is_allowed_dma_email(auth.jwt() ->> 'email'));
CREATE POLICY "Admins read all links" ON public.self_assessment_links FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.self_assessment_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  link_id uuid NOT NULL REFERENCES public.self_assessment_links(id) ON DELETE CASCADE,
  respondent_name text NOT NULL DEFAULT '',
  respondent_role text NOT NULL DEFAULT '',
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  submitted_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, DELETE ON public.self_assessment_responses TO authenticated;
GRANT ALL ON public.self_assessment_responses TO service_role;
ALTER TABLE public.self_assessment_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Link owners read responses" ON public.self_assessment_responses FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.self_assessment_links l WHERE l.id = link_id AND (l.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))));
CREATE POLICY "Link owners delete responses" ON public.self_assessment_responses FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.self_assessment_links l WHERE l.id = link_id AND l.owner_id = auth.uid()));

INSERT INTO public.self_assessment_statements (position, text_nl, text_en) VALUES
 (1, 'Voorbeeldstelling: wij hebben een duidelijk beeld van hoe digitalisering ons bedrijf kan helpen.', 'Example statement: we have a clear picture of how digitalisation can help our business.'),
 (2, 'Voorbeeldstelling: onze medewerkers werken graag met digitale hulpmiddelen.', 'Example statement: our employees like working with digital tools.'),
 (3, 'Voorbeeldstelling: onze belangrijkste gegevens zijn makkelijk te vinden en betrouwbaar.', 'Example statement: our key data is easy to find and reliable.');