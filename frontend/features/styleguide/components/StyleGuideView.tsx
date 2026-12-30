import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { Alert } from "@/components/ui/Alert";
import { AuroraBackground } from "@/components/ui/AuroraBackground";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EyebrowLabel } from "@/components/ui/EyebrowLabel";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { Input } from "@/components/ui/Input";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { Select } from "@/components/ui/Select";
import { SignalMark } from "@/components/ui/SignalMark";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { Textarea } from "@/components/ui/Textarea";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { DrawerDemo } from "./DrawerDemo";
import { ModalDemo } from "./ModalDemo";

function Section({ title, eyebrow, children }: { title: string; eyebrow: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t border-border-subtle pt-10">
      <div>
        <EyebrowLabel rule>{eyebrow}</EyebrowLabel>
        <h2 className="mt-2 text-heading-5 font-semibold tracking-heading text-fg">{title}</h2>
      </div>
      {children}
    </section>
  );
}

const COLORS = [
  { name: "brand-500", className: "bg-[var(--color-brand-500)]" },
  { name: "brand-300", className: "bg-[var(--color-brand-300)]" },
  { name: "signal-500", className: "bg-[var(--color-signal-500)]" },
  { name: "signal-300", className: "bg-[var(--color-signal-300)]" },
  { name: "ink-900", className: "bg-[var(--color-ink-900)]" },
  { name: "ink-300", className: "bg-[var(--color-ink-300)]" },
  { name: "surface", className: "bg-surface border border-border-subtle" },
  { name: "page", className: "bg-page border border-border-subtle" },
  { name: "success", className: "bg-success" },
  { name: "warning", className: "bg-warning" },
  { name: "error", className: "bg-error" },
  { name: "signal", className: "bg-signal" },
];

const TYPE_SCALE = [
  { label: "Heading 1", className: "text-heading-1" },
  { label: "Heading 3", className: "text-heading-3" },
  { label: "Heading 5", className: "text-heading-5" },
  { label: "Title large", className: "text-title-large" },
  { label: "Body large", className: "text-body-large" },
  { label: "Body small", className: "text-body-small" },
  { label: "Caption", className: "text-caption" },
];

const GLASS_TIERS = [
  { tier: 0 as const, name: "glass-0 · page wash" },
  { tier: 1 as const, name: "glass-1 · cards" },
  { tier: 2 as const, name: "glass-2 · raised / popover" },
  { tier: 3 as const, name: "glass-3 · modal / overlay" },
  { tier: "inset" as const, name: "glass-inset · inputs / wells" },
];

