# Screenshots every screen at phone and PC size and clicks through the main flows.
# Usage: (cd app && npm install && npm run build) && python3 developer-workspace/scripts/shots.py
import pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parents[2]
out = root / "developer-workspace/evidence/screens"; out.mkdir(parents=True, exist_ok=True)
url = (root / "app/dist/index.html").as_uri()
log = []; pressed = {}
for old in out.glob("*.png"): old.unlink()
with sync_playwright() as p:
    b = p.chromium.launch()
    for device, w, h in [("phone", 390, 844), ("pc", 1440, 900)]:
        pg = b.new_page(viewport={"width": w, "height": h})
        errors = []; pg.on("pageerror", lambda e: errors.append(str(e)))
        def shot(n):
            wide = pg.evaluate("document.documentElement.scrollWidth")
            assert wide <= w, f"{device} {n}: page is {wide}px wide"
            pg.screenshot(path=out / f"{device}-{n}.png"); log.append(f"ok {device} {n}")
        def nav(name):
            if device == "phone": pg.get_by_label("Menu").click()
            pg.locator("nav:visible").get_by_role("button", name=name, exact=True).click()
        def btn(name): pg.get_by_role("button", name=name, exact=True).click()
        def close(): pg.get_by_label("Close", exact=True).click()
        pg.goto(url); pg.evaluate("window.toasts = 0; addEventListener('toast', () => window.toasts++)"); shot("01-login")
        btn("Unlock"); shot("02-new-chat")
        if device == "phone": pg.get_by_label("Menu").click(); shot("03-menu"); pg.mouse.click(370, 400)
        pg.get_by_label("Message").fill("Show an error when the password is empty"); pg.get_by_label("Send").click(); shot("04-working")
        pg.get_by_label("Stop").click(); assert pg.get_by_text("Stopped. Nothing more will run.").is_visible(); shot("17-stopped")
        if device == "phone": pg.get_by_label("Menu").click()
        pg.locator("button[aria-label='Options for Update README']:visible").click(); pg.get_by_label("Chat name").fill("README notes"); shot("18-rename"); btn("Rename")
        assert pg.get_by_text("README notes").count() >= 1
        btn("build"); shot("05-agent"); close()
        pg.locator("button", has_text="DeepSeek").click(); shot("06-model"); close()
        pg.get_by_label("Add").click(); shot("07-add"); close()
        if device == "phone": pg.get_by_label("Changes").click(); shot("08-changes"); close()
        for n, state in [("09", "approval"), ("10", "question"), ("11", "model-limit"), ("12", "cooldown")]:
            nav("Settings"); btn(state); shot(f"{n}-{state}")
        nav("InstaBox"); btn("Start / resume")
        btn("Delete machine"); d = pg.get_by_role("dialog").get_by_role("button", name="Delete", exact=True)
        assert d.is_disabled(); pg.get_by_label("Machine name").fill("box"); assert d.is_enabled(); shot("14-delete-confirm"); close()
        # every section of both control screens: screenshot it and press every button
        dialog = pg.get_by_role("dialog")
        for screen in ["InstaBox", "OpenCode"]:
            nav(screen)
            names = pg.get_by_role("tab").all_inner_texts()
            for i, tab in enumerate(names):
                pg.get_by_role("tab", name=tab, exact=True).click(); shot(f"{screen.lower()}-{i:02d}-{tab.lower().replace(' ', '-')}")
                if tab == "All operations": continue
                buttons = pg.locator("main section button:visible")
                for n in range(buttons.count()):
                    button = buttons.nth(n)
                    if button.is_disabled(): continue
                    label = button.inner_text()
                    if label in ("Pause", "Start / resume"): continue
                    before, said = pg.content(), pg.evaluate("window.toasts"); button.click(); pg.wait_for_timeout(20)
                    assert dialog.count() or pg.content() != before or pg.evaluate("window.toasts") > said, f"{device} {screen}/{tab}: '{label}' does nothing"
                    if dialog.count(): close()
                    pressed[device] = pressed.get(device, 0) + 1
            pg.get_by_role("tab", name="All operations").click()
            total = 197 if screen == "InstaBox" else 188
            assert pg.locator("main li").count() == total, f"{screen}: not all operations listed"
        nav("OpenCode"); pg.get_by_role("tab", name="All settings").click(); btn("permission")
        dialog.get_by_label("permission: kind").select_option(index=1); shot("19-permission-form"); close()
        keys = pg.locator("main section button")
        assert keys.count() == 36
        for n in range(36): keys.nth(n).click(); assert dialog.count(); close()
        pg.get_by_role("tab", name="MCP servers").click(); btn("Add a server"); shot("20-add-mcp"); close()
        pg.get_by_role("tab", name="Agents").click(); pg.get_by_role("button", name="Edit", exact=True).first.click(); shot("21-edit-agent"); close()
        nav("Settings"); btn("done"); shot("22-done-actions")
        nav("Settings"); shot("16-settings")
        assert not errors, errors
        pg.close()
    b.close()
(out / "result.txt").write_text("\n".join(log) + "\nflows passed: stop, rename, delete needs typed name, all 36 setting forms open, all operations listed, no dead buttons, no page errors, no sideways scroll\nbuttons pressed per device: " + str(pressed) + "\n")
print(len(log), "screens ok")
