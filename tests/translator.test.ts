import { test } from "node:test";
import assert from "node:assert/strict";
import { addSubject, buildHints, buildSystemPrompt, copiedExample, fixNotes, nextHurry, parseResult, plainMissing, readPartialString, splitCommand, splitQuotes, stripThink, translate, untranslated, type TranslationRequest } from "../src/translator.ts";
import { COMMON, EMOJI, SLANG, containsTerm, findSlang, replaceLeftovers, suggestSlang } from "../src/slang.ts";
import { guessLang } from "../src/language.ts";

const base: TranslationRequest = { text: "oi", source: "auto", target: "es", mode: "send", tone: "slang", glossary: [] };

test("remove bloco think, fechado ou aberto", () => {
  assert.equal(stripThink('<think>hmm {"a":1}</think>\n{"b":2}'), '{"b":2}');
  assert.equal(stripThink("<think>ainda pensando"), "");
});

test("lê texto parcial, com escapes cortados", () => {
  assert.equal(readPartialString('{"translation": "oi, tu', "translation"), "oi, tu");
  assert.equal(readPartialString('{"translation": "a \\"b\\" \\u00', "translation"), 'a "b" ');
  assert.equal(readPartialString('{"translation": "a\\', "translation"), "a");
  assert.equal(readPartialString('{"detected": "en"', "translation"), undefined);
});

test("espanhol nunca sai com ¿ ¡", () => {
  const r = parseResult('{"detected":"pt","translation":"¿Qué tal?","alternative":"¡Hola!","intent":"","notes":[{"term":"¡wey!","meaning":"cara"}]}', "es");
  assert.equal(r.translation, "Qué tal?");
  assert.equal(r.alternative, "Hola!");
  assert.equal(r.notes[0].term, "wey!");
});

test("JSON inválido ou vazio vira erro claro", () => {
  assert.throws(() => parseResult("desculpa, não posso", "en"), /formato inválido/);
  assert.throws(() => parseResult('{"translation":""}', "en"), /não devolveu tradução/);
});

test("glossário e palavrões entram no prompt", () => {
  const p = buildSystemPrompt({ ...base, glossary: [{ term: "mlk", meaning: "moleque", lang: "pt" }] });
  assert.match(p, /mlk = moleque/);
  assert.match(p, /Never soften/);
});

test("o começo do pedido não muda com o texto, para o Ollama reaproveitar", () => {
  const glossary = Array.from({ length: 40 }, (_, i) => ({ term: `termo${i}`, meaning: `coisa${i}`, lang: "en" as const }));
  for (const list of [[], glossary.slice(0, 5), glossary]) {
    const p = (text: string) => buildSystemPrompt({ ...base, target: "en", source: "pt", text, glossary: list });
    assert.equal(p("mano que delícia, bora\nranked termo3"), p("bom dia"));
  }
  assert.match(buildHints({ ...base, target: "en", source: "pt", text: "usa o termo3", glossary }), /termo3 = coisa3/);
});

test("notas: corrige pelo dicionário e descarta o que não está no texto", () => {
  const req: TranslationRequest = { ...base, text: "PTDR t'es chelou 👀", target: "pt", mode: "received" };
  const r = fixNotes({ detected: "fr", translation: "x", alternative: "", intent: "", notes: [
    { term: "ptdr", meaning: "inventado" }, { term: "mlk", meaning: "nada a ver" }, { term: "👀", meaning: "de olho" }] }, req);
  assert.deepEqual(r.notes.map((n) => n.term), ["ptdr", "chelou", "👀"]);
  assert.match(r.notes[0].meaning, /risada forte/);
});

test("glossário pessoal ganha do dicionário e não casa pedaço de palavra", () => {
  const req: TranslationRequest = { ...base, text: "that is capital, bro", target: "pt", mode: "received", glossary: [{ term: "bro", meaning: "meu parça", lang: "en" }] };
  const r = fixNotes({ detected: "en", translation: "x", alternative: "", intent: "", notes: [] }, req);
  assert.deepEqual(r.notes, [{ term: "bro", meaning: "meu parça" }]);
});

test("detecta gíria copiada, mas aceita a que também existe no destino", () => {
  assert.deepEqual(untranslated("oi mdr", { ...base, text: "salut mdr", source: "fr", target: "pt" }), ["mdr"]);
  assert.deepEqual(untranslated("mano, bro", { ...base, text: "bro", source: "en", target: "es" }), []);
});

test("reconhece quando o modelo repete o exemplo do prompt", () => {
  const r = { detected: "en" as const, translation: "mano cala a boca porra, cê é muito chato kkkk", alternative: "", intent: "", notes: [] };
  assert.equal(copiedExample(r, { ...base, text: "salut mdr", target: "pt" }), true);
  assert.equal(copiedExample({ ...r, translation: "oi kkk" }, { ...base, text: "salut mdr", target: "pt" }), false);
});

test("dicionário: todo termo tem significado e é encontrável", () => {
  for (const e of [...Object.values(SLANG).flat(), ...COMMON]) {
    assert.ok(e.term && e.meaning, JSON.stringify(e));
    assert.ok(containsTerm(`x ${e.term} y`, e.term), e.term);
  }
  assert.ok(EMOJI.every((e) => e.term && e.meaning));
});

test("letra solta não casa dentro de contração", () => {
  assert.equal(containsTerm("don't t'es", "t"), false);
  assert.equal(containsTerm("t ou", "t"), true);
});

