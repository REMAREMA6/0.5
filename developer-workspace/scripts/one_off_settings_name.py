p="developer-workspace/scripts/live/test.py"
s=open(p).read()
s=s.replace('pg.locator("nav:visible").get_by_role("button", name="OpenCode").click()','pg.locator("nav:visible").get_by_role("button", name="OpenCode settings").click()')
s=s.replace('menu("OpenCode");','menu("OpenCode settings");')
open(p,"w").write(s)