export function StyleGuideView() {
  return (
    <div className="relative flex min-h-dvh flex-col">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <AuroraBackground shader />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 px-4 pt-10 sm:px-6 lg:px-8">
        <div>
          <EyebrowLabel rule>Design system v2</EyebrowLabel>
          <h1 className="display mt-2 text-heading-3 font-semibold text-fg">Signal Glass</h1>
          <p className="mt-1 max-w-xl text-body-medium text-fg-muted">
            Living style guide: tokens, glass tiers, components, motion and the Signal motif,
            in both themes.
          </p>
        </div>
        <ThemeToggle />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8">
        <Section eyebrow="Foundations" title="Color">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {COLORS.map((color) => (
              <div key={color.name} className="flex flex-col gap-1.5">
                <div className={`h-14 rounded-[var(--radius-lg)] ${color.className}`} />
                <span className="text-caption text-fg-muted">{color.name}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section eyebrow="Brand" title="Logo">
          <GlassPanel tier={1} edgeLight className="flex flex-wrap items-center justify-between gap-4 p-5">
            <Logo href="/styleguide" />
            <span className="text-caption text-fg-muted">
              Dark-stroke file on light surfaces, white-stroke file in dark mode (CSS swap)
            </span>
          </GlassPanel>
        </Section>

        <Section eyebrow="Foundations" title="Type scale">
          <div className="flex flex-col gap-4">
            {TYPE_SCALE.map((type) => (
              <div key={type.label} className="flex items-baseline gap-6">
                <span className="w-28 shrink-0 text-caption text-fg-muted">{type.label}</span>
                <span className={`${type.className} display font-semibold text-fg`}>Discovery Hub</span>
              </div>
            ))}
            <div className="flex items-baseline gap-6">
              <span className="w-28 shrink-0 text-caption text-fg-muted">Tabular data</span>
              <span className="tabular text-title-medium text-fg">1,204 · 98.6% · 2026-12-11</span>
            </div>
          </div>
        </Section>

        <Section eyebrow="Surfaces" title="Glass tiers">
          <div className="grid gap-4 sm:grid-cols-2">
            {GLASS_TIERS.map((tier) => (
              <GlassPanel key={tier.name} tier={tier.tier} grain className="flex min-h-24 flex-col justify-end p-4">
                <span className="text-body-small font-semibold text-fg">{tier.name}</span>
                <span className="text-caption text-fg-muted">backdrop blur · saturate · edge light · grain</span>
              </GlassPanel>
            ))}
          </div>
        </Section>

        <Section eyebrow="Components" title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="subtle">Subtle</Button>
            <Button variant="brand">Brand</Button>
            <Button variant="glass">Glass</Button>
            <Button variant="link">Link</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="xs">Extra small</Button>
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <Button size="icon" aria-label="Add">
              +
            </Button>
          </div>
        </Section>

        <Section eyebrow="Components" title="Badges and feedback">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">Brand</Badge>
            <Badge tone="neutral">Neutral</Badge>
            <Badge tone="success">Success</Badge>
            <Badge tone="warning">Warning</Badge>
            <Badge tone="error">Error</Badge>
            <Badge tone="violet">Violet</Badge>
            <Badge tone="signal">Signal</Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Alert tone="error">The BRD run failed. Check the source files and retry.</Alert>
            <Alert tone="warning">Some evidence is missing for this checkpoint.</Alert>
            <Alert tone="success">PRD generated successfully.</Alert>
            <Alert tone="info">Answers are waiting for review.</Alert>
          </div>
          <div className="flex items-center gap-4">
            <Spinner label="Loading" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="flex items-center gap-6">
            <ProgressRing value={72} label="72% reviewed" size="sm">
              <span aria-hidden="true" className="text-caption font-semibold text-accent">
                72%
              </span>
            </ProgressRing>
            <ProgressRing value={40} label="40% reviewed">
              <span aria-hidden="true" className="text-title-medium font-semibold text-fg">
                40%
              </span>
            </ProgressRing>
          </div>
        </Section>

        <Section eyebrow="Components" title="Inputs">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input placeholder="Default input" aria-label="Default input" />
            <Input placeholder="Invalid input" invalid aria-label="Invalid input" />
            <Select aria-label="Select">
              <option>Option one</option>
              <option>Option two</option>
            </Select>
            <Select aria-label="Invalid select" invalid>
              <option>Invalid select</option>
            </Select>
            <Textarea placeholder="Notes…" aria-label="Notes" className="sm:col-span-2" />
          </div>
        </Section>

        <Section eyebrow="Components" title="Cards and dialogs">
          <div className="flex flex-wrap items-center gap-3">
            <Badge tone="brand" size="md" shape="pill" dot>Brand pill with dot</Badge>
            <Badge tone="success" size="md" shape="pill" dot>Success pill</Badge>
            <Badge tone="warning" shape="pill">Warning pill</Badge>
            <Badge tone="error">Error chip</Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-5">
              <h3 className="text-title-small font-semibold text-fg">Card surface</h3>
              <p className="mt-1 text-body-medium text-fg-muted">
                Solid surface for dense content. Atmosphere stays at the edges.
              </p>
            </Card>
            <GlassPanel tier={1} edgeLight className="p-5">
              <h3 className="text-title-small font-semibold text-fg">Glass card</h3>
              <p className="mt-1 text-body-medium text-fg-muted">
                Raised only when it sits above something worth seeing.
              </p>
            </GlassPanel>
          </div>
          <ModalDemo />
          <DrawerDemo />
        </Section>

        <Section eyebrow="Signature" title="The Signal">
          <div className="flex flex-wrap items-center gap-8">
            <div className="flex items-center gap-3">
              <SignalMark className="size-8" />
              <span className="text-body-medium text-fg-muted">Base</span>
            </div>
            <div className="flex items-center gap-3">
              <SignalMark glow className="size-8" />
              <span className="text-body-medium text-fg-muted">Glow (AI / success)</span>
            </div>
            <div className="ai-glow flex items-center gap-2 rounded-control bg-surface px-4 py-2">
              <SignalMark />
              <span className="text-body-small font-medium text-fg">Generating…</span>
            </div>
          </div>
        </Section>

        <Section eyebrow="Motion" title="Choreography tokens">
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["instant", "80ms"],
              ["fast", "120ms"],
              ["base", "180ms"],
              ["moderate", "240ms"],
              ["slow", "320ms"],
              ["deliberate", "480ms"],
            ].map(([name, value]) => (
              <div key={name} className="flex items-center justify-between rounded-control border border-border-subtle px-4 py-2">
                <span className="text-body-small text-fg">{name}</span>
                <span className="tabular text-caption text-fg-muted">{value}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="motion-rise-in rounded-control bg-surface-brand-subtle px-4 py-2 text-body-small text-fg">
              rise-in
            </div>
            <div className="motion-scale-in rounded-control bg-signal-muted px-4 py-2 text-body-small text-fg">
              scale-in
            </div>
            <div className="pressable rounded-control bg-surface px-4 py-2 text-body-small text-fg shadow-[var(--elevation-1)]">
              press me
            </div>
          </div>
          <p className="text-caption text-fg-muted">
            All motion reduces to a fade or an instant state under prefers-reduced-motion.
          </p>
        </Section>
      </main>
    </div>
  );
}
