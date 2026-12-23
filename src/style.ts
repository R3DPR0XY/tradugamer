// Deixa a tradução com a mesma "cara" do original: maiúsculas, nomes, pontuação final,
// risadas e quebras de linha. Feito em código porque o modelo pequeno esquece.
import type { Lang } from "./translator.ts";

const LAUGH: Record<Lang, string> = { pt: "kkkk", en: "lmao", es: "jajaja", fr: "mdr", it: "ahahah", de: "haha", ru: "ахаха", pl: "haha", zh: "哈哈哈" };

/** O modelo engole quebras de linha; o símbolo sobrevive e depois volta a ser quebra. */
export const markLines = (text: string): string => text.replace(/[ \t]*\n[ \t]*/g, " ⏎ ");
const restoreLines = (text: string): string => text.replace(/[ \t]*⏎[ \t]*/g, "\n");

const isShouting = (text: string): boolean => {
  const letters = text.match(/\p{L}/gu) ?? [];
  // Chinês e afins não têm maiúscula: sem uma letra maiúscula de verdade, não é grito.
  return letters.length >= 5 && /\p{Lu}/u.test(text) && text === text.toUpperCase();
};

/** Nomes do original, com a grafia exata: MoonRabbit, Blaze_77, Ana (no meio da frase). */
function properNames(original: string): string[] {
  const names = new Set<string>();
  for (const m of original.matchAll(/[\p{L}\p{N}_]{2,}/gu)) {
    const word = m[0];
    const startsSentence = /(^|[.!?…:\n"“«])[\s"“«*]*$/u.test(original.slice(0, m.index));
    const nick = /\p{Ll}\p{Lu}/u.test(word) || (/[\d_]/.test(word) && /\p{Lu}/u.test(word)) || /^\p{Lu}{2,}$/u.test(word);
    if (nick || (/^\p{Lu}\p{Ll}/u.test(word) && !startsSentence)) names.add(word);
  }
  return [...names];
}

// Português ao pé da letra que ninguém fala em inglês: "com mais força" é "harder", não "with more force".
const PAIRED = /^ and (?:more )?(?:desire|passion|affection|care|tenderness|intensity|calm|lust|love|force|strength|gentleness|hunger|want)\b/i;
const LITERAL_EN: [source: RegExp, literal: RegExp, natural: string][] = [
  [/faz\p{L}* de dif[íi]cil/iu, /\b(?:acting|being|playing|act|be|play) (?:so |all )?(?:difficult|hard|such a pain)\b(?! to get)/gi, "playing hard to get"],
  [/n[ãa]o [ée] (?:o|nada d?o) que (?:voc[êe]|vc) (?:t[áa]|est[áa]) pensando/iu, /\b(?:that|it)(?:'s| is| ain't)(?: not)? what (you|u)(?:'re|r| are|'r)? thinking\b/gi, "it's not what $1 think"],
  [/me apeg(?:uei|ando|o)|me apag(?:uei|ando|o) (?:a|n)/iu, /\b(?:turned off|shut down|shut off|clung|stuck|got stuck|got hooked|got too into|got into|fell)(?: (?:on|for|onto|to))? (you|u|her|him)\b/gi, "got attached to $1"],
  [/f[oô]lego|sem ar(?!\p{L})/iu, /\blosing (?:(?:his|her|my) )?breath\b/gi, "breathless"],
  [/sem pressa/iu, /\bwithout any (?:rush|hurry)(?: at all)?\b/gi, "slowly"],
  [/mais (força|forca|forte)/iu, /\b(?:with (?:even )?(?:more|greater) (?:force|strength|power)|more (?:forcefully|strongly)|stronger)\b/gi, "harder"],
  [/com (muita )?(força|forca)/iu, /\bwith (?:a lot of |great |much )?(?:force|strength)\b/gi, "hard"],
  [/multas?(?!\p{L})/iu, /\btickets\b/gi, "fines"],
  [/mais (velocidade|rapidez)/iu, /\bwith (?:more|greater) speed\b/gi, "faster"],
  [/calma e (?:com )?(?:mais )?(carinho|delicadeza)/iu, /\bwith more calm(?:ness)? and (?:more )?(?:affection|care|tenderness|gentleness)\b/gi, "slower and more tenderly"],
  [/mais (calma|lentidão)/iu, /\bwith more (?:calm|calmness|slowness)\b/gi, "slower"],
  [/mais (carinho|delicadeza)/iu, /\bwith more (?:care|affection|tenderness|delicacy|gentleness)\b/gi, "more tenderly"],
  [/mais (cuidado)/iu, /\bwith more (?:care|caution)\b/gi, "more carefully"],
  [/mais (intensidade)/iu, /\bwith more intensity\b/gi, "more intensely"],
  [/quadril/iu, /\b(?<=(?:her|his|your|by the) )hip\b(?! (?:hurts?|aches?|pain|bone|surgery|replacement))/gi, "hips"],
];

/** Carinhas (xD, :P), links e @nomes não contam como maiúscula nem são mexidos. */
const KEEP_CASE = /(?:https?:\/\/|www\.)\S+|@\S+|(?<![\p{L}\p{N}])(?:[xX]D+|[:;=]-?[DPOS3])(?![\p{L}\p{N}])/gu;

function mapOutside(text: string, keep: RegExp, change: (t: string) => string): string {
  let out = "", last = 0;
  for (const m of text.matchAll(keep)) {
    out += change(text.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  return out + change(text.slice(last));
}

export function matchCase(original: string, output: string, target: Lang): string {
  if (isShouting(original)) return output.toUpperCase();
  const plain = original.replace(KEEP_CASE, " ");
  // Escreveu tudo em minúsculo, recebe tudo em minúsculo ("i'm", "resurgence", "monday").
  if (/\p{Ll}/u.test(plain) && !/\p{Lu}/u.test(plain)) return mapOutside(output, KEEP_CASE, (t) => t.toLowerCase());
  const starts = [...original.matchAll(/(?:^|[.!?…]["”»]?\s+|\n)["“«*(]*(\p{L})/gu)].map((m) => m[1]);
  const upper = starts.filter((c) => c !== c.toLowerCase()).length;
  if (starts.length && upper * 2 > starts.length) {
    output = output
      .replace(/(^|[.!?…]["”»]?\s+|\n)(["“«*(]*)(\p{Ll})/gu, (_, a: string, b: string, c: string) => a + b + c.toUpperCase());
    // Só no inglês: em italiano "i" é artigo.
    if (target === "en") output = output.replace(/(?<![\p{L}\p{N}'’])i(?=['’](?:m|ll|ve|d)\b|[\s,.!?…]|$)/gu, "I");
  }
  // Só os nomes têm maiúscula ("oi MoonRabbit, tudo bem?"): as frases seguem minúsculas.
  if (starts.length && upper === 0) {
    output = output.replace(/(^|[.!?…]["”»]?\s+|\n)(["“«*(]*)(\p{Lu})(?=\p{Ll}|['’\s])/gu, (_, a: string, b: string, c: string) => a + b + c.toLowerCase());
    if (target === "en") output = output.replace(/(?<![\p{L}\p{N}'’])I(?=['’](?:m|ll|ve|d)\b|[\s,.!?…]|$)/gu, "i");
  }
  for (const name of properNames(original)) {
    output = output.replace(new RegExp(`(?<![\\p{L}\\p{N}_])${name}(?![\\p{L}\\p{N}_])`, "giu"), () => name);
  }
  return output;
}

// "Boa noite" é cumprimento ou despedida; os outros idiomas têm uma frase para cada.
const NIGHT: Partial<Record<Lang, [greet: string, leave: string, either: RegExp]>> = {
  en: ["good evening", "good night", /\bgood ?(?:evening|night)\b/i],
  fr: ["bonsoir", "bonne nuit", /\bbonsoir\b|\bbonne (?:nuit|soirée)\b/i],
  it: ["buonasera", "buonanotte", /\bbuona ?(?:sera|notte)\b/i],
  de: ["guten abend", "gute nacht", /\bgute[nr]? (?:abend|nacht)\b/i],
  pl: ["dobry wieczór", "dobranoc", /(?<!\p{L})(?:dobry wiecz[óo]r|dobr(?:ej|a) nocy?|dobranoc)(?!\p{L})/iu],
  zh: ["晚上好", "晚安", /晚上好|晚安/u],
  ru: ["добрый вечер", "спокойной ночи", /(?<!\p{L})(?:добр(?:ый вечер|ой ночи)|спокойной ночи|спок(?:и|ойки)?)(?!\p{L})/iu],
};
function matchNight(original: string, output: string, target: Lang): string {
  const forms = NIGHT[target];
  if (!forms || !/(?<!\p{L})boa noite(?!\p{L})/iu.test(original)) return output;
  const greeting = /boa noite[\s,.!]*(?:tudo|td|como|e aí|pessoal|galera|gente|gata|linda|moça|senhorita)|\?/iu.test(original) && !/dorm|sonh|descans|até/iu.test(original);
  return output.replace(forms[2], forms[greeting ? 0 : 1]);
}

/** Pontuação chinesa ("，。？") vira a comum. */
const asciiMarks = (text: string): string =>
  text.replace(/[，、。！？：；（）～]\s*/gu, (m, at: number, all: string) => {
    const mark = { "，": ",", "、": ",", "。": ".", "！": "!", "？": "?", "：": ":", "；": ";", "（": "(", "）": ")", "～": "~" }[m[0]]!;
    const next = all[at + m.length];
    return m[0] !== "（" && next && /[\p{L}\p{N}]/u.test(next) ? `${mark} ` : mark;
  });

/** Repõe a pontuação do fim quando o modelo a perdeu. */
export function matchEnding(original: string, output: string): string {
  const end = /[.!?…。！？]+$/u.exec(original.trim());
  return end && /[\p{L}\p{N}]$/u.test(output) ? output + asciiMarks(end[0]) : output;
}

/** Ninguém usa ";" em chat: vira vírgula. Carinhas (";)", "T;T") e links ficam como estão. */
export const noSemicolon = (text: string): string =>
  text.replace(/；/gu, "，").replace(/(?<=[^\s;])[ \t]*;(?=\s|$)/gu, ",").replace(/(?<!\S*\/\S*)(?<=\p{L}{2});(?=\p{L}{2})/gu, ", ");

/** "Oi, Ana!" perdia a vírgula: "Hey Ana!". */
const greetingComma = (original: string, output: string): string => {
  const name = /^\s*\p{L}+, (\p{Lu}[\p{L}\p{N}_]+)/u.exec(original)?.[1];
  return name ? output.replace(new RegExp(`^(\\p{L}+) (?=${name}(?![\\p{L}\\p{N}_]))`, "u"), "$1, ") : output;
};

export function matchStyle(original: string, output: string, target: Lang, complete = true): string {
  output = greetingComma(original, output);
  // O modelo corta o verbo da narração: "/me sonrí de lado".
  if (target === "es" && /(?<!\p{L})sorri(?!\p{L})/iu.test(original)) output = output.replace(/(?<!\p{L}|yo )sonrí(?!\p{L})/giu, "sonríe");
  if (!output) return output;
  let text = restoreLines(output);
  if (target !== "zh") text = asciiMarks(text);
  text = noSemicolon(text);
  if (target !== "pt") text = text.replace(/(?<!\p{L})k{3,}(?!\p{L})/giu, LAUGH[target]);
  // "Pau" é sempre "cock".
  if (target === "en" && /(?<!\p{L})paus?(?!\p{L})/iu.test(original)) text = text.replace(/\bdick(s?)\b/gi, "cock$1");
  if (target === "en") {
    // "Wanna" já é "want to": "i wanna u" não existe.
    text = text.replace(/\bwanna (?=(?:u|you|him|her|it|this|that|these|those|my|your|ur|a|an|the|more|some)\b)/gi, (m) => (m[0] === "W" ? "Want " : "want "));
    for (const [source, literal, natural] of LITERAL_EN) {
      if (!source.test(original)) continue;
      // "with more calm and affection": trocar só a primeira metade quebraria a frase.
      text = text.replace(literal, (m, ...rest) => (PAIRED.test(String(rest.at(-1)).slice(Number(rest.at(-2)) + m.length)) ? m : natural.replace("$1", () => String(rest[0]))));
    }
  }
  // "seu lixo!" é xingamento, não posse: "you trash", e não "your trash".
  if (target === "en" && /(?<!\p{L})(seu|sua)(?!\p{L})/iu.test(original)) {
    text = text.replace(/\byour (?=(?:trash|bitch|idiot|loser|asshole|dumbass|moron|bastard|noob|clown)\s*(?:[,.!?]|$))/gi, "you ");
  }
  if (target === "pt" && /bijoux/i.test(original)) text = text.replace(/bijuterias?(?: car[ao]s| precios[ao]s)?/gi, "joias");
  if (target === "pt" && /michtonneuse/i.test(original)) text = text.replace(/aproveitadora(?: que quer presentes)?/gi, "interesseira");
  if (target === "pt") text = text.replace(/(?<!\p{L})(n)ão todo mundo/giu, (_, n: string) => `${n}em todo mundo`);
  text = matchNight(original, text, target);
  // O ")" solto dos russos é um sorriso; em português ninguém entenderia.
  if (target === "pt" && !/[(:;=]/.test(original)) {
    text = text.replace(/(?<!\([^()]*)\s*(\)+)(?=\s|$)/g, " :$1");
    if (complete && /\)\s*$/.test(original) && !/\)\s*$/.test(text)) text = text.replace(/\.?\s*$/, " :)");
  }
  text = matchCase(original, text, target);
  return complete ? matchEnding(original, text) : text;
}
