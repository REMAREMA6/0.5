# Signs in and uses the real app against a real OpenCode server. Run through run.sh.
import pathlib, re, threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from playwright.sync_api import sync_playwright, expect
out = pathlib.Path(__file__).resolve().parents[2] / "evidence/live"; out.mkdir(parents=True, exist_ok=True)
passed = []
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
    pg = b.new_page(viewport={"width": 390, "height": 844})
    errors = []; pg.on("pageerror", lambda e: errors.append(str(e)))
    def ok(name): pg.screenshot(path=out / f"{len(passed)+1:02d}-{name}.png"); passed.append(name); print("ok", name)
    def send(text): pg.get_by_label("Message").fill(text); pg.get_by_label("Send").click()
    def new_chat(): pg.get_by_label("Menu").click(); pg.locator("nav:visible").get_by_role("button", name="New chat").click()
    pg.goto("http://127.0.0.1:4500/")
    def enter(word, button="Unlock"): pg.get_by_label("Password", exact=True).fill(word); pg.get_by_role("button", name=button).click()
    def menu(name): pg.get_by_label("Menu").click(); pg.locator("nav:visible").get_by_role("button", name=name).click()
    expect(pg.get_by_text("Choose your password")).to_be_visible(); pg.get_by_label("Repeat password").fill("first-test-pass"); enter("first-test-pass", "Save password"); expect(pg.get_by_text("Connected")).to_be_visible(); ok("password-chosen")
    menu("Change password"); pg.get_by_label("Current password").fill("first-test-pass"); pg.get_by_label("New password").fill("only-for-this-test"); pg.get_by_role("dialog").get_by_role("button", name="Change password").click(); expect(pg.get_by_text("Password changed")).to_be_visible(); ok("password-changed")
    menu("Lock the app"); enter("first-test-pass"); expect(pg.get_by_text("Wrong password")).to_be_visible(); ok("old-password-refused")
    enter("only-for-this-test"); expect(pg.get_by_text("Connected")).to_be_visible(); ok("signed-in")
    send("say hello"); expect(pg.get_by_role("main").get_by_text("Hello from the test model.").last).to_be_visible(timeout=60000); ok("reply-arrives")
    new_chat(); pg.get_by_label("Speak").click(); pg.wait_for_timeout(1500); pg.get_by_label("Stop recording").click(); expect(pg.get_by_label("Message")).to_have_value(re.compile("^words from the test voice"), timeout=30000); expect(pg.get_by_label("Send")).to_be_enabled(); ok("voice-note-written"); pg.get_by_label("Message").fill("")
    new_chat(); send("format it"); expect(pg.get_by_role("main").locator("strong", has_text="bold")).to_be_visible(timeout=60000); expect(pg.locator("main li").first.locator("xpath=ancestor::div[1]")).not_to_contain_text("secret thought"); ok("answer-formatted")
    new_chat(); send("say nothing"); expect(pg.get_by_text("It stopped without an answer", exact=False)).to_be_visible(timeout=60000); ok("empty-answer-explained")
    new_chat(); send("x" * 300); expect(pg.get_by_role("main").get_by_text("Hello from the test model.").last).to_be_visible(timeout=60000); assert pg.evaluate("() => [...document.querySelectorAll('main *')].filter(e => getComputedStyle(e).overflowY === 'auto').every(e => e.scrollWidth <= e.clientWidth + 1)"); ok("no-sideways-scroll")
    new_chat(); pg.get_by_label("Attach files").set_input_files(files=[{"name": "note.txt", "mimeType": "text/plain", "buffer": b"purple-walrus"}])
    send("what is in the file"); expect(pg.get_by_role("main").get_by_text("I can see the walrus.").last).to_be_visible(timeout=60000); expect(pg.get_by_role("main").get_by_text("note.txt")).to_be_visible(); expect(pg.get_by_role("main").get_by_text("Read tool", exact=False)).to_have_count(0); ok("attachment-read")
    assert pg.request.get("http://127.0.0.1:4500/manifest.webmanifest").json()["display"] == "standalone" and "showNotification" in pg.request.get("http://127.0.0.1:4500/sw.js").text(); ok("installable")
    rings = []
    class Phone(BaseHTTPRequestHandler):
        def do_POST(self): rings.append(self.headers["authorization"]); self.send_response(201); self.end_headers()
        def log_message(self, *a): pass
    phone = HTTPServer(("127.0.0.1", 4700), Phone); threading.Thread(target=phone.serve_forever, daemon=True).start()
    def news(title):
        for _ in range(120):
            got = pg.request.get("http://127.0.0.1:4500/api/push/last").json()
            if got.get("title") == title: return got
            pg.wait_for_timeout(500)
        raise AssertionError(f"no notification: {title}, last {got}, rings {len(rings)}")
    assert pg.request.post("http://127.0.0.1:4500/api/push/subscribe", data={"endpoint": "http://127.0.0.1:4700/phone"}).ok and rings[0].startswith("vapid t="); ok("notifications-on")
    log = pg.request.get("http://127.0.0.1:4500/api/push/log").json()
    assert any("push service answered 20" in line for line in log), log; ok("notification-log")
    new_chat(); send("say hello again"); assert news("Task finished")["chat"].startswith("ses_"); ok("notified-finished")
    new_chat(); send("remove one more"); news("Needs your approval"); pg.get_by_role("button", name="Allow once").click(); news("Task finished"); ok("notified-approval")
    new_chat(); send("hit limit now"); expect(pg.get_by_role("main").get_by_role("alert")).to_contain_text("Press Stop", timeout=60000); ok("limit-shown")
    assert news("Task is stuck")["body"]; ok("notified-stuck")
    pg.get_by_label("Stop").click(); expect(pg.get_by_label("Send")).to_be_visible(timeout=30000); news("Task finished")
    new_chat(); send("remove the file"); expect(pg.get_by_text("Needs your approval: run a command")).to_be_visible(timeout=60000); ok("approval-asked")
    pg.get_by_role("button", name="Allow once").click(); expect(pg.get_by_role("main").get_by_text("The command finished.").last).to_be_visible(timeout=60000); ok("approved-and-ran")
    new_chat(); send("remove it again"); pg.get_by_role("button", name="Reject").click(timeout=60000); expect(pg.get_by_text("Needs your approval")).to_have_count(0); ok("rejected")
    # Sent words show at once, even while the server takes its time.
    pg.evaluate("() => { window.realFetch = window.fetch; window.fetch = async (u, i) => { if (String(u).endsWith('/prompt_async')) await new Promise(r => setTimeout(r, 1500)); return window.realFetch(u, i); }; }")
    new_chat(); send("go slow"); expect(pg.get_by_role("main").get_by_text("go slow", exact=True)).to_be_visible(timeout=700); expect(pg.get_by_label("Message")).to_have_value("", timeout=700); ok("shown-at-once")
    pg.evaluate("() => { window.fetch = window.realFetch; }")
    expect(pg.get_by_text("tick", exact=False).last).to_be_visible(timeout=60000); ok("streaming")
    # Scrolling up to read is left alone while new words arrive.
    pg.set_viewport_size({"width": 390, "height": 260})
    box = pg.locator("main div.overflow-auto").first
    top = lambda: box.evaluate("e => e.scrollTop")
    pg.wait_for_timeout(1500); box.hover(); pg.mouse.wheel(0, -2000); pg.wait_for_timeout(400); before = top(); grown = box.evaluate("e => e.scrollHeight")
    pg.wait_for_timeout(3000); assert top() == before, ("pulled down", before, top()); ok("reading-is-not-interrupted")
    pg.get_by_label("Scroll to the newest").click(); pg.wait_for_timeout(1500); assert box.evaluate("e => e.scrollHeight - e.scrollTop - e.clientHeight") < 40; ok("back-to-newest")
    pg.set_viewport_size({"width": 390, "height": 844})
    pg.get_by_label("Stop").click(); expect(pg.get_by_label("Send")).to_be_visible(timeout=30000); ok("stopped")
    # Only the newest messages are read; the rest are a tap away.
    long = pg.request.post("http://127.0.0.1:4500/api/oc/session", data={"title": "long chat"}).json()["id"]
    for i in range(32): assert pg.request.post(f"http://127.0.0.1:4500/api/oc/session/{long}/message", data={"noReply": True, "parts": [{"type": "text", "text": f"note {i:02d}"}]}).ok
    pg.goto(f"http://127.0.0.1:4500/?chat={long}"); main = pg.get_by_role("main")
    expect(main.get_by_text("note 31", exact=True)).to_be_visible(timeout=30000); expect(main.get_by_text("note 00", exact=True)).to_have_count(0); ok("newest-read-first")
    pg.get_by_role("button", name="Show earlier messages").click(); expect(main.get_by_text("note 00", exact=True)).to_have_count(1, timeout=30000); expect(pg.get_by_role("button", name="Show earlier messages")).to_have_count(0); ok("earlier-shown")
    pg.reload(); expect(pg.get_by_text("Connected")).to_be_visible(); pg.get_by_label("Menu").click(); expect(pg.locator("nav:visible button").nth(6)).to_be_visible(timeout=30000); ok("past-chats-kept")
    def username():
        pg.get_by_role("tab", name="All settings").click(); pg.get_by_role("button", name="Username", exact=True).click()
        return pg.get_by_role("dialog").get_by_role("textbox", name="Username")
    pg.locator("nav:visible").get_by_role("button", name="OpenCode settings").click()
    username().fill("kept-name"); pg.get_by_role("dialog").get_by_role("button", name="Save").click(); expect(pg.get_by_role("status")).to_contain_text("Saved", timeout=30000)
    pg.reload(); expect(pg.get_by_text("Connected")).to_be_visible(); menu("OpenCode settings"); expect(username()).to_have_value("kept-name", timeout=30000); ok("setting-kept")
    pg.get_by_label("Close", exact=True).click(); pg.get_by_role("tab", name="Server", exact=True).click()
    pg.get_by_role("button", name="Check health", exact=True).click()
    expect(pg.get_by_role("status")).to_contain_text(re.compile(r"Healthy:\s*Yes"), timeout=30000); ok("real-operation-answers"); pg.get_by_label("Close", exact=True).click()
    pg.get_by_role("tab", name="MCP servers").click(); pg.get_by_role("button", name="Add server").click(); box = pg.get_by_role("dialog")
    box.get_by_label("Name", exact=True).fill("test-mcp"); box.get_by_text("Config").first.click(); box.get_by_label("Command", exact=True).fill("true"); box.get_by_role("button", name="Add server").click()
    expect(box.get_by_role("status")).to_contain_text("test-mcp", timeout=60000); ok("mcp-server-added"); box.get_by_label("Close").click()
    pg.get_by_label("Menu").click(); pg.locator("nav:visible").get_by_role("button", name="Lock the app").click(); expect(pg.get_by_label("Password", exact=True)).to_be_visible(); ok("locked")
    assert not errors, errors
    b.close()
(out / "result.txt").write_text("".join(f"ok {n}\n" for n in passed))
