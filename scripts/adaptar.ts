// Mostra se a tradução soa nativa ou ao pé da letra: node scripts/adaptar.ts [modelo]
// Nenhuma destas frases aparece nos exemplos do prompt; é para ler e comparar, sem nota automática.
import { translate, type Lang } from "../src/translator.ts";
import { SPELL_FROM_WINDOWS } from "./windows-spell.ts";

const send: [Lang, string][] = [
  ["en", "fiquei sem graça agora, para com isso"],
  ["en", "você tem um jeito que me deixa sem chão"],
  ["en", "não vejo a hora de te ver de novo"],
  ["en", "tô sem cabeça pra jogar hoje"],
  ["en", "fiz questão de esperar você"],
  ["en", "vc sumiu, achei que tinha enjoado de mim"],
  ["en", "me conta mais de você, o que gosta de fazer?"],
  ["en", "/me chega por trás dela com jeitinho, dando um cheiro no pescoço e falando baixo no ouvido dela"],
  ["en", "/me encosta ela na parede com vontade, perdendo o fôlego enquanto a beija sem pressa nenhuma"],
  ["en", "/me ficaria sem reação por uns segundos, dando um sorriso de canto e olhando ela de cima a baixo"],
  ["es", "não vejo a hora de te ver de novo"],
  ["fr", "tô sem cabeça pra jogar hoje"],
];
const got: string[] = [
  "you really know how to make a girl blush",
  "i could get used to this",
  "don't get the wrong idea, i just enjoy your company",
  "you're a handful, you know that?",
  "/me bites her lip and runs her fingers down his chest, giving him a playful look",
  "/me leans back against the couch, letting out a soft sigh as she rests her head on his shoulder",
];
if (process.argv[3] === "labia") {
  send.splice(0, send.length, ["en", "tu acha que eu tenho lábia?"], ["en", "suas sardas são fofas, seu rosto é uma obra de arte"], ["en", "vou ter que te multar por ser tão linda assim"]);
  got.splice(0, got.length, "you've got a silver tongue on you, trouble", "up for a quickie?", "heya, you're trouble, aren't you?");
}
// Grupo separado, nunca usado para ajustar o prompt nem o dicionário.
if (process.argv[3] === "extra") {
  send.splice(0, send.length,
    ["en", "não consigo tirar você da cabeça"],
    ["en", "você me pegou de surpresa agora"],
    ["en", "tava pensando em você agora mesmo, acredita?"],
    ["en", "não precisa ter vergonha comigo não"],
    ["en", "que bom que vc apareceu, já tava ficando sem graça aqui sozinho"],
    ["en", "/me passaria a mão pelos cabelos dela, puxando de leve enquanto olha no fundo dos olhos dela"],
    ["en", "/me se deita ao lado dela, puxando ela pra cima dele e apertando sua cintura com firmeza"],
    ["en", "/me solta um riso abafado contra a pele dela, arrepiando ela inteira"],
    ["es", "você me pegou de surpresa agora"],
    ["it", "não consigo tirar você da cabeça"]);
  got.splice(0, got.length,
    "you've got me wrapped around your finger",
    "i'm all yours tonight",
    "stop looking at me like that or i won't be able to control myself",
    "/me arches an eyebrow, a smirk tugging at the corner of her lips",
    "/me wraps her arms around his neck and pulls him in for a slow kiss");
}
for (const [mode, target, text] of [...send.map(([l, t]) => ["send", l, t] as const), ...got.map((t) => ["received", "pt", t] as const)]) {
  const r = await translate({ mode, target, text, source: mode === "send" ? "pt" : "auto", tone: "slang", glossary: [], gender: "m" },
    { baseUrl: "http://127.0.0.1:11434", model: process.argv[2] ?? "gemma4:e2b", spell: SPELL_FROM_WINDOWS });
  console.log(`[${target}] ${text}\n   T: ${r.translation}\n   A: ${r.alternative}`);
}
