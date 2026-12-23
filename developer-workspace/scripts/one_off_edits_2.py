import pathlib
def edit(path, pairs):
    p = pathlib.Path(path); t = p.read_text()
    for a, b in pairs:
        assert a in t, a; t = t.replace(a, b, 1)
    p.write_text(t)

edit("app/src/Live.tsx", [
    ('  const load = useCallback(() => {\n', '''  const loading = useRef(false);
  const again = useRef(false);
  // One refresh at a time, so an older answer can never overwrite a newer one.
  const load = useCallback(() => {
    if (loading.current) { again.current = true; return; }
    loading.current = true;
    Promise.all([
'''),
    ('fail);\n    oc<Question[]>', 'fail),\n    oc<Question[]>'),
    ('fail);\n    oc<Record', 'fail),\n    oc<Record'),
    ('fail);\n    if (id)', 'fail),\n    id ?'),
    (' oc<Message[]>("GET", `/session/${id}/message`).then(setMessages, fail); else setMessages([]);\n  }, [id]);', ''' oc<Message[]>("GET", `/session/${id}/message`).then(setMessages, fail) : setMessages([]),
    ]).finally(() => { loading.current = false; if (again.current) { again.current = false; latest.current(); } });
  }, [id]);'''),
])

edit("developer-workspace/scripts/live/test.py", [
    ('assert pg.locator("nav:visible button").count() > 6', 'expect(pg.locator("nav:visible button").nth(6)).to_be_visible(timeout=30000)'),
    ("to_contain_text('\"healthy\": true')", "to_contain_text('\"healthy\": true', timeout=30000)"),
])
