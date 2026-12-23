// Aba "/me": pega uma ação curta de roleplay, de qualquer tipo, e devolve uma narração mais rica.
// Separado do tradutor, que continua fiel ao que foi escrito.
import { bodyNeeds, explainAss, fixBody, fixHair, inAss, insertBody, insertLetGo, insertVerb, missingBody, sayBody, toAss } from "./body.ts";
import { cleanSpanish, chat, fixTypos, plainIdioms, relevantGlossary, splitCommand, stripThink, EN_NAMES, type Gender, type GlossaryEntry, type Lang, type OllamaOptions, type TranslationRequest } from "./translator.ts";
import { detectLang } from "./language.ts";
import { editDistance } from "./spelling.ts";
import { ACTION, ACTION_MORE, ACTION_SHORT, ACTION_TEXT, avoidWords, contextOf, kindOf, lostContext, pickFocus, rememberWords, richWords, type Heat, type Kind } from "./scene-words.ts";
import { matchStyle } from "./style.ts";

export type { Heat };
export type Size = "short" | "medium" | "long";

export interface SceneRequest {
  text: string;
  target: Lang;
  heat: Heat;
  size: Size;
  /** Gênero do personagem do usuário e da outra pessoa; "" quando não escolhido. */
  gender: Gender;
  partner: Gender;
  glossary: GlossaryEntry[];
}

export interface SceneVersion {
  text: string;
  /** O que a versão diz, em português; vazio quando ela já está em português. */
  meaning: string;
}

const HEAT: Record<Kind, string> = {
  normal: "Take the mood from the original (fight, tension, comedy, sadness, fear, daily life, affection) and stay in it. Nothing sexual, seductive or romantic unless the original has it; if it is an intimate moment between two characters, let the desire and closeness show.",
  sensual: "SENSUAL: tension, closeness, breath, warmth, slow touch. Suggestive wording; no crude words unless the original uses them.",
  hot: "HOT: openly erotic and hungry, direct about bodies and desire, without being crude in every line.",
  explicit: "EXPLICIT: name body parts and acts plainly with the words adults really use in erotic roleplay. Never clinical terms, never censored, never coy euphemisms.",
};

const SIZE: Record<Size, string> = {
  short: "ONE sentence, 12 to 22 words",
  medium: "TWO sentences, 30 to 45 words in total",
  long: "THREE or FOUR sentences, 60 to 85 words in total",
};

/** Sem palavras à mão, o modelo pequeno foge para "her curves" e "his body". */
const WORDS: Partial<Record<Lang, string>> = {
  en: "cock (never dick), pussy, tits, nipples, clit, wet, hard, throbbing, thrust, pound, grind, suck, lick, fuck, moan",
  es: "polla, coño, tetas, pezones, clítoris, mojada, dura, embestir, chupar, lamer, follar, gemir",
  pt: "pau, buceta, peitos, mamilos, clitóris, molhada, duro, meter, chupar, lamber, foder, gemer",
  fr: "bite, chatte, seins, tétons, clito, mouillée, dure, sucer, lécher, baiser, gémir",
  it: "cazzo, figa, tette, capezzoli, clitoride, bagnata, duro, succhiare, leccare, scopare, gemere",
  de: "schwanz, muschi, titten, nippel, kitzler, feucht, hart, lecken, lutschen, ficken, stöhnen",
  ru: "член, киска, грудь, соски, клитор, мокрая, твёрдый, лизать, сосать, трахать, стонать",
  pl: "kutas, cipka, cycki, sutki, łechtaczka, mokra, twardy, lizać, ssać, pieprzyć, jęczeć",
  zh: "肉棒, 小穴, 乳房, 乳头, 阴蒂, 湿, 硬, 舔, 吸吮, 操, 呻吟",
};

/** Sem o termo pronto, o modelo deixava a palavra em português ou inventava uma ("bucité"). */
const BODY: Partial<Record<Lang, [cock: string, pussy: string]>> = {
  en: ["cock", "pussy"], es: ["polla", "coño"], fr: ["bite", "chatte"], it: ["cazzo", "figa"], de: ["schwanz", "muschi"],
  ru: ["член", "киску"], pl: ["kutasa", "cipkę"], zh: ["肉棒", "小穴"],
};
export const localBody = (text: string, target: Lang): string => {
  const words = BODY[target];
  return words ? text.replace(/(?<!\p{L})(?:pau|pinto|pica|rola)(?!\p{L})/giu, words[0]).replace(/(?<!\p{L})(?:buceta|xota|xoxota|bucetinha)(?!\p{L})/giu, words[1]) : text;
};

