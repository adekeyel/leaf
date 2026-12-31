BEGIN;
ALTER TABLE public.plans DROP CONSTRAINT plans_tier_check;
ALTER TABLE public.plans ADD CONSTRAINT plans_tier_check CHECK (tier IN ('free','pro','enterprise'));
ALTER TABLE public.plans ADD CONSTRAINT plans_free_has_no_price CHECK (tier <> 'free' OR price_ngn IS NULL);
INSERT INTO public.plans (name,audience,tier,sort,features) VALUES
 ('Free','talent','free',0,'{Professional profile,Unlimited applications,Standard job search,Application tracking}'),
 ('Enterprise','company','enterprise',5,'{Tailored staffing and payroll,Dedicated support}');
COMMIT;
