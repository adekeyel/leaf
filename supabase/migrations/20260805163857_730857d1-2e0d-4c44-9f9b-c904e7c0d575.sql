REVOKE ALL ON FUNCTION public.protect_subscription_tier() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_cac_before_publish() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.touch_updated_at() FROM PUBLIC, anon, authenticated;