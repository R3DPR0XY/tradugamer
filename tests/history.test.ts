import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addEntry,
  clearHistory,
  parseHistory,
  removeEntry,
  searchHistory,
  toggleFavorite,
  type HistoryEntry,
  type NewEntry,
} from "../src/history.ts";

const MIN = 60_000;
const make = (text: string, at = 0, extra: Partial<NewEntry> = {}): NewEntry => ({
  at,
  mode: "send",
  source: "pt",
  target: "en",
  text,
  translation: `t:${text}`,
  alternative: "",
  ...extra,
});
const texts = (list: HistoryEntry[]) => list.map((e) => e.text);
const build = (...entries: NewEntry[]) => entries.reduce(addEntry, [] as HistoryEntry[]);

test("parseHistory descarta inválidos e ids repetidos", () => {
  const [a] = build(make("oi"));
  const bad = [null, 1, { ...a, id: "" }, { ...a, id: "b", target: "xx" }, { ...a, id: "c", mode: "x" }, { ...a, id: "d", at: "1" }, { ...a, id: "e", favorite: 1 }];
  assert.deepEqual(parseHistory([a, ...bad, a, { ...a, id: "f", source: "" }]), [a, { ...a, id: "f", source: "" }]);
  assert.deepEqual(parseHistory({}), []);
});

test("mais novo primeiro, ids únicos", () => {
  const list = build(make("oi"), make("tchau", 1));
  assert.deepEqual(texts(list), ["tchau", "oi"]);
  assert.notEqual(list[0].id, list[1].id);
});

test("rascunho recente é substituído, digitando ou apagando", () => {
  const list = build(make("Oi tu"), make(" oi tudo bem ", MIN), make("oi tudo", 2 * MIN));
  assert.deepEqual(texts(list), ["oi tudo"]);
});

test("não substitui se demorou, mudou modo/idioma ou é favorito", () => {
  assert.equal(build(make("oi"), make("oi tudo", 2 * MIN)).length, 2);
  assert.equal(build(make("oi"), make("oi tudo", 0, { target: "es" })).length, 2);
  assert.equal(build(make("oi"), make("oi tudo", 0, { mode: "received" })).length, 2);
  const list = build(make("oi"));
  assert.equal(addEntry(toggleFavorite(list, list[0].id), make("oi tudo")).length, 2);
});

test("rascunho de um modo é achado mesmo com outro modo no topo", () => {
  const list = build(make("oi"), make("hello", 1, { mode: "received" }), make("oi tudo", 2));
  assert.deepEqual(texts(list), ["oi tudo", "hello"]);
});

test("texto idêntico sobe, atualiza a tradução e mantém o favorito", () => {
  let list = build(make("oi"), make("tchau", 5 * MIN));
  const id = list[1].id;
  list = addEntry(toggleFavorite(list, id), make("oi", 10 * MIN, { translation: "hi" }));
  assert.deepEqual(texts(list), ["oi", "tchau"]);
  assert.deepEqual([list[0].id, list[0].favorite, list[0].translation], [id, true, "hi"]);
});

test("rascunho some quando o texto final já existia", () => {
  const list = build(make("oi tudo bem"), make("oi tu", 5 * MIN), make("oi tudo bem", 5 * MIN + 1));
  assert.deepEqual(texts(list), ["oi tudo bem"]);
});

test("limite de 500 não favoritos; favoritos ficam fora da conta", () => {
  let list = build(make("fav"));
  list = toggleFavorite(list, list[0].id);
  for (let i = 0; i < 502; i++) list = addEntry(list, make(`${i}.`, (i + 1) * 3 * MIN));
  assert.equal(list.length, 501);
  assert.equal(list.filter((e) => e.favorite).length, 1);
  assert.ok(!texts(list).includes("1."));
  assert.ok(texts(list).includes("2."));
});

test("busca sem maiúsculas nem acentos, com filtro de favoritos", () => {
  let list = build(make("você", 0, { translation: "you", alternative: "ya" }), make("tchau", 5 * MIN));
  assert.deepEqual(texts(searchHistory(list, "VOCE", false)), ["você"]);
  assert.deepEqual(texts(searchHistory(list, "Ya", false)), ["você"]);
  assert.deepEqual(texts(searchHistory(list, "t:tch", false)), ["tchau"]);
  list = toggleFavorite(list, list[0].id);
  assert.deepEqual(texts(searchHistory(list, "", true)), ["tchau"]);
});

test("remover e limpar (favoritos ficam)", () => {
  let list = build(make("a"), make("b"), make("c"));
  assert.deepEqual(texts(removeEntry(list, list[1].id)), ["c", "a"]);
  list = toggleFavorite(list, list[2].id);
  assert.deepEqual(texts(clearHistory(list)), ["a"]);
});