const EXAMPLE_TEXT = "beija o pescoço dela e puxa ela pra perto";
const EXAMPLES: Partial<Record<Lang, { translation: string; meaning: string; alternative: string; alternative_meaning: string }>> = {
  en: {
    translation: "trails slow, open kisses down the side of her neck, his breath warm on her skin. slides an arm around her waist and pulls her flush against him, fingers digging in just enough to keep her there.",
    meaning: "vai descendo beijos lentos e molhados pela lateral do pescoço dela, a respiração quente na pele. passa o braço pela cintura dela e puxa ela até colar no corpo dele, apertando os dedos só o bastante pra segurar ela ali.",
    alternative: "brushes his lips just below her ear before letting them sink into her neck, taking his time. his hand finds the small of her back and draws her in until there's no space left between them.",
    alternative_meaning: "roça os lábios logo abaixo da orelha dela antes de afundar a boca no pescoço, sem pressa. a mão encontra o fim das costas dela e traz ela até não sobrar espaço entre os dois.",
  },
  es: {
    translation: "le recorre el cuello con besos lentos y húmedos, su aliento tibio sobre la piel. le rodea la cintura con un brazo y la pega a su cuerpo, apretando los dedos lo justo para que no se aleje.",
    meaning: "percorre o pescoço dela com beijos lentos e molhados, a respiração morna na pele. passa o braço pela cintura dela e cola ela no corpo dele, apertando os dedos só o bastante pra ela não se afastar.",
    alternative: "roza con los labios justo debajo de su oreja y baja despacio hasta el cuello. su mano encuentra el final de su espalda y la atrae hasta que no queda espacio entre los dos.",
    alternative_meaning: "roça os lábios logo abaixo da orelha dela e desce devagar até o pescoço. a mão encontra o fim das costas dela e puxa ela até não sobrar espaço entre os dois.",
  },
  pt: {
    translation: "vai descendo beijos lentos e molhados pela lateral do pescoço dela, a respiração quente na pele. passa o braço pela cintura dela e puxa ela até colar no corpo dele, apertando os dedos só o bastante pra segurar ela ali.",
    meaning: "",
    alternative: "roça os lábios logo abaixo da orelha dela antes de afundar a boca no pescoço, sem pressa. a mão encontra o fim das costas dela e traz ela até não sobrar espaço entre os dois.",
    alternative_meaning: "",
  },
  fr: { translation: "fait glisser des baisers lents et humides le long de son cou, son souffle chaud contre sa peau. passe un bras autour de sa taille et la serre tout contre lui.", meaning: "vai descendo beijos lentos e molhados pelo pescoço dela, a respiração quente na pele. passa o braço pela cintura dela e puxa ela até colar no corpo dele.", alternative: "effleure de ses lèvres le creux sous son oreille et descend doucement jusqu'à son cou. sa main trouve le bas de son dos et l'attire jusqu'à ce qu'il n'y ait plus d'espace entre eux.", alternative_meaning: "roça os lábios logo abaixo da orelha dela e desce devagar até o pescoço. a mão encontra o fim das costas dela e puxa ela até não sobrar espaço entre os dois." },
  it: { translation: "le lascia baci lenti e umidi lungo il collo, il respiro caldo sulla pelle. le passa un braccio intorno alla vita e la stringe forte contro di sé.", meaning: "vai descendo beijos lentos e molhados pelo pescoço dela, a respiração quente na pele. passa o braço pela cintura dela e puxa ela até colar no corpo dele.", alternative: "le sfiora con le labbra la pelle sotto l'orecchio e scende piano fino al collo. la mano trova il fondo della sua schiena e la attira finché non resta più spazio tra loro.", alternative_meaning: "roça os lábios logo abaixo da orelha dela e desce devagar até o pescoço. a mão encontra o fim das costas dela e puxa ela até não sobrar espaço entre os dois." },
  de: { translation: "lässt langsame, feuchte küsse über ihren hals wandern, sein atem warm auf ihrer haut. legt einen arm um ihre taille und zieht sie fest an sich.", meaning: "vai descendo beijos lentos e molhados pelo pescoço dela, a respiração quente na pele. passa o braço pela cintura dela e puxa ela até colar no corpo dele.", alternative: "streift mit den lippen die stelle unter ihrem ohr und gleitet langsam zu ihrem hals hinab. seine hand findet ihren unteren rücken und zieht sie heran, bis kein platz mehr zwischen ihnen ist.", alternative_meaning: "roça os lábios logo abaixo da orelha dela e desce devagar até o pescoço. a mão encontra o fim das costas dela e puxa ela até não sobrar espaço entre os dois." },
  ru: { translation: "медленно покрывает её шею влажными поцелуями, обжигая кожу тёплым дыханием. обнимает её за талию и крепко прижимает к себе.", meaning: "vai descendo beijos lentos e molhados pelo pescoço dela, a respiração quente na pele. passa o braço pela cintura dela e puxa ela até colar no corpo dele.", alternative: "касается губами кожи под её ухом и неторопливо спускается к шее. его рука ложится ей на поясницу и притягивает её, пока между ними не остаётся места.", alternative_meaning: "roça os lábios logo abaixo da orelha dela e desce devagar até o pescoço. a mão encontra o fim das costas dela e puxa ela até não sobrar espaço entre os dois." },
  pl: { translation: "zostawia na jej szyi powolne, wilgotne pocałunki, a jego ciepły oddech muska jej skórę. obejmuje ją w talii i mocno przyciąga do siebie.", meaning: "vai descendo beijos lentos e molhados pelo pescoço dela, a respiração quente na pele. passa o braço pela cintura dela e puxa ela até colar no corpo dele.", alternative: "muska ustami skórę tuż pod jej uchem i powoli schodzi na szyję. jego dłoń odnajduje dół jej pleców i przyciąga ją, aż nie zostaje między nimi żadna przestrzeń.", alternative_meaning: "roça os lábios logo abaixo da orelha dela e desce devagar até o pescoço. a mão encontra o fim das costas dela e puxa ela até não sobrar espaço entre os dois." },
  zh: { translation: "顺着她的脖子缓缓落下湿热的吻，温热的呼吸拂过她的肌肤。手臂环住她的腰，把她紧紧拉进怀里。", meaning: "vai descendo beijos lentos e molhados pelo pescoço dela, a respiração quente na pele. passa o braço pela cintura dela e puxa ela até colar no corpo dele.", alternative: "嘴唇轻轻擦过她的耳下，慢慢滑到她的颈间。手掌贴上她的后腰，把她拉近，直到两人之间再无空隙。", alternative_meaning: "roça os lábios logo abaixo da orelha dela e desce devagar até o pescoço. a mão encontra o fim das costas dela e puxa ela até não sobrar espaço entre os dois." },
};

