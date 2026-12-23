import { test } from "node:test";
import assert from "node:assert/strict";
import { matchStyle } from "../src/style.ts";
import { findIdioms } from "../src/slang.ts";
import { hideNicks, showNicks, plainIdioms, splitCommand, splitLong } from "../src/translator.ts";

test("maiúsculas e nomes seguem o original", () => {
  assert.equal(matchStyle("MoonRabbit I smile. I'm here.", "moonrabbit eu sorrio. eu tô aqui.", "pt"), "MoonRabbit eu sorrio. Eu tô aqui.");
  assert.equal(matchStyle("Oi, Ana! Eu já volto.", "hey, ana! i'll be back, i promise.", "en"), "Hey, Ana! I'll be back, I promise.");
  assert.equal(matchStyle("oi tudo bem", "hey what's up", "en"), "hey what's up");
  assert.equal(matchStyle("VAI SE FODER", "fuck off", "en"), "FUCK OFF");
});

test("repõe pontuação final, risada e quebra de linha", () => {
  assert.equal(matchStyle("tudo bem?", "you good", "en"), "you good?");
  assert.equal(matchStyle("x1 seu lixo, bora", "1v1 your trash, let's go", "en"), "1v1 you trash, let's go");
  assert.equal(matchStyle("kkkkkk mano", "kkkkkk bro", "en"), "lmao bro");
  assert.equal(matchStyle("oi 😘\ntudo bem?", "hey 😘 ⏎ you good?", "en"), "hey 😘\nyou good?");
});

test("expressões são achadas mesmo conjugadas", () => {
  for (const t of ["ela me deu um bolo ontem", "quebra esse galho pra mim?", "vc ta viajando na maionese", "nada a ver isso ai", "vc não presta"]) {
    assert.ok(findIdioms(t, "pt").length, t);
  }
  assert.ok(findIdioms("stop pulling my leg", "en").length);
  assert.equal(findIdioms("comi um bolo ontem", "pt").length, 0);
});

test("expressões teimosas viram português simples, sem mexer no sentido literal", () => {
  assert.equal(plainIdioms("ela me deu um bolo ontem"), "ela não apareceu no encontro e me deixou esperando ontem");
  for (const t of ["ela me deu um bolo de chocolate", "tô por fora da casa", "fiz um bolo", "vem pra casa comigo", "ela me deu o bolo"]) assert.equal(plainIdioms(t), t);
});

test("dicas não disparam em frases parecidas", () => {
  for (const t of ["ele e nós vamos", "me vira de costas", "se vira de costas"]) assert.equal(findIdioms(t, "pt").length, 0, t);
  assert.equal(findIdioms("i got you a gift", "en").length, 0);
  assert.equal(matchStyle("Os garotos chegaram.", "sono arrivati i ragazzi.", "it"), "Sono arrivati i ragazzi.");
});

test("nome de quem fala fica fora da tradução", () => {
  assert.equal(splitCommand('MoonRabbit: "Yes"').command, "MoonRabbit:");
  assert.equal(splitCommand('Ana: "oi"').command, "Ana:");
  assert.equal(splitCommand("dex_77: hey").command, "dex_77:");
  for (const t of ["Pergunta: vc vem?", "olha isso: legal", "oi, tudo bem?"]) assert.equal(splitCommand(t).command, "", t);
});

test("texto longo é dividido sem perder nada", () => {
  const text = "Oi, tudo bem? Hoje eu joguei muito.\n\nFoi legal! ".repeat(60) + "fim sem ponto";
  const chunks = splitLong(text);
  assert.ok(chunks.length > 2 && chunks.every((c) => c.length <= 1000));
  assert.equal(chunks.join(""), text);
  assert.deepEqual(splitLong("curto"), ["curto"]);
});

test("força, velocidade e quadril saem como se fala em inglês", () => {
  assert.equal(matchStyle("ir mais fundo, com mais força e pegando o quadril dela", "go deeper, with more force and grabbing her hip", "en"), "go deeper, harder and grabbing her hips");
  assert.equal(matchStyle("me beija com força", "kiss me with force", "en"), "kiss me hard");
  assert.equal(matchStyle("vai com mais velocidade", "go with more speed", "en"), "go faster");
  assert.equal(matchStyle("ele tem força", "he has strength", "en"), "he has strength");
});

test("tudo em minúsculo no original fica tudo em minúsculo", () => {
  assert.equal(matchStyle("nos vemos mais tarde então? hoje já é amanhã, haha", "See ya later then? Today is already tomorrow, haha", "en"), "see ya later then? today is already tomorrow, haha");
  assert.equal(matchStyle("eu acho que vou jogar segunda xD", "I think I'm gonna play Monday xD", "en"), "i think i'm gonna play monday xD");
  assert.equal(matchStyle("olha https://a.com/AbC", "Look https://a.com/AbC", "en"), "look https://a.com/AbC");
  assert.equal(matchStyle("oi MoonRabbit, eu cheguei", "Hey MoonRabbit, I'm here. I missed you", "en"), "hey MoonRabbit, i'm here. i missed you");
  assert.equal(matchStyle("Oi. Tudo bem?", "Hey. You good?", "en"), "Hey. You good?");
});

