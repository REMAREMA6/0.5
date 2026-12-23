# Signs in and uses the real app against a real OpenCode server. Run through run.sh.
import pathlib
from playwright.sync_api import sync_playwright, expect
out = pathlib.Path(__file__).resolve().parents[2] / "evidence/live"; out.mkdir(parents=True, exist_ok=True)
passed = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 390, "height": 844})
    errors = []; pg.on("pageerror", lambda e: errors.append(str(e)))
    def ok(name): pg.screenshot(path=out / f"{len(passed)+1:02d}-{name}.png"); passed.append(name); print("ok", name)
    def send(text): pg.get_by_label("Message").fill(text); pg.get_by_label("Send").click()
    def new_chat(): pg.get_by_label("Menu").click(); pg.locator("nav:visible").get_by_role("button", name="New chat").click()
    pg.goto("http://127.0.0.1:4500/")
    def enter(word, button="Unlock"): pg.get_by_label("Password", exact=True).fill(word); pg.get_by_role("button", name=button).click()
    def menu(name): pg.get_by_label("Menu").click(); pg.locator("nav:visible").get_by_role("button", name=name).click()
    expect(pg.get_by_text("Choose your password")).to_be_visible(); pg.get_by_label("Repeat password").fill("first-test-pass"); enter("first-test-pass", "Save password"); expect(pg.get_by_text("Connected")).to_be_visible(); ok("password-chosen")
    menu("Change password"); pg.get_by_label("Current password").fill("first-test-pass"); pg.get_by_label("New password").fill("only-for-this-test"); pg.get_by_role("button", name="Change", exact=True).click(); expect(pg.get_by_text("Password changed")).to_be_visible(); ok("password-changed")
    menu("Lock the app"); enter("first-test-pass"); expect(pg.get_by_text("Wrong password")).to_be_visible(); ok("old-password-refused")
    enter("only-for-this-test"); expect(pg.get_by_text("Connected")).to_be_visible(); ok("signed-in")
    send("say hello"); expect(pg.get_by_role("main").get_by_text("Hello from the test model.").last).to_be_visible(timeout=60000); ok("reply-arrives")
    new_chat(); send("remove the file"); expect(pg.get_by_text("Needs your approval: bash")).to_be_visible(timeout=60000); ok("approval-asked")
    pg.get_by_role("button", name="Allow once").click(); expect(pg.get_by_role("main").get_by_text("The command finished.").last).to_be_visible(timeout=60000); ok("approved-and-ran")
    new_chat(); send("remove it again"); pg.get_by_role("button", name="Reject").click(timeout=60000); expect(pg.get_by_text("Needs your approval")).to_have_count(0); ok("rejected")
    new_chat(); send("go slow"); expect(pg.get_by_text("tick", exact=False).last).to_be_visible(timeout=60000); ok("streaming")
    pg.get_by_label("Stop").click(); expect(pg.get_by_label("Send")).to_be_visible(timeout=30000); ok("stopped")
    pg.reload(); expect(pg.get_by_text("Connected")).to_be_visible(); pg.get_by_label("Menu").click(); expect(pg.locator("nav:visible button").nth(6)).to_be_visible(timeout=30000); ok("past-chats-kept")
    def username():
        pg.get_by_role("tab", name="All settings").click(); pg.get_by_role("button", name="username", exact=True).click()
        return pg.get_by_role("dialog").get_by_role("textbox", name="username")
    pg.locator("nav:visible").get_by_role("button", name="OpenCode").click()
    username().fill("kept-name"); pg.get_by_role("dialog").get_by_role("button", name="Save").click(); expect(pg.get_by_role("status")).to_contain_text("Saved", timeout=30000)
    pg.reload(); expect(pg.get_by_text("Connected")).to_be_visible(); menu("OpenCode"); expect(username()).to_have_value("kept-name", timeout=30000); ok("setting-kept")
    pg.get_by_label("Close", exact=True).click(); pg.get_by_role("tab", name="Server", exact=True).click()
    pg.get_by_role("button", name="Health", exact=True).click(); pg.get_by_role("button", name="Run").click()
    expect(pg.get_by_role("status")).to_contain_text('"healthy": true', timeout=30000); ok("real-operation-answers"); pg.get_by_label("Close", exact=True).click()
    pg.get_by_label("Menu").click(); pg.locator("nav:visible").get_by_role("button", name="Lock the app").click(); expect(pg.get_by_label("Password", exact=True)).to_be_visible(); ok("locked")
    assert not errors, errors
    b.close()
(out / "result.txt").write_text("".join(f"ok {n}\n" for n in passed))