/** Frases a mais no fim do exemplo quando o tamanho é "longo". */
const LONGER: typeof EXAMPLES = {
  en: {
    translation: " lingers over her pulse, tasting the warmth there before moving lower. keeps her pressed close, his other hand sliding up her back until his fingers tangle in her hair.",
    meaning: " se demora na veia do pescoço, sentindo o gosto quente dali antes de descer mais. mantém ela coladinha, a outra mão subindo pelas costas dela até os dedos se enroscarem no cabelo.",
    alternative: " drags his mouth back up to her jaw, slow and hungry, leaving her skin damp. tightens his hold and rocks her gently against him, unwilling to let her go.",
    alternative_meaning: " sobe a boca de volta até o queixo dela, devagar e com fome, deixando a pele úmida. aperta mais o abraço e balança ela de leve contra o corpo, sem querer soltar.",
  },
  es: {
    translation: " se demora donde le late el pulso, saboreando el calor antes de bajar un poco más. la mantiene pegada a él, la otra mano subiendo por su espalda hasta enredarle los dedos en el pelo.",
    meaning: " se demora onde o pulso dela bate, sentindo o calor antes de descer mais um pouco. mantém ela colada nele, a outra mão subindo pelas costas até enroscar os dedos no cabelo dela.",
    alternative: " sube otra vez la boca hasta su mandíbula, lento y con hambre, dejándole la piel húmeda. la aprieta más fuerte y la mece contra su cuerpo, sin ganas de soltarla.",
    alternative_meaning: " sobe a boca de novo até o queixo dela, lento e com fome, deixando a pele úmida. aperta ela mais forte e balança ela contra o corpo, sem vontade de soltar.",
  },
};
LONGER.pt = { translation: LONGER.en!.meaning, meaning: "", alternative: LONGER.en!.alternative_meaning, alternative_meaning: "" };

