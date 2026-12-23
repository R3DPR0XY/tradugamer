import { test } from "node:test";
import assert from "node:assert/strict";
import { avoidWords, contextOf, kindOf, lostContext, pickFocus, rememberWords, richWords } from "../src/scene-words.ts";
import { addsRough, buildScenePrompt, cleanMeaning, cleanScene, fixOutput, localBody, mentionsMinor, plainScene } from "../src/scene.ts";

test("a narração sai com um /me só, sem sujeito e numa linha", () => {
  assert.equal(cleanScene("beija ela", "/me She kisses her neck.\nSlowly.", "en"), "/me kisses her neck. Slowly.");
  assert.equal(cleanScene("Beija ela.", "ele beija o pescoço dela", "pt"), "/me Beija o pescoço dela.");
  assert.equal(cleanScene("beija ela", "他的手", "zh"), "/me 他的手");
});
test("sinal de menor de idade é recusado, sem barrar texto adulto comum", () => {
  for (const t of ["ela tem 16 anos", "a menor de idade", "a 15 year old", "17yo girl", "未成年"]) assert.ok(mentionsMinor(t), t);
  for (const t of ["ela tem 25 anos", "beija a menina", "a menor distância", "20 minutos", "118 anos", "goza dentro"]) assert.ok(!mentionsMinor(t), t);
});
test("o prompt leva personagem, parceiro e tamanho", () => {
  const p = buildScenePrompt({ text: "x", target: "en", heat: "hot", size: "long", gender: "m", partner: "f", glossary: [] });
  assert.match(p, /acting character is a man.*other person is a woman/);
  assert.match(p, /THREE or FOUR/);
});
test("ele/ela depois do verbo é quem recebe a ação", () => {
  assert.equal(plainScene("deita ela na cama"), "coloca ela deitada na cama");
  assert.equal(plainScene("deita ele no sofá"), "coloca ele deitado no sofá");
  assert.equal(plainScene("come ela com força"), "mete nela com força");
  assert.equal(plainScene("deita na cama"), "deita na cama");
  assert.equal(plainScene("deita do lado dela"), "se deita do lado dela");
});
test("explicação sem português fica de fora; palavra solta é trocada", () => {
  assert.equal(cleanMeaning("x", "desliza la mano sobre su muslo y susurra palabras dulces en su oído"), "");
  assert.equal(cleanMeaning("beija", "beija a pussy molhada dela"), "beija a buceta molhada dela");
  assert.equal(cleanMeaning("x", "afunda a polla dele no coño dela"), "afunda o pau dele na buceta dela");
  assert.equal(cleanMeaning("chupa ela", "lambe a puta dela e o clit"), "lambe a buceta dela e o clitóris");
});
test("palavra em português não sobra no outro idioma", () => {
  assert.equal(localBody("lambe a buceta dela", "de"), "lambe a muschi dela");
  assert.equal(localBody("o pau dele", "pt"), "o pau dele");
});
test("violência que o jogador não escreveu é percebida", () => {
  assert.ok(addsRough("mete com mais força", "penetra con más violencia"));
  assert.ok(!addsRough("mete com mais força", "thrusts harder into her"));
});
test("depois do ponto começa com maiúscula, mesmo com o original em minúsculo", () => {
  assert.equal(cleanScene("beija ela", "Beija ela. aperta a cintura... ri baixo! olha pra ela.", "pt"), "/me beija ela. Aperta a cintura... Ri baixo! Olha pra ela.");
  assert.equal(cleanScene("abraça a MoonRabbit", "hugs moonrabbit. then i'm gone", "en"), "/me hugs MoonRabbit. Then I'm gone");
  assert.equal(cleanScene("zieht das schwert", "Zieht das Schwert. rennt los", "de"), "/me zieht das Schwert. Rennt los");
});
test("português quebrado é arrumado", () => {
  assert.equal(cleanScene("x", "Corre. Desvia-se do tiro", "pt"), "/me corre. Se desvia do tiro");
  assert.equal(cleanScene("x", "assenta-se perto de ela, a pele macia da dela, aproximando-se", "pt"), "/me se assenta perto dela, a pele macia dela, se aproximando");
});
test("o automático segue a ação escrita", () => {
  for (const t of ["saca a espada", "soca ele e segura pelo pescoço", "tropeça e cai de cara", "beija a testa da filha", "goza com a cara dele", "mete o pé na porta", "come um pão", "deita no sofá e liga a tv", "olha pra ela e acena", "sobe em cima do telhado", "corta o braço dele com a espada"]) assert.equal(kindOf(t, "auto"), "normal", t);
  for (const t of ["beija ela devagar", "morde o labio olhando pra ela", "kisses her neck", "por cima dela segura os braços dela e olha nos olhos dela", "deita do lado dela e faz carinho nas costas", "empurra ele na cama e sobe em cima dele", "puxa ela pela cintura", "aperta o corpo dela"]) assert.equal(kindOf(t, "auto"), "hot", t);
  for (const t of ["mete nela com força", "chupa ela", "fucks her"]) assert.equal(kindOf(t, "auto"), "explicit", t);
  assert.equal(kindOf("saca a espada", "hot"), "hot");
});
test("ação comum não ganha instrução sexual", () => {
  const p = buildScenePrompt({ text: "saca a espada", target: "en", heat: "auto", size: "medium", gender: "m", partner: "", glossary: [] });
  assert.doesNotMatch(p, /erotic|fuck/);
  assert.match(p, /Nothing sexual/);
});
test("palavras das últimas cenas são evitadas, menos as que a pessoa escreveu", () => {
  rememberWords(["segura firme o cotovelo"]);
  rememberWords(["encosta o cotovelo"]);
  assert.ok(avoidWords("beija ela", "pt").includes("cotovelo"));
  assert.ok(!avoidWords("bate com o cotovelo no ritmo", "pt").some((w) => w === "cotovelo" || w === "ritmo"));
  assert.notEqual(...(pickFocus("normal", () => 0).split("; in the alternative: ") as [string, string]));
});
test("morder o lábio sem dono é o próprio lábio", () => assert.equal(plainScene("morde o labio olhando pra ela"), "morde o próprio labio olhando pra ela"));
test("posição e lugar que sumiram são percebidos", () => {
  const typed = "por cima dela na cama beija o pescoço";
  assert.deepEqual(contextOf(typed), ["por cima dela", "na cama"]);
  assert.deepEqual(lostContext(typed, "beija o pescoço dela com vontade"), ["por cima dela", "na cama"]);
  assert.deepEqual(lostContext(typed, "Com o corpo sobre o dela, afunda ela no colchão da cama"), []);
  assert.deepEqual(contextOf("corre rápido"), []);
  assert.deepEqual(lostContext("segura os braços dela", "os braços dele envolvem a cintura dela"), ["braços dela"]);
  assert.deepEqual(lostContext("segura os braços dela", "agarra os braços dela com firmeza"), []);
  assert.deepEqual(lostContext("faz carinho no cabelo dela", "enrosca os dedos nos fios dela"), []);
});
test("palavra inventada na narração é trocada, vocabulário e nomes não", async () => {
  const spell = async () => [{ word: "sirve", suggestions: ["serve"] }, { word: "MoonRabit", suggestions: ["Moonrabbit"] }, { word: "xpto", suggestions: ["teto"] }];
  assert.equal(await fixOutput("/me sirve café pra MoonRabit xpto", "pt", "serve", { spell }), "/me serve café pra MoonRabit xpto");
});
test("o vocabulário rico muda a cada cena", () => {
  let n = 0;
  const words = richWords("hot", "pt", () => (n = (n + 0.37) % 1)).split(", ");
  assert.equal(new Set(words).size, 14);
  assert.notEqual(words.join(), richWords("hot", "pt", () => 0).split(", ").join());
  assert.equal(richWords("hot", "zh"), "");
});
