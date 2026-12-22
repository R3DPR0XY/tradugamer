import { test } from "node:test";
import assert from "node:assert/strict";
import { detectLang, guessLang } from "../src/language.ts";
import type { Lang } from "../src/translator.ts";

const SAMPLES: [Lang, string[]][] = [
  ["en", ['MoonRabbit: "Yes, it feels amazing."', "good morning babe", "what's your favorite color?", "i'm down if you are", "nah he's capping fr", "wanna cuddle and watch a movie?", "hru cutie? tysm for last night", "you look so hot in that dress", "brb gotta eat"]],
  ["pt", ["Gostou? eu tive uma ideia pra aproveitar isos melhor ainda..", "vc ta mt lidna hj, quer slair cmg", "oi amor, como foi seu dia?", "caralho mano que saudade", "cadê vc? te esperei um tempão", "bora jogar mais uma?", "não gostei nem um pouco disso", "/me sorri e abraça ela", "tudo bem? bora no server fazer trade", "me conta uma piada", "olha o tamanho disso kkkk"]],
  ["es", ["te echo de menos, cuándo entras?", "hola guapa, qué haces hoy?", "no mames wey, ese pinche campero", "quieres jugar conmigo?", "estoy muy cansado, mañana hablamos"]],
  ["fr", ["t'es où ? je t'attends depuis une heure", "salut mdr t'es trop chelou toi", "tu veux jouer ce soir ?", "je pense à toi tout le temps"]],
  ["it", ["ciao bella, come stai?", "boh raga, che palle sto gioco", "ti va di giocare stasera?", "mi manchi un sacco, quando vieni?"]],
  ["de", ["digga kp was du willst", "hast du heute abend zeit?", "ich vermisse dich so sehr", "lass uns noch eine runde spielen"]],
  ["ru", ["го катку, чё молчишь", "ты где? я тебя жду"]],
  ["pl", ["cześć, co robisz dzisiaj?", "wyglądasz przepięknie tej nocy", "siema stary, gramy?", "tesknie za toba, kiedy bedziesz?", "nie mogę się doczekać jutra", "kocham cię"]],
  ["zh", ["晚上好", "你在干嘛？", "哈哈哈 我觉得你应该先看仔细你眼前的女孩 而不是我", "兄弟 上afk了吗"]],
];

test("reconhece o idioma de mensagens curtas", () => {
  const wrong = SAMPLES.flatMap(([lang, texts]) => texts.filter((t) => detectLang(t) !== lang).map((t) => `${lang}: ${t} -> ${detectLang(t) || "?"} (${guessLang(t) || "?"})`));
  assert.deepEqual(wrong, []);
});

test("não arrisca quando não há pista", () => {
  for (const t of ["ok", "lol", "😂😂", "gg", "MoonRabbit", "hmm", "おはよう、元気？", "안녕"]) assert.equal(detectLang(t), "", t);
});

test("nick em outro alfabeto não muda o idioma", () => {
  assert.equal(detectLang("oi 小星, você tá linda hoje, tudo bem?"), "pt");
  assert.equal(detectLang("hey Анна, how are you doing today?"), "en");
});
