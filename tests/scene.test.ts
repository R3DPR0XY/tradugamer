import { test } from "node:test";
import assert from "node:assert/strict";
import { addsRough, buildScenePrompt, cleanMeaning, cleanScene, localBody, mentionsMinor, plainScene } from "../src/scene.ts";

test("a narração sai com um /me só, sem sujeito e numa linha", () => {
  assert.equal(cleanScene("beija ela", "/me She kisses her neck.\nSlowly.", "en"), "/me kisses her neck. slowly.");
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
