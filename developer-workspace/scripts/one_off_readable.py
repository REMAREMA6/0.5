import pathlib
def sub(path, old, new):
    p = pathlib.Path(path); s = p.read_text()
    assert s.count(old) == 1, (path, old, s.count(old))
    p.write_text(s.replace(old, new))

pathlib.Path("app/src/Reply.tsx").write_text('''import Markdown from "react-markdown";
import gfm from "remark-gfm";

/** Some free models write their thinking into the answer. Keep only the answer. */
export const answer = (text: string) => text.replace(/<think>[\\s\\S]*?<\\/think>/g, "").replace(/^[\\s\\S]*?<\\/think>/, "").trim();

const style = "min-w-0 break-words [&>*+*]:mt-3 [&_a]:text-accent [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-side [&_code]:px-1 [&_code]:text-sm [&_h1]:font-display [&_h1]:text-2xl [&_h2]:font-display [&_h2]:text-xl [&_h3]:font-medium [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-auto [&_pre]:rounded-lg [&_pre]:bg-side [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:block [&_table]:overflow-auto [&_td]:border [&_td]:border-line [&_td]:px-2 [&_th]:border [&_th]:border-line [&_th]:px-2 [&_ul]:list-disc [&_ul]:pl-6";

export const Reply = ({ text }: { text: string }) => (
  <div className={style}>
    <Markdown remarkPlugins={[gfm]} components={{ a: (p) => <a href={p.href} target="_blank" rel="noreferrer">{p.children}</a>, img: (p) => <a href={String(p.src)} target="_blank" rel="noreferrer">{p.alt || String(p.src)}</a> }}>{text}</Markdown>
  </div>
);
''')
L = "app/src/Live.tsx"
sub(L, 'import { partsFor } from "./attach";\n', 'import { partsFor } from "./attach";\nimport { answer, Reply } from "./Reply";\n')
sub(L, 'const save = (k: string, v: string)', '''/** True when the last turn ended with nothing to read. */
function silent(messages: Message[]) {
  const turn = messages.slice(messages.map((m) => m.info.role).lastIndexOf("user") + 1);
  return turn.length > 0 && turn.every((m) => !m.info.error && !m.parts.some((p) => p.type === "text" && answer(p.text ?? "")));
}
const save = (k: string, v: string)''')
sub(L, '<div className="mx-auto grid w-full max-w-3xl content-start gap-3 p-4">', '<div className="mx-auto grid w-full max-w-3xl grid-cols-[minmax(0,1fr)] content-start gap-3 p-4">')
sub(L, '"ml-auto max-w-[85%] rounded-2xl bg-card px-4 py-2" : "grid gap-2"', '"ml-auto min-w-0 max-w-[85%] rounded-2xl bg-card px-4 py-2" : "grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2"')
sub(L, 'p.type === "text" ? <p key={p.id} className="whitespace-pre-wrap break-words">{p.text || live[p.id]}</p>', 'p.type === "text" ? (m.info.role === "user" ? <p key={p.id} className="whitespace-pre-wrap break-words">{p.text}</p> : <Reply key={p.id} text={answer(p.text || live[p.id] || "")} />)')
sub(L, '<summary className="min-h-11 cursor-pointer py-3 text-sm text-dim">', '<summary className="min-h-11 cursor-pointer break-all py-3 text-sm text-dim">')
sub(L, '<pre className="overflow-auto pb-3 text-xs">', '<pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all pb-3 text-xs">')
sub(L, '{busy && <p className="animate-pulse text-sm text-accent">Working…</p>}', '{busy && <p className="animate-pulse text-sm text-accent">Working…</p>}\n          {!busy && !sending && !asks.length && !questions.length && silent(messages) && <p className="text-sm text-warn">It stopped without an answer. Send again, or pick another model.</p>}')
sub(L, '<span className="truncate">{s.title}</span>', '<span className="truncate">{answer(s.title)}</span>')
sub(L, 'sessions.find((s) => s.id === id)?.title : view', 'answer(sessions.find((s) => s.id === id)?.title ?? "") : view')
T = "developer-workspace/scripts/live/test.py"
sub(T, 'ok("reply-arrives")\n', '''ok("reply-arrives")
    new_chat(); send("format it"); expect(pg.get_by_role("main").locator("strong", has_text="bold")).to_be_visible(timeout=60000); expect(pg.locator("main li").first.locator("xpath=ancestor::div[1]")).not_to_contain_text("secret thought"); ok("answer-formatted")
    new_chat(); send("say nothing"); expect(pg.get_by_text("It stopped without an answer", exact=False)).to_be_visible(timeout=60000); ok("empty-answer-explained")
    new_chat(); send("x" * 300); expect(pg.get_by_role("main").get_by_text("Hello from the test model.").last).to_be_visible(timeout=60000); assert pg.evaluate("() => [...document.querySelectorAll('main *')].filter(e => getComputedStyle(e).overflowY === 'auto').every(e => e.scrollWidth <= e.clientWidth + 1)"); ok("no-sideways-scroll")
''')
