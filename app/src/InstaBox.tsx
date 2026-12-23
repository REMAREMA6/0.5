import { useState } from "react";
import { run, server } from "./engine";
import { useLive } from "./live-data";
import { Actions, instaboxOps } from "./ops";
import { instaboxPanels } from "./panels";
import { Blocks, Tabs } from "./Panels";
import { machineText, type Machine } from "./Screens";
import { Button, Card, Sheet, toast } from "./ui";

export function InstaBox({ machine, setMachine }: { machine: Machine; setMachine: (m: Machine) => void }) {
  const [deleting, setDeleting] = useState(false);
  const [name, setName] = useState("");
  const close = () => { setDeleting(false); setName(""); };
  const M = "/v1/machines/{id}";
  const { data: box } = useLive(server.live ? "/ib/v1/machines/{machine}" : undefined);
  const boxName: string = box?.name ?? "box";
  const size = box?.spec ? `${box.spec.vcpus} vCPU · ${box.spec.memMiB / 1024} GB · ${box.spec.persistentDiskGiB} GB disk` : server.live ? "" : "4 vCPU · 8 GB · 20 GB disk";
  const now = box?.spec && { name: box.name, vcpus: box.spec.vcpus, memMiB: box.spec.memMiB, persistentDiskGiB: box.spec.persistentDiskGiB };
  const overview = (
    <>
      <Card title={server.live ? boxName : "Machine (sample)"}>
        <p className="mb-3">{machineText[machine]}{size && ` · ${size}`}</p>
        <div className="mb-2 flex flex-wrap gap-2">
          <Button tone="go" disabled={machine === "on"} onClick={() => setMachine("on")}>Start / resume</Button>
          <Button disabled={machine !== "on"} onClick={() => setMachine("paused")}>Pause</Button>
        </div>
        <Actions current={now && { [`PATCH ${M}`]: now }} actions={[["Stop", `POST ${M}/stop`], ["Rename, resize, idle time", `PATCH ${M}`], ["Copy (fork)", `POST ${M}/fork`]]} />
      </Card>
      <Card title="Run a command (works even if OpenCode is down)">
        <p className="mb-3 text-sm text-dim">Also how you restart OpenCode.</p>
        <Actions actions={[["Run a command", `POST ${M}/exec`]]} />
      </Card>
      <Card title="Machines"><Actions actions={[["All machines", "GET /v1/machines"], ["Create a machine", "POST /v1/machines"], ["Templates", "GET /v1/templates"], ["Progress of a change", "GET /v1/operations/{id}"]]} /></Card>
      <Card title="Danger"><Button tone="bad" onClick={() => setDeleting(true)}>Delete machine</Button></Card>
      {deleting && (
        <Sheet title="Delete the machine?" onClose={close}>
          <p className="mb-3 text-sm">Everything on it is lost. Type <b>{boxName}</b> to confirm.</p>
          <input aria-label="Machine name" value={name} onChange={(e) => setName(e.target.value)} className="mb-3 min-h-11 w-full rounded-lg border border-line bg-bg px-3" />
          <Button tone="bad" disabled={name !== boxName} onClick={() => { run(`DELETE ${M}`).then((a) => a !== null && toast("Machine deleted"), (e) => toast(e.message)); close(); }}>Delete</Button>
        </Sheet>
      )}
    </>
  );
  return <Tabs ops={instaboxOps} sections={{ Machine: overview, ...Object.fromEntries(Object.entries(instaboxPanels).map(([n, b]) => [n, <Blocks key={n} blocks={b} />])) }} />;
}
