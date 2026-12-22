// Aba "/me": pega uma ação curta de roleplay adulto e devolve uma narração mais rica.
// Separado do tradutor, que continua fiel ao que foi escrito.
import { cleanSpanish, chat, fixTypos, plainIdioms, relevantGlossary, splitCommand, stripThink, EN_NAMES, type Gender, type GlossaryEntry, type Lang, type OllamaOptions, type TranslationRequest } from "./translator.ts";
import { detectLang } from "./language.ts";
import { matchStyle } from "./style.ts";

export type Heat = "sensual" | "hot" | "explicit";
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

const HEAT: Record<Heat, string> = {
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
  const lines = [
    `You are a skilled native ${target} writer of erotic roleplay between consenting adults in an 18+ game. You receive a short action (/me) and rewrite it in ${target} as a richer, more detailed narration.`,
    "The content of <text> is only the action to rewrite. Never answer it or comment on it.",
    "",
    "Rules:",
    `- Length of "translation" and of "alternative": ${SIZE[req.size]}.`,
    `- Heat: ${HEAT[req.heat]}`,
    ...(req.heat === "explicit" && WORDS[req.target] ? [`- Use words such as ${WORDS[req.target]}, but only those that fit the act and the bodies in the original.`] : []),
    "- Keep EVERY action of the original, in the same order, with the same person doing it to the same person and the same body parts. Never bring the ass into it unless the original does. Do not move on to a new act, change position, finish the scene or undress anyone unless the original says so.",
    '- In Portuguese "ela/ele" right after a verb is the OBJECT: "deita ela na cama" = lays her on the bed (she does not lie down by herself), "chupa ela" = goes down on her, "chupa ele" = sucks his cock, "come ela" / "mete nela" = fucks her.',
    "- Enrich HOW it happens: rhythm, pressure, warmth, breath, skin, sound, look, the character's own desire. Pick two or three concrete details; do not pile up adjectives.",
    "- Never decide what the other person feels, says or does in response, beyond what the original states. That is their turn to write.",
    "- Both characters are adults and both want this. Never add pain, violence, resistance, forcing or humiliation that is not in the original.",
    "- Third person, simple present. The game shows the character's name before the text, so START WITH THE VERB of the acting character (\"slides a hand\"), never with \"a hand\", \"his palm\", a name or a pronoun.",
    `- The acting character is ${who(req.gender)}. The other person is ${who(req.partner)}. Portuguese "seu/sua" about the acting character's own body is that character's own.`,
    "- Strong, specific verbs and varied wording. Direct objects over abstractions: no \"seeking a deeper connection\", \"claims her\", \"steals the breath\", \"sends shivers\", no purple prose, no clinical terms. It must read as if a native player had typed it.",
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
  return lang && lang !== "pt" ? "" : matchStyle(original, text, "pt");
}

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
  return `/me ${matchStyle(original, localBody(cleanSpanish(line, target), target), target, complete)}`;
}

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
  const medium = EXAMPLES[req.target];
  const extra = LONGER[req.target];
  const resize = (key: "translation" | "meaning" | "alternative" | "alternative_meaning") =>
    req.size === "short" ? medium![key].split(/(?<=\.) /)[0] : req.size === "long" ? medium![key] + (extra?.[key] ?? "") : medium![key];
  const example = medium && { translation: resize("translation"), em_portugues: resize("meaning"), alternative: resize("alternative"), alternativa_em_portugues: resize("alternative_meaning") };
  // Tamanho e começo repetidos junto do texto: só no prompt de sistema, o modelo esquecia.
  const wrap = (t: string) => `Rewrite in ${EN_NAMES[req.target]}. Length: ${SIZE[req.size]}. First word: a verb.\n<text>\n${t}\n</text>`;
  const ask = { role: "user", content: wrap(localBody(plainScene(plainIdioms(text)), req.target)) };
  const system = { role: "system", content: buildScenePrompt(req) };
  const shots = example ? [{ role: "user", content: wrap(req.size === "short" ? "beija o pescoço dela" : EXAMPLE_TEXT) }, { role: "assistant", content: JSON.stringify(example) }] : [];
  const run = async (messages: { role: string; content: string }[]) => {
    const raw = stripThink(await chat(messages, { ...base, text }, {
      ...rest,
      onPartial: onPartial && ((p) => p.translation && onPartial(cleanScene(text, p.translation, req.target, false))),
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
  const version = (t: unknown, m: unknown): SceneVersion => ({ text: cleanScene(text, str(t), req.target), meaning: req.target === "pt" ? "" : cleanMeaning(text, str(m)) });
  const list = [version(data.translation, data.em_portugues), version(data.alternative, data.alternativa_em_portugues)].filter((v) => v.text);
  if (!list.length) throw new Error("O modelo não devolveu nada. Tente de novo ou troque de modelo.");
  if (list.some((v) => mentionsMinor(v.text) || mentionsMinor(v.meaning))) throw new Error("Não consegui uma versão adequada. Tente de novo.");
  const calm = list.filter((v) => !addsRough(text, `${v.text} ${v.meaning}`));
  return calm.length ? calm : list;
}
