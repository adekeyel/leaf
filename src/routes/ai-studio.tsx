import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  FileText, Mail, MessageSquare, Compass, Sparkles, Loader2, Copy,
  Gauge, Target, Coins,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { fetchMyPlan, isProTier, type PlanTier } from "@/lib/plan";
import { useAuth } from "@/lib/auth";
import { Lock } from "lucide-react";
import {
  aiBuildCv, aiCoverLetter, aiInterviewCoach, aiCareerCoach,
  aiOptimizeResume, aiSkillsGap, aiSalaryRecommendation,
} from "@/lib/ai.functions";


export const Route = createFileRoute("/ai-studio")({
  head: () => ({
    meta: [
      { title: "AI Studio — LEAF" },
      { name: "description", content: "Build your CV, write cover letters, practise interviews and get career coaching with LEAF AI." },
      { property: "og:title", content: "AI Studio — LEAF" },
      { property: "og:description", content: "AI CV builder, cover letters, interview practice and career coaching for job seekers." },
    ],
  }),
  component: AiStudioPage,
});

function errMsg(e: unknown) {
  return e instanceof Error ? e.message : "Something went wrong. Try again.";
}

function ResultPanel({ text }: { text: string }) {
  if (!text) return null;
  return (
    <div className="mt-6 rounded-2xl border border-border bg-muted/30 p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">AI output</p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            void navigator.clipboard.writeText(text);
            toast.success("Copied to clipboard");
          }}
        >
          <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
        </Button>
      </div>
      <pre className="mt-3 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-foreground">{text}</pre>
    </div>
  );
}

function CvBuilder() {
  const run = useServerFn(aiBuildCv);
  const [targetRole, setTargetRole] = useState("");
  const [extra, setExtra] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const res = await run({ data: { targetRole, extra } });
      setOut(res.cv);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="cv-role">Target role</Label>
          <Input id="cv-role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Senior Product Designer" className="mt-1.5" />
        </div>
      </div>
      <div className="mt-4">
        <Label htmlFor="cv-extra">Experience notes (optional)</Label>
        <Textarea
          id="cv-extra"
          value={extra}
          onChange={(e) => setExtra(e.target.value)}
          rows={7}
          placeholder="Paste your old CV, role history or achievements. LEAF AI will use your profile too."
          className="mt-1.5"
        />
      </div>
      <Button variant="hero" className="mt-5" disabled={busy} onClick={submit}>
        {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
        Generate CV
      </Button>
      <ResultPanel text={out} />
    </div>
  );
}

function CoverLetter() {
  const run = useServerFn(aiCoverLetter);
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const res = await run({ data: { jobTitle, company, jobDescription } });
      setOut(res.letter);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="cl-title">Job title</Label>
          <Input id="cl-title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Backend Engineer" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="cl-company">Company</Label>
          <Input id="cl-company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Inc." className="mt-1.5" />
        </div>
      </div>
      <div className="mt-4">
        <Label htmlFor="cl-jd">Job description (optional)</Label>
        <Textarea id="cl-jd" value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} rows={6} placeholder="Paste the job post for a sharper letter." className="mt-1.5" />
      </div>
      <Button variant="hero" className="mt-5" disabled={busy} onClick={submit}>
        {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
        Write cover letter
      </Button>
      <ResultPanel text={out} />
    </div>
  );
}

