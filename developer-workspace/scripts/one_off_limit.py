def sub(path, old, new):
    s = open(path).read()
    assert s.count(old) == 1, old
    open(path, 'w').write(s.replace(old, new))

L = 'app/src/Live.tsx'
sub(L, '  const [busy, setBusy] = useState(false);\n', '  const [busy, setBusy] = useState(false);\n  // Set when the model refused and OpenCode is waiting to try again, for example on a used-up limit.\n  const [retry, setRetry] = useState<{ message?: string; next?: number } | null>(null);\n')
sub(L, 'oc<Record<string, { type: string }>>("GET", "/session/status"),', 'oc<Record<string, { type: string; message?: string; next?: number }>>("GET", "/session/status"),')
sub(L, '      setBusy(!!s[id] && s[id].type !== "idle");\n', '      setBusy(!!s[id] && s[id].type !== "idle");\n      setRetry(s[id]?.type === "retry" ? s[id] : null);\n')
sub(L, '{busy && <p className="animate-pulse text-sm text-accent">Working…</p>}', '{busy && !retry && <p className="animate-pulse text-sm text-accent">Working…</p>}\n          {busy && retry && <p role="alert" className="break-words rounded-xl border border-warn p-3 text-sm text-warn">{retry.message || "The model refused."}{retry.next ? ` It will try again at ${new Date(retry.next).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.` : ""} Press Stop, pick another model and send again.</p>}')
W = 'gateway/worker.js'
sub(W, '      } else if (!busy[id]) {', '      } else if (busy[id]?.type === "retry" && (busy[id].action || busy[id].next - Date.now() > 60000)) {\n        if (!task.stuck) { task.stuck = true; news.push({ title: "Task is stuck", body: busy[id].message || "The model refused. Open 0.5.", chat: id }); }\n      } else if (!busy[id]) {')
T = 'developer-workspace/scripts/live/test.py'
sub(T, 'ok("notified-approval")\n', 'ok("notified-approval")\n    new_chat(); send("hit limit now"); expect(pg.get_by_role("main").get_by_role("alert")).to_contain_text("Press Stop", timeout=60000); ok("limit-shown")\n    assert news("Task is stuck")["body"]; ok("notified-stuck")\n    pg.get_by_label("Stop").click(); expect(pg.get_by_label("Send")).to_be_visible(timeout=30000); news("Task finished")\n')
