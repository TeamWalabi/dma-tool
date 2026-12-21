CREATE TABLE public.dma_invitations (
 email text PRIMARY KEY,
 invited_by uuid,
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT normalized_invitation_email CHECK (email = lower(trim(email)) AND position('@' in email) > 1)
);
GRANT SELECT, INSERT ON public.dma_invitations TO authenticated;
GRANT ALL ON public.dma_invitations TO service_role;
ALTER TABLE public.dma_invitations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read invitations" ON public.dma_invitations FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins add invitations" ON public.dma_invitations FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin') AND invited_by = auth.uid());
CREATE OR REPLACE FUNCTION public.is_allowed_dma_email(_email text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.dma_invitations WHERE email = lower(trim(_email)));
$$;
REVOKE ALL ON FUNCTION public.is_allowed_dma_email(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_allowed_dma_email(text) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.bootstrap_dma_account() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
 account_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
 account_name text := coalesce(auth.jwt() -> 'user_metadata' ->> 'display_name', split_part(account_email, '@', 1));
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_allowed_dma_email(account_email) THEN RAISE EXCEPTION 'Account is not permitted'; END IF;
 INSERT INTO public.profiles(id,email,display_name) VALUES (auth.uid(),account_email,account_name)
 ON CONFLICT (id) DO UPDATE SET email = excluded.email, display_name = CASE WHEN public.profiles.display_name = '' THEN excluded.display_name ELSE public.profiles.display_name END, updated_at = now();
 IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid()) THEN
 INSERT INTO public.user_roles(user_id,role) VALUES (auth.uid(),'assessor') ON CONFLICT DO NOTHING;
 END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.bootstrap_dma_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bootstrap_dma_account() TO authenticated;
CREATE POLICY "Only invited users access private DMA state" ON public.user_state AS RESTRICTIVE FOR ALL TO authenticated USING (public.is_allowed_dma_email(auth.jwt() ->> 'email')) WITH CHECK (public.is_allowed_dma_email(auth.jwt() ->> 'email'));
CREATE OR REPLACE FUNCTION public.list_dma_invitations() RETURNS TABLE(email text, created_at timestamptz) LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Unauthorized'; END IF;
 RETURN QUERY SELECT i.email,i.created_at FROM public.dma_invitations i ORDER BY i.created_at,i.email;
END;
$$;
CREATE OR REPLACE FUNCTION public.invite_dma_email(_email text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Unauthorized'; END IF;
 IF length(trim(_email)) > 254 OR trim(_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN RAISE EXCEPTION 'Invalid email'; END IF;
 INSERT INTO public.dma_invitations(email,invited_by) VALUES(lower(trim(_email)),auth.uid()) ON CONFLICT (email) DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.list_dma_invitations() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.invite_dma_email(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_dma_invitations(), public.invite_dma_email(text) TO authenticated;