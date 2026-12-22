import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanEntry, exportGlossary, hasEntry, mergeEntries, parseImport, searchEntries, updateEntry } from "../src/glossary.ts";
import type { GlossaryEntry } from "../src/translator.ts";

const gg: GlossaryEntry = { term: "gg", meaning: "bom jogo", lang: "en" };
const mlk: GlossaryEntry = { term: "mlk", meaning: "moleque", lang: "pt" };

test("valida e normaliza itens", () => {
  assert.deepEqual(cleanEntry({ term: " gg ", meaning: "bom\njogo", lang: "en", extra: 1 }), gg);
  for (const bad of [null, "gg", {}, { ...gg, lang: "xx" }, { ...gg, lang: "toString" }, { ...gg, term: "  " }, { ...gg, meaning: 3 }]) {
    assert.equal(cleanEntry(bad), null);
  }
});

test("duplicado é termo + idioma, sem diferenciar maiúsculas", () => {
  assert.ok(hasEntry([gg], { term: "GG", lang: "en" }));
  assert.ok(!hasEntry([gg], { term: "gg", lang: "pt" }));
  const r = mergeEntries([gg], [{ ...gg, term: "Gg", meaning: "outro" }, mlk, { ...mlk, term: "MLK" }]);
  assert.equal(r.added, 1);
  assert.deepEqual(r.list, [gg, mlk]);
});

test("editar não pode colidir com outro item", () => {
  assert.equal(updateEntry([gg, mlk], mlk, { ...gg, term: "GG" }), null);
  assert.deepEqual(updateEntry([gg, mlk], gg, { ...gg, term: "GG" }), [{ ...gg, term: "GG" }, mlk]);
});

test("busca ignora acentos e maiúsculas, em ordem alfabética", () => {
  const vc: GlossaryEntry = { term: "vc", meaning: "você", lang: "pt" };
  assert.deepEqual(searchEntries([vc, mlk, gg], "VOCE"), [vc]);
  assert.deepEqual(searchEntries([vc, mlk, gg], ""), [gg, mlk, vc]);
});

test("exportar e importar dá a mesma lista", () => {
  assert.deepEqual(parseImport(exportGlossary([gg, mlk])), { entries: [gg, mlk], invalid: 0 });
  assert.equal(parseImport("\uFEFF[]").entries.length, 0);
});

test("importação rejeita arquivo ruim e conta itens inválidos", () => {
  assert.throws(() => parseImport("{oops"), /JSON válido/);
  assert.throws(() => parseImport('{"term":"gg"}'), /lista/);
  assert.deepEqual(parseImport(JSON.stringify([gg, { term: "x" }])), { entries: [gg], invalid: 1 });
});