test("palpite de idioma", () => {
  assert.equal(guessLang("salut mdr t'es trop chelou toi, jsp quoi dire ptdr"), "fr");
  assert.equal(guessLang("brb gotta eat, wyd later?"), "en");
  assert.equal(guessLang("го катку, чё молчишь"), "ru");
  assert.equal(guessLang("vlw mlk, tamo junto"), "pt");
  assert.equal(guessLang("no mames wey, qué haces hoy"), "es");
  assert.equal(guessLang("digga kp was du willst"), "de");
  assert.equal(guessLang("boh raga, che palle sto gioco"), "it");
});

test("sugere sigla do destino a partir do português", () => {
  assert.ok(suggestSlang("já volto, vou comer", "en").some((n) => n.term === "brb"));
  assert.ok(suggestSlang("jv mano", "en").some((n) => n.term === "brb"));
  assert.deepEqual(findSlang("va te faire foutre", "fr").map((n) => n.term), ["va te faire foutre"]);
});

test("separa comando de chat do texto", () => {
  assert.deepEqual(splitCommand("/me sorri"), { command: "/me", body: "sorri", narration: true });
  assert.deepEqual(splitCommand("/w Ana oi gata"), { command: "/w Ana", body: "oi gata", narration: false });
  assert.deepEqual(splitCommand("/me"), { command: "/me", body: "", narration: true });
  assert.equal(splitCommand("24/7 aqui").command, "");
  assert.equal(splitCommand("/s/ é um canal").command, "");
});

test("regra de sensação e gênero só entram quando cabem", () => {
  const make = (build: typeof buildHints) => (r: Partial<TranslationRequest>) => build({ ...base, target: "pt", mode: "received", ...r });
  const p = make(buildHints);
  assert.match(p({ text: "babe, that feels amazing" }), /que delícia/);
  assert.doesNotMatch(p({ text: "gg, nice game" }), /que delícia/);
  assert.match(buildSystemPrompt({ ...base, target: "en", gender: "m", narration: true }), /never "their"/);
  assert.doesNotMatch(make(buildSystemPrompt)({ text: "oi" }), /masculine|feminine/);
});

test("gíria que sobrou vira a equivalente do destino", () => {
  assert.equal(replaceLeftovers("caralho mano qué bien, porra", ["caralho", "mano", "porra"], "es"), "joder bro qué bien, joder");
  assert.equal(replaceLeftovers("hola sumido", ["sumido"], "es"), "hola sumido");
});

test("detecta pedaço de frase copiado, mas não termo de jogo", () => {
  const req: TranslationRequest = { ...base, text: "bora jogar hoje ranked solo", target: "it", source: "pt" };
  assert.deepEqual(untranslated("dai a jogar hoje, ranked solo", req), ["jogar hoje"]);
  assert.deepEqual(untranslated("dai giochiamo oggi ranked solo", req), []);
});

test("saudade da pessoa vira frase simples; de outra coisa fica", () => {
  assert.equal(plainMissing("mano que saudade, bora"), "mano você me faz muita falta, bora");
  assert.equal(plainMissing("sdds de vc"), "você me faz muita falta");
  assert.equal(plainMissing("que saudade da praia"), "que saudade da praia");
  assert.equal(plainMissing("saudade de casa"), "saudade de casa");
});

test("separa aspas só quando envolvem o texto todo", () => {
  assert.deepEqual(splitQuotes('"Gostou?"'), { open: '"', body: "Gostou?", close: '"' });
  assert.equal(splitQuotes('ele disse "oi"').open, "");
  assert.equal(splitQuotes('"oi" ele disse "tchau"').open, "");
});

test("pergunta sem sujeito ganha você", () => {
  assert.equal(addSubject("Gostou? eu tive uma ideia"), "você gostou? eu tive uma ideia");
  assert.equal(addSubject("oi. quer jogar?"), "oi. você quer jogar?");
  assert.equal(addSubject("ela gostou? sim."), "ela gostou? sim.");
  assert.equal(addSubject("quer saber, cansei. bora?"), "quer saber, cansei. bora?");
});

test("placa ocupada liga o jeito rápido, e só uma boa folga desliga", () => {
  assert.equal(nextHurry(false, 120), false);
  assert.equal(nextHurry(false, 20), true);
  assert.equal(nextHurry(true, 60), true);
  assert.equal(nextHurry(true, 100), false);
  assert.doesNotMatch(buildSystemPrompt({ ...base, target: "en" }, false), /"literal"/);
});

test("com a placa ocupada, o pedido seguinte sai sem o rascunho", async (t) => {
  const formats: string[][] = [];
  let speed = 10;
  t.mock.method(globalThis, "fetch", async (_: string, init: RequestInit) => {
    formats.push(Object.keys(JSON.parse(String(init.body)).format.properties));
    const content = JSON.stringify({ detected: "pt", translation: "good morning", alternative: "gm" });
    return new Response(JSON.stringify({ message: { content }, done: true, eval_count: 40, eval_duration: (40 / speed) * 1e9 }) + "\n");
  });
  const run = () => translate({ ...base, target: "en", source: "pt", text: "bom dia" }, { baseUrl: "http://x", model: "m", spell: async () => [] });
  await run();
  speed = 120;
  await run();
  await run();
  assert.deepEqual(formats.map((f) => f.includes("literal")), [true, false, true]);
  assert.ok(formats.every((f) => !f.includes("notes")));
});
