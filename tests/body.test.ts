import assert from "node:assert/strict";
import test from "node:test";
import { bodyNeeds, bodyPhrase, bodySpelling, bodyWords, explainAss, fixBody, inAss, insertBody, missingBody, readyBody, receivedBody, sayBody, toAss } from "../src/body.ts";
import { presentTense } from "../src/scene.ts";
import type { Lang } from "../src/translator.ts";

test("buceta é pussy, bunda é ass, e cada idioma tem a sua", () => {
  const words: [Lang, string, string, string][] = [["en", "pussy", "cock", "ass"], ["es", "coño", "polla", "culo"], ["fr", "chatte", "bite", "cul"], ["it", "figa", "cazzo", "culo"], ["de", "muschi", "schwanz", "arsch"], ["ru", "киска", "член", "попка"], ["pl", "cipka", "kutas", "tyłek"], ["zh", "小穴", "鸡巴", "屁股"]];
  for (const [lang, pussy, cock, ass] of words) {
    assert.equal(insertBody("adoro sua xota molhada", lang), `adoro sua ${pussy} molhada`);
    assert.equal(insertBody("olha o meu pau", lang), `olha o meu ${cock}`);
    assert.equal(insertBody("mostra a bunda", lang), `mostra a ${ass}`);
    for (const t of ["vou gozar", "me fode com força", "chupa meu pau", "lambe minha xota", "bate uma pra mim"]) assert.ok(bodyPhrase(t, lang), `${lang} ${t}`);
  }
  assert.equal(fixBody("sua buceta", "", "your cunt", "en"), "your pussy");
  assert.equal(fixBody("quero sentir seu pau", "", "je veux sentir ton fric", "fr"), "je veux sentir ta bite");
  assert.equal(fixBody("adoro sua bunda", "", "j'adore ton cul", "fr"), "j'adore ton cul");
  assert.equal(fixBody("sua buceta", "", "dein muschi", "de"), "deine muschi");
  assert.equal(fixBody("você é uma puta", "", "you're a cunt", "en"), "you're a cunt");
});

test("palavras com outro sentido não viram sexo", () => {
  for (const t of ["o que rola hoje?", "a festa rola até tarde", "a gente rola junto", "o pau comeu ontem", "quebrou o pau ontem", "cara de pau", "deu pau no meu pc", "vai tomar no cu", "peito de frango", "quero comer pizza", "pica-pau", "pau de selfie"]) assert.equal(insertBody(t, "en"), t);
  for (const t of ["pain in the ass", "kick your ass", "don't be a dick", "you're such a cunt", "what a cunt", "smartass", "get your ass here", "i work my ass off"]) assert.equal(receivedBody(t, "en"), t);
  for (const t of ["¡coño!", "voy a correr en el parque", "vete a tomar por culo"]) assert.equal(receivedBody(t, "es"), t);
  assert.equal(receivedBody("che cazzo vuoi", "it"), "che cazzo vuoi");
  assert.equal(receivedBody("leck mich am arsch", "de"), "leck mich am arsch");
  assert.deepEqual(bodyWords("tá gozando com a minha cara", "en"), []);
});

test("o que chega: frase inteira conhecida sai pronta", () => {
  for (const [lang, text, want] of [
    ["en", "I wanna eat ur pussy", "quero chupar sua buceta"], ["en", "i'm gonna cum, fuck me hard", "vou gozar, me fode com força"], ["en", "my cunt is so wet", "minha buceta tá toda molhada"],
    ["es", "quiero comerte el coño", "quero chupar sua buceta"], ["fr", "lèche ma chatte", "chupa minha buceta"], ["it", "voglio leccarti la figa", "quero chupar sua buceta"],
    ["de", "leck meine muschi", "chupa minha buceta"], ["ru", "хочу полизать твою киску", "quero chupar sua buceta"], ["pl", "liż moją cipkę", "chupa minha buceta"], ["zh", "我要舔你的小穴", "quero chupar sua buceta"],
  ] as const) assert.equal(readyBody(text, lang).trim(), want, text);
  assert.equal(readyBody("did you see my ass in that dress", "en"), "");
  assert.equal(fixBody("lick it, my pussy", "lick it, my buceta", "lambe, meu p*", "pt"), "lambe, minha buceta");
});

test("/me mantém a palavra que a pessoa escreveu", () => {
  const act = "aperta a bunda dela e lambe a buceta dela";
  const es = bodyNeeds(act, "es");
  assert.deepEqual(es.map((n) => n.say), ["coño", "culo"]);
  assert.equal(sayBody("aprieta su trasero y lame su vagina", es), "aprieta su culo y lame su coño");
  assert.deepEqual(missingBody("besa su piel", es).map((n) => n.name), ["buceta", "bunda"]);
  assert.equal(sayBody("grips her firm bottom", bodyNeeds(act, "en")), "grips her firm ass");
  assert.equal(sayBody("serre sa cul et lèche sa chatte", bodyNeeds(act, "fr")), "serre son cul et lèche sa chatte");
  assert.deepEqual(missingBody("thrusts until he cums", bodyNeeds("goza dentro dela", "en")), []);
  assert.deepEqual(bodyNeeds("abraça ela e senta no sofá", "en"), []);
});

test("o corretor não mexe no vocabulário do corpo", () => {
  assert.ok(bodySpelling("fr").includes("jouir") && bodySpelling("fr").includes("lèche"));
  assert.ok(bodySpelling("es").includes("coño"));
});

test("/me: o que entra na bunda não vai para outro lugar", () => {
  for (const t of ["coloca um dedo dentro da bunda dela", "mete o pau no cu dela", "enfia o dedo no cuzinho dela"]) assert.ok(inAss(t), t);
  for (const t of ["dá um tapa na bunda dela", "aperta a bunda dela e mete na buceta dela", "passa a mão no cabelo dela"]) assert.ok(!inAss(t), t);
  assert.equal(toAss("pushes it inside her pussy", "en"), "pushes it inside her ass");
  assert.equal(toAss("in ihre enge muschi", "de"), "in ihren engen arsch");
  assert.equal(presentTense("soltaria a mão do cabelo dele e bateria na mesa"), "larga o cabelo dele e bate na mesa");
  assert.equal(presentTense("toca a bateria com força"), "toca a bateria com força");
  assert.equal(explainAss("bate na bunda", "bate naquele cu gostoso, naquela ass"), "bate naquela bunda gostosa, naquela bunda");
  assert.equal(toAss("nella sua figa", "it"), "nel suo culo");
});
