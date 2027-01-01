import { ContactDetails } from "@/components/contact-details";
import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  User,
  Building2,
  Users,
  ShieldCheck,
  LifeBuoy,
  Search,
  ArrowRight,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageHero } from "@/components/site-layout";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help Center — LEAF" },
      {
        name: "description",
        content:
          "Guides and resources for job seekers, employers, employees, and enterprise customers using LEAF.",
      },
      { property: "og:title", content: "Help Center — LEAF" },
      {
        property: "og:description",
        content: "Find answers and learn how to get the most out of LEAF.",
      },
    ],
  }),
  loader: () => loadPage("help"),
  component: Page,
});

const sections = [
  {
    icon: User,
    title: "For Job Seekers",
    items: [
      {
        q: "Creating an account",
        a: "Learn how to create your profile, complete verification, and prepare your account for job applications.",
      },
      {
        q: "Building your professional profile",
        a: "Add your education, skills, work experience, certifications, and availability to improve your visibility to employers.",
      },
      {
        q: "Applying for jobs",
        a: "Discover how to search for opportunities, submit applications, and track your application progress.",
      },
      {
        q: "AI career tools",
        a: "Premium users can access the AI Resume Builder, AI Cover Letter Generator, AI Career Coach, AI Interview Practice, and AI Job Matching.",
      },
      {
        q: "Managing subscriptions",
        a: "Learn how to upgrade, manage, or cancel your premium subscription at any time.",
      },
    ],
  },
  {
    icon: Building2,
    title: "For Employers",
    items: [
      {
        q: "Company registration",
        a: "Guidelines for registering organizations and completing verification processes on LEAF.",
      },
      {
        q: "Creating recruiter accounts",
        a: "Manage recruiter access and assign appropriate permissions within your organization.",
      },
      {
        q: "Posting jobs",
        a: "Best practices for creating effective, inclusive, and compliant job listings.",
      },
      {
        q: "Candidate management",
        a: "Review applications, schedule interviews, and manage your hiring workflows end-to-end.",
      },
      {
        q: "Workforce management",
        a: "Manage employees, payroll, departments, leave, attendance, and performance records.",
      },
    ],
  },
  {
    icon: Users,
    title: "For Employees",
    items: [
      {
        q: "Employment records",
        a: "Access contracts, employment history, and company information from your dashboard.",
      },
      {
        q: "Payroll information",
        a: "View salary records, deductions, bonuses, and payslips where applicable.",
      },
      {
        q: "Leave management",
        a: "Request and track leave applications through your employer directly in LEAF.",
      },
    ],
  },
  {
    icon: ShieldCheck,
    title: "Account & Security",
    items: [
      {
        q: "Password management",
        a: "Learn how to update passwords and maintain account security best practices.",
      },
      {
        q: "Identity verification",
        a: "Understand our verification processes and the documents that may be required.",
      },
      {
        q: "Reporting fraud",
        a: "Report suspicious activities, fake employers, or policy violations to our Trust & Safety team.",
      },
    ],
  },
];

function HelpPage() {
  return (
    <SiteLayout>
      <PageHero
        eyebrow="Help Center"
        title={
          <>
            Welcome to the <span className="text-gradient-leaf">LEAF Help Center.</span>
          </>
        }
        description="Guidance, resources, and support information for job seekers, employers, employees, and enterprise customers."
      >
        <div className="relative w-full max-w-xl">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            placeholder="Search articles, e.g. 'reset password'"
            className="w-full h-12 pl-11 pr-4 rounded-xl border border-input bg-background text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </PageHero>

      <section className="container-leaf py-16 space-y-10">
        {sections.map((s) => (
          <div key={s.title} className="rounded-3xl border border-border bg-card p-6 md:p-8">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 grid place-items-center rounded-xl gradient-leaf text-primary-foreground">
                <s.icon className="h-4 w-4" />
              </div>
              <h2 className="font-display text-2xl">{s.title}</h2>
            </div>
            <Accordion type="single" collapsible className="mt-4">
              {s.items.map((it) => (
                <AccordionItem key={it.q} value={it.q}>
                  <AccordionTrigger>{it.q}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{it.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        ))}
      </section>

      <section className="container-leaf pb-24">
        <div className="rounded-3xl border border-border bg-card p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 grid place-items-center rounded-2xl bg-leaf-mint text-leaf-deep">
              <LifeBuoy className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-2xl">Need additional assistance?</h3>
              <p className="mt-2 text-sm text-muted-foreground max-w-xl">
                If you cannot find the information you need, our support team is ready to help.
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button asChild variant="hero" size="lg">
              <Link to="/support">Go to Support Center <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link to="/faq">View FAQ</Link>
            </Button>
          </div>
        </div>
      </section>
      <ContactDetails />
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><HelpPage /></AddedSections.Provider>;
}
