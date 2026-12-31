import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { MessageSquare, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/dashboard-layout";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import {
  fetchConversations, fetchMessages, fetchParticipantNames, sendMessage,
  type Conversation, type Message,
} from "@/lib/messaging";
import { notify } from "@/lib/notifications";

export const Route = createFileRoute("/messages")({
  head: () => ({
    meta: [
      { title: "Messages — LEAF" },
      { name: "description", content: "Direct conversations between recruiters and candidates on LEAF." },
      { property: "og:title", content: "Messages — LEAF" },
      { property: "og:description", content: "Recruiter and candidate messaging inside LEAF." },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { c?: string } => (typeof s.c === "string" ? { c: s.c } : {}),
  component: MessagesPage,
});

function MessagesPage() {
  const { user } = useAuth();
  const { c: requested } = Route.useSearch();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [activeId, setActiveId] = useState<string | null>(requested ?? null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const convos = await fetchConversations();
        if (cancelled) return;
        setConversations(convos);
        setActiveId((prev) => prev ?? convos[0]?.id ?? null);
        const ids = Array.from(new Set(convos.flatMap((c) => [c.employer_id, c.candidate_id])));
        setNames(await fetchParticipantNames(ids));
      } catch (e) {
        if (!cancelled) toast.error(e instanceof Error ? e.message : "Could not load conversations");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!activeId) return;
    let cancelled = false;
    const load = async () => {
      try {
        const rows = await fetchMessages(activeId);
        if (!cancelled) setMessages(rows);
      } catch { /* transient */ }
    };
    void load();
    const timer = setInterval(load, 8000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [activeId]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [messages.length]);

  const active = useMemo(() => conversations.find((c) => c.id === activeId) ?? null, [conversations, activeId]);

  const counterpartId = active && user ? (active.employer_id === user.id ? active.candidate_id : active.employer_id) : null;

  const handleSend = async () => {
    if (!user || !activeId || !draft.trim()) return;
    setSending(true);
    try {
      await sendMessage(activeId, user.id, draft.trim());
      setDraft("");
      setMessages(await fetchMessages(activeId));
      if (counterpartId) {
        void notify({
          userId: counterpartId,
          type: "message",
          title: `New message from ${user.name}`,
          body: draft.trim().slice(0, 140),
          link: "/messages",
        });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Message failed to send");
    } finally {
      setSending(false);
    }
  };

  return (
    <DashboardLayout title="Messages" description="Direct conversations with recruiters and candidates.">
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading conversations…
        </div>
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No messages yet"
          description="When a recruiter or candidate starts a conversation, it will appear here."
        />
      ) : (
        <div className="grid lg:grid-cols-[300px_1fr] gap-4">
          <div className="rounded-2xl border border-border bg-card p-2 max-h-[70vh] overflow-y-auto">
            {conversations.map((c) => {
              const other = user?.id === c.employer_id ? c.candidate_id : c.employer_id;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveId(c.id)}
                  className={`w-full text-left rounded-xl px-3 py-3 transition-colors ${
                    c.id === activeId ? "bg-primary/10 text-primary" : "hover:bg-muted"
                  }`}
                >
                  <p className="text-sm font-medium truncate">{names[other] ?? "LEAF user"}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {c.subject ?? "Conversation"} · {new Date(c.last_message_at).toLocaleDateString()}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-border bg-card flex flex-col min-h-[60vh]">
            <div className="border-b border-border px-5 py-4">
              <p className="font-display text-lg">
                {counterpartId ? names[counterpartId] ?? "LEAF user" : "Conversation"}
              </p>
              {active?.subject && <p className="text-xs text-muted-foreground">{active.subject}</p>}
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[50vh]">
              {messages.length === 0 && (
                <p className="text-sm text-muted-foreground">No messages in this conversation yet.</p>
              )}
              {messages.map((m) => {
                const mine = m.sender_id === user?.id;
                return (
                  <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${
                        mine ? "bg-primary text-primary-foreground" : "bg-muted"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{m.body}</p>
                      <p className={`mt-1 text-[10px] ${mine ? "opacity-70" : "text-muted-foreground"}`}>
                        {new Date(m.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottom} />
            </div>
            <div className="border-t border-border p-3 flex gap-2">
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void handleSend(); } }}
                placeholder="Write a message…"
              />
              <Button variant="hero" onClick={() => void handleSend()} disabled={sending || !draft.trim()}>
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
