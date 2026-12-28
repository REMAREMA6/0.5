import { Check, ChevronDown, Search } from "lucide-react";
import { useState } from "react";
import { inputClass, Sheet } from "./ui";

export type Choice = { value: string; label: string; group?: string; note?: string };

/** A small chip that opens a list from the bottom, searchable when it is long. */
export function Picker({ title, value, choices, onPick, className = "" }: { title: string; value: string; choices: Choice[]; onPick: (value: string) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState("");
  const chosen = choices.find((c) => c.value === value);
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = choices.filter((c) => words.every((w) => `${c.label} ${c.group ?? ""} ${c.value}`.toLowerCase().includes(w)));
  const close = () => { setOpen(false); setFind(""); };
  return (
    <>
      <button type="button" aria-label={title} onClick={() => setOpen(true)} className={`flex min-h-11 min-w-0 items-center gap-1 rounded-full px-3 text-sm text-dim ${className}`}>
        <span className="truncate">{chosen?.label ?? title}</span><ChevronDown size={14} className="shrink-0" />
      </button>
      {open && (
        <Sheet title={title} onClose={close}>
          {choices.length > 8 && (
            <label className="relative mb-2 block"><Search size={16} className="absolute left-3 top-3.5 text-dim" />
              <input aria-label={`Search ${title.toLowerCase()}s`} placeholder="Search" value={find} onChange={(e) => setFind(e.target.value)} className={`${inputClass} pl-9`} />
            </label>
          )}
          {shown.map((c, i) => (
            <div key={c.value}>
              {c.group && c.group !== shown[i - 1]?.group && <p className="px-3 pb-1 pt-4 text-xs text-dim">{c.group}</p>}
              <button type="button" data-value={c.value} aria-pressed={c.value === value} onClick={() => { onPick(c.value); close(); }} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 text-left hover:bg-card">
                <span className="min-w-0 break-words">{c.label}{c.note && <span className="block break-all text-xs text-dim">{c.note}</span>}</span>
                {c.value === value && <Check size={18} className="shrink-0 text-accent" />}
              </button>
            </div>
          ))}
          {!shown.length && <p className="p-3 text-sm text-dim">Nothing matches.</p>}
        </Sheet>
      )}
    </>
  );
}
