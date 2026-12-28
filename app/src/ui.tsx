import { X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button as Base } from "./components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle } from "./components/ui/drawer";
import { Skeleton as Bone } from "./components/ui/skeleton";

export function Button({ children, tone = "plain", onClick, disabled, primary }: { children: ReactNode; tone?: "plain" | "go" | "bad"; onClick?: () => void; disabled?: boolean; primary?: boolean }) {
  const tones = { plain: "outline", go: "default", bad: "outline" } as const;
  return <Base variant={tones[tone]} data-primary={primary || undefined} disabled={disabled} onClick={onClick} type={undefined} className={`h-auto min-h-11 rounded-xl px-4 ${tone === "bad" ? "border-bad text-bad hover:text-bad" : ""}`}>{children}</Base>;
}

export const inputClass = "min-h-11 w-full min-w-0 rounded-lg border border-line bg-bg px-3 text-base";

export const toast = (text: string) => dispatchEvent(new CustomEvent("toast", { detail: text }));

/** A sheet from the bottom that can be dragged down to close (shadcn/ui Drawer, built on Vaul). */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <Drawer open={open} onOpenChange={setOpen} onAnimationEnd={(still) => { if (!still) onClose(); }} repositionInputs={false}>
      <DrawerContent aria-label={title} aria-describedby={undefined} className="mx-auto w-full md:max-w-md data-[vaul-drawer-direction=bottom]:max-h-[85dvh] data-[vaul-drawer-direction=bottom]:rounded-t-3xl">
        <div className="flex items-center justify-between px-4 pt-2">
          <DrawerTitle className="min-w-0 break-words font-medium">{title}</DrawerTitle>
          <DrawerClose aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full"><X size={18} /></DrawerClose>
        </div>
        <div className="min-h-0 overflow-auto overscroll-contain p-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
      </DrawerContent>
    </Drawer>
  );
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-side p-4">
      <h2 className="mb-3 text-sm font-medium text-dim">{title}</h2>
      {children}
    </section>
  );
}

export function Page({ children }: { children: ReactNode }) {
  return <div className="flex-1 overflow-auto"><div className="mx-auto grid max-w-3xl grid-cols-1 gap-4 p-4">{children}</div></div>;
}

/** For a change that cannot be taken back: the first tap asks, the second does it. */
export function Twice({ children, onClick, disabled }: { children: string; onClick: () => void; disabled?: boolean }) {
  const [sure, setSure] = useState(false);
  return <Button tone="bad" disabled={disabled} onClick={() => { setSure(!sure); if (sure) onClick(); }}>{sure ? `Confirm ${children.toLowerCase()}` : children}</Button>;
}

/** A moving line at the top while the server is doing what you asked. */
export function Progress() {
  const [on, setOn] = useState(false);
  useEffect(() => { const at = (e: Event) => setOn((e as CustomEvent<number>).detail > 0); addEventListener("sending", at); return () => removeEventListener("sending", at); }, []);
  return on ? <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden"><div className="h-full w-1/3 animate-bar bg-accent" /></div> : null;
}

/** Grey lines where words are about to appear. */
export function Skeleton({ lines = 3 }: { lines?: number }) {
  return <div aria-hidden className="grid gap-3">{Array.from({ length: lines }, (_, i) => <Bone key={i} className="h-4 rounded-full bg-card" style={{ width: `${90 - (i % 3) * 22}%` }} />)}</div>;
}
