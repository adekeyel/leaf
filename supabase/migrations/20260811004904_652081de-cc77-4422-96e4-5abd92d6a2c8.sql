REVOKE ALL ON FUNCTION public.can_view_profile(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_view_profile(uuid, uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.can_view_profile(uuid, uuid) TO authenticated;