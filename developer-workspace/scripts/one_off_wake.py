import pathlib
p=pathlib.Path("app/src/Live.tsx"); t=p.read_text()
def edit(old,new):
    global t
    assert t.count(old)==1, old
    t=t.replace(old,new)
edit('function Chat({ id, setId, reloadList }: { id: string; setId: (id: string) => void; reloadList: () => void }) {','function Chat({ id, setId, reloadList, waiting }: { id: string; setId: (id: string) => void; reloadList: () => void; waiting: boolean }) {')
edit('{error && <p role="alert" className="break-words text-sm text-bad">{error.includes','{error && !waiting && <p role="alert" className="break-words text-sm text-bad">{error.includes')
edit('<Chat key={round} id={id} setId={setId} reloadList={reloadList} />','<Chat key={round} id={id} setId={setId} reloadList={reloadList} waiting={!!link} />')
edit('  if (open === null) return null;','  const coming = link.endsWith("\u2026");\n  if (open === null) return null;')
edit('className={`rounded-full border px-3 py-2 text-xs ${machine === "on" ?','className={`rounded-full border px-3 py-2 text-xs ${machine === "on" && !coming ?')
edit('>{machine === "on" ? "Connected" : machine === "waking" ? "Waking\u2026" : ','>{coming || machine === "waking" ? "Waking\u2026" : machine === "on" ? "Connected" : ')
p.write_text(t)