test("chinês não vira grito, ) russo vira sorriso, boa noite certo", () => {
  assert.equal(matchStyle("哈哈哈 这个地图太难了", "haha, esse mapa é difícil demais", "pt"), "haha, esse mapa é difícil demais");
  assert.equal(matchStyle("maybe next week)", "talvez semana que vem)", "pt"), "talvez semana que vem :)");
  assert.equal(matchStyle("Спокойной ночи)", "Boa noite!", "pt"), "Boa noite! :)");
  assert.equal(matchStyle("oi (tudo bem)", "hey (you good)", "pt"), "hey (you good)");
  assert.equal(matchStyle("boa noite", "спок", "ru"), "спокойной ночи");
  assert.equal(matchStyle("boa noite, tudo bem?", "спокойной ночи, как дела?", "ru"), "добрый вечер, как дела?");
});

test("pontuação chinesa só fica no chinês; gíria chinesa é achada sem espaços", () => {
  assert.equal(matchStyle("晚上好，今天好吗？", "boa noite，tudo bem hoje？", "pt"), "boa noite, tudo bem hoje?");
  assert.equal(matchStyle("oi, tudo bem?", "嗨，你好吗？", "zh"), "嗨，你好吗？");
  assert.equal(matchStyle("boa noite, dorme bem", "晚上好，好好睡", "zh"), "晚安，好好睡");
  assert.equal(matchStyle("boa noite", "dobry wieczór", "pl"), "dobranoc");
  assert.ok(findIdioms("ona mnie wystawiła mnie wczoraj", "pl").length);
});

test("duas qualidades juntas não quebram a frase em inglês", () => {
  assert.equal(matchStyle("com mais calma e mais carinho", "with more calm and affection", "en"), "slower and more tenderly");
  assert.equal(matchStyle("com mais força e desejo", "with more force and desire", "en"), "with more force and desire");
  assert.equal(matchStyle("vai com mais força", "go with more force", "en"), "go harder");
});

test("nick em chinês vai e volta igual", () => {
  const nicks = ["小星", "小雨"];
  assert.equal(hideNicks("oi 小星 e 小雨", nicks), "oi Nyx1 e Nyx2");
  assert.equal(showNicks("hey nyx1 and Nyx2, nyx9", nicks), "hey 小星 and 小雨, nyx9");
});

test("vírgula do cumprimento volta", () => {
  assert.equal(matchStyle("Oi, Ana! Tudo bem?", "Hey Ana! How are you?", "en"), "Hey, Ana! How are you?");
  assert.equal(matchStyle("Oi Ana!", "Hey Ana!", "en"), "Hey Ana!");
});

test("namoro em alemão e inglês não vira dados, perdão nem ver", () => {
  for (const t of ["willst du mich denn daten?", "würdest du mich daten", "wir daten seit einem monat", "ich date gerade jemanden", "bist du vergeben oder single?", "bist du schon vergeben", "bist du in mich verknallt?", "er hat mich geghostet"])
    assert.ok(findIdioms(t, "de").length, t);
  for (const t of ["ich hab meine daten verloren", "schick mir deine daten", "die daten sind weg", "hast du mir vergeben?", "willst du mit mir gehen oder fahren?", "gib mir mal die daten"]) assert.equal(findIdioms(t, "de").length, 0, t);
  assert.ok(findIdioms("are you seeing anyone?", "en").length);
  assert.equal(findIdioms("are you seeing this?", "en").length, 0);
});

test("completa o que faltou na comparação sem mexer no que está certo", () => {
  for (const [a, b] of [
    ["isso são mais do palavras", "isso são mais do que palavras"], ["você é mais do uma amiga pra mim", "você é mais do que uma amiga pra mim"],
    ["te quero mais do qualquer coisa", "eu te quero mais do que qualquer coisa"], ["isso é mais do sexo", "isso é mais do que sexo"],
    ["você sabe que é especial pra mim", "você sabe que você é especial pra mim"], ["me apaguei a você rápido", "me apeguei a você rápido"],
  ]) assert.equal(plainIdioms(a), b);
  for (const t of ["é mais do que palavras", "gosto mais do jogo antigo", "quero mais do bolo", "é mais do mesmo", "é melhor do jeito que tá", "ela é a melhor do servidor", "é mais do meu estilo", "apaguei a luz", "você sabe que é difícil pra mim"]) assert.equal(plainIdioms(t), t);
  assert.equal(matchStyle("te quero", "i wanna u", "en"), "i want u");
  assert.equal(matchStyle("me apaguei a você", "i turned off on you", "en"), "i got attached to you");
  assert.equal(matchStyle("não é o que você tá pensando", "that's not what you're thinking", "en"), "it's not what you think");
  assert.equal(matchStyle("para de se fazer de difícil", "stop acting difficult", "en"), "stop playing hard to get");
  assert.equal(matchStyle("quero ir", "i wanna go", "en"), "i wanna go");
});
