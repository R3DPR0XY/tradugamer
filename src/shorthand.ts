// Versão limpa x versão com siglas. O modelo pequeno esquece as siglas (ou põe nas duas),
// então a troca das mais usadas é feita aqui.
import type { Lang } from "./translator.ts";

/** [frase inteira (regex), sigla, frase que a sigla vira na versão limpa] */
type Pair = [full: string, short: string, clean: string];

const PHRASES: Partial<Record<Lang, Pair[]>> = {
  en: [
    ["(?:i(?:'ll| will) )?be (?:right back|back (?:soon|in a (?:bit|sec|minute)))", "brb", "be right back"],
    ["(?:i(?:'ll| will) )?talk to (?:you|u) later", "ttyl", "talk to you later"],
    ["(?:i'm )?on my way", "omw", "on my way"],
    ["i (?:don't|do not) know", "idk", "i don't know"],
    ["i (?:don't|do not) give a fuck", "idgaf", "i don't give a fuck"],
    ["i (?:don't|do not) care", "idc", "i don't care"],
    ["(?:i'm )?not (?:gonna|going to) lie(?! (?:down|to|on|in|with|about|next|there|here))", "ngl", "not gonna lie"],
    ["(?<!(?:you|u|me|him|her|them|want|need|have|try|trying|easy|hard|got|gotta) )to be honest(?! (?:with|about))", "tbh", "to be honest"],
    ["by the way(?! (?:you|u|he|she|they|i|we|it|your|his|her|my)(?!\\p{L}))", "btw", "by the way"],
    ["let me know(?! (?:you|u|him|her|them)(?!\\p{L}))", "lmk", "let me know"],
    ["hit me up", "hmu", "hit me up"],
    ["what are (?:you|u) (?:doing|up to)", "wyd", "what are you doing"],
    ["where are (?:you|u)(?= ?[?,.!]| ?$| at)(?: at)?", "wya", "where are you"],
    ["shut the fuck up", "stfu", "shut the fuck up"],
    ["what the fuck", "wtf", "what the fuck"],
    ["what the hell", "wth", "what the hell"],
    ["oh my god", "omg", "oh my god"],
    ["as soon as possible", "asap", "as soon as possible"],
    ["in my opinion", "imo", "in my opinion"],
    ["(?:i'm )?just kidding", "jk", "just kidding"],
    ["(?<!(?:i|you|they|we) )never ?mind", "nvm", "never mind"],
    ["(?<!(?:have|had|got|has|is|was|be|there's|it's) )no problem(?= ?[,.!?…]| ?$)", "np", "no problem"],
    ["i love you(?= ?[,.!]| ?$| so much)", "ily", "i love you"],
    ["right now", "rn", "right now"],
    ["for real(?= ?[,.!?…]| ?$)", "fr", "for real"],
    ["(?<!(?:a|the|last|one|really|such) )good night", "gn", "good night"],
  ],
  es: [
    ["no te preocupes", "ntp", "no te preocupes"],
    ["te quiero mucho", "tqm", "te quiero mucho"],
    ["por favor", "porfa", "por favor"],
    ["ni puta idea", "npi", "ni puta idea"],
    ["fin de semana", "finde", "fin de semana"],
  ],
  fr: [
    ["je (?:ne )?sais pas", "jsp", "je ne sais pas"],
    ["s'il te pla[iî]t", "stp", "s'il te plaît"],
    ["(?:ne )?t'inqui[eè]te(?: pas)?", "tkt", "t'inquiète pas"],
    ["je t'aime", "jtm", "je t'aime"],
    ["je suis", "chuis", "je suis"],
  ],
  it: [["ti voglio bene", "tvb", "ti voglio bene"], ["per favore", "pls", "per favore"]],
  de: [
    ["(?:ich habe? )?keine ahnung", "ka", "keine ahnung"],
    ["(?:ich habe? )?kein(?:en)? bock", "kb", "kein bock"],
    ["was machst du", "wmd", "was machst du"],
    ["gute nacht", "gn8", "gute nacht"],
    ["(?:ich )?hab dich lieb", "hdl", "hab dich lieb"],
  ],
  ru: [
    ["(?:я )?не знаю", "хз", "не знаю"],
    ["(?<!не )может быть", "мб", "может быть"],
    ["не за что", "нзч", "не за что"],
    ["спокойной ночи", "спок", "спокойной ночи"],
  ],
  pl: [
    ["nie wiem", "nwm", "nie wiem"],
    ["(?:zaraz|niedługo) wracam|zaraz wróc[ęe]", "zw", "zaraz wracam"],
    ["nie ma za co", "nmzc", "nie ma za co"],
    ["w ogóle", "wgl", "w ogóle"],
  ],
};