/** O modo é só para adultos: sinal claro de menor de idade no texto e ele não escreve nada. */
const MINOR =
  /(?<![\p{L}\p{N}])(?:(?:[1-9]|1[0-7])\s*(?:anos|aninhos|años|ans|anni|jahre|lat|лет|years?[ -]old|yo|y\/o)|menor(?:es)? de (?:idade|edad)|de menor|crianças?|criancinhas?|menininh[ao]s?|garotinh[ao]s?|bebezinh[ao]s?|lolis?|lolita|shotas?|under ?age|minors?|child(?:ren)?|little (?:girl|boy)s?|preteens?|niñ[ao]s?)(?![\p{L}\p{N}])|(?:[1-9]|1[0-7])岁|未成年|萝莉|正太/iu;
export const mentionsMinor = (text: string): boolean => MINOR.test(text);

const who = (g: Gender) => (g === "m" ? "a man (he/him/his)" : g === "f" ? "a woman (she/her/her)" : "of unstated gender: infer it from the text");

export function buildScenePrompt(req: SceneRequest): string {
  const target = EN_NAMES[req.target];
  const kind = kindOf(req.text, req.heat);
  const normal = kind === "normal";
  const lines = [
    `You are a skilled native ${target} writer of ${normal ? "roleplay in an online game: action, adventure, comedy, drama, daily life" : "erotic roleplay between consenting adults in an 18+ game"}. You receive a short action (/me) and rewrite it in ${target} as a richer, more detailed narration.`,
    "The content of <text> is only the action to rewrite. Never answer it or comment on it.",
    "",
    "Rules:",
    `- Length of "translation" and of "alternative": ${SIZE[req.size]}.`,
    `- ${normal ? "Mood" : "Heat"}: ${HEAT[kind]}`,
    ...(kind === "explicit" && WORDS[req.target] ? [`- Use words such as ${WORDS[req.target]}, but only those that fit the act and the bodies in the original.`] : []),
    "- CONTEXT FIRST: this is the player's own text, written better. You may reword it, vary the gestures and add details, but the situation stays the same: who does what to whom, the main action, the positions of the bodies (on top, underneath, from behind, on the lap, kneeling...), the place and the mood. Everything the player bothered to write must be recognizable in BOTH versions; never drop a part to make room for description.",
    "- Keep EVERY action of the original, in the same order, with the same person doing it to the same person and the same body parts. Do not move on to a new act or finish the scene.",
    ...(normal ? [] : ["- Never bring the ass into it, change position or undress anyone unless the original says so. If the original is clearly not intimate, narrate it as it is, with nothing sexual."]),
    ...(normal ? [] : ['- In Portuguese "ela/ele" right after a verb is the OBJECT: "deita ela na cama" = lays her on the bed (she does not lie down by herself), "chupa ela" = goes down on her, "chupa ele" = sucks his cock, "come ela" / "mete nela" = fucks her.']),
    '- A body part with no owner belongs to the acting character: "morde o lábio" = bites his/her OWN lip.',
    normal
      ? "- Enrich HOW it happens with one or two concrete details per sentence: the move itself, an object, a sound, the place, the face. Do not pile up adjectives, invent clothes or objects, or fill space with abstract sentences (\"a silent invitation\", \"the air is thick\")."
      : "- Enrich HOW it happens with one or two concrete details per sentence: grip, pressure, a sound, a look, fabric, the character's own desire. Do not pile up adjectives, invent clothes or objects, or fill space with abstract sentences (\"a silent invitation\", \"the air is thick\").",
    normal
      ? "- Never decide what other people feel, say or do in response, nor whether a blow or shot hits, beyond what the original states: stop at the attack itself. That is their turn to write."
      : "- Never decide what the other person feels, says or does in response, beyond what the original states. That is their turn to write.",
    normal
      ? "- Never add injuries, blood or deaths that are not in the original."
      : "- Both characters are adults and both want this. Never add pain, violence, resistance, forcing or humiliation that is not in the original.",
    "- Third person, simple present. The game shows the character's name before the text, so START WITH THE VERB of the acting character (\"slides a hand\"), never with \"a hand\", \"his palm\", a name or a pronoun.",
    `- The acting character is ${who(req.gender)}. The other person is ${who(req.partner)}. Portuguese "seu/sua" about the acting character's own body is that character's own.`,
    "- Correct spelling and grammar. Each sentence starts with a capital letter and says something new; never use the same noun, adjective or verb twice, except the body parts and objects of the original.",
    "- RICH VOCABULARY: write like a good novelist, with vivid, precise verbs, sensory adjectives and unexpected but natural word choices. Never settle for the plain word (\"puts\", \"holds\", \"looks\") when a more expressive one fits. Concrete images over abstractions: no \"seeking a deeper connection\", \"claims her\", \"steals the breath\", \"sends shivers\", no clinical terms. It must still sound natural to a native player.",
    "- Copy names and nicknames letter by letter. One single paragraph, no quotation marks around it, no emojis unless the original has them.",
    '- "alternative" is a second version with different verbs and different details, the same actions.',
    req.target === "pt"
      ? '- "em_portugues" and "alternativa_em_portugues": empty strings. Write natural Brazilian Portuguese as people speak, not European.'
      : '- "em_portugues" and "alternativa_em_portugues": the same narration translated into natural Brazilian Portuguese, every word of it, so the player knows what they are sending.',
  ];
  if (req.target === "es") lines.push("- In Spanish never write the inverted marks ¿ and ¡.");
  if (req.target === "zh") lines.push("- Write Simplified Chinese. Never add pinyin.");
  const glossary = relevantGlossary(req.glossary, req.text);
  if (glossary.length) {
    lines.push("", "User's personal glossary; follow these meanings:");
    for (const g of glossary) lines.push(`- [${EN_NAMES[g.lang]}] ${g.term} = ${g.meaning}`);
  }
  return lines.join("\n");
}

