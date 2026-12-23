# Screenshots every screen at phone and PC size and clicks through the main flows.
# Usage: (cd app && npm install && npm run build) && python3 developer-workspace/scripts/shots.py
import pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parents[2]
out = root / "developer-workspace/evidence/screens"; out.mkdir(parents=True, exist_ok=True)
url = (root / "app/dist/index.html").as_uri()
log = []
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
        pg.goto(url); shot("01-login")
        btn("Unlock"); shot("02-new-chat")
        if device == "phone": pg.get_by_label("Menu").click(); shot("03-menu"); pg.mouse.click(370, 400)
        pg.get_by_label("Message").fill("Show an error when the password is empty"); pg.get_by_label("Send").click(); shot("04-working")
        pg.get_by_label("Stop").click(); assert pg.get_by_text("Stopped. Nothing more will run.").is_visible(); shot("17-stopped")
        if device == "phone": pg.get_by_label("Menu").click()
        pg.locator("button[aria-label='Options for Update README']:visible").click(); pg.get_by_label("Chat name").fill("README notes"); shot("18-rename"); btn("Rename")
        assert pg.get_by_text("README notes").count() >= 1
        btn("build"); shot("05-agent"); pg.get_by_label("Close").click()
        pg.locator("button", has_text="DeepSeek").click(); shot("06-model"); pg.get_by_label("Close").click()
        pg.get_by_label("Add").click(); shot("07-add"); pg.get_by_label("Close").click()
        if device == "phone": pg.get_by_label("Changes").click(); shot("08-changes"); pg.get_by_label("Close").click()
        for n, state in [("09", "approval"), ("10", "question"), ("11", "model-limit"), ("12", "cooldown")]:
            nav("Settings"); btn(state); shot(f"{n}-{state}")
        nav("InstaBox"); btn("Start / resume"); shot("13-instabox")
        btn("Delete machine"); d = pg.get_by_role("dialog").get_by_role("button", name="Delete", exact=True)
        assert d.is_disabled(); pg.get_by_label("Machine name").fill("box"); assert d.is_enabled(); shot("14-delete-confirm"); pg.get_by_label("Close").click()
        nav("OpenCode"); shot("15-opencode")
        nav("Settings"); shot("16-settings")
        assert not errors, errors
        pg.close()
    b.close()
(out / "result.txt").write_text("\n".join(log) + "\nflows passed: stop, rename, delete needs typed name, no page errors, no sideways scroll\n")
print(len(log), "screens ok")
