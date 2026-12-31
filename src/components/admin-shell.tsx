import { Link } from "@tanstack/react-router";
import { ArrowLeft, BarChart3, Briefcase, Building2, CreditCard, FileCheck, FileText, Inbox, Megaphone, ScrollText, Users } from "lucide-react";

const NAV = [
  ["overview", "Overview", BarChart3], ["plans", "Plans", CreditCard], ["cac", "CAC approvals", FileCheck],
  ["users", "Users", Users], ["companies", "Companies", Building2], ["jobs", "Jobs", Briefcase],
  ["applications", "Applications", FileText], ["content", "Site content", ScrollText], ["builder", "Page builder", FileText], ["pagetext", "Page text", FileText], ["pages", "Pages", FileText], ["messages", "Messages", Inbox], ["broadcast", "Broadcast", Megaphone], ["audit", "Audit log", ScrollText],
] as const;

export function AdminShell({ tab, onTab, pending, children }: { tab: string; onTab: (t: string) => void; pending: number; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/40 md:grid md:grid-cols-[230px_1fr]">
      <aside className="bg-foreground text-background p-3 md:sticky md:top-0 md:h-screen flex md:flex-col gap-1 overflow-x-auto">
        <p className="hidden md:block px-3 py-4 font-display text-lg">LEAF Admin</p>
        {NAV.map(([id, label, Icon]) => (
          <button key={id} onClick={() => onTab(id)} aria-current={tab === id}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm whitespace-nowrap ${tab === id ? "bg-background text-foreground font-medium" : "opacity-75 hover:opacity-100 hover:bg-background/10"}`}>
            <Icon className="h-4 w-4" />{label}
            {id === "cac" && pending > 0 && <span className="ml-auto rounded-full bg-primary text-primary-foreground px-2 text-xs">{pending}</span>}
          </button>
        ))}
        <Link to="/dashboard" className="md:mt-auto flex items-center gap-3 px-3 py-2 text-sm whitespace-nowrap opacity-75"><ArrowLeft className="h-4 w-4" />Back to site</Link>
      </aside>
      <main className="min-w-0 p-4 md:p-8">
        <h1 className="text-2xl mb-6">{NAV.find((n) => n[0] === tab)?.[1]}</h1>
        {children}
      </main>
    </div>
  );
}