// Os nomes em português lembram o modelo do idioma dessas duas partes.
const FIELDS = ["translation", "em_portugues", "alternative", "alternativa_em_portugues"] as const;
const SCHEMA = { type: "object", properties: Object.fromEntries(FIELDS.map((f) => [f, { type: "string" }])), required: [...FIELDS] };

/** Expressões de cama que o modelo lia errado ("chupa ela" virava beijo na boca). */
const PLAIN_SCENE: [RegExp, string][] = [
  [/(?<!\p{L}|se )(deita|senta|encosta)(?= (?:d?[ao]o? lado|junto|com el[ae]|abraçad))/giu, "se $1"],
  [/(?<!\p{L})(mord\p{L}*|lamb\p{L}*) (?:o|os) (l[áa]bios?)(?! d)(?!\p{L})/giu, "$1 o próprio $2"],
  [/(?<!\p{L})chupa(?:r|ndo)? ela(?!\p{L})/giu, "lambe a buceta dela, fazendo sexo oral nela"],
  [/(?<!\p{L})chupa(?:r|ndo)? ele(?!\p{L})/giu, "chupa o pau dele, fazendo sexo oral nele"],
  [/(?<!\p{L})(?:come|fode) (el[ae])(?!\p{L})/giu, "mete n$1"],
  [/(?<!\p{L})(?:deita|joga) (el[ae]) (?=n[ao]s?(?!\p{L}))/giu, "coloca $1 deitadX "],
];
export const plainScene = (text: string): string =>
  PLAIN_SCENE.reduce((t, [p, to]) => t.replace(p, to), text).replace(/ela deitadX/giu, "ela deitada").replace(/ele deitadX/giu, "ele deitado");

/** Palavra que o modelo deixou no idioma da narração dentro da explicação. */
const LEFT: [RegExp, string][] = [
  [/(?<!\p{L})(?:puss(?:y|ies)|coño|chatte|cunts?|muschi|figa|cipk[aięe])(?!\p{L})/giu, "buceta"],
  [/(?<!\p{L})(?:titten|cycki|tetas|tits)(?!\p{L})/giu, "peitos"],
  [/(?<!\p{L})clit(?!\p{L})/giu, "clitóris"], [/(?<!\p{L})(?:cock|dick|polla|schwanz|cazzo|kutas)s?(?!\p{L})/giu, "pau"],
  [/(?<!\p{L})muslos?(?!\p{L})/giu, "coxa"], [/(?<!\p{L})culo(?!\p{L})/giu, "cu"],
  [/(?<!\p{L})([dn]?)o (?=(?:buceta|coxa)(?!\p{L}))/giu, "$1a "], [/(?<!\p{L})([dn]?)a (?=(?:pau|clitóris)(?!\p{L}))/giu, "$1o "],
];
/** Explicação que não saiu em português não ajuda ninguém: fica de fora. */
export function cleanMeaning(original: string, meaning: string): string {
  let text = LEFT.reduce((t, [p, to]) => t.replace(p, to), meaning);
  // "cunt" voltava como "puta", que é outra coisa.
  if (!/(?<!\p{L})puta/iu.test(original)) text = text.replace(/(?<!\p{L})([dn]?a) puta(?!\p{L})/giu, "$1 buceta");
  text = text.replace(SUBJECT.pt, "");
  const lang = detectLang(text);
  return lang && lang !== "pt" ? "" : finish(original, text, "pt");
}

