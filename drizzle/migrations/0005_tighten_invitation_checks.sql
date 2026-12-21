CREATE OR REPLACE FUNCTION public.is_allowed_dma_email(_email text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
 SELECT auth.uid() IS NOT NULL
   AND lower(trim(coalesce(_email,''))) = lower(coalesce(auth.jwt() ->> 'email',''))
   AND EXISTS (SELECT 1 FROM public.dma_invitations WHERE email = lower(trim(_email)));
$$;
REVOKE EXECUTE ON FUNCTION public.is_allowed_dma_email(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_allowed_dma_email(text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Link owners read responses" ON public.self_assessment_responses;
CREATE POLICY "Link owners read responses" ON public.self_assessment_responses FOR SELECT TO authenticated
USING (public.is_allowed_dma_email(auth.jwt() ->> 'email') AND EXISTS (SELECT 1 FROM public.self_assessment_links l WHERE l.id = self_assessment_responses.link_id AND (l.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))));
DROP POLICY IF EXISTS "Link owners delete responses" ON public.self_assessment_responses;
CREATE POLICY "Link owners delete responses" ON public.self_assessment_responses FOR DELETE TO authenticated
USING (public.is_allowed_dma_email(auth.jwt() ->> 'email') AND EXISTS (SELECT 1 FROM public.self_assessment_links l WHERE l.id = self_assessment_responses.link_id AND l.owner_id = auth.uid()));