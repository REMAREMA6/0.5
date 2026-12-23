import { Button, Card, Page } from "./ui";

export type Machine = "on" | "paused" | "waking" | "cooldown" | "out-of-hours" | "unreachable";
export const machineText: Record<Machine, string> = {
  on: "Server on", paused: "Server paused", waking: "Waking the server…", cooldown: "Cooling down: about 12 min",
  "out-of-hours": "Monthly free hours used up", unreachable: "OpenCode not answering",
};

export function Settings({ show, lock }: { show: (s: string) => void; lock: () => void }) {
  return (
    <Page>
      <Card title="Notifications">
        {["A task finishes", "A task needs me", "A task fails"].map((n) => <label key={n} className="flex min-h-11 items-center justify-between gap-3">{n}<input type="checkbox" defaultChecked className="size-5 accent-[var(--color-accent)]" /></label>)}
      </Card>
      <Card title="Preview only: see each situation">
        <div className="flex flex-wrap gap-2">
          {["running", "approval", "question", "done", "model-limit", "paused", "waking", "cooldown", "out-of-hours", "unreachable"].map((s) => <Button key={s} onClick={() => show(s)}>{s}</Button>)}
        </div>
      </Card>
      <Button onClick={lock}>Lock the app</Button>
    </Page>
  );
}