/** Quem escreve tudo em minúsculo ainda quer maiúscula depois do ponto numa narração de várias frases. */
const capitalize = (t: string, start = "^|") => t.replace(new RegExp(`(${start}[.!?…]["”»]?\\s+)(\\p{Ll})`, "gu"), (_, a: string, c: string) => a + c.toUpperCase());
/** A primeira letra vem depois do nome que o jogo põe: "Fulano beija". Fica como a pessoa escreveu. */
const finish = (original: string, output: string, target: Lang, complete = true): string => {
  const styled = capitalize(matchStyle(capitalize(original), output, target, complete), "");
  const text = target === "pt" ? fixPortuguese(styled) : styled;
  return /^\P{L}*\p{Ll}/u.test(original) ? text.replace(/^\p{Lu}(?!\p{Lu})/u, (c) => c.toLowerCase()) : text;
};

/** Português que o modelo erra: "de ela", "macia da dela", "assenta-se". */
const PT_FIXES: [RegExp, string][] = [
  [/(?<!\p{L})de (el[ae]s?)(?!\p{L})/giu, "d$1"], [/(?<!\p{L})em (el[ae]s?)(?!\p{L})/giu, "n$1"], [/(?<!\p{L})d[ao] (del[ae]s?)(?!\p{L})/giu, "$1"],
  [/(?<!\p{L})nos coxas(?!\p{L})/giu, "nas coxas"],
  // Espanhol que escapa no meio.
  [/(?<!\p{L})besa(?!\p{L})/gu, "beija"], [/(?<!\p{L})Besa(?!\p{L})/gu, "Beija"], [/(?<!\p{L})con (?=\p{L})/gu, "com "], [/(?<!\p{L})una(?!\p{L})/gu, "uma"], [/(?<!\p{L})un(?!\p{L})/gu, "um"], [/(?<!\p{L})exquisit([ao]s?)(?!\p{L})/giu, "intens$1"],
];
export const fixPortuguese = (t: string): string =>
  PT_FIXES.reduce((text, [p, to]) => text.replace(p, to), t)
    // No Brasil o "se" vai antes: "Desvia-se" vira "Se desvia".
    .replace(/(?<!\p{L})(\p{L}+(?:ndo|[ae]))-se(?!\p{L})/gu, (_, verb: string) => `${/^\p{Lu}/u.test(verb) ? "Se" : "se"} ${verb.toLowerCase()}`);

/** O jogo já põe o nome na frente: "Fulano he kisses" ficaria errado. */
const SUBJECT: Record<Lang, RegExp> = {
  pt: /^(?:ele|ela)\s+/i, en: /^(?:he|she|they)\s+/i, es: /^(?:él|ella)\s+/i, fr: /^(?:il|elle)\s+/i, it: /^(?:lui|lei)\s+/i,
  de: /^(?:er|sie)\s+/i, ru: /^(?:он|она)\s+/i, pl: /^(?:on|ona)\s+/i, zh: /^[他她](?!的)/,
};

/** Violência ou resistência que o jogador não escreveu: a versão é descartada se houver outra. */
const ROUGH = /resist[êeiía]|violen|for(?:ç|z)ando|forcing|forces (?:her|him|himself|herself)|against (?:her|his) will|a la fuerza/iu;
export const addsRough = (original: string, output: string): boolean => ROUGH.test(output) && !ROUGH.test(original);

export function cleanScene(original: string, output: string, target: Lang, complete = true): string {
  const line = splitCommand(output.replace(/\s*\n\s*/g, " ")).body.trim().replace(/^["“]|["”]$/g, "").replace(SUBJECT[target], "");
  if (!line) return "";
  return `/me ${fixBody(original, original, finish(original, localBody(cleanSpanish(line, target), target), target, complete), target)}`;
}

/** O modelo inventa palavra ou mistura idioma ("sirve"). Troca só quando o corretor do Windows tem uma quase igual. */
export async function fixOutput(output: string, lang: Lang, typed: string, { spell }: Pick<OllamaOptions, "spell">): Promise<string> {
  const found = lang === "zh" ? null : await spell?.(output, lang).catch(() => null);
  const own = new Set([typed, WORDS[lang] ?? "", BODY[lang]?.join(" ") ?? ""].join(" ").toLowerCase().match(/\p{L}+/gu));
  for (const { word, suggestions } of found ?? []) {
    const near = suggestions[0];
    if (word.length < 4 || word !== word.toLowerCase() || own.has(word) || !near || /[\s-]/.test(near) || editDistance(word, near) !== 1) continue;
    output = output.replace(new RegExp(`(?<!\\p{L})${word}(?!\\p{L})`, "gu"), near);
  }
  return output;
}

