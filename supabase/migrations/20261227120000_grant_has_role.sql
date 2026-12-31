-- Lets signed-in users pass the role checks in security rules
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
