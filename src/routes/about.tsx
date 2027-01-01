import { useStaffing } from "@/lib/staffing";
import { loadPage } from "@/lib/blocks";
import { AddedSections } from "@/components/added-sections";
import { CmsPage } from "@/components/cms-page";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Leaf,
  Globe2,
  Heart,
  Target,
  ShieldCheck,
  Sparkles,
  Users,
  Briefcase,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageHero } from "@/components/site-layout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About LEAF" },
      {
        name: "description",
        content:
          "LEAF is a global AI-powered recruitment and workforce management platform built by 4GO Technology LTD to connect the right employers with the right talent.",
      },
      { property: "og:title", content: "About LEAF" },
      {
        property: "og:description",
        content:
          "Building the future of work through artificial intelligence — smarter, more inclusive, and connected hiring.",
      },
    ],
  }),
  loader: () => loadPage("about"),
  component: Page,
});

const values = [
  {
    icon: ShieldCheck,
    title: "Integrity",
    desc: "Transparency, accountability, and ethical business practices in everything we do.",
  },
  {
    icon: Sparkles,
    title: "Innovation",
    desc: "Continuously exploring new technologies that improve recruitment, workforce management, and career development.",
  },
  {
    icon: Users,
    title: "Inclusion",
    desc: "Opportunities for everyone — across education, profession, culture, and location.",
  },
  {
    icon: Target,
    title: "Excellence",
    desc: "High-quality services, reliable technology, and exceptional experiences for all users.",
  },
  {
    icon: Heart,
    title: "Human-Centered Technology",
    desc: "AI that empowers people while maintaining fairness, transparency, and human oversight.",
  },
];

const services = [
  {
    icon: Sparkles,
    title: "AI-Powered Recruitment",
    desc: "Helping employers discover qualified candidates and job seekers find opportunities aligned with their skills, experience, and career goals.",
  },
  {
    icon: Users,
    title: "Workforce Management",
    desc: "A centralized platform for employees, departments, contracts, attendance, leave, performance, and payroll.",
  },
  {
    icon: Briefcase,
    title: "AI Career Tools",
    desc: "AI-powered resume creation, cover letter generation, interview preparation, and personalized career guidance.",
  },
  {
    icon: Globe2,
    title: "Staffing Solutions",
    desc: "Workforce outsourcing and staffing services to recruit, onboard, manage, and compensate employees through flexible employment models.",
  },
];

const industries = [
  "Technology",
  "Healthcare",
  "Finance",
  "Education",
  "Agriculture",
  "Construction",
  "Manufacturing",
  "Hospitality",
  "Transportation",
  "Security Services",
  "Domestic Services",
  "Skilled Trades",
  "Creative Industries",
  "Freelance Work",
  "Remote Employment",
  "Contract and Temporary Work",
];

const commitments = [
  "Identity verification procedures",
  "Company verification processes",
  "Transparent hiring practices",
  "Responsible AI implementation",
  "Data protection and privacy safeguards",
  "Community standards enforcement",
  "Fair and ethical workforce management",
];

