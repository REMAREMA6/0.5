import { file } from "./engine";

/** How an attached file travels: inside the message when a model can read it, otherwise saved on the server and named. */
export async function partsFor(files: File[]) {
  return Promise.all(files.map(async (f) => {
    const mime = f.type.startsWith("image/") || f.type === "application/pdf" ? f.type
      : f.type.startsWith("text/") || /\.(txt|md|json|ya?ml|toml|csv|log|env|sh|py|js|jsx|ts|tsx|css|html|sql|xml|ini|conf)$/i.test(f.name) ? "text/plain" : "";
    if (mime && f.size <= 5_000_000) {
      const url = await new Promise<string>((done, fail) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.onerror = () => fail(r.error); r.readAsDataURL(f); });
      return { type: "file", mime, filename: f.name, url: `data:${mime};base64,${url.slice(url.indexOf(",") + 1)}` };
    }
    const path = `/tmp/05-${Date.now()}-${f.name}`;
    await file(path, f);
    return { type: "text", text: `I attached a file. It is on the server at ${path}` };
  }));
}
