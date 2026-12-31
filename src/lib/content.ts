import { useEffect, useState } from "react";
import { db } from "@/lib/plans";

// Original wording. The admin's saved changes are layered on top.
export const DEFAULTS = {
  home: {
  "headline": "Hire smarter.",
  "headline_accent": "Work greener.",
  "intro": "LEAF is a global, AI-powered recruitment and workforce management platform — from sourcing and interviews to payroll, onboarding and the full employee lifecycle.",
  "companies_heading": "Hire, pay and grow your team — anywhere.",
  "companies_text": "Post jobs, manage recruiters, run payroll in any currency, and oversee your entire workforce from one source of truth.",
  "talent_heading": "Find greener pastures. Grow your career.",
  "talent_text": "AI-built CVs, interview practice, smart job matching and end-to-end employment — all in one app."
},
  faq: {
  "questions": "## General\nQ: What is LEAF?\nA: LEAF is an AI-powered recruitment and workforce management platform that connects employers with talent while providing workforce administration, payroll support, and intelligent career tools.\nQ: Is LEAF available internationally?\nA: Yes. LEAF is designed to support employers and professionals across multiple countries and industries.\n\n## Job Seekers\nQ: Is account registration free?\nA: Yes. Job seekers can create accounts and apply for opportunities without subscription fees.\nQ: Can I apply for unlimited jobs?\nA: Yes. LEAF does not impose application limits on standard job seekers.\nQ: What benefits does Premium provide?\nA: Premium subscribers gain access to AI-powered services including resume creation, cover letter generation, interview preparation, career coaching, and intelligent job recommendations.\nQ: Can skilled trades and non-professional workers use LEAF?\nA: Yes. LEAF supports all legitimate occupations, including skilled trades, domestic services, hospitality, construction, tailoring, cleaning, carpentry, mechanics, and many other fields.\n\n## Employers\nQ: How do I register my company?\nA: Companies can create organizational accounts and complete verification procedures through the employer onboarding process.\nQ: Can multiple recruiters manage one company account?\nA: Yes. Organizations may create recruiter accounts and assign permissions based on internal roles and responsibilities.\nQ: Does LEAF provide staffing services?\nA: Yes. LEAF offers recruitment, onboarding, workforce management, and staffing solutions depending on organizational requirements.\n\n## Security\nQ: How does LEAF protect users?\nA: We implement verification processes, moderation systems, security controls, and fraud prevention mechanisms to maintain a safe platform.\nQ: How can I report suspicious activities?\nA: Users may report fraud, impersonation, or policy violations through our Trust and Safety channels.\n\n## Support\nQ: How do I contact customer support?\nA: Support requests can be submitted through the Support Center or the contact form.\nQ: How long does it take to receive assistance?\nA: Response times vary depending on request complexity, but we strive to address enquiries as quickly and professionally as possible."
},
  footer: {
  "blurb": "LEAF is an AI-native recruitment, workforce and payroll platform for global teams. A product of 4GO Technology LTD.",
  "columns": "## Product\nPlatform | /platform\nAI Suite | /ai\nPricing | /pricing\n## Solutions\nFor Companies | /companies\nFor Talent | /talent\n## Company\nAbout LEAF | /about\nCareers | /careers\nContact | /contact\n## Support\nHelp Center | /help\nFAQ | /faq\nSupport Center | /support"
},
  contact: {
  "cards": "General Enquiries | Questions about LEAF, our services, or platform features.\nCustomer Support | Help with accounts, applications, subscriptions, or technical issues.\nBusiness Partnerships | Strategic partnerships, collaborations, and business opportunities.\nEnterprise Solutions | Workforce management, recruitment outsourcing, and large-scale staffing.\nMedia Enquiries | Press and media organizations may reach our communications team.\nCareer Opportunities | Submit employment-related enquiries and applications.\nReport Abuse or Fraud | Fake job postings, impersonation, or policy violations. All reports are confidential."
},
};
export type Section = keyof typeof DEFAULTS;

export const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
export const pairs = (s: string) => lines(s).map((l) => l.split("|").map((x) => x.trim()));

export function useContent<K extends Section>(key: K): (typeof DEFAULTS)[K] {
  const [value, setValue] = useState(DEFAULTS[key]);
  useEffect(() => {
    void db.from("site_content").select("data").eq("key", key).maybeSingle()
      .then(({ data }: { data: { data: object } | null }) => data && setValue({ ...DEFAULTS[key], ...data.data }));
  }, [key]);
  return value;
}
