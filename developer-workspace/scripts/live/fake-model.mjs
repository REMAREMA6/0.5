// A stand-in AI model (OpenAI style) so the whole path can be tested without any real provider.
import http from "node:http";
http.createServer(async (req, res) => {
  let raw = ""; for await (const c of req) raw += c;
  // Google's own style, for the Gemini key.
  if (req.url.includes(":streamGenerateContent")) {
    res.writeHead(200, { "content-type": "text/event-stream" });
    return res.end(`data: ${JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text: "Hello from the test model." }] }, finishReason: "STOP", index: 0 }] })}\n\n`);
  }
  const { messages = [], tools } = JSON.parse(raw || "{}");
  const last = messages.at(-1) ?? {};
  const text = JSON.stringify(last.content ?? "");
  if (tools && last.role === "user" && text.includes("hit limit")) {
    res.writeHead(429, { "content-type": "application/json", "retry-after": "3600" });
    return res.end(JSON.stringify({ error: { message: "Free usage exceeded", type: "rate_limit_error" } }));
  }
  res.writeHead(200, { "content-type": "text/event-stream" });
  const send = (delta, finish = null) => res.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 0, model: "test", choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`);
  const end = (finish) => { send({}, finish); res.end("data: [DONE]\n\n"); };
  if (tools && last.role === "user" && text.includes("ask me")) {
    send({ role: "assistant", tool_calls: [{ index: 0, id: "q1", type: "function", function: { name: "question", arguments: JSON.stringify({ questions: [{ header: "Colour", question: "Which colour?", options: [{ label: "Blue", description: "Blue" }, { label: "Red", description: "Red" }] }] }) } }] });
    return end("tool_calls");
  }
  if (tools && last.role === "user" && text.includes("remove")) {
    send({ role: "assistant", tool_calls: [{ index: 0, id: "c1", type: "function", function: { name: "bash", arguments: JSON.stringify({ command: "rm -f nothing-here.txt", description: "Remove a file" }) } }] });
    return end("tool_calls");
  }
  if (tools && last.role === "user" && text.includes("slow")) {
    for (let i = 0; i < 100 && !res.destroyed; i++) { send({ content: "tick " }); await new Promise((r) => setTimeout(r, 300)); }
    return end("stop");
  }
  if (text.includes("say nothing")) return end("stop");
  if (text.includes("format it")) { send({ role: "assistant", content: "secret thought</think>This is **bold**.\n\n- one\n- two" }); return end("stop"); }
  send({ role: "assistant", content: last.role === "tool" ? "The command finished." : text.includes("purple-walrus") ? "I can see the walrus." : "Hello from the test model." });
  end("stop");
}).listen(4400);
