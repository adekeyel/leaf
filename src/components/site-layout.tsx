import type { ReactNode } from "react";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { useAddedSections } from "./added-sections";
import { Blocks } from "./block-page";
import { EditableText } from "./editable-text";

interface Props {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  children?: ReactNode;
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const added = useAddedSections();
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="flex-1">
        <EditableText>{children}</EditableText>
        <Blocks blocks={added} />
      </main>
      <SiteFooter />
    </div>
  );
}

export function PageHero({ eyebrow, title, description, children }: Props) {
  return (
    <section className="relative overflow-hidden border-b border-border/60">
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-leaf-mint/40 via-background to-accent/15" />
        <div className="absolute -top-32 -right-24 h-96 w-96 rounded-full bg-primary/15 blur-3xl" />
      </div>
      <div className="container-leaf py-20 md:py-28 max-w-4xl">
        {eyebrow && <p className="text-sm font-medium text-primary">{eyebrow}</p>}
        <h1 className="mt-3 text-4xl md:text-6xl leading-[1.05]">{title}</h1>
        {description && <p className="mt-6 text-lg text-muted-foreground max-w-2xl">{description}</p>}
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}
