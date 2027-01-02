# Presses every button on every screen and fails when one does nothing, breaks the page, or is not on the list.
# Runs after test.py through run.sh (same server, password "only-for-this-test").
# To accept new or removed buttons: UPDATE=1, then check the diff of buttons.txt.
import os, pathlib, re, sys, time
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:4500/"
PASSWORD = "only-for-this-test"
here = pathlib.Path(__file__).parent
out = here.parents[1] / "evidence/clicks"; out.mkdir(parents=True, exist_ok=True)
problems, found, pressed = [], set(), [0]

# Changes when anything a person could see changes.
STATE = """() => [window.__toasts, document.body.innerText, location.href, document.querySelectorAll('[role=dialog]').length,
  [...document.querySelectorAll('input,textarea,select')].map(e => e.value + e.checked).join('|'),
  [...document.querySelectorAll('[aria-selected],[aria-pressed],details')].map(e => (e.getAttribute('aria-selected')||'') + (e.getAttribute('aria-pressed')||'') + e.open).join('|')].join('~')"""

def fail(where, what):
    problems.append(f"{where}: {what}"); print("FAIL", where, what, flush=True)
    try: pg.screenshot(path=out / f"fail-{len(problems):02d}.png")
    except Exception: pass

def name(b):
    text = (b.get_attribute("aria-label") or b.inner_text()).strip().split("\n")[0]
    # Names that change from run to run are written the same way every time.
    return re.sub(r"ses_\w+", "<chat>", text)[:80]

def press(button, where):
    """Presses one button and says whether anything at all happened."""
    before, seen = pg.evaluate(STATE), []
    watch = lambda *a: seen.append(1)
    for event in ("request", "filechooser", "download"): pg.on(event, watch)
    try:
        button.click(timeout=5000)
        for _ in range(30):
            if seen or pg.evaluate(STATE) != before: break
            pg.wait_for_timeout(100)
        else: fail(where, "nothing happened")
        pg.wait_for_timeout(250)
    except Exception as e: fail(where, "could not press: " + str(e).split("\n")[0])
    finally:
        for event in ("request", "filechooser", "download"): pg.remove_listener(event, watch)
    pressed[0] += 1
    if not pg.locator("#root > *").count(): fail(where, "the page went blank")

def close_sheets():
    for _ in range(4):
        dialogs = pg.get_by_role("dialog")
        if not dialogs.count(): return True
        before = dialogs.count()
        close = dialogs.last.get_by_role("button", name="Close", exact=True)
        # The side menu has no Close button: Escape shuts it, as a tap outside does.
        if close.count(): close.click(timeout=3000)
        else: pg.keyboard.press("Escape")
        expect(dialogs).to_have_count(before - 1, timeout=5000)
    return not pg.get_by_role("dialog").count()

def inside_sheet(where):
    """Every button in an open sheet, then the one that does the work."""
    sheet = pg.get_by_role("dialog").last
    title = sheet.get_attribute("aria-label").split(":")[0]
    # A sheet that looks something up at once has its own buttons only when the answer is in.
    expect(sheet.get_by_role("button", name="Working\u2026")).to_have_count(0, timeout=60000)
    # "Add" wants a name first.
    for box in sheet.get_by_label(re.compile(": new name$")).all():
        if box.is_visible(): box.fill("test")
    names = [name(b) for b in sheet.get_by_role("button").all()]
    main = [name(b) for b in sheet.locator("button[data-primary]").all()]
    for n in names: found.add(f"{where} > sheet {title} > {n}" if not where.endswith("Advanced") else f"{where} > sheet > {n}")
    # Every other button in the sheet first, then the one that does the work (it may close the sheet).
    for i, n in enumerate(names):
        if n == "Close" or n in main or not pg.get_by_role("dialog").count(): continue
        b = pg.get_by_role("dialog").last.get_by_role("button").nth(i)
        if b.count() and b.is_enabled() and name(b) == n: press(b, f"{where} > {title} > {n}")
    # "Add" makes a "Remove" next to the new entry.
    if "Add" in names and pg.get_by_role("dialog").count():
        remove = pg.get_by_role("dialog").last.get_by_role("button", name="Remove", exact=True)
        if remove.count() and remove.first.is_visible(): press(remove.first, f"{where} > {title} > Remove"); found.add(f"{where} > sheet {title} > Remove")
    for n in main:
        if not pg.get_by_role("dialog").count(): return
        b = pg.get_by_role("dialog").last.get_by_role("button", name=n, exact=True).first
        if b.count() and b.is_enabled(): press(b, f"{where} > {title} > {n}")

