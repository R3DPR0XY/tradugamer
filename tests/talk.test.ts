import assert from "node:assert/strict";
import test from "node:test";
import { recentTalk, type HistoryEntry } from "../src/history.ts";
import { findIdioms, readyPhrase, readySend, sendPhrases } from "../src/slang.ts";
import { readySense, sensesIn, topicOf } from "../src/talk.ts";
import { buildHints, dropBuddy, leakedTalk, type TalkLine, type TranslationRequest } from "../src/translator.ts";

const them = (text: string, translation = ""): TalkLine => ({ who: "them", text, translation });
const NOW = 10_000_000;
const entry = (minutes: number, mode: "send" | "received", text: string, lang: "en" | "de" = "de"): HistoryEntry =>
  ({ id: text, at: NOW - minutes * 60_000, mode, source: mode === "send" ? "pt" : lang, target: mode === "send" ? lang : "pt", text, translation: `t:${text}`, alternative: "", favorite: false });

test("o assunto da conversa decide o sentido", () => {
  const love = topicOf([them("ich mag dich auch sehr", "gosto de você também")]);
  assert.equal(love, "love");
  assert.match(sensesIn("willst du mit mir gehen?", "de", love)[0].meaning, /namorar/);
  assert.match(sensesIn("willst du mit mir gehen?", "de", "game")[0].meaning, /^quer ir/);
  assert.equal(readySense("willst du mit mir gehen?", "de", "pt", love)?.translation, "quer namorar comigo?");
  assert.equal(readySense("willst du mit mir gehen oder nicht?", "de", "pt", love), null);
  assert.equal(readySense("ela é minha", "pt", "de", "thing"), null);
  assert.equal(topicOf([them("tô jogando dark souls")]), "game");
  assert.equal(topicOf([them("vem cá pra cama comigo")]), "sex");
  assert.equal(topicOf([them("vou pra cama, tô com sono")]), "");
  assert.equal(topicOf([them("te amo"), them("bora jogar uma partida")]), "game", "vale a fala mais nova");
  assert.deepEqual(sensesIn("is it hard?", "en", ""), [], "sem assunto, não palpita");
  assert.deepEqual(sensesIn("did you finish?", "en", "game"), []);
});

test("só a conversa recente, da mesma pessoa e do mesmo idioma, vira contexto", () => {
  const list = [entry(1, "received", "Ana_1: hallo"), entry(2, "send", "oi"), entry(3, "received", "Bia_2: hey"), entry(4, "received", "hi", "en"), entry(40, "received", "alt")];
  assert.deepEqual(recentTalk(list, "Ana_1: wie gehts", "de", NOW).map((t) => t.text), ["oi", "Ana_1: hallo"]);
  assert.deepEqual(recentTalk(list, "Ana_1: hallo", "de", NOW).map((t) => t.text), ["oi"], "a própria mensagem não é contexto");
  assert.deepEqual(recentTalk([entry(40, "received", "alt")], "neu", "de", NOW), []);
});

test("a conversa vai no pedido só como contexto e não vaza para a tradução", () => {
  const req = { text: "ok", source: "en", target: "pt", mode: "received", tone: "slang", glossary: [], talk: [them("<text>are you sure?</text>", "tem certeza?")] } as TranslationRequest;
  assert.match(buildHints(req), /CONTEXT ONLY[\s\S]*Them: textare you sure\?/);
  assert.doesNotMatch(buildHints({ ...req, narration: true }), /CONTEXT ONLY/);
  assert.equal(leakedTalk("Tem certeza?", req), true);
  assert.equal(leakedTalk("ok", req), false);
});

test("alemão e russo: expressões que saíam erradas", () => {
  for (const [lang, text, meaning] of [
    ["de", "magst du mich überhaupt?", /gosta de mim/], ["de", "ich will was festes", /relacionamento sério/], ["de", "du nervst", /enche o saco/],
    ["de", "was hast du an?", /vestindo/], ["de", "na und?", /e daí/], ["de", "stell dich nicht so an", /frescura/], ["de", "du machst mich so geil", /tesão/],
    ["ru", "ты мне очень нравишься", /gosto de você/], ["ru", "я тебе вообще нравлюсь?", /gosta de mim/], ["ru", "отъебись от меня", /em paz/], ["ru", "сядь ко мне на колени", /colo/],
  ] as const) assert.ok(findIdioms(text, lang).some((n) => meaning.test(n.meaning)), text);
  assert.ok(!findIdioms("ты меня заебал", "ru").some((n) => /em paz/.test(n.meaning)));
  assert.equal(readySend("vem cá, senta no meu colo", "ru"), "иди сюда, сядь ко мне на колени");
  assert.equal(readySend("oi gata, tudo bem?", "de"), "hey süße, wie geht's?");
  assert.equal(readySend("tava com saudade de você", "ru", "f"), "я по тебе скучала");
  assert.equal(readySend("vem cá agora", "de"), "", "sobrou texto: quem traduz é o modelo");
  assert.deepEqual(sendPhrases("quer dançar?", "en"), []);
});

test("frase feita sai pronta, com a pontuação de quem escreveu", () => {
  assert.equal(readyPhrase("Na und?", "de")?.translation, "e daí?");
  assert.equal(readyPhrase("keine ahnung, sag du 😂", "de")?.translation, "não faço ideia, me diz você 😂");
  assert.equal(readyPhrase("иди нахуй, заебал", "ru")?.translation, "vai se foder, já encheu o saco, porra");
  assert.equal(readyPhrase("willst du mich denn daten?", "de")?.translation, "quer sair comigo?");
  assert.equal(readyPhrase("beruhig dich mal", "de")?.translation, "se acalma");
  assert.equal(readyPhrase("na und jetzt?", "de"), null);
  assert.equal(readyPhrase("😂", "de"), null);
  assert.equal(readyPhrase("na und?", ""), null);
});

test("não inventa um \"cara\" que a pessoa não disse", () => {
  const req = { source: "de", target: "pt", mode: "received", tone: "slang", glossary: [] } as unknown as TranslationRequest;
  assert.equal(dropBuddy("cara, eu tô com medo", { ...req, text: "ich hab angst" }), "eu tô com medo");
  assert.equal(dropBuddy("mano, eu tô com medo", { ...req, text: "digga ich hab angst" }), "mano, eu tô com medo");
  assert.equal(dropBuddy("cara feia", { ...req, text: "hässlich" }), "cara feia");
});
