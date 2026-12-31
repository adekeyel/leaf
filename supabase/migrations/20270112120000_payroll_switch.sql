BEGIN;
INSERT INTO public.site_content (key, data) VALUES ('features', '{"payroll": true}') ON CONFLICT (key) DO NOTHING;
-- When payroll is off, only a super admin can create or change pay runs and payslips
CREATE FUNCTION public.require_payroll_on() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.role() = 'authenticated' AND NOT public.has_role(auth.uid(),'super_admin')
     AND (SELECT data->>'payroll' FROM site_content WHERE key = 'features') = 'false' THEN
    RAISE EXCEPTION 'Payroll is currently switched off.';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER payroll_runs_switch BEFORE INSERT OR UPDATE ON public.payroll_runs FOR EACH ROW EXECUTE FUNCTION public.require_payroll_on();
CREATE TRIGGER payslips_switch BEFORE INSERT ON public.payslips FOR EACH ROW EXECUTE FUNCTION public.require_payroll_on();
COMMIT;