def rarely_seen():
    """Buttons that only appear in certain situations."""
    dialog = lambda: pg.get_by_role("dialog").last
    # The server stops answering.
    home(); pg.route("**/api/tm/session", lambda r: r.fulfill(status=502, json={"error": "unreachable"})); pg.reload()
    for n in ("Wake it", "Try again"):
        b = pg.get_by_role("button", name=n); b.wait_for(timeout=30000); press(b, "server down > " + n); found.add("server down > " + n)
        if n == "Wake it": pg.reload()
    pg.unroute("**/api/tm/session")
    # A voice note: the last words can be taken back.
    home(); menu("New chat"); pg.get_by_label("Speak").click()
    b = pg.get_by_role("button", name="Remove last"); expect(b).to_be_enabled(timeout=40000); press(b, "voice > Remove last"); found.add("voice > Remove last")
    pg.get_by_label("Stop recording").click()
    # Perch: a typed command runs, and a chat is deleted after a second tap.
    home(); menu("Perch"); menu("Perch settings")
    pg.get_by_label("Perch command").fill("status"); press(pg.get_by_role("button", name="Run command", exact=True), "Perch settings > Run"); expect(pg.get_by_label("Output")).to_contain_text("Test output")
    pg.get_by_role("button", name="Delete chat", exact=True).click(); press(pg.get_by_role("button", name="Confirm delete"), "Perch settings > Confirm delete")
    menu("OpenCode")
    found.update(["Perch settings > typed command > Run", "Perch settings > Confirm delete"])
    # Deleting the machine needs its name typed first.
    home(); menu("InstaBox"); pg.get_by_role("button", name="Delete machine").click()
    expect(dialog().get_by_role("button", name="Delete machine for good")).to_be_disabled()
    dialog().get_by_label("Machine name").fill("test-box"); press(dialog().get_by_role("button", name="Delete machine for good"), "InstaBox > Delete machine > Delete"); expect(pg.get_by_text("Machine deleted")).to_be_visible()
    # Files: open then save; upload a file that is already there, then replace it.
    home(); menu("InstaBox"); pg.get_by_role("tab", name="Files").click(); pg.get_by_role("button", name="Edit a file", exact=True).click()
    dialog().get_by_label("File on the server").fill("/data/home/a.txt"); press(dialog().get_by_role("button", name="Open file"), "Files > Edit > Open"); press(dialog().get_by_role("button", name="Save file"), "Files > Edit > Save"); expect(dialog().get_by_role("status")).to_contain_text("Saved"); close_sheets()
    pg.route(re.compile(r".*/files\?path=.*"), lambda r: r.fulfill(json={"ok": True}))
    pg.get_by_role("button", name="Upload a file", exact=True).click(); dialog().get_by_label("File to upload").set_input_files(files=[{"name": "a.txt", "mimeType": "text/plain", "buffer": b"a"}])
    press(dialog().get_by_role("button", name="Upload", exact=True), "Files > Upload > Upload"); press(dialog().get_by_role("button", name="Replace"), "Files > Upload > Replace"); expect(dialog().get_by_role("status")).to_contain_text("Uploaded"); close_sheets()
    pg.unroute(re.compile(r".*/files\?path=.*"))
    found.update(["Files > Edit > Open", "Files > Edit > Save", "Files > Upload > Upload", "Files > Upload > Replace", "InstaBox > Delete machine > Delete"])

def home():
    close_sheets()
    pg.goto(BASE)
    if pg.get_by_label("Password", exact=True).count() == 0: pg.wait_for_selector("header, input[aria-label=Password]")
    if pg.get_by_label("Password", exact=True).count():
        pg.get_by_label("Password", exact=True).fill(PASSWORD); pg.get_by_role("button", name="Unlock").click()
    expect(pg.get_by_text("Connected", exact=True)).to_be_visible(timeout=30000)

def menu(item):
    if pg.get_by_label("Menu").is_visible(): pg.get_by_label("Menu").click()
    pg.locator("nav:visible").get_by_role("button", name=item, exact=True).click()

