CREATE TYPE public.employment_type AS ENUM ('full_time','part_time','contract','freelance','internship','apprenticeship','temporary','seasonal','gig','volunteer');
CREATE TYPE public.pay_frequency AS ENUM ('hourly','daily','weekly','bi_weekly','monthly','contract');
CREATE TYPE public.employee_status AS ENUM ('probation','active','on_leave','suspended','resigned','terminated');
CREATE TYPE public.leave_type AS ENUM ('annual','sick','maternity','paternity','unpaid','compassionate','study');
CREATE TYPE public.request_status AS ENUM ('pending','approved','rejected','cancelled');
CREATE TYPE public.payroll_status AS ENUM ('draft','pending_approval','approved','paid','cancelled');

CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "company manages own departments" ON public.departments FOR ALL TO authenticated USING (auth.uid() = company_id) WITH CHECK (auth.uid() = company_id);
CREATE POLICY "admins view departments" ON public.departments FOR SELECT TO authenticated USING (has_role(auth.uid(),'super_admin') OR has_role(auth.uid(),'admin'));

CREATE TABLE public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  email text,
  job_title text NOT NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  employment_type public.employment_type NOT NULL DEFAULT 'full_time',
  status public.employee_status NOT NULL DEFAULT 'probation',
  country text,
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  salary_amount numeric(14,2),
  currency text NOT NULL DEFAULT 'USD',
  pay_frequency public.pay_frequency NOT NULL DEFAULT 'monthly',
  staffing_commission_rate numeric(5,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX employees_company_idx ON public.employees(company_id);
CREATE INDEX employees_user_idx ON public.employees(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employees TO authenticated;
GRANT ALL ON public.employees TO service_role;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY "company manages own employees" ON public.employees FOR ALL TO authenticated USING (auth.uid() = company_id) WITH CHECK (auth.uid() = company_id);
CREATE POLICY "employee views own record" ON public.employees FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "admins view employees" ON public.employees FOR SELECT TO authenticated USING (has_role(auth.uid(),'super_admin') OR has_role(auth.uid(),'admin'));

CREATE TABLE public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  requester_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  leave_type public.leave_type NOT NULL DEFAULT 'annual',
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text,
  status public.request_status NOT NULL DEFAULT 'pending',
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX leave_requests_company_idx ON public.leave_requests(company_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leave_requests TO authenticated;
GRANT ALL ON public.leave_requests TO service_role;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "company manages leave" ON public.leave_requests FOR ALL TO authenticated USING (auth.uid() = company_id) WITH CHECK (auth.uid() = company_id);
CREATE POLICY "requester views own leave" ON public.leave_requests FOR SELECT TO authenticated USING (auth.uid() = requester_id);
CREATE POLICY "requester creates own leave" ON public.leave_requests FOR INSERT TO authenticated WITH CHECK (auth.uid() = requester_id);
CREATE POLICY "admins view leave" ON public.leave_requests FOR SELECT TO authenticated USING (has_role(auth.uid(),'super_admin') OR has_role(auth.uid(),'admin'));

CREATE TABLE public.payroll_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period_label text NOT NULL,
  pay_date date NOT NULL,
  pay_frequency public.pay_frequency NOT NULL DEFAULT 'monthly',
  currency text NOT NULL DEFAULT 'USD',
  status public.payroll_status NOT NULL DEFAULT 'draft',
  total_gross numeric(14,2) NOT NULL DEFAULT 0,
  total_net numeric(14,2) NOT NULL DEFAULT 0,
  total_commission numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payroll_runs_company_idx ON public.payroll_runs(company_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payroll_runs TO authenticated;
GRANT ALL ON public.payroll_runs TO service_role;
ALTER TABLE public.payroll_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "company manages own payroll" ON public.payroll_runs FOR ALL TO authenticated USING (auth.uid() = company_id) WITH CHECK (auth.uid() = company_id);
CREATE POLICY "admins view payroll" ON public.payroll_runs FOR SELECT TO authenticated USING (has_role(auth.uid(),'super_admin') OR has_role(auth.uid(),'admin'));

CREATE TABLE public.payslips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payroll_run_id uuid NOT NULL REFERENCES public.payroll_runs(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  currency text NOT NULL DEFAULT 'USD',
  gross_pay numeric(14,2) NOT NULL DEFAULT 0,
  allowances numeric(14,2) NOT NULL DEFAULT 0,
  bonus numeric(14,2) NOT NULL DEFAULT 0,
  overtime numeric(14,2) NOT NULL DEFAULT 0,
  tax numeric(14,2) NOT NULL DEFAULT 0,
  deductions numeric(14,2) NOT NULL DEFAULT 0,
  staffing_commission numeric(14,2) NOT NULL DEFAULT 0,
  net_pay numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payslips_run_idx ON public.payslips(payroll_run_id);
CREATE INDEX payslips_user_idx ON public.payslips(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payslips TO authenticated;
GRANT ALL ON public.payslips TO service_role;
ALTER TABLE public.payslips ENABLE ROW LEVEL SECURITY;
CREATE POLICY "company manages own payslips" ON public.payslips FOR ALL TO authenticated USING (auth.uid() = company_id) WITH CHECK (auth.uid() = company_id);
CREATE POLICY "employee views own payslips" ON public.payslips FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "admins view payslips" ON public.payslips FOR SELECT TO authenticated USING (has_role(auth.uid(),'super_admin') OR has_role(auth.uid(),'admin'));

CREATE TRIGGER touch_departments BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_employees BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_leave_requests BEFORE UPDATE ON public.leave_requests FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_payroll_runs BEFORE UPDATE ON public.payroll_runs FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_payslips BEFORE UPDATE ON public.payslips FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();