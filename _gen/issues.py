import pathlib,re,subprocess
def gh(*a):
    return subprocess.run(['gh',*a],check=True,capture_output=True,text=True).stdout.strip()
reg=pathlib.Path('openspec/outcomes-registry.md')
text=reg.read_text()
existing=dict(l.split('\t')[::-1] for l in gh('issue','list','--state','all','--limit','200','--json','number,title','--jq','.[]|[.number,.title]|@tsv').splitlines())
for f in sorted(pathlib.Path('openspec/outcomes').glob('*/outcome.md')):
    oid=f.parent.name
    title=f.read_text().splitlines()[0].lstrip('# ')
    body='\n'.join(f.read_text().splitlines()[1:]).strip()+f'\n\nOutcome file: `{f}`'
    num=existing.get(title) or gh('issue','create','--title',title,'--body',body).rsplit('/',1)[1]
    text=text.replace(f'ISSUE_{oid} ',f'#{num} ')
reg.write_text(text)
