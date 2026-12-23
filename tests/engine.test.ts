import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITS, ollamaChat } from "../src/engine.ts";

const opts = { baseUrl: "http://localhost:11434", model: "m" };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Ollama de mentira: responde depois de um tempo e anota o que recebeu. */
function fake(ms: number) {
  const log = { sent: [] as string[], active: 0, most: 0, cut: 0 };
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    log.sent.push(JSON.parse(String(init.body)).tag);
    log.most = Math.max(log.most, ++log.active);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, ms);
      init.signal?.addEventListener("abort", () => (log.cut++, clearTimeout(timer), log.active--, reject(init.signal!.reason)));
    });
    log.active--;
    return new Response('{"message":{"content":"o"}}\n{"message":{"content":"i"},"done":true,"eval_count":2}');
  }) as typeof fetch;
  return log;
}

test("cancelar solta a tela na hora, mas não corta o pedido nem envia os do meio", async () => {
  const log = fake(40);
  const controllers = [1, 2, 3].map(() => new AbortController());
  const jobs = controllers.map((c, i) => ollamaChat({ ...opts, signal: c.signal }, { tag: `velho${i}` }));
  const results = Promise.allSettled(jobs);
  await wait(10);
  const start = Date.now();
  controllers.forEach((c) => c.abort());
  assert.deepEqual((await results).map((r) => r.status), ["rejected", "rejected", "rejected"]);
  assert.ok(Date.now() - start < 25);
  const { raw, end } = await ollamaChat(opts, { tag: "novo" });
  assert.equal(raw, "oi");
  assert.equal(end.eval_count, 2);
  assert.deepEqual(log.sent, ["velho0", "novo"]);
  assert.equal(log.most, 1);
  assert.equal(log.cut, 0);
});

test("Ollama mudo vira aviso, e o próximo pedido ainda sai", async () => {
  const before = LIMITS.first;
  LIMITS.first = 20;
  fake(10_000);
  await assert.rejects(ollamaChat(opts, { tag: "mudo" }), /parou de responder/);
  LIMITS.first = before;
  fake(1);
  assert.equal((await ollamaChat(opts, { tag: "depois" })).raw, "oi");
});
