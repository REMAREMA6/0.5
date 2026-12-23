p="app/src/ui.tsx"
s=open(p).read()
s=s.replace('mx-auto grid max-w-3xl gap-4 p-4','mx-auto grid max-w-3xl grid-cols-1 gap-4 p-4')
open(p,"w").write(s)
