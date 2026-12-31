BEGIN;
ALTER TABLE public.jobs ADD COLUMN on_careers boolean NOT NULL DEFAULT false;

-- Only a super admin can put a job on the careers page (or take it off)
CREATE FUNCTION public.protect_on_careers() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.role() IN ('anon','authenticated') AND NOT public.has_role(auth.uid(),'super_admin') THEN
    IF TG_OP = 'INSERT' THEN NEW.on_careers := false; ELSE NEW.on_careers := OLD.on_careers; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER jobs_protect_careers BEFORE INSERT OR UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.protect_on_careers();
COMMIT;
