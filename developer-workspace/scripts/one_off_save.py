import pathlib
def sub(path, old, new):
    p = pathlib.Path(path); s = p.read_text()
    assert s.count(old) == 1, (path, old)
    p.write_text(s.replace(old, new))
sub("app/src/OpenCode.tsx", 'run("PATCH /config", {}, body)', 'run("PATCH /global/config", {}, body)')
t = "developer-workspace/scripts/live/test.py"
mark = '    pg.locator("nav:visible").get_by_role("button", name="OpenCode").click(); pg.get_by_role("button", name="Health", exact=True).click()'
sub(t, mark, '''    def username():
        pg.get_by_role("tab", name="All settings").click(); pg.get_by_role("button", name="username", exact=True).click()
        return pg.get_by_role("dialog").get_by_role("textbox", name="username")
    pg.locator("nav:visible").get_by_role("button", name="OpenCode").click()
    username().fill("kept-name"); pg.get_by_role("dialog").get_by_role("button", name="Save").click(); expect(pg.get_by_role("status")).to_contain_text("Saved", timeout=30000)
    pg.reload(); expect(pg.get_by_text("Connected")).to_be_visible(); menu("OpenCode"); expect(username()).to_have_value("kept-name", timeout=30000); ok("setting-kept")
    pg.get_by_label("Close", exact=True).click(); pg.get_by_role("tab", name="Server", exact=True).click()
    pg.get_by_role("button", name="Health", exact=True).click()''')
