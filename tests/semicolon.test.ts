import { test } from "node:test";
import assert from "node:assert/strict";
import { plainIdioms } from "../src/translator.ts";
import { matchStyle, noSemicolon } from "../src/style.ts";

test("ponto e vírgula vira vírgula, carinhas e links ficam", () => {
  assert.equal(matchStyle("mas vc tem que vir, eu quero", "but you have to come; i want it", "en"), "but you have to come, i want it");
  assert.equal(noSemicolon("one;two ; three"), "one, two, three");
  assert.equal(noSemicolon("我来了；你呢"), "我来了，你呢");
  for (const t of ["you make it easy ;)", "nice;) ok", "T;T", ";P lol", "https://x.com/aa;bb"]) assert.equal(noSemicolon(t), t);
});
test("amou e ama mantém o passado e o presente", () => {
  assert.equal(plainIdioms("meu gato amou e ama dormir"), "meu gato amou e ainda ama dormir");
  assert.equal(plainIdioms("falou e saiu"), "falou e saiu");
});