function AboutPage() {
  const staffingOn = useStaffing()?.on;
  return (
    <SiteLayout>
      <PageHero
        eyebrow="About LEAF"
        title={
          <>
            Building the Future of Work{" "}
            <span className="text-gradient-leaf">Through Artificial Intelligence</span>
          </>
        }
        description="LEAF is a global AI-powered recruitment and workforce management platform designed to connect the right employers with the right talent while simplifying every stage of the employment journey."
      >
        <Button asChild variant="hero" size="lg">
          <Link to="/contact">
            Get in touch <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </PageHero>

      {/* Introduction */}
      <section className="container-leaf pb-20">
        <div className="max-w-3xl text-lg text-muted-foreground space-y-6">
          <p>
            We believe that every individual deserves access to meaningful opportunities and that every
            organization deserves efficient, transparent, and intelligent hiring solutions. By combining
            advanced technology with human-centered values, LEAF helps businesses build stronger teams and
            enables professionals to pursue better career opportunities across industries and borders.
          </p>
          <p>
            From skilled trades and creative professions to corporate careers and technical roles, LEAF
            supports a diverse workforce and creates a trusted environment where talent and opportunity meet.
          </p>
        </div>
      </section>

      {/* Our Story */}
      <section className="container-leaf pb-20">
        <div className="rounded-3xl bg-card border border-border p-8 md:p-12">
          <p className="text-sm font-medium text-primary">Our Story</p>
          <h2 className="mt-3 text-3xl md:text-4xl">Inspired by growth and the search for greener pastures.</h2>
          <div className="mt-5 max-w-3xl text-muted-foreground space-y-4">
            <p>
              The idea behind LEAF was inspired by a simple reality: people everywhere are constantly searching
              for greener pastures — better opportunities, greater fulfillment, and more secure futures.
            </p>
            <p>
              Just as leaves symbolize growth, renewal, and prosperity, LEAF was created to represent career
              advancement, economic empowerment, and professional development.
            </p>
            <p>
              Traditional recruitment systems often create unnecessary barriers for both employers and job seekers.
              Companies struggle to find qualified candidates efficiently, while talented individuals face
              challenges accessing opportunities that match their skills and aspirations.
            </p>
            <p>
              LEAF was built to solve these problems through artificial intelligence, transparency, and modern
              workforce management solutions that work on a global scale.
            </p>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="container-leaf pb-20 grid md:grid-cols-2 gap-8">
        <div className="rounded-2xl border border-border bg-card p-8">
          <p className="text-sm font-medium text-primary">Our Mission</p>
          <h3 className="mt-3 font-display text-2xl">Connect the right employer with the right employee.</h3>
          <p className="mt-3 text-muted-foreground">
            We make recruitment, employment, and workforce management seamless, intelligent, and accessible to
            everyone. We reduce hiring inefficiencies, empower job seekers, support businesses, and create
            technology that improves the future of work for people around the world.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-8">
          <p className="text-sm font-medium text-primary">Our Vision</p>
          <h3 className="mt-3 font-display text-2xl">The world's most trusted AI-powered hiring ecosystem.</h3>
          <p className="mt-3 text-muted-foreground">
            We envision a future where technology removes barriers to employment, promotes fairness, and creates
            opportunities for sustainable economic growth across global communities — helping individuals unlock
            their full professional potential regardless of location, background, or industry.
          </p>
        </div>
      </section>

      {/* What We Do */}
      <section className="container-leaf pb-20">
        <p className="text-sm font-medium text-primary">What We Do</p>
        <h2 className="mt-3 text-3xl md:text-4xl max-w-2xl">
          An integrated platform for recruitment, AI, and workforce solutions.
        </h2>
        <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {services.filter((x) => staffingOn || x.title !== "Staffing Solutions").map((s) => (
            <div key={s.title} className="rounded-2xl border border-border bg-card p-6">
              <div className="h-11 w-11 grid place-items-center rounded-xl bg-leaf-mint text-leaf-deep">
                <s.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-lg">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="container-leaf pb-20">
        <p className="text-sm font-medium text-primary">Our Values</p>
        <h2 className="mt-3 text-3xl md:text-4xl">What we stand for</h2>
        <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {values.map((v) => (
            <div key={v.title} className="rounded-2xl border border-border bg-card p-6">
              <div className="h-11 w-11 grid place-items-center rounded-xl bg-leaf-mint text-leaf-deep">
                <v.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-lg">{v.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{v.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why LEAF Exists */}
      <section className="container-leaf pb-20">
        <div className="rounded-3xl gradient-leaf text-primary-foreground p-8 md:p-12 relative overflow-hidden">
          <div className="absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="relative max-w-3xl">
            <p className="text-sm font-medium text-primary-foreground/80">Why LEAF Exists</p>
            <h2 className="mt-3 text-3xl md:text-4xl">Bridging the gap between talent and opportunity.</h2>
            <div className="mt-5 space-y-4 text-primary-foreground/85">
              <p>
                The world of work is changing rapidly. Organizations require smarter tools to attract and manage
                talent, while professionals seek better opportunities, flexibility, and career advancement.
              </p>
              <p>
                LEAF exists to bridge this gap by creating a trusted ecosystem where technology enhances
                recruitment, employment, and workforce operations without sacrificing the human values that
                define successful professional relationships.
              </p>
              <p>
                We believe that meaningful work changes lives, strengthens communities, and drives economic
                development. Our mission is to help make those opportunities more accessible to everyone.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Industries */}
      <section className="container-leaf pb-20">
        <p className="text-sm font-medium text-primary">A Global Platform for Every Profession</p>
        <h2 className="mt-3 text-3xl md:text-4xl max-w-3xl">
          Whether you're a software engineer, carpenter, tailor, cleaner, mechanic, teacher, or healthcare
          professional, LEAF is designed to help connect you with meaningful opportunities.
        </h2>
        <div className="mt-10 flex flex-wrap gap-3">
          {industries.map((i) => (
            <span
              key={i}
              className="inline-flex items-center rounded-full border border-border bg-card px-4 py-2 text-sm text-muted-foreground"
            >
              {i}
            </span>
          ))}
        </div>
      </section>

      {/* Trust & Safety */}
      <section className="container-leaf pb-20">
        <div className="rounded-3xl bg-card border border-border p-8 md:p-12">
          <p className="text-sm font-medium text-primary">Our Commitment to Trust and Safety</p>
          <h2 className="mt-3 text-3xl md:text-4xl">Trust and security remain central to our platform.</h2>
          <p className="mt-4 text-muted-foreground max-w-3xl">
            We implement verification processes, fraud prevention systems, moderation policies, and identity
            validation mechanisms to create a safe environment for all users. Our commitment includes:
          </p>
          <ul className="mt-8 grid sm:grid-cols-2 gap-3">
            {commitments.map((c) => (
              <li key={c} className="flex items-start gap-3 text-sm text-muted-foreground">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                {c}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Looking Ahead */}
      <section className="container-leaf pb-20">
        <div className="rounded-3xl bg-leaf-mint/40 border border-border p-8 md:p-12">
          <p className="text-sm font-medium text-primary">Looking Ahead</p>
          <h2 className="mt-3 text-3xl md:text-4xl">
            LEAF is more than a recruitment platform.
          </h2>
          <div className="mt-5 max-w-3xl text-muted-foreground space-y-4">
            <p>
              We are building an intelligent workforce ecosystem that combines hiring, career development,
              employee management, payroll solutions, and artificial intelligence into a unified experience.
            </p>
            <p>
              As we continue to grow, our focus remains unchanged: helping people find greener pastures and
              enabling organizations to build stronger, more successful teams.
            </p>
            <p className="text-foreground font-medium">
              The future of work is intelligent, inclusive, and connected. The future of work is LEAF.
            </p>
          </div>
        </div>
      </section>

      {/* Corporate Information */}
      <section className="container-leaf pb-24">
        <div className="text-center max-w-2xl mx-auto">
          <Leaf className="h-10 w-10 text-primary mx-auto" />
          <h2 className="mt-4 text-2xl md:text-3xl">Corporate Information</h2>
          <p className="mt-3 text-muted-foreground">
            LEAF is a product of 4GO Technology LTD.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            For business enquiries, partnerships, enterprise solutions, or media requests, please contact our
            support team through the official communication channels provided on our website.
          </p>
          <Button asChild variant="outline" className="mt-6">
            <Link to="/contact">Contact us</Link>
          </Button>
        </div>
      </section>
    </SiteLayout>
  );
}

function Page() {
  const built = Route.useLoaderData();
  const original = Route.useSearch() as { original?: unknown };
  return <AddedSections.Provider value={built && !original.original ? built.blocks : []}><CmsPage slug="about" fallback={<AboutPage />} /></AddedSections.Provider>;
}
