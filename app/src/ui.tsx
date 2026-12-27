import { X } from "lucide-react";
import { useState, type ReactNode } from "react";

export function Button({ children, tone = "plain", onClick, disabled, primary }: { children: ReactNode; tone?: "plain" | "go" | "bad"; onClick?: () => void; disabled?: boolean; primary?: boolean }) {
  const tones = { plain: "bg-card border-line", go: "bg-accent border-accent text-bg font-medium", bad: "border-bad text-bad" };
  return <button data-primary={primary || undefined} disabled={disabled} onClick={onClick} className={`min-h-11 whitespace-nowrap rounded-lg border px-4 text-sm disabled:opacity-40 ${tones[tone]}`}>{children}</button>;
}

export const inputClass = "min-h-11 w-full min-w-0 rounded-lg border border-line bg-bg px-3 text-base";

export const toast = (text: string) => dispatchEvent(new CustomEvent("toast", { detail: text }));

/** Bottom sheet on a phone, centred box on a PC. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/60 md:items-center" onClick={onClose}>
      <div role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()} className="max-h-[80vh] w-full overflow-auto rounded-t-2xl border border-line bg-side p-4 md:max-w-md md:rounded-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="min-w-0 break-words font-medium">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="grid size-11 shrink-0 place-items-center"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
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
