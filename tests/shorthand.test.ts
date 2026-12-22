import { test } from "node:test";
import assert from "node:assert/strict";
import { relevantGlossary } from "../src/translator.ts";
import { expand, shorten, slangVersion } from "../src/shorthand.ts";

test("siglas entram em parte da frase", () => {
  assert.equal(shorten("i'll be right back, babe", "en"), "brb, babe");
  assert.equal(shorten("i don't know, talk to you later", "en"), "idk, ttyl");
  assert.equal(shorten("where are you from?", "en"), "where are u from?");
  assert.equal(shorten("please thank people because you know", "en"), "pls thank people cuz you know");
  assert.equal(shorten("смогу щас сейчас", "ru"), "смогу щас");
  assert.equal(shorten("you're cute", "en"), "you're cute");
});
test("versão limpa sai por extenso, sem mexer em nome nem na risada da pessoa", () => {
  assert.equal(expand("brb, idk if u can wait rn", "en", "x"), "be right back, i don't know if you can wait right now");
  assert.equal(expand("ur so cute, i like ur hair", "en", "x"), "you're so cute, i like your hair");
  assert.equal(expand("hey Ty lmao", "en", "oi Ty kkk"), "hey Ty haha");
  assert.equal(expand("I do not care. I will wait, yes I am.", "en", "x"), "I don't care. I'll wait, yes I am.");
  assert.equal(expand("nice lol", "en", "boa lol"), "nice lol");
  assert.equal(expand("je t'aime, dsl", "fr", "x"), "je t'aime, désolé");
});
test("frase parecida com sigla não é trocada", () => {
  const same = ["he plays for real madrid", "turned on by the way she moves", "let me know him better", "have a good night", "i want him to be honest with me",
    "i'm not going to lie to him", "i'm not gonna lie down", "i have no problem with that", "i never mind waiting", "i want to please him"];
  for (const t of same) assert.equal(shorten(t, "en"), t);
  assert.equal(shorten("не может быть", "ru"), "не может быть");
  assert.equal(shorten("to be honest, that's good for real", "en"), "tbh, that's good fr");
  assert.equal(expand("u.s. server, ur welcome, ur hot, fr fr", "en", "x"), "u.s. server, you're welcome, you're hot, for real");
});
test("a segunda versão ganha a sigla mesmo se o modelo esquecer", () => {
  assert.equal(slangVersion("be right back", "gonna be back", "en"), "brb");
  assert.equal(slangVersion("nice shirt", "nice shirt!", "en"), "");
  assert.equal(slangVersion("nice shirt", "sick shirt bro", "en"), "sick shirt bro");
});
test("glossário grande manda só o que tem a ver com o texto", () => {
  const many = Array.from({ length: 200 }, (_, i) => ({ term: `termo${i}x`, meaning: `coisa numero${i}x`, lang: "en" as const }));
  assert.deepEqual(relevantGlossary(many, "olha o termo7x aqui").map((g) => g.term), ["termo7x"]);
  assert.deepEqual(relevantGlossary(many, "o numero9x aqui").map((g) => g.term), ["termo9x"]);
  assert.equal(relevantGlossary(many.slice(0, 20), "nada").length, 20);
});
