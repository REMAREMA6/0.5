import pathlib
def edit(path, old, new):
    p = pathlib.Path(path); s = p.read_text()
    assert s.count(old) == 1, (path, old[:60], s.count(old))
    p.write_text(s.replace(old, new))
L = "app/src/Live.tsx"
edit(L, '''  const [sending, setSending] = useState(false);''', '''  const [sending, setSending] = useState(false);
  const [talking, setTalking] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  // The newest words stay in view while you talk.
  useEffect(() => { if (talking && box.current) box.current.scrollTop = box.current.scrollHeight; }, [text, talking]);''')
edit(L, '''<textarea aria-label="Message" rows={2}''', '''<textarea ref={box} aria-label="Message" rows={2}''')
edit(L, '''className="w-full resize-none bg-transparent p-2 outline-none" />''', '''className="max-h-48 min-h-16 w-full resize-none bg-transparent p-2 outline-none [field-sizing:content]" />''')
edit(L, '''<div className="mt-2 flex items-center gap-2">''', '''<div className="mt-2 flex flex-wrap items-center gap-2">''')
edit(L, '''<Mic onText={(words) => setText((now) => (now.trim() ? now.trimEnd() + " " : "") + words)} onError={setError} />''', '''<Mic setText={setText} onBusy={setTalking} onError={setError} />''')
edit(L, '''onClick={send} disabled={sending}''', '''onClick={send} disabled={sending || talking}''')

T = "developer-workspace/scripts/live/test.py"
edit(T, '''expect(pg.get_by_label("Message")).to_have_value("words from the test voice", timeout=30000); ok("voice-note-written")''', '''expect(pg.get_by_label("Message")).to_have_value(re.compile("^words from the test voice"), timeout=30000); expect(pg.get_by_label("Send")).to_be_enabled(); ok("voice-note-written")''')
edit(T, '''import pathlib, threading''', '''import pathlib, re, threading''')
