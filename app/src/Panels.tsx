import { useState, type ReactNode } from "react";
import { Actions, AllOps, type Op } from "./ops";
import type { Block } from "./panels";
import { Card, Page } from "./ui";

export function Blocks({ blocks }: { blocks: Block[] }) {
  return <>{blocks.map((block) => (
    <Card key={block.title} title={block.title}>
      {block.note && <p className="mb-3 text-sm text-dim">{block.note}</p>}
      {block.rows?.map((r) => <div key={r} className="mb-3 border-b border-line pb-3"><p className="mb-2 break-all font-mono text-sm">{r}</p><Actions actions={block.row!} about={r} /></div>)}
      {!!block.actions?.length && <Actions actions={block.actions} />}
    </Card>
  ))}</>;
}

/** A screen with a row of sections; every screen ends with the full operation list. */
export function Tabs({ sections, ops }: { sections: Record<string, ReactNode>; ops: Op[] }) {
  const names = [...Object.keys(sections), "All operations"];
  const [tab, setTab] = useState(names[0]);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div role="tablist" className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-2">
        {names.map((n) => <button key={n} role="tab" aria-selected={n === tab} onClick={() => setTab(n)} className={`min-h-11 shrink-0 rounded-full border px-4 text-sm ${n === tab ? "border-accent text-accent" : "border-line text-dim"}`}>{n}</button>)}
      </div>
      <Page key={tab}>{tab === "All operations" ? <Card title="All operations"><AllOps ops={ops} /></Card> : sections[tab]}</Page>
    </div>
  );
}
