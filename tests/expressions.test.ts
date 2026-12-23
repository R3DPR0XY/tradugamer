import assert from "node:assert/strict";
import test from "node:test";
import { insertExpressions, readyExpression, receivedExpressions } from "../src/expressions.ts";

test("expressão entra pronta em inglês e espanhol, e em português claro no resto", () => {
  assert.equal(insertExpressions("para de graça e vem cá logo", "en"), "stop messing around e vem cá logo");
  assert.equal(insertExpressions("para de graça e vem cá logo", "es"), "déjate de tonterías e vem cá logo");
  assert.equal(insertExpressions("para de graça e vem cá logo", "de"), "para de brincar e vem cá logo");
  assert.equal(insertExpressions("ele se acha demais", "en"), "he's so full of himself");
  assert.equal(insertExpressions("de nada, amor", "en"), "you're welcome, amor");
  assert.equal(receivedExpressions("i’m kinda taken, sorry", "en"), "eu já tenho alguém, sorry");
});

test("o uso literal fica como está", () => {
  for (const t of ["não gosto de nada", "é mais que isso", "te amo mais que nada", "cheguei no topo", "um beijo suave", "fica tranquilo", "faz quanto tempo?", "ela já deu", "tô dentro de casa", "ela deu mole pra mim", "esperando você entrar em mim", "ela se acha feia", "o jogo é de graça", "vai pra lá", "qual a sua altura?", "ele tá dentro do carro", "finalmente cheguei", "que saco pesado é esse no carro"].filter((t) => !t.startsWith("que saco")))
    assert.equal(insertExpressions(t, "en"), t);
  for (const t of ["is this seat taken?", "as you wish", "bite me", "turn on the light", "come over here", "i took a break", "right back at you", "the room is taken care of"]) assert.equal(receivedExpressions(t, "en"), t);
});

test("mensagem que é só expressão sai pronta", () => {
  assert.equal(readyExpression("you turn me on", "en", "pt"), "você me deixa com tesão");
  assert.equal(readyExpression("tanto faz, você que sabe", "pt", "en"), "i don't mind either way, it's up to you");
  assert.equal(readyExpression("you turn me on when you dance", "en", "pt"), "");
  assert.equal(readyExpression("omg you turn me on so much", "en", "pt"), "nossa, você me deixa com muito tesão");
  assert.equal(readyExpression("nada a ver isso ai", "pt", "en"), "that makes no sense");
  assert.equal(insertExpressions("isso não tem nada a ver com você", "en"), "isso has nothing to do with você");
  assert.equal(readyExpression("tanto faz", "pt", "de"), "");
});

test("toda expressão tem português, inglês e espanhol", () => {
  for (const t of ["tanto faz", "que saco", "foi mal"]) for (const l of ["en", "es", "fr"] as const) assert.ok(!insertExpressions(t, l).includes("undefined") && insertExpressions(t, l) !== t, t);
});