/** Palavras soltas: na versão com gíria entram no máximo duas, para não abreviar a frase toda. */
const WORDS: Partial<Record<Lang, Pair[]>> = {
  en: [
    ["because", "cuz", "because"], ["thank you|thanks(?! to )", "ty", "thank you"], ["(?<!(?:to|will|can|could|would|gonna|i'll|you|must|not|only) )please", "pls", "please"], ["people", "ppl", "people"],
    ["though", "tho", "though"], ["you", "u", "you"], ["your", "ur", "your"],
  ],
  es: [["porque", "xq", "porque"], ["también", "tmb", "también"], ["que", "q", "que"]],
  fr: [["pourquoi", "pk", "pourquoi"], ["beaucoup", "bcp", "beaucoup"], ["maintenant", "mtn", "maintenant"], ["désolée?", "dsl", "désolé"], ["salut", "slt", "salut"]],
  it: [["comunque", "cmq", "comunque"], ["perché", "xké", "perché"], ["grazie", "grz", "grazie"], ["non", "nn", "non"]],
  de: [["vielleicht", "vllt", "vielleicht"], ["einfach", "einf", "einfach"]],
  ru: [["спасибо", "спс", "спасибо"], ["пожалуйста", "пж", "пожалуйста"], ["кстати", "кст", "кстати"], ["сейчас", "щас", "сейчас"], ["нормально", "норм", "нормально"]],
  pl: [["dzięki|dziękuję", "dzk", "dzięki"], ["spokojnie", "spk", "spokojnie"], ["też", "tez", "też"], ["będę", "bd", "będę"]],
};

const whole = (body: string, flags: string) => new RegExp(`(?<![\\p{L}\\p{N}'’@/_-])(?:${body})(?![\\p{L}\\p{N}'’_-]|\\.\\p{L})`, flags);
const curly = (body: string) => body.replaceAll("'", "['’]");

/** Troca algumas partes da frase por siglas de chat. */
export function shorten(text: string, lang: Lang): string {
  for (const [full, short] of PHRASES[lang] ?? []) text = text.replace(whole(curly(full), "giu"), short);
  let left = 2;
  for (const [full, short] of WORDS[lang] ?? []) {
    const next = left ? text.replace(whole(curly(full), "giu"), short) : text;
    if (next !== text) left--;
    // O modelo às vezes já pôs a sigla ao lado da palavra: "щас сейчас".
    text = next === text ? text : next.replace(whole(`(${short}) \\1`, "giu"), "$1");
  }
  return text;
}

/** Risada por sigla só fica na versão limpa quando a própria pessoa escreveu assim. */
const LAUGHS: Partial<Record<Lang, RegExp>> = { en: whole("lmf?ao+|lol|rofl", "giu"), fr: whole("mdr+|ptdr+", "giu") };

/** Desfaz as siglas: a versão limpa sai por extenso. */
export function expand(text: string, lang: Lang, original: string): string {
  if (lang === "en") text = text.replace(whole("ur(?= (?:so|a|an|the|not|too|very|such|really|always|welcome|hot|cute|sexy|beautiful|gorgeous|pretty|crazy|funny|amazing|mine|right|wrong|good|bad|insane|killing|\\p{L}+ing)(?!\\p{L}))", "giu"), "you're").replace(whole("r(?= u(?!\\p{L}))", "giu"), "are");
  for (const [, short, clean] of [...(PHRASES[lang] ?? []), ...(WORDS[lang] ?? [])]) {
    // Sigla de duas letras com maiúscula pode ser nome ("Ty").
    text = text.replace(whole(short, short.length > 2 ? "giu" : "gu"), clean);
  }
  // "fr fr" é só ênfase.
  text = text.replace(/for real,? for real/giu, "for real");
  if (lang === "en") {
    // "I do not care" soa como carta; em chat, "I don't care".
    text = text
      .replace(/(?<!\p{L})(do|does|did|is|are|was|were|could|would|should|have|has) not(?= \p{L})/giu, "$1n't")
      .replace(/(?<!\p{L})(i) am(?= \p{L})/giu, "$1'm")
      .replace(/(?<!\p{L})(i|you|we|they) will(?= \p{L})/giu, "$1'll");
  }
  const laugh = LAUGHS[lang];
  return laugh && !new RegExp(laugh.source, "iu").test(original) ? text.replace(laugh, "haha") : text;
}

/** Garante que a segunda versão tenha gíria quando a frase permite. */
export function slangVersion(clean: string, alternative: string, lang: Lang): string {
  const short = shorten(alternative, lang);
  if (alternative && short !== alternative) return short;
  // A do modelo não tem o que abreviar: se a limpa tem ("be right back"), a sigla vem dela.
  const own = shorten(clean, lang);
  const bare = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const known = [...(PHRASES[lang] ?? []), ...(WORDS[lang] ?? [])].some(([, s]) => whole(s, "iu").test(alternative));
  if (own !== clean && !known) return own;
  return bare(short) === bare(clean) ? "" : short;
}
