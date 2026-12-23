def sub(path, old, new):
    s = open(path).read()
    assert s.count(old) == 1, old
    open(path, 'w').write(s.replace(old, new))

W = 'gateway/worker.js'
sub(W, 'const SERVICE_WORKER = `\n', 'const SERVICE_WORKER = `\nself.addEventListener("install", () => self.skipWaiting());\nconst tell = (said) => fetch("/api/push/phone?said=" + encodeURIComponent(said), { method: "POST" }).catch(() => {});\n')
sub(W, 'c.visibilityState === "visible")) return;\n', 'c.visibilityState === "visible")) return tell("arrived, app was open so nothing shown");\n  try {\n')
sub(W, 'data: news.chat || "" });\n', 'data: news.chat || "" });\n    await tell("shown: " + (news.title || "0.5"));\n  } catch (error) { await tell("could not show: " + error.message); }\n')
sub(W, '    return answers;\n  },\n', '    await this.note(`sent "${news.title}: ${news.body}" to ${phones.length} phone(s), push service answered ${answers.join(", ") || "-"}`);\n    return answers;\n  },\n  /** The last things that happened to notifications, to find where one got lost. Holds no addresses or keys. */\n  async note(what) {\n    const log = (await this.state.storage.get("pushlog")) ?? [];\n    await this.state.storage.put("pushlog", [...log, `${new Date().toISOString()} ${what}`].slice(-30));\n  },\n')
sub(W, '    if (op === "push-add") {\n', '    if (op === "push-log") return json((await store.get("pushlog")) ?? []);\n    if (op === "push-phone") { await this.note("phone says: " + String(set).slice(0, 120)); return json({ ok: true }); }\n    if (op === "push-add") {\n')
sub(W, '      await store.put("watch", { ...(await store.get("watch")), [set]:', '      await this.note("watching a task");\n      await store.put("watch", { ...(await store.get("watch")), [set]:')
sub(W, 'read("/permission")]); } catch {}', 'read("/permission")]); } catch (error) { await this.note("could not ask the server: " + error.message); }')
sub(W, '    if (path === "/api/push/last") return auth(env, { op: "push-news" });\n', '    if (path === "/api/push/last") return auth(env, { op: "push-news" });\n    if (path === "/api/push/log") return auth(env, { op: "push-log" });\n    if (path === "/api/push/phone" && request.method === "POST") return auth(env, { op: "push-phone", set: url.searchParams.get("said") ?? "" });\n')
sub('developer-workspace/scripts/live/test.py', 'ok("notifications-on")\n', 'ok("notifications-on")\n    log = pg.request.get("http://127.0.0.1:4500/api/push/log").json()\n    assert any("push service answered 20" in line for line in log), log; ok("notification-log")\n')
