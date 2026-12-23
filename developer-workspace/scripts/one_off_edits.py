import pathlib
def edit(path, pairs):
    p = pathlib.Path(path); t = p.read_text()
    for a, b in pairs:
        assert a in t, a; t = t.replace(a, b, 1)
    p.write_text(t)

p = pathlib.Path("app/src/Live.tsx"); t = p.read_text()
a = t.index("function Login("); b = t.index("function Chat(")
p.write_text(t[:a] + '''function Login({ setup, onDone }: { setup: boolean; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (setup && password !== again) return setError("The two passwords are not the same");
    request("POST", setup ? "/setup" : "/login", { password }).then(onDone, (x) => { setError(reason(x)); if (x.message.startsWith("409")) onDone(); });
  };
  return (
    <main className="grid h-full place-items-center p-6">
      <form className="w-full max-w-xs text-center" onSubmit={submit}>
        <h1 className="font-display text-5xl text-accent">0.5</h1>
        <p className="mb-6 mt-2 text-dim">{setup ? "Choose your password. You can change it later." : "Your server, from anywhere."}</p>
        <input aria-label="Password" type="password" autoComplete={setup ? "new-password" : "current-password"} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass + " mb-3"} />
        {setup && <input aria-label="Repeat password" type="password" autoComplete="new-password" placeholder="Repeat password" value={again} onChange={(e) => setAgain(e.target.value)} className={inputClass + " mb-3"} />}
        <Button tone="go">{setup ? "Save password" : "Unlock"}</Button>
        {error && <p role="alert" className="mt-3 text-sm text-bad">{error}</p>}
      </form>
    </main>
  );
}

function ChangePassword({ onClose }: { onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  return (
    <Sheet title="Change password" onClose={onClose}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); request("POST", "/password", { password, next }).then(() => { toast("Password changed"); onClose(); }, (x) => setError(reason(x))); }}>
        <input aria-label="Current password" type="password" autoComplete="current-password" placeholder="Current password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        <input aria-label="New password" type="password" autoComplete="new-password" placeholder="New password (8 or more)" value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} />
        <Button tone="go">Change</Button>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
      </form>
    </Sheet>
  );
}

''' + t[b:])

edit("app/src/Live.tsx", [
    ('import { Button, inputClass } from "./ui";', 'import { Button, inputClass, Sheet, toast } from "./ui";'),
    ('const save = (k: string, v: string)', '/** The plain message inside an error from the gateway. */\nconst reason = (x: Error) => /"error":"([^"]+)"/.exec(x.message)?.[1] ?? x.message;\nconst save = (k: string, v: string)'),
    ('const [note, setNote] = useState("");', 'const [note, setNote] = useState("");\n  const [setup, setSetup] = useState(false);\n  const [changing, setChanging] = useState(false);'),
    ('setOpen(true); }, () => setOpen(false));', 'setOpen(true); }, (e) => { setSetup(e.message.includes(\'"setup":true\')); setOpen(false); });'),
    ('return <Login onDone={check} />;', 'return <Login key={String(setup)} setup={setup} onDone={check} />;'),
    ('      <button className={item} onClick={() => request("POST", "/logout")', '      <button className={item} onClick={() => { setDrawer(false); setChanging(true); }}>Change password</button>\n      <button className={item} onClick={() => request("POST", "/logout")'),
    ('onClick={() => request("POST", "/logout").then(check)}', 'onClick={() => { setDrawer(false); request("POST", "/logout").then(check); }}'),
    ('    <div className="flex h-full">\n', '    <div className="flex h-full">\n      {changing && <ChangePassword onClose={() => setChanging(false)} />}\n'),
])

t = pathlib.Path("developer-workspace/scripts/live/test.py"); s = t.read_text()
a = s.index('    pg.get_by_label("Password").fill("wrong-password")'); b = s.index('    send("say hello")')
t.write_text(s[:a] + '''    def enter(word, button="Unlock"): pg.get_by_label("Password", exact=True).fill(word); pg.get_by_role("button", name=button).click()
    def menu(name): pg.get_by_label("Menu").click(); pg.locator("nav:visible").get_by_role("button", name=name).click()
    expect(pg.get_by_text("Choose your password")).to_be_visible(); pg.get_by_label("Repeat password").fill("first-test-pass"); enter("first-test-pass", "Save password"); expect(pg.get_by_text("Connected")).to_be_visible(); ok("password-chosen")
    menu("Change password"); pg.get_by_label("Current password").fill("first-test-pass"); pg.get_by_label("New password").fill("only-for-this-test"); pg.get_by_role("button", name="Change", exact=True).click(); expect(pg.get_by_text("Password changed")).to_be_visible(); ok("password-changed")
    menu("Lock the app"); enter("first-test-pass"); expect(pg.get_by_text("Wrong password")).to_be_visible(); ok("old-password-refused")
    enter("only-for-this-test"); expect(pg.get_by_text("Connected")).to_be_visible(); ok("signed-in")
''' + s[b:].replace('pg.get_by_label("Password")).to_be_visible(); ok("locked")', 'pg.get_by_label("Password", exact=True)).to_be_visible(); ok("locked")'))