def screen(label, open_it):
    """Goes through each section of a screen and presses each button in it."""
    def go(tab):
        home(); open_it()
        if tab: pg.get_by_role("tab", name=tab, exact=True).click()
        pg.wait_for_timeout(1200)
        # Long lists are folded: open them so their buttons are pressed too.
        pg.evaluate("document.querySelectorAll('main details').forEach(d => d.open = true)")
    go(None)
    tabs = [name(t) for t in pg.get_by_role("tab").all()] or [None]
    for tab in tabs:
        where = f"{label} > {tab}" if tab else label
        if tab: found.add(f"{label} > tab > {tab}")
        go(tab)
        buttons = pg.locator("main > :not(header) button:not([role=tab]):visible")
        count = buttons.count()
        print(where, count, "buttons", flush=True)
        for i in range(count):
            if buttons.count() <= i: go(tab)
            if buttons.count() <= i: break
            b = buttons.nth(i)
            n = name(b)
            found.add(f"{where} > {n}")
            if not b.is_enabled(): continue
            press(b, f"{where} > {n}")
            if pg.get_by_role("dialog").count():
                inside_sheet(where)
                if not close_sheets(): fail(f"{where} > {n}", "the sheet would not close"); go(tab)
            elif tab and not pg.get_by_role("tab", name=tab, exact=True).count(): go(tab)

