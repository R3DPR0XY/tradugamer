import { test } from "node:test";
import assert from "node:assert/strict";
import { parseLines, readChat, translateChat } from "../src/image.ts";

const json = (lines: [string, string][]) => JSON.stringify({ lines: lines.map(([name, text]) => ({ name, text })) });
const reply = (body: unknown, status = 200) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
const opts = { baseUrl: "http://localhost:11434", model: "x" };

test("lê as linhas, mesmo depois de um <think>", () => {
  assert.deepEqual(parseLines(`<think>{"name":"a","text":"b"}</think>${json([["Borvak", "brb"]])}`), [{ name: "Borvak", text: "brb" }]);
});
test("JSON cortado aproveita as linhas completas, inclusive com chaves no texto", () => {
  const raw = '{"lines":[{"name":"a","text":"{oi} \\"x\\""},{"name":"b","text":"tch';
  assert.deepEqual(parseLines(raw), [{ name: "a", text: '{oi} "x"' }]);
  assert.deepEqual(parseLines("não é JSON"), []);
});
test("tira horário, nome repetido e linha vazia", () => {
  const raw = json([["[12:34] MintyFox:", "MintyFox: [12:34] ye"], ["a", "  "], ["21:04", "20:00 raid?"]]);
  assert.deepEqual(parseLines(raw), [{ name: "MintyFox", text: "ye" }, { name: "", text: "20:00 raid?" }]);
});
test("laço de repetição vira uma linha só; repetir uma vez é normal", () => {
  assert.equal(parseLines(json([["a", "gg"], ["a", "gg"], ["a", "gg"], ["a", "gg"], ["b", "ok"]])).length, 2);
  assert.equal(parseLines(json([["a", "gg"], ["a", "gg"]])).length, 2);
});
test("no máximo 40 linhas", () => {
  assert.equal(parseLines(json(Array.from({ length: 60 }, (_, i) => ["a", `${i}`]))).length, 40);
});

test("readChat repete sem think e devolve mensagens em português nos erros", async (t) => {
  const bodies: any[] = [];
  const answers = [reply("model does not support thinking", 400), reply({ message: { content: json([["a", "hi"]]) } })];
  t.mock.method(globalThis, "fetch", async (_: unknown, init: RequestInit) => {
    bodies.push(JSON.parse(init.body as string));
    return answers.shift()!;
  });
  assert.deepEqual(await readChat("AAAA", opts), [{ name: "a", text: "hi" }]);
  assert.deepEqual(bodies.map((b) => "think" in b), [true, false]);
  assert.deepEqual(bodies[0].messages[0].images, ["AAAA"]);
  answers.push(reply({ message: { content: '{"lines":[]}' } }), reply("not found", 404));
  await assert.rejects(readChat("AAAA", opts), /^Error: Não achei texto/);
  await assert.rejects(readChat("AAAA", opts), /ollama pull x/);
});

test("translateChat não chama o modelo para o que já é português e respeita o cancelamento", async (t) => {
  t.mock.method(globalThis, "fetch", async () => assert.fail("não era para chamar o modelo"));
  const lines = [{ name: "a", text: "não vou jogar hoje, você vai?" }, { name: "b", text: ":)" }];
  const got: string[] = [];
  await translateChat(lines, { ...opts, glossary: [], tone: "slang" }, (_, s) => got.push(s));
  assert.deepEqual(got, lines.map((l) => l.text));
  await assert.rejects(translateChat(lines, { ...opts, glossary: [], tone: "slang", signal: AbortSignal.abort() }, () => {}));
});
test("uma linha que o modelo errou fica no original e as outras saem", async () => {
  let n = 0;
  globalThis.fetch = (async () => {
    const content = n++ === 0 ? "isso não é JSON" : JSON.stringify({ detected: "en", translation: "já volto", alternative: "", intent: "", notes: [] });
    return new Response(`${JSON.stringify({ message: { content }, done: true })}\n`);
  }) as typeof fetch;
  const out: string[] = [];
  await translateChat([{ name: "a", text: "where are you" }, { name: "b", text: "be right back" }], { ...opts, spell: async () => [], glossary: [], tone: "slang" }, (_, t) => out.push(t));
  assert.deepEqual(out, ["where are you", "já volto"]);
});
