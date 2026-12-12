// Deterministic OpenAI-compatible stream for integration tests. Listens on loopback only.
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export async function createFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sentry-rpc-"));
  let requests = 0;
  const server = http.createServer(async (request, response) => {
    for await (const chunk of request) { void chunk; }
    requests++;
    response.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
    const send = (delta, finish_reason = null) => {
      const event = { id: "fixture-" + requests, object: "chat.completion.chunk", created: 1,
        model: "qwen-fixture", choices: [{ index: 0, delta, finish_reason }] };
      response.write("data: " + JSON.stringify(event) + "\n\n");
    };
    send({ role: "assistant" });
    if (requests === 1) {
      send({ reasoning_content: "I will inspect the local package before answering." });
      send({ tool_calls: [{ index: 0, id: "fixture-read", type: "function",
        function: { name: "bash", arguments: JSON.stringify({ command: "node -p 1" }) } }] });
      send({}, "tool_calls");
    } else {
      send({ content: "The package is pi-think-sentry. The test script runs the test suite." });
      send({}, "stop");
    }
    response.end("data: [DONE]\n\n");
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const port = server.address().port;
  fs.writeFileSync(path.join(root, "models.json"), JSON.stringify({ providers: {
    "sentry-fixture": { baseUrl: "http://127.0.0.1:" + port + "/v1", api: "openai-completions",
      apiKey: "local-fixture", models: [{ id: "qwen-fixture", name: "Local integration fixture",
        reasoning: true, input: ["text"], contextWindow: 128000, maxTokens: 2048,
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }] }
  } }));
  return {
    args: ["--agent-dir", root, "--no-extensions", "--no-skills", "--no-prompt-templates",
      "--no-themes", "--provider", "sentry-fixture", "--model", "qwen-fixture"],
    root,
    close() {
      server.closeAllConnections();
      server.close();
      fs.rmSync(root, { recursive: true, force: true });
    }
  };
}