def flows():
    """Buttons whose result matters: each is checked for doing its own job."""
    dialog = lambda: pg.get_by_role("dialog")
    main = pg.get_by_role("main")
    home(); menu("New chat"); expect(main.get_by_text("What are we changing today?")).to_be_visible()
    # Chat: attach and take away, always allow, a question answered, a question refused.
    pg.get_by_label("Attach files").set_input_files(files=[{"name": "a.txt", "mimeType": "text/plain", "buffer": b"a"}])
    press(pg.get_by_label("Remove a.txt"), "chat > Remove attachment"); expect(main.get_by_text("a.txt")).to_have_count(0)
    send = lambda t: (menu("New chat"), pg.get_by_label("Message").fill(t), pg.get_by_label("Send").click())
    send("remove for good"); press(pg.get_by_role("button", name="Always allow"), "chat > Always allow"); expect(main.get_by_text("The command finished.").last).to_be_visible(timeout=60000)
    send("ask me"); pg.get_by_role("button", name="Blue", exact=True).wait_for(timeout=60000); press(pg.get_by_role("button", name="Blue", exact=True), "chat > answer a question"); expect(main.get_by_text("The command finished.").last).to_be_visible(timeout=60000)
    send("ask me again"); pg.get_by_role("button", name="Don't answer").wait_for(timeout=60000); press(pg.get_by_role("button", name="Don't answer"), "chat > Don't answer"); expect(pg.get_by_role("button", name="Don't answer")).to_have_count(0)
    for n in ("Remove attachment", "Always allow", "a question's answer", "Don't answer"): found.add("chat > " + n)
    # Menu.
    home()
    if pg.get_by_label("Menu").is_visible(): pg.get_by_label("Menu").click()
    for b in pg.locator("nav:visible button").all():
        n = name(b)
        if n in ("OpenCode", "Perch", "New chat", "InstaBox", "OpenCode settings", "Turn on notifications", "InstaBox key", "Connections", "Server keys", "Change password", "Lock the app"): found.add("menu > " + n)
    if pg.get_by_label("Menu").is_visible(): pg.mouse.click(380, 400)
    home(); menu("Turn on notifications"); expect(pg.get_by_role("status").filter(has_text=re.compile("otification|denied|push", re.I)).first).to_be_visible(timeout=15000)
    home(); pg.get_by_label("Menu").click(); first_chat = pg.locator("nav:visible button").nth(11); press(first_chat, "menu > an old chat"); found.add("menu > an old chat")
    # Rename, copy and delete live behind the three dots; closing a sheet keeps the chat.
    send("say hello"); expect(main.get_by_text("Hello from the test model.").last).to_be_visible(timeout=60000)
    dots = pg.get_by_role("button", name="Chat options", exact=True)
    entry = lambda n: pg.get_by_role("menuitem", name=n, exact=True)
    press(dots, "chat > Chat options"); press(entry("Rename"), "chat > options > Rename"); press(dialog().get_by_role("button", name="Close"), "chat > Rename > Close")
    dots.click(); entry("Rename").click(); pg.get_by_label("Chat name").fill("My renamed chat"); press(dialog().get_by_role("button", name="Save name"), "chat > Rename > Save name")
    expect(pg.get_by_role("heading", name="My renamed chat")).to_be_visible()
    pg.wait_for_timeout(2000); pg.reload(); pg.get_by_label("Menu").click(); expect(pg.locator("nav:visible").get_by_role("button", name="My renamed chat")).to_be_visible(timeout=30000)
    pg.locator("nav:visible").get_by_role("button", name="My renamed chat").click()
    dots.click(); press(entry("Copy chat"), "chat > options > Copy chat"); expect(pg.get_by_text("Chat copied")).to_be_visible()
    dots.click(); press(entry("Delete chat"), "chat > options > Delete chat"); press(dialog().get_by_role("button", name="Close"), "chat > Delete chat > Close"); expect(dots).to_be_visible()
    dots.click(); entry("Delete chat").click(); press(dialog().get_by_role("button", name="Delete chat for good"), "chat > Delete chat > Confirm"); expect(pg.get_by_text("What are we changing today?")).to_be_visible(timeout=30000); expect(dots).to_have_count(0); pg.wait_for_timeout(2000); expect(pg.get_by_role("alert")).to_have_count(0); expect(main.get_by_text("Hello from the test model.")).to_have_count(0)
    found.update(["chat > Chat options", "chat > options > Rename", "chat > options > Copy chat", "chat > options > Delete chat", "chat > sheet Rename > Close", "chat > sheet Rename > Save name", "chat > sheet Delete chat > Close", "chat > sheet Delete chat > Confirm"])
    # The model and agent chips open a list.
    home()
    for chip in ("Model", "Agent"):
        press(pg.get_by_role("button", name=chip, exact=True), f"chat > {chip}"); press(dialog().get_by_role("button", name="Close"), f"chat > {chip} > Close")
        found.update([f"chat > {chip}", f"chat > sheet {chip} > Close"])
    # A model with variations gets a second chip, and the picked one is sent with the message.
    home(); pg.get_by_role("button", name="Model", exact=True).click(); dialog().locator('button[data-value="fake/test"]').click()
    chip = pg.get_by_role("button", name="Variation", exact=True)
    press(chip, "chat > Variation"); press(dialog().get_by_role("button", name="Close"), "chat > Variation > Close")
    chip.click(); dialog().locator('button[data-value="high"]').click(); expect(chip).to_contain_text("High")
    pg.get_by_label("Message").fill("hello variation")
    with pg.expect_request(lambda r: r.url.endswith("/prompt_async")) as sent: pg.get_by_role("button", name="Send").click()
    assert sent.value.post_data_json["variant"] == "high", sent.value.post_data_json
    expect(pg.get_by_role("main").get_by_text("Hello from the test model.").last).to_be_visible(timeout=60000)
    chip.click(); dialog().locator('button[data-value=""]').click()
    pg.get_by_role("button", name="Model", exact=True).click(); dialog().locator('button[data-value=""]').click(); expect(chip).to_have_count(0)
    found.update(["chat > Variation", "chat > sheet Variation > Close"])
    # The new-chat button at the top.
    home(); menu("InstaBox"); press(pg.get_by_role("button", name="Start a new one"), "header > new chat"); found.add("header > new chat")
    # InstaBox key.
    home(); menu("InstaBox key"); dialog().get_by_label("InstaBox key").fill("test-key"); press(dialog().get_by_role("button", name="Save key"), "InstaBox key > Save"); expect(pg.get_by_text("Connected", exact=True)).to_be_visible(timeout=30000)
    menu("InstaBox key"); expect(dialog().get_by_text("InstaBox key: saved")).to_be_visible(); press(dialog().get_by_role("button", name="Close"), "InstaBox key > Close"); expect(dialog()).to_have_count(0)
    found.update(["InstaBox key > Save", "InstaBox key > Close"])
    # Server keys: saved into .bashrc, listed by name only, removed, and a failed look-up tried again.
    home(); menu("Server keys"); d = dialog()
    expect(d.get_by_text("No keys saved yet.")).to_be_visible()
    d.get_by_label("Key name").fill("click test"); press(d.get_by_role("button", name="Continue"), "Server keys > Continue"); press(d.get_by_role("button", name="Back"), "Server keys > Back")
    press(d.get_by_role("button", name="Continue"), "Server keys > Continue"); d.get_by_label("Key value").fill("dummy-value")
    press(d.get_by_role("button", name="Save key"), "Server keys > Save key"); expect(d.get_by_role("region", name="CLICK_TEST_API_KEY")).to_be_visible(); expect(d).not_to_contain_text("dummy-value")
    d.get_by_role("button", name="Remove", exact=True).click(); press(d.get_by_role("button", name="Confirm remove"), "Server keys > Remove"); expect(d.get_by_text("No keys saved yet.")).to_be_visible()
    press(d.get_by_role("button", name="Close"), "Server keys > Close"); expect(dialog()).to_have_count(0)
    pg.route("**/api/server-keys", lambda r: r.fulfill(status=502, json={"error": "unreachable"}))
    home(); menu("Server keys"); again = dialog().get_by_role("button", name="Try again"); again.wait_for()
    pg.unroute("**/api/server-keys"); press(again, "Server keys > Try again"); expect(dialog().get_by_text("No keys saved yet.")).to_be_visible()
    found.update(["Server keys > Continue", "Server keys > Back", "Server keys > Save key", "Server keys > Remove", "Server keys > Close", "Server keys > Try again"])
    # Connections: every provider set up, signed in (the service is pretend), and removed.
    hosts = {"cloudflare": "https://dash.cloudflare.com/oauth2/auth*", "vercel": "https://vercel.com/integrations/**", "github": "https://github.com/login/oauth/authorize*", "google": "https://accounts.google.com/**"}
    def send_back(route):
        url = route.request.url; q = parse_qs(urlparse(url).query)
        who = next(k for k, v in hosts.items() if urlparse(v).netloc == urlparse(url).netloc)
        route.fulfill(status=302, headers={"location": f"{BASE}api/connect/{who}/callback?code=c&state={q['state'][0]}"})
    for pattern in hosts.values(): pg.route(pattern, send_back)
    for who, label in (("cloudflare", "Cloudflare"), ("vercel", "Vercel"), ("github", "GitHub"), ("google", "Google")):
        home(); menu("Connections"); r = dialog().get_by_role("region", name=label)
        press(r.get_by_role("button", name="Set up"), f"Connections > {label} > Set up")
        r.get_by_label(f"{label} Client ID").fill("id"); r.get_by_label(f"{label} Client secret").fill("secret")
        if who == "vercel": r.get_by_label("Vercel Integration URL slug").fill("test")
        press(r.get_by_role("button", name="Save"), f"Connections > {label} > Save")
        for button in ("Connect", "Reconnect"):
            press(r.get_by_role("button", name=button, exact=True), f"Connections > {label} > {button}")
            if who == "github":
                box = dialog().get_by_role("checkbox", name="Select all")
                box.check(); assert dialog().locator("input[type=checkbox]:not(:checked)").count() == 0
                box.uncheck(); expect(dialog().get_by_role("button", name="Continue")).to_be_disabled()
                press(dialog().get_by_role("button", name="Back"), "Connections > GitHub > Back")
                r.get_by_role("button", name=button, exact=True).click()
                dialog().locator("label", has_text="Change GitHub Actions").locator("input").check()
                press(dialog().get_by_role("button", name="Continue"), "Connections > GitHub > Continue")
                found.update(["Connections > GitHub > Back", "Connections > GitHub > Continue", "Connections > GitHub > Select all"])
            expect(r.get_by_text("Connected")).to_be_visible(timeout=15000)
        r.get_by_role("button", name="Remove", exact=True).click(); press(r.get_by_role("button", name="Confirm remove"), f"Connections > {label} > Remove"); expect(r.get_by_role("button", name="Set up")).to_be_visible()
        found.update(f"Connections > {label} > {b}" for b in ("Set up", "Save", "Connect", "Reconnect", "Remove"))
    # Model keys: saved once, chatted with through real OpenCode (the provider is pretend), and removed.
    for label, provider in (("OpenCode Go", "opencode-go"), ("NVIDIA", "nvidia"), ("Kilo", "kilo"), ("Groq", "groq"), ("Gemini", "google")):
        home(); menu("Connections"); r = dialog().get_by_role("region", name=label)
        r.get_by_label(f"{label} key").fill("test-key")
        press(r.get_by_role("button", name="Save"), f"Connections > {label} > Save"); expect(r.get_by_text("Saved", exact=True)).to_be_visible(timeout=60000)
        press(dialog().get_by_role("button", name="Close"), "Connections > Close")
        chip = pg.get_by_role("button", name="Model", exact=True)
        rows = lambda: pg.get_by_role("dialog").locator(f'button[data-value^="{provider}/"]')
        def choose(value):
            chip.click(); pg.get_by_role("dialog").locator(f'button[data-value="{value}"]').click(); expect(pg.get_by_role("dialog")).to_have_count(0)
        chip.click(); expect(rows().first).to_be_attached(timeout=60000)
        ids = [o.get_attribute("data-value") for o in rows().all()]
        close_sheets()
        chosen = next((i for i in ids if i.endswith(("kimi-k3", "gpt-oss-20b", "llama-3.3-70b-instruct", "gemini-3.5-flash-lite"))), ids[0])
        choose(chosen)
        # A new chat, so the reply can only be this model's.
        menu("New chat"); expect(pg.get_by_text("What are we changing today?")).to_be_visible(); choose(chosen)
        # Chat titles in the menu carry the same words, so only the reply itself is counted.
        reply = pg.locator("p", has_text="Hello from the test model.")
        expect(reply).to_have_count(0)
        pg.get_by_label("Message").fill("hello " + label); pg.get_by_role("button", name="Send").click()
        expect(reply).to_have_count(1, timeout=90000)
        choose("")
        home(); menu("Connections"); r = dialog().get_by_role("region", name=label)
        r.get_by_role("button", name="Remove", exact=True).click(); press(r.get_by_role("button", name="Confirm remove"), f"Connections > {label} > Remove"); expect(r.get_by_label(f"{label} key")).to_be_visible(timeout=60000)
        press(dialog().get_by_role("button", name="Close"), "Connections > Close")
        chip.click(); expect(rows()).to_have_count(0, timeout=60000); close_sheets()
        found.update([f"Connections > {label} > Save", f"Connections > {label} > Remove"])
    home(); menu("Connections"); d = dialog()
    d.get_by_label("Service name").fill("sanity"); d.get_by_label("API address").fill("https://api.sanity.io"); d.get_by_label("Service key").fill("k")
    press(d.get_by_role("button", name="Add key"), "Connections > Add key"); expect(d.get_by_text("https://api.sanity.io")).to_be_visible()
    d.get_by_role("button", name="Remove", exact=True).click(); press(d.get_by_role("button", name="Confirm remove"), "Connections > key > Remove"); expect(d.get_by_text("https://api.sanity.io")).to_have_count(0)
    press(d.get_by_role("button", name="Close"), "Connections > Close")
    found.update(["Connections > Add key", "Connections > key > Remove", "Connections > Close"])

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
    for size, viewport in (("phone", {"width": 390, "height": 844}), ("laptop", {"width": 1280, "height": 800})):
        pg = browser.new_page(viewport=viewport, permissions=["clipboard-read", "clipboard-write", "microphone"])
        pg.add_init_script("window.__toasts = 0; addEventListener('toast', () => window.__toasts++)")
        pg.on("pageerror", lambda e: fail("page", "error: " + str(e)[:200]))
        pg.on("response", lambda r: r.status == 500 and fail("server", f"500 from {r.url}"))
        # Updating OpenCode would download a new program in the middle of the test.
        pg.route("**/api/oc/global/upgrade", lambda r: r.fulfill(json={"success": True}))
        try:
            if size == "phone":
                flows()
                rarely_seen()
                screen("InstaBox", lambda: menu("InstaBox"))
                screen("OpenCode settings", lambda: menu("OpenCode settings"))
                screen("Perch settings", lambda: (menu("Perch"), menu("Perch settings")))
                pg.evaluate("localStorage.setItem('engine', 'opencode')")
            else:
                for item in ("InstaBox", "OpenCode settings", "New chat", "Connections", "Server keys", "InstaBox key", "Change password"):
                    home(); press(pg.locator("aside").get_by_role("button", name=item, exact=True), "laptop menu > " + item)
                home(); press(pg.locator("aside").get_by_role("button", name="Lock the app"), "laptop menu > Lock the app"); expect(pg.get_by_label("Password", exact=True)).to_be_visible()
        except Exception as e: fail(size, "stopped: " + str(e)[:600])
        pg.screenshot(path=out / f"{size}-end.png"); pg.close()
    browser.close()

listed = here / "buttons.txt"
now = "".join(f"{b}\n" for b in sorted(found))
if os.environ.get("UPDATE") or not listed.exists(): listed.write_text(now)
old = set(listed.read_text().splitlines())
for b in sorted(found - old): problems.append("not on the list: " + b)
for b in sorted(old - found): problems.append("on the list but not found: " + b)
(out / "result.txt").write_text(f"{pressed[0]} presses, {len(found)} buttons, {len(problems)} problems\n" + "".join(p + "\n" for p in problems))
print((out / "result.txt").read_text())
sys.exit(1 if problems else 0)
