import { test } from "node:test";
import assert from "node:assert/strict";
import { applyCorrection, editDistance, knownWords } from "../src/spelling.ts";

const known = knownWords("pt", ["lexi"]);

test("letras trocadas contam como um erro", () => {
  assert.equal(editDistance("isos", "isso"), 1);
  assert.equal(editDistance("lidna", "linda"), 1);
  assert.equal(editDistance("onetm", "um"), 4);
});

test("aceita erro de digitação e recusa troca de palavra", () => {
  assert.equal(applyCorrection("Gostou? Isos é bom..", "Gostou? isso é bom..", known, null), "Gostou? Isso é bom..");
  assert.equal(applyCorrection("comprie onetm", "comprei um", known, null), "comprei onetm");
  assert.equal(applyCorrection("oi tudo bem", "oi", known, null), "oi tudo bem");
});

test("não mexe em gíria, glossário nem no que o corretor reconhece", () => {
  assert.equal(applyCorrection("vlw krl lexi", "vale cara lexo", known, null), "vlw krl lexi");
  assert.equal(applyCorrection("casa lidna", "cama linda", known, [{ word: "lidna", suggestions: ["linda"] }]), "casa linda");
});

test("letras trocadas de lugar são corrigidas mesmo sem o modelo", () => {
  const unknown = [
    { word: "lidna", suggestions: ["linda", "lida"] },
    { word: "comprie", suggestions: ["comprime", "comprei"] },
    { word: "trade", suggestions: ["tarde"] },
    { word: "Dalia", suggestions: ["Lidia"] },
  ];
  assert.equal(applyCorrection("ta lidna, comprie trade Dalia", "resposta torta", known, unknown), "ta linda, comprei trade Dalia");
});
