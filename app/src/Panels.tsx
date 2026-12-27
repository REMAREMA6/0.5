import { useState, type ReactNode } from "react";
import { Actions, AllOps, type Op } from "./ops";
import type { Block } from "./panels";
import { server } from "./engine";
import { useLive, type Row } from "./live-data";
import { Card, Page } from "./ui";
import { plainly } from "./words";

function Rows({ block }: { block: Block }) {
  const { data, error } = useLive(block.from?.path);
  let rows: Row[] | undefined = (block.rows ?? []).map((label) => ({ label, params: {} }));
  if (server.live && block.from) rows = data === undefined ? undefined : block.from.pick(data);
  if (error) return <p role="alert" className="mb-3 break-words text-sm text-bad">{plainly(error)}</p>;
  if (!rows) return <p className="mb-3 text-sm text-dim">Loading…</p>;
  if (block.from && !rows.length) return <p className="mb-3 text-sm text-dim">Nothing yet.</p>;
  // A long list stays short: each entry opens to show what can be done with it.
  const fold = rows.length > 3;
  return <>{rows.map((r) => {
    const key = Object.values(r.params)[0] ?? r.label;
    const buttons = <Actions actions={block.row!} about={r.label} initial={r.params} />;
    return fold
      ? <details key={key} className="border-b border-line"><summary className="min-h-11 cursor-pointer break-all py-3 text-sm">{r.label}</summary><div className="pb-3">{buttons}</div></details>
      : <div key={key} className="mb-3 border-b border-line pb-3"><p className="mb-2 break-all font-mono text-sm">{r.label}</p>{buttons}</div>;
  })}</>;
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return <>{blocks.map((block) => (
    <Card key={block.title} title={block.title}>
      {block.note && <p className="mb-3 text-sm text-dim">{block.note}</p>}
      {!!block.row?.length && <Rows block={block} />}
      {!!block.actions?.length && <Actions actions={block.actions} />}
    </Card>
  ))}</>;
}

/** A screen with a row of sections; every screen ends with the full operation list. */
export function Tabs({ sections, ops }: { sections: Record<string, ReactNode>; ops: Op[] }) {
  const names = [...Object.keys(sections), "Advanced"];
  const [tab, setTab] = useState(names[0]);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div role="tablist" className="flex shrink-0 flex-wrap gap-2 px-4 pb-2">
        {names.map((n) => <button key={n} role="tab" aria-selected={n === tab} onClick={() => setTab(n)} className={`min-h-11 shrink-0 rounded-full border px-4 text-sm ${n === tab ? "border-accent text-accent" : "border-line text-dim"}`}>{n}</button>)}
      </div>
      <Page key={tab}>{tab === "Advanced" ? <Card title="All operations"><AllOps ops={ops} /></Card> : sections[tab]}</Page>
    </div>
  );
}
