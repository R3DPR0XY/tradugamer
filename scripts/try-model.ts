// Testa traduções reais: node scripts/try-model.ts [modelo]
import { SPELL_FROM_WINDOWS } from "./windows-spell.ts";
import { translate, type TranslationRequest } from "../src/translator.ts";
const model = process.argv[2] ?? "gemma4:e2b";
const cases: Partial<TranslationRequest>[] = [
  { text: "mano, esse cara é muito ruim kkkk puta que pariu, vai se foder", target: "en" },
  { text: "e aí gata, tá afim de dar um rolê comigo hj? 😏", target: "es" },
  { text: "bora x1 seu lixo, vou te amassar", target: "en" },
  { text: "tô morrendo de sono, amanhã a gente joga blz?", target: "ru", tone: "casual" },
  { text: "ngl ur kinda cute lol, wyd later? 👀", target: "pt", mode: "received" },
  { text: "bro ur fucking trash, stop feeding and uninstall ffs", target: "pt", mode: "received" },
  { text: "salut mdr t'es trop chelou toi, jsp quoi dire ptdr", target: "pt", mode: "received" },
  { text: "caralho que saudade de vc, bora se ver no finde? 🥺", target: "es" },
  { text: "tu é gostosa pra krl, casa cmg kkkk", target: "de" },
  { text: "hey handsome, wanna come over to my place? i'm bored af 😈", target: "pt", mode: "received" },
  { text: "Bom dia, você poderia me ajudar com um problema no jogo?", target: "fr", tone: "formal" },
  { text: "wsh frr tkt mdr, on joue ce soir ou quoi", target: "pt", mode: "received" },
  { text: "го катку, чё ты молчишь лол, спс за вчера", target: "pt", mode: "received" },
  { text: "digga kp was du willst, verpiss dich", target: "pt", mode: "received" },
  { text: "brb gotta eat, dont start ranked without me lol", target: "pt", mode: "received" },
  { text: "idgaf bout elo tbh, our jg was inting af, ff15", target: "pt", mode: "received" },
  { text: "hru cutie? tysm for last night, ngl u had me 🥵", target: "pt", mode: "received" },
  { text: "já volto, vou tomar banho, não começa a ranked sem mim", target: "en" },
  { text: "foi mal o sumiço, tava trampando, saudade de vc", target: "en" },
  { text: "no mames wey, ese pinche campero me vale verga jaja", target: "pt", mode: "received" },
  // Sensação física: íntimo continua íntimo, e o que não é íntimo não vira.
  { text: "babe, that feels amazing", target: "pt", mode: "received" },
  { text: "mmm that feels so good, don't stop", target: "pt", mode: "received" },
  { text: "it feels amazing to finally win", target: "pt", mode: "received" },
  { text: "i feel good today", target: "pt", mode: "received" },
  { text: "this new mouse feels so good", target: "pt", mode: "received" },
  { text: "amor, que delícia", target: "en" },
  { text: "que delícia esse bolo", target: "en" },
  // Roleplay: o comando sai intacto, em 3ª pessoa no presente.
  { text: "/me sorri ao ouvir ela e iria até a janela, abrindo sua jaqueta", target: "en", gender: "m" },
  { text: "/me sorrir e usaria suas mãos para puxar ela pra perto, beijando seu pescoço", target: "en", gender: "m" },
  { text: "/me morde o lábio e senta no colo dele, passando a mão no seu próprio cabelo", target: "en", gender: "f" },
  { text: "/me smiles softly and leans in, whispering in your ear", target: "pt", mode: "received", gender: "m" },
  { text: "ur so cute, are you tired?", target: "pt", mode: "received", gender: "m" },
  { text: "caralho mano que saudade, bora jogar hoje porra", target: "es" },
  { text: "caralho mano que saudade, bora jogar hoje porra", target: "fr" },
  { text: "caralho mano que saudade, bora jogar hoje porra", target: "it" },
  { text: "caralho mano que saudade, bora jogar hoje porra", target: "de" },
  { text: "caralho mano que saudade, bora jogar hoje porra", target: "ru" },
  { text: "que saudade da praia, bora viajar", target: "en" },
  // "Com mais força" é "harder", e não "with more force".
  { text: "/me sem poder se conter por mais tempo, começaria a ir mais fundo, com mais força e pegando o quadril dela com jeito e desejo", target: "en", gender: "m" },
  { text: "me abraça com mais força", target: "en" },
  { text: "/me seguraria a mão dela com força e beijaria com mais vontade", target: "en", gender: "m" },
  { text: "/me puxa ela pelo quadril, indo com mais calma e mais carinho", target: "en", gender: "m" },
  { text: "bate mais forte no boss, com mais força", target: "en" },
  // Erros de digitação e aspas.
  { text: '"Gostou? eu tive uma ideia pra aproveitar isos melhor ainda.."', target: "en" },
  { text: "vc ta mt lidna hj, quer slair cmg mais trade?", target: "en" },
  { text: "naum consgeui entrra no srevidor, epsera um poco", target: "en" },
  { text: "gostou do vestdio? comprie onetm", target: "es" },
  { text: '/me "Vem aqui, tava te esperadno"', target: "en", gender: "m" },
  // Nada aqui é erro: nome, gíria e inglês têm de ficar como estão.
  { text: "entra no server, tô farmando com a Lexi e o Dexter krl", target: "en" },
  { text: "bora fazer trade no discord dps da stream?", target: "en" },
  { text: "u look amzing tonihgt, wnat to dacne?", target: "pt", mode: "received" },
  { text: "vlw mlk, tamo junto", target: "en", glossary: [{ term: "tamo junto", meaning: "I got you / we're in this together", lang: "pt" }] },
];
// Segundo argumento: só as frases que contêm esse texto (regex).
for (const c of cases.filter((c) => new RegExp(process.argv[3] ?? "").test(c.text!))) {
  const t = Date.now(); let first = 0;
  try {
    const r = await translate({ source: c.mode === "received" ? "auto" : "pt", mode: "send", tone: "slang", glossary: [], text: "", target: "en", ...c },
      { baseUrl: "http://127.0.0.1:11434", model, spell: SPELL_FROM_WINDOWS, onPartial: (p) => { if (!first && p.translation) first = Date.now() - t; } });
    if (r.corrected) console.log("\n  corrigido:", r.corrected);
    console.log(`\n[${c.mode ?? "send"}→${c.target}] ${c.text}\n  (1º texto ${first}ms, total ${Date.now() - t}ms)`, `\n  T: ${r.translation}\n  A: ${r.alternative}\n  ${r.detected} | ${r.intent}\n  ${r.notes.map((n) => n.term + " = " + n.meaning).join("\n  ")}`);
  } catch (e) { console.log("\nERRO", c.text, e); }
}
