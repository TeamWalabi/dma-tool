DROP POLICY IF EXISTS "Shared workspace can delete app state" ON public.app_state;
DROP POLICY IF EXISTS "Shared workspace can update app state" ON public.app_state;
DROP POLICY IF EXISTS "Shared workspace can create app state" ON public.app_state;
DROP POLICY IF EXISTS "Shared workspace can read app state" ON public.app_state;
REVOKE ALL ON TABLE public.app_state FROM anon;
REVOKE ALL ON TABLE public.app_state FROM authenticated;
GRANT ALL ON TABLE public.app_state TO service_role;

DROP POLICY IF EXISTS "Signed in users read technology profiles" ON public.technology_profiles;
CREATE POLICY "Invited users read technology profiles"
ON public.technology_profiles
FOR SELECT
TO authenticated
USING (
  auth.uid() IS NOT NULL
  AND public.is_allowed_dma_email(auth.jwt() ->> 'email')
);