function InterviewPractice() {
  const run = useServerFn(aiInterviewCoach);
  const [role, setRole] = useState("");
  const [question, setQuestion] = useState("");
  const [hint, setHint] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<null | { score: number; strengths: string[]; improvements: string[]; model_answer: string }>(null);
  const [busy, setBusy] = useState(false);

  const nextQuestion = async () => {
    setBusy(true);
    setFeedback(null);
    setAnswer("");
    try {
      const res = await run({ data: { role, question } });
      setQuestion(res.question);
      setHint(res.hint);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const grade = async () => {
    setBusy(true);
    try {
      const res = await run({ data: { role, question, answer } });
      setFeedback(res.feedback);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label htmlFor="iv-role">Role you're interviewing for</Label>
          <Input id="iv-role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Data Analyst" className="mt-1.5" />
        </div>
        <Button variant="outline" disabled={busy} onClick={nextQuestion}>
          {busy && !feedback ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <MessageSquare className="mr-1.5 h-4 w-4" />}
          {question ? "Next question" : "Start practice"}
        </Button>
      </div>

      {question && (
        <div className="mt-6">
          <div className="rounded-2xl bg-leaf-mint/60 p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-leaf-deep">Question</p>
            <p className="mt-2 text-base text-foreground">{question}</p>
            {hint && <p className="mt-2 text-sm text-muted-foreground">Hint: {hint}</p>}
          </div>
          <div className="mt-4">
            <Label htmlFor="iv-answer">Your answer</Label>
            <Textarea id="iv-answer" value={answer} onChange={(e) => setAnswer(e.target.value)} rows={7} placeholder="Answer using Situation, Task, Action, Result…" className="mt-1.5" />
          </div>
          <Button variant="hero" className="mt-4" disabled={busy || !answer.trim()} onClick={grade}>
            {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
            Get feedback
          </Button>
        </div>
      )}

      {feedback && (
        <div className="mt-6 space-y-5 rounded-2xl border border-border bg-muted/30 p-5">
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Answer score</span>
              <span className="font-display text-2xl">{feedback.score}<span className="text-sm text-muted-foreground">/100</span></span>
            </div>
            <Progress value={feedback.score} className="mt-2" />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-sm font-medium">Strengths</p>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {feedback.strengths.map((s) => <li key={s}>• {s}</li>)}
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium">Improve</p>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {feedback.improvements.map((s) => <li key={s}>• {s}</li>)}
              </ul>
            </div>
          </div>
          <div>
            <p className="text-sm font-medium">Model answer</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feedback.model_answer}</p>
          </div>
        </div>
      )}
    </div>
  );
}

function CareerCoach() {
  const run = useServerFn(aiCareerCoach);
  const [question, setQuestion] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const res = await run({ data: { question } });
      setOut(res.answer);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const prompts = [
    "What roles should I target next with my experience?",
    "How do I negotiate a remote salary in USD?",
    "Which skills should I learn in the next 6 months?",
  ];

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <Label htmlFor="cc-q">Ask your career coach</Label>
      <Textarea id="cc-q" value={question} onChange={(e) => setQuestion(e.target.value)} rows={5} placeholder="Where should I take my career in the next two years?" className="mt-1.5" />
      <div className="mt-3 flex flex-wrap gap-2">
        {prompts.map((p) => (
          <button key={p} onClick={() => setQuestion(p)} className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:text-foreground">
            {p}
          </button>
        ))}
      </div>
      <Button variant="hero" className="mt-5" disabled={busy || !question.trim()} onClick={submit}>
        {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Compass className="mr-1.5 h-4 w-4" />}
        Get guidance
      </Button>
      <ResultPanel text={out} />
    </div>
  );
}

function ResumeOptimizer() {
  const run = useServerFn(aiOptimizeResume);
  const [cv, setCv] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<null | { ats_score: number; issues: string[]; keywords_missing: string[]; optimized_cv: string }>(null);

  const submit = async () => {
    setBusy(true);
    try {
      setRes(await run({ data: { cv, targetRole, jobDescription } }));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="ro-role">Target role</Label>
          <Input id="ro-role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Operations Manager" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="ro-jd">Job description (optional)</Label>
          <Input id="ro-jd" value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} placeholder="Paste key requirements" className="mt-1.5" />
        </div>
      </div>
      <div className="mt-4">
        <Label htmlFor="ro-cv">Your current CV text</Label>
        <Textarea id="ro-cv" value={cv} onChange={(e) => setCv(e.target.value)} rows={8} placeholder="Paste your CV here — we score it for ATS readability." className="mt-1.5" />
      </div>
      <Button variant="hero" className="mt-5" disabled={busy || !cv.trim()} onClick={submit}>
        {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Gauge className="mr-1.5 h-4 w-4" />}
        Optimise for ATS
      </Button>

      {res && (
        <div className="mt-6 space-y-5 rounded-2xl border border-border bg-muted/30 p-5">
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">ATS score</span>
              <span className="font-display text-2xl">{res.ats_score}<span className="text-sm text-muted-foreground">/100</span></span>
            </div>
            <Progress value={res.ats_score} className="mt-2" />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-sm font-medium">Issues to fix</p>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {res.issues.map((s) => <li key={s}>• {s}</li>)}
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium">Missing keywords</p>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {res.keywords_missing.map((s) => <li key={s}>• {s}</li>)}
              </ul>
            </div>
          </div>
          <ResultPanel text={res.optimized_cv} />
        </div>
      )}
    </div>
  );
}

function SkillsGap() {
  const run = useServerFn(aiSkillsGap);
  const [targetRole, setTargetRole] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<null | {
    readiness: number; have: string[]; missing: string[];
    learning_plan: Array<{ skill: string; how: string; weeks: number }>;
  }>(null);

  const submit = async () => {
    setBusy(true);
    try {
      setRes(await run({ data: { targetRole } }));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Label htmlFor="sg-role">Target role</Label>
          <Input id="sg-role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Product Manager" className="mt-1.5" />
        </div>
        <Button variant="hero" disabled={busy || !targetRole.trim()} onClick={submit}>
          {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Target className="mr-1.5 h-4 w-4" />}
          Analyse gap
        </Button>
      </div>

      {res && (
        <div className="mt-6 space-y-5 rounded-2xl border border-border bg-muted/30 p-5">
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Readiness</span>
              <span className="font-display text-2xl">{res.readiness}<span className="text-sm text-muted-foreground">%</span></span>
            </div>
            <Progress value={res.readiness} className="mt-2" />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-sm font-medium">You already have</p>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {res.have.map((s) => <li key={s}>• {s}</li>)}
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium">Gaps</p>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {res.missing.map((s) => <li key={s}>• {s}</li>)}
              </ul>
            </div>
          </div>
          <div>
            <p className="text-sm font-medium">Learning plan</p>
            <div className="mt-2 space-y-2">
              {res.learning_plan.map((p) => (
                <div key={p.skill} className="rounded-xl border border-border bg-background p-3 text-sm">
                  <p className="font-medium">{p.skill} <span className="text-muted-foreground">· {p.weeks} weeks</span></p>
                  <p className="mt-1 text-muted-foreground">{p.how}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SalaryBenchmark() {
  const run = useServerFn(aiSalaryRecommendation);
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [years, setYears] = useState("3");
  const [currency, setCurrency] = useState("USD");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<null | {
    currency: string; low: number; mid: number; high: number; period: string;
    notes: string[]; negotiation_tips: string[];
  }>(null);

  const submit = async () => {
    setBusy(true);
    try {
      setRes(await run({ data: { role, location, years: Number(years) || 0, currency } }));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const fmt = (n: number) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n);

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="sb-role">Role</Label>
          <Input id="sb-role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Frontend Engineer" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="sb-loc">Location</Label>
          <Input id="sb-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Lagos, Nigeria or Remote (EU)" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="sb-years">Years of experience</Label>
          <Input id="sb-years" type="number" min={0} value={years} onChange={(e) => setYears(e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="sb-cur">Currency</Label>
          <Input id="sb-cur" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} placeholder="USD" className="mt-1.5" />
        </div>
      </div>
      <Button variant="hero" className="mt-5" disabled={busy || !role.trim()} onClick={submit}>
        {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Coins className="mr-1.5 h-4 w-4" />}
        Benchmark salary
      </Button>

      {res && (
        <div className="mt-6 space-y-5 rounded-2xl border border-border bg-muted/30 p-5">
          <div className="grid gap-3 sm:grid-cols-3">
            {([["Low", res.low], ["Mid", res.mid], ["High", res.high]] as const).map(([label, val]) => (
              <div key={label} className="rounded-xl border border-border bg-background p-4">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
                <p className="mt-1 font-display text-xl">{res.currency} {fmt(val)}</p>
                <p className="text-xs text-muted-foreground">per {res.period}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="text-sm font-medium">Notes</p>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {res.notes.map((s) => <li key={s}>• {s}</li>)}
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium">Negotiation tips</p>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {res.negotiation_tips.map((s) => <li key={s}>• {s}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProGate() {

  return (
    <div className="rounded-2xl border border-border bg-card p-8 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-leaf-mint/60 text-leaf-deep">
        <Lock className="h-5 w-5" />
      </div>
      <h2 className="mt-4 font-display text-2xl">AI Studio is a Pro feature</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
        Upgrade to the Pro plan to unlock the AI CV builder, cover letter writer, interview practice with scored
        feedback and your personal career coach.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button asChild variant="hero"><Link to="/pricing">Upgrade to Pro</Link></Button>
        <Button asChild variant="outline"><Link to="/jobs">Browse jobs</Link></Button>
      </div>
    </div>
  );
}

function AiStudioPage() {
  const { user } = useAuth();
  const [tier, setTier] = useState<PlanTier | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const load = async () => {
      setTier(await fetchMyPlan());
      setChecking(false);
    };
    void load();
  }, [user?.id]);

  const allowed = isProTier(tier) || Boolean(user?.isSuperAdmin);

  if (checking) {
    return (
      <DashboardLayout role="talent" title="AI Studio" description="Your personal AI career team.">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />Checking your plan…
        </div>
      </DashboardLayout>
    );
  }

  if (!allowed) {
    return (
      <DashboardLayout role="talent" title="AI Studio" description="Your personal AI career team.">
        <ProGate />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      role="talent"
      title="AI Studio"
      description="Your personal AI career team — CV builder, cover letters, interview practice and coaching."
    >
      <Tabs defaultValue="cv">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="cv"><FileText className="mr-1.5 h-4 w-4" />CV Builder</TabsTrigger>
          <TabsTrigger value="letter"><Mail className="mr-1.5 h-4 w-4" />Cover Letter</TabsTrigger>
          <TabsTrigger value="interview"><MessageSquare className="mr-1.5 h-4 w-4" />Interview Practice</TabsTrigger>
          <TabsTrigger value="coach"><Compass className="mr-1.5 h-4 w-4" />Career Coach</TabsTrigger>
          <TabsTrigger value="ats"><Gauge className="mr-1.5 h-4 w-4" />Resume Optimizer</TabsTrigger>
          <TabsTrigger value="gap"><Target className="mr-1.5 h-4 w-4" />Skills Gap</TabsTrigger>
          <TabsTrigger value="salary"><Coins className="mr-1.5 h-4 w-4" />Salary Benchmark</TabsTrigger>
        </TabsList>
        <TabsContent value="cv" className="mt-6"><CvBuilder /></TabsContent>
        <TabsContent value="letter" className="mt-6"><CoverLetter /></TabsContent>
        <TabsContent value="interview" className="mt-6"><InterviewPractice /></TabsContent>
        <TabsContent value="coach" className="mt-6"><CareerCoach /></TabsContent>
        <TabsContent value="ats" className="mt-6"><ResumeOptimizer /></TabsContent>
        <TabsContent value="gap" className="mt-6"><SkillsGap /></TabsContent>
        <TabsContent value="salary" className="mt-6"><SalaryBenchmark /></TabsContent>

      </Tabs>
    </DashboardLayout>
  );
}
