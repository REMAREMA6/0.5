import { ChevronRight, GitBranch, Undo2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Actions } from "./ops";
import { Button, toast } from "./ui";

export type Demo = "new" | "running" | "approval" | "question" | "done" | "model-limit" | "stopped" | "rejected";

function Step({ label, detail }: { label: string; detail: string }) {
  return (
    <details className="group rounded-lg border border-line">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm text-dim">
        <ChevronRight size={16} className="shrink-0 group-open:rotate-90" /><span className="truncate">{label}</span>
      </summary>
      <pre className="overflow-auto border-t border-line p-3 text-xs">{detail}</pre>
    </details>
  );
}

function Ask({ title, children }: { title: string; children: ReactNode }) {
  return <div className="rounded-xl border border-warn bg-side p-4"><p className="mb-3 font-medium text-warn">{title}</p>{children}</div>;
}

export function Chat({ demo, setDemo, task }: { demo: Demo; setDemo: (d: Demo) => void; task: string }) {
  const [answer, setAnswer] = useState("");
  const [undone, setUndone] = useState(false);
  return (
    <div className="mx-auto grid w-full max-w-3xl content-start gap-3 p-4">
      <p className="ml-auto max-w-[85%] rounded-2xl bg-card px-4 py-2">{task}</p>
      <p>I'll look at the project first, then make the change.</p>
      <Step label="Read src/login.tsx" detail={"42 lines read"} />
      <Step label="Ran  npm test" detail={"2 tests, 1 failing: empty password is accepted"} />
      <Step label="Edited src/login.tsx  +6 −1" detail={"- submit()\n+ if (!password) return showError()\n+ submit()"} />
      {demo === "running" && <p className="animate-pulse text-sm text-accent">Working… you can close the app. I'll notify you.</p>}
      {demo === "approval" && (
        <Ask title="Needs your approval: delete files">
          <pre className="mb-3 overflow-auto rounded-lg bg-bg p-3 text-xs">rm -rf ./old-logs</pre>
          <div className="flex flex-wrap gap-2">
            <Button tone="go" onClick={() => setDemo("running")}>Allow once</Button>
            <Button onClick={() => setDemo("running")}>Always allow</Button>
            <Button tone="bad" onClick={() => setDemo("rejected")}>Reject</Button>
          </div>
        </Ask>
      )}
      {demo === "question" && (
        <Ask title="The agent asks: which page should show the error?">
          <div className="grid gap-2">
            {["Under the password box", "At the top of the form"].map((o) => <Button key={o} onClick={() => { setAnswer(o); setDemo("running"); }}>{o}</Button>)}
            <input aria-label="Your own answer" placeholder="Or type your answer" className="min-h-11 rounded-lg border border-line bg-bg px-3" />
            <Button tone="bad" onClick={() => setDemo("stopped")}>Don't answer</Button>
          </div>
        </Ask>
      )}
      {answer && <p className="text-sm text-dim">You answered: {answer}</p>}
      {demo === "model-limit" && (
        <Ask title="This model has reached its limit">
          <p className="mb-3 text-sm">Your chat is safe. Pick another model below and send again.</p>
          <Button tone="go" onClick={() => setDemo("done")}>Switch to a Kilo model and retry</Button>
        </Ask>
      )}
      {demo === "stopped" && <p className="text-warn">Stopped. Nothing more will run.</p>}
      {demo === "rejected" && <p className="text-warn">Rejected. Nothing was deleted.</p>}
      {demo === "done" && (
        <>
          <p>Done. An empty password now shows an error, and both tests pass.</p>
          <div className="flex flex-wrap gap-2 text-dim">
            <button className="flex min-h-11 items-center gap-1 text-sm" onClick={() => { setUndone(!undone); toast(`Sample. Would call POST /session/{sessionID}/${undone ? "unrevert" : "revert"}`); }}><Undo2 size={16} />{undone ? "Bring the change back" : "Undo this change"}</button>
            <button className="flex min-h-11 items-center gap-1 text-sm" onClick={() => toast("Sample. Would call POST /session/{sessionID}/fork")}><GitBranch size={16} />Branch chat</button>
          </div>
          <Actions actions={[["Delete this message", "DELETE /session/{sessionID}/message/{messageID}"], ["Edit this message", "PATCH /session/{sessionID}/message/{messageID}/part/{partID}"]]} />
        </>
      )}
    </div>
  );
}

export function Changes() {
  return (
    <div className="grid gap-4 text-sm">
      <div><h3 className="mb-2 text-dim">To do</h3><p>☑ Find the bug</p><p>☑ Fix the form</p><p>☐ Run all tests</p></div>
      <div><h3 className="mb-2 text-dim">Changed files</h3>
        <details><summary className="cursor-pointer py-1">src/login.tsx <span className="text-accent">+6</span> <span className="text-bad">−1</span></summary>
          <pre className="overflow-auto rounded-lg bg-bg p-2 text-xs">+ if (!password) return showError()</pre></details>
      </div>
      <p className="text-dim">Chat is 18% full. <button className="min-h-11 underline" onClick={() => toast("Sample. Would call POST /session/{sessionID}/summarize")}>Shorten</button></p>
    </div>
  );
}
