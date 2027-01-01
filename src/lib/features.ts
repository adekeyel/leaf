import { useEffect, useState } from "react";
import { db } from "@/lib/plans";

export const FEATURES: Record<"company" | "talent", Array<[string, string]>> = {
  company: [["post_jobs", "Post jobs"], ["candidates", "Candidates"], ["pipeline", "Hiring pipeline"], ["interviews", "Interviews"], ["offers", "Offers"],
    ["messaging", "Messaging"], ["workforce", "Workforce"], ["lifecycle", "Employee lifecycle"], ["leave", "Leave"], ["payroll", "Payroll"],
    ["analytics", "Analytics"], ["recruiter_seats", "Recruiter seats"], ["ai_tools", "AI tools"]],
  talent: [["ai_tools", "AI tools and CV auto-fill"], ["multi_cv", "Three CVs"], ["match_alerts", "Job match alerts"]],
};

const PATHS: Record<string, string> = {
  "/company/jobs": "post_jobs", "/company/candidates": "candidates", "/company/pipeline": "pipeline", "/interviews": "interviews",
  "/company/offers": "offers", "/messages": "messaging", "/company/workforce": "workforce", "/company/lifecycle": "lifecycle",
  "/company/leave": "leave", "/company/payroll": "payroll", "/company/analytics": "analytics", "/company/seats": "recruiter_seats",
};

/** Which pages the signed-in person's plan leaves out. */
export function useLocked(role: string) {
  const [mine, setMine] = useState<string[] | null>(null);
  useEffect(() => { void db.rpc("my_features").then(({ data }: any) => setMine(data ?? null)); }, []);
  return (path: string) => {
    if (!mine) return false;
    if (role === "company") {
      // Nothing bought yet: every workspace page asks for a plan
      if (mine.length === 0) return path === "/company" || path.startsWith("/company/") || path === "/interviews" || path === "/messages";
      const hit = Object.keys(PATHS).find((p) => path === p || path.startsWith(`${p}/`));
      return !!hit && !mine.includes(PATHS[hit]);
    }
    return path.startsWith("/ai-studio") && !mine.includes("ai_tools");
  };
}
