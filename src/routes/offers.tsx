import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FileSignature, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/dashboard-layout";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { fetchOffersForCandidate, respondToOffer, type Offer } from "@/lib/offers";
import { notify } from "@/lib/notifications";
import { formatMoney, humanize } from "@/lib/workforce";

export const Route = createFileRoute("/offers")({
  head: () => ({
    meta: [
      { title: "My offers — LEAF" },
      { name: "description", content: "Review, accept or decline job offers sent to you through LEAF." },
      { property: "og:title", content: "My offers — LEAF" },
      { property: "og:description", content: "Accept or decline your LEAF job offers." },
    ],
  }),
  component: OffersPage,
});

const statusTone: Record<string, string> = {
  sent: "bg-primary/10 text-primary",
  accepted: "bg-emerald-500/10 text-emerald-600",
  declined: "bg-destructive/10 text-destructive",
  withdrawn: "bg-muted text-muted-foreground",
  expired: "bg-muted text-muted-foreground",
};

function OffersPage() {
  const { user } = useAuth();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async (uid: string) => {
    try {
      setOffers(await fetchOffersForCandidate(uid));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load offers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (user) void load(user.id); }, [user?.id]);

  const respond = async (offer: Offer, status: "accepted" | "declined") => {
    if (!user) return;
    setBusy(offer.id);
    try {
      await respondToOffer(offer.id, status);
      void notify({
        userId: offer.employer_id,
        type: "offer",
        title: `${user.name} ${status} your offer`,
        body: offer.job_title,
        link: "/company/offers",
      });
      toast.success(status === "accepted" ? "Offer accepted 🎉" : "Offer declined");
      await load(user.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update offer");
    } finally {
      setBusy(null);
    }
  };

  return (
    <DashboardLayout role="talent" title="My offers" description="Offers sent to you by employers on LEAF.">
      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading offers…
        </div>
      ) : offers.length === 0 ? (
        <EmptyState
          icon={FileSignature}
          title="No offers yet"
          description="Keep applying — offers from employers will show up here with full salary and start-date details."
        />
      ) : (
        <div className="space-y-4">
          {offers.map((o) => (
            <div key={o.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg">{o.job_title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {formatMoney(o.salary_amount, o.currency)} · {humanize(o.pay_frequency)} · {humanize(o.employment_type)}
                  </p>
                  {o.start_date && (
                    <p className="text-sm text-muted-foreground">Start date: {new Date(o.start_date).toLocaleDateString()}</p>
                  )}
                </div>
                <Badge className={statusTone[o.status] ?? ""} variant="secondary">{humanize(o.status)}</Badge>
              </div>
              {o.message && <p className="mt-4 whitespace-pre-wrap text-sm">{o.message}</p>}
              {o.status === "sent" && (
                <div className="mt-5 flex gap-2">
                  <Button variant="hero" disabled={busy === o.id} onClick={() => void respond(o, "accepted")}>
                    Accept offer
                  </Button>
                  <Button variant="outline" disabled={busy === o.id} onClick={() => void respond(o, "declined")}>
                    Decline
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