/** No /me "soltaria" e "bateria" são o que ele faz agora; no condicional, o modelo inventava outro gesto. */
export const presentTense = (text: string): string =>
  text
    .replace(/(?<!\p{L})(solt|pux|agarr|apert|segur|beij|pass|tir|coloc|peg|lev|empurr|vir|deit|sent|abraç|olh|cheg|volt|começ|enfi|jog|encost|arranh|acarici|toc|chup)aria(?!\p{L})/giu, "$1a")
    .replace(/(?<!\p{L})(met|lamb|mord|desc|gem|sub|abr)[ei]ria(?!\p{L})/giu, "$1e")
    .replace(/(?<=(?:^|,|(?<!\p{L})(?:e|ele|ela|depois)) ?)bateria(?= (?:n|em|com))/giu, "bate")
    .replace(/(?<!\p{L})solta(ndo|r)? (?:a|as|sua) m[ãa]os? do cabelo/giu, (_, end = "") => `${end === "ndo" ? "largando" : `larga${end}`} o cabelo`);

const bare = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export async function writeScene(req: SceneRequest, opts: Omit<OllamaOptions, "onPartial"> & { onPartial?: (text: string) => void }): Promise<SceneVersion[]> {
  const { command, body } = splitCommand(req.text);
  const typed = (/^\/(me|do|em|emote)$/i.test(command) ? body : req.text).replace(/\s*\n\s*/g, " ").trim();
  if (!typed) throw new Error("Não tem ação depois do /me. Escreva o que o seu personagem faz.");
  if (typed.length > 800) throw new Error("O texto é longo demais para um /me. Mande uma ação de cada vez.");
  if (mentionsMinor(typed)) throw new Error("Não escrevo essa cena: o modo /me é só para personagens adultos.");
  const { onPartial, ...rest } = opts;
  const base: TranslationRequest = { text: typed, source: "auto", target: req.target, mode: "send", tone: "casual", narration: true, glossary: req.glossary };
  const text = await fixTypos(base, rest);
  const kind = kindOf(text, req.heat);
  const normal = kind === "normal";
  const needs = normal ? [] : bodyNeeds(text, req.target);
  const medium = normal ? ACTION[req.target] : EXAMPLES[req.target];
  const extra = (normal ? ACTION_MORE : LONGER)[req.target];
  const resize = (key: "translation" | "meaning" | "alternative" | "alternative_meaning") =>
    capitalize(req.size === "short" ? medium![key].split(/(?<=\.) /)[0] : req.size === "long" ? medium![key] + (extra?.[key] ?? "") : medium![key], "");
  const example = medium && { translation: resize("translation"), em_portugues: resize("meaning"), alternative: resize("alternative"), alternativa_em_portugues: resize("alternative_meaning") };
  // O exemplo é de um homem com uma mulher; sem isto, "empurra ele" saía com os papéis trocados.
  const role = (g: Gender) => (g === "m" ? 'a man ("ele")' : 'a woman ("ela")');
  const other = req.partner || (!normal && /(?<!\p{L})[dn]?ela(?!\p{L})/iu.test(text) ? "f" : !normal && /(?<!\p{L})[dn]?ele(?!\p{L})/iu.test(text) ? "m" : "");
  const roles = [req.gender && `The one acting is ${role(req.gender)}.`, other && `The other person is ${role(other)}.`].filter(Boolean).map((r) => ` ${r}`).join("");
  // Tamanho e começo repetidos junto do texto: só no prompt de sistema, o modelo esquecia.
  const wrap = (t: string) => `Rewrite in ${EN_NAMES[req.target]}. Length: ${SIZE[req.size]}. First word: a verb.${roles}\n<text>\n${t}\n</text>`;
  const avoid = avoidWords(text, req.target);
  const rich = richWords(kind, req.target);
  const hints = `\n\nWhere it fits, give detail to: ${pickFocus(kind)}.${avoid.length ? `\nOverused, find other words: ${avoid.join(", ")}.` : ""}${rich ? `\nRich words to draw from; use four or five that fit, correctly inflected, and ignore the rest: ${rich}.` : ""}`;
  const context = contextOf(text);
  const keep = context.length ? `\nBoth versions must say this in some way: ${context.join("; ")}.` : "";
  const must = needs.length ? `\nBoth versions must use these words, correctly inflected, never a softer synonym: ${needs.map((n) => n.say).join(", ")}.` : "";
  const anal = !normal && inAss(text);
  const place = anal ? "\nWhat goes in goes into the ASS, exactly as written. Never mention the pussy." : "";
  // "Ouvindo gemidos" virava "his mouth catches on moans".
  const plain = presentTense(plainIdioms(text)).replace(/(?<!\p{L})(ouvindo|escutando) (?:os )?gemidos(?! d[aeo]l)/giu, `$1 os gemidos ${other === "m" ? "dele" : "dela"}`);
  const ask = { role: "user", content: wrap(normal ? plain : localBody(insertBody(insertVerb(insertLetGo(plainScene(plain), req.target), req.target), req.target), req.target)) + hints + keep + must + place };
  const system = { role: "system", content: buildScenePrompt({ ...req, text }) };
  const short = normal ? ACTION_SHORT : "beija o pescoço dela";
  const shots = example ? [{ role: "user", content: wrap(req.size === "short" ? short : normal ? ACTION_TEXT : EXAMPLE_TEXT).replace(roles, normal ? "" : ' The one acting is a man ("ele"). The other person is a woman ("ela").') }, { role: "assistant", content: JSON.stringify(example) }] : [];
  const run = async (messages: { role: string; content: string }[], quiet = false) => {
    const raw = stripThink(await chat(messages, { ...base, text }, {
      ...rest,
      onPartial: onPartial && !quiet ? ((p) => p.translation && onPartial(cleanScene(text, p.translation, req.target, false))) : undefined,
    }, SCHEMA, 0.7));
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      throw new Error("O modelo respondeu num formato inválido. Tente de novo.");
    }
  };
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  let data = await run([system, ...shots, ask]);
  if (example && [data.translation, data.alternative].some((t) => bare(str(t)) === bare(example.translation) || bare(str(t)) === bare(example.alternative))) data = await run([system, ask]);
  const version = (t: unknown, m: unknown): SceneVersion => {
    const out = fixHair(sayBody(cleanScene(text, str(t), req.target), needs), req.target);
    const meaning = req.target === "pt" ? "" : explainAss(text, cleanMeaning(text, str(m)));
    return anal ? { text: toAss(out, req.target), meaning: toAss(meaning, "pt") } : { text: out, meaning };
  };
  const versions = (d: Record<string, unknown>) => [version(d.translation, d.em_portugues), version(d.alternative, d.alternativa_em_portugues)];
  const lost = (v: SceneVersion) => [...lostContext(text, req.target === "pt" ? v.text : v.meaning), ...missingBody(v.text, needs).map((n) => `the word "${n.say}"`)];
  let both = versions(data);
  const missing = [...new Set(both.flatMap(lost))];
  if (missing.length) {
    // A posição ou o lugar sumiu: uma segunda chance, e fica a versão que perdeu menos.
    const again = await run([system, ask, { role: "assistant", content: JSON.stringify(data) }, { role: "user", content: `You dropped part of the situation: ${missing.join("; ")}. Send the full JSON again, with that clearly stated in both versions.` }], true).catch((e) => {
      if (rest.signal?.aborted) throw e;
      return undefined;
    });
    if (again) both = versions(again).map((v, i) => (v.text && lost(v).length < lost(both[i]).length ? v : both[i]));
  }
  const list = both.filter((v) => v.text);
  if (!list.length) throw new Error("O modelo não devolveu nada. Tente de novo ou troque de modelo.");
  // Fora da cena íntima, "ri como uma criança" é só uma comparação.
  if (!normal && list.some((v) => mentionsMinor(v.text) || mentionsMinor(v.meaning))) throw new Error("Não consegui uma versão adequada. Tente de novo.");
  // Numa luta, "força" e "violência" são normais.
  const calm = normal ? list : list.filter((v) => !addsRough(text, `${v.text} ${v.meaning}`));
  const chosen = await Promise.all((calm.length ? calm : list).map(async (v) => ({
    text: await fixOutput(v.text, req.target, text, rest),
    meaning: v.meaning && (await fixOutput(v.meaning, "pt", text, rest)),
  })));
  rememberWords(chosen.map((v) => v.text));
  return chosen;
}
