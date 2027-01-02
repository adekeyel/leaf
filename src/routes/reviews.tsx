import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site-layout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/plans";

export const Route = createFileRoute("/reviews")({
  head: () => ({ meta: [{ title: "User reviews — LEAF" }, { name: "description", content: "What job seekers and employers say about LEAF." }] }),
  component: Reviews,
});

type Review = { name: string; rating: number; comment: string; created_at: string };
const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

function Reviews() {
  const { user } = useAuth();
  const [list, setList] = useState<Review[]>([]);
  const [f, setF] = useState({ name: "", rating: 5, comment: "" });
  const box = "w-full rounded-md border border-input bg-background p-3 text-sm";

  useEffect(() => {
    void db.from("site_reviews").select("name,rating,comment,created_at").eq("approved", true).order("created_at", { ascending: false }).limit(100)
      .then(({ data }: any) => setList(data ?? []));
  }, []);
  useEffect(() => {
    if (user?.id) void db.from("site_reviews").select("name,rating,comment").eq("user_id", user.id).maybeSingle().then(({ data }: any) => data && setF(data));
  }, [user?.id]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await db.from("site_reviews").upsert({ ...f, user_id: user!.id, approved: false });
    if (error) toast.error(error.message);
    else toast.success("Thank you. Your review will show once it is checked.");
  };
  const average = list.length ? (list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1) : null;

  return (
    <SiteLayout>
      <div className="container-leaf max-w-3xl py-12 space-y-6">
        <h1 className="text-3xl">User reviews</h1>
        {average && <p><span className="text-xl text-primary">{average} / 5</span> from {list.length} review{list.length > 1 ? "s" : ""}</p>}
        {user ? (
          <form onSubmit={send} className="grid gap-3 rounded-2xl border border-border bg-card p-5">
            <input required minLength={2} maxLength={60} aria-label="Your name" placeholder="Your name as shown" className={box} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <select aria-label="Rating" className={box} value={f.rating} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{stars(n)}</option>)}
            </select>
            <textarea required minLength={5} maxLength={500} rows={4} aria-label="Review" placeholder="Tell others about your experience" className={box} value={f.comment} onChange={(e) => setF({ ...f, comment: e.target.value })} />
            <Button variant="hero">Send review</Button>
          </form>
        ) : <p><Link to="/signin" className="text-primary">Sign in</Link> to leave a review.</p>}
        {list.map((r, i) => (
          <article key={i} className="rounded-xl border border-border bg-card p-5">
            <p className="text-primary" aria-label={`${r.rating} out of 5`}>{stars(r.rating)}</p>
            <p className="mt-1">{r.comment}</p>
            <p className="mt-2 text-xs text-muted-foreground">{r.name} · {new Date(r.created_at).toLocaleDateString()}</p>
          </article>
        ))}
        {list.length === 0 && <p className="text-muted-foreground">No reviews yet.</p>}
      </div>
    </SiteLayout>
  );
}
