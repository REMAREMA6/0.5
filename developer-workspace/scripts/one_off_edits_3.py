import pathlib
def cut(path, start, end, new):
    p = pathlib.Path(path); t = p.read_text(); a = t.index(start); b = t.index(end, a); p.write_text(t[:a] + new + t[b:])
def sub(path, old, new):
    p = pathlib.Path(path); t = p.read_text(); assert old in t, old; p.write_text(t.replace(old, new, 1))
cut("app/src/Live.tsx", "    Promise.all([\n", "  }, [id]);", '''    Promise.all([
      oc<Permission[]>("GET", "/permission"),
      oc<Question[]>("GET", "/question"),
      oc<Record<string, { type: string }>>("GET", "/session/status"),
      id ? oc<Message[]>("GET", `/session/${id}/message`) : [],
    ]).then(([p, q, s, m]) => {
      // Set everything together, so an approval button never moves under your finger.
      setAsks(p.filter((x) => x.sessionID === id));
      setQuestions(q.filter((x) => x.sessionID === id));
      setBusy(!!s[id] && s[id].type !== "idle");
      setMessages(m);
    }, fail).finally(() => { loading.current = false; if (again.current) { again.current = false; latest.current(); } });
''')
sub("app/src/main.tsx", 'then((r) => (r.headers.get("content-type")?.includes("json") ? r.status : 0))', 'then(async (r) => { await r.text(); return r.headers.get("content-type")?.includes("json") ? r.status : 0; })')
sub("app/src/engine.ts", '{ method, headers: body', '{ method, signal: method === "GET" ? AbortSignal.timeout(20000) : undefined, headers: body')
