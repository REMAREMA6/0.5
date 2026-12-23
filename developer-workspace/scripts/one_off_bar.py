p = "app/src/Live.tsx"
s = open(p).read()
def block(start, end, at=0):
    a = s.index(start, at)
    return a, s.index(end, a) + len(end)
top = s.index('          <div className="flex items-center gap-2">\n            <label')
a, b = block('            <label', '</label>\n', top); label = s[a:b]
a, b = block('            <select aria-label="Agent"', '</select>\n', top); agent = s[a:b]
a, b = block('            <select aria-label="Model"', '</select>\n', top); model = s[a:b]
a, stop = block('            {busy', '          </div>\n', top); buttons = s[a:stop - len('          </div>\n')]
agent = agent.replace('min-h-11 rounded-lg', 'min-h-11 min-w-0 flex-1 rounded-lg').replace('<option key={a.name}>{a.name}</option>', '<option key={a.name} value={a.name}>{title(a.name)}</option>')
model = model.replace('min-h-11 min-w-0 flex-1 rounded-lg bg-side px-2 text-sm text-dim', 'min-h-11 w-full min-w-0 rounded-lg bg-side px-2 text-sm')
s = s[:top] + model + '          <div className="mt-2 flex items-center gap-2">\n' + label + agent + buttons + '          </div>\n' + s[stop:]
s = s.replace('function Chat({', '/** "take_the_wheel" reads as "Take the wheel". */\nconst title = (name: string) => (name.charAt(0).toUpperCase() + name.slice(1)).replace(/_/g, " ");\n\nfunction Chat({', 1)
open(p, "w").write(s)
