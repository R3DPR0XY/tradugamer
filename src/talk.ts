// O assunto da conversa decide o sentido das palavras ambíguas. O modelo pequeno acertava o assunto
// e mesmo assim traduzia pelo sentido mais comum, então quem escolhe é o código.
import type { Lang, Note, TalkLine } from "./translator.ts";

export type Topic = "sex" | "love" | "game" | "thing";

const word = (body: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, "iu");
/** Na ordem em que valem quando a mesma fala tem mais de um. */
const TOPICS: [Topic, RegExp][] = [
  ["sex", word(String.raw`tes[ãa]o|gostos[oa]|pelad[oa]|nu[ao]?s?|transar|foder|gozar|pau|buceta|bunda|peitos?|gem\p{L}+|(?:na|pra) (?:minha |sua )?cama (?:comigo|com \p{L}+)|te imaginando|excitad[oa]|molhad(?:a|inha)|chup\p{L}+|sex\p{L}*|horny|naked|nude|cock|dick|pussy|ass|tits|boobs|cum|cumming|fuck me|moan\p{L}*|in (?:my |your )?bed with|imagining (?:you|u)|turned on|suck\p{L}*|nackt|ficken|schwanz|muschi|titten|arsch|st[öo]hn\p{L}*|geil auf|cachond[oa]|follar|polla|coño|desnud[oa]|трах\p{L}*|возбу\p{L}+|голая|голый|член|сиськи|минет`)],
  ["game", word(String.raw`jogo|jogar|jogando|partida|ranked|boss|chef[ãa]o|fase|raid|dungeon|lobby|quest|miss[ãa]o|dark souls|elden ring|valorant|fortnite|minecraft|roblox|game|gaming|playing|match|level|zock\p{L}*|spiel|runde|gegner|juego|partida|игр\p{L}+|катк\p{L}+|босс\p{L}*`)],
  ["thing", word(String.raw`carro|moto|bicicleta|bike|cavalo|casa|apartamento|roupa|vestido|car|motorcycle|horse|house|dress|outfit|auto|motorrad|fahrrad|pferd|haus|wohnung|kleid|coche|caballo|машин\p{L}*|мотоцикл\p{L}*|дом|плать\p{L}*`)],
  ["love", word(String.raw`(?:gosto|afim|a fim) (?:muito |tanto )?de (?:voc[êe]|vc|ti)|te amo|amor|linda|lind[oa]|fof[oa]|saudades?|beij\p{L}+|namor\p{L}+|paquera|apaixonad[oa]|cute|love|miss (?:you|u)|kiss\p{L}*|babe|baby|beautiful|gorgeous|crush|dating|ich mag dich|mag dich|lieb\p{L}*|süß\p{L}*|küss\p{L}*|kuss|schatz\p{L}*|vermiss\p{L}*|verliebt|verknallt|date|te quiero|guapa|hermosa|beso|люб\p{L}+|нравишься|скуча\p{L}+|мил(?:ый|ая)|поцел\p{L}+|красив\p{L}+`)],
];

/** Assunto da fala mais recente que dá alguma pista. */
export function topicOf(talk: TalkLine[]): Topic | "" {
  for (const t of [...talk].reverse()) {
    const hit = TOPICS.find(([, pattern]) => pattern.test(`${t.text}\n${t.translation}`));
    if (hit) return hit[0];
  }
  return "";
}

/** Com "=" na frente, o texto é a tradução pronta de uma mensagem que é só aquilo ("tradução|outra versão"). */
type Sense = [pattern: RegExp, meanings: Partial<Record<Topic, string>>];
const sense = (body: string, meanings: Sense[1]): Sense => [word(body), meanings];
const SENSES: Partial<Record<Lang, Sense[]>> = {
  en: [
    sense("(?:are|r) (?:you|u) hard", { sex: "=cê tá de pau duro|já tá de pau duro" }),
    sense("is it hard", { game: "=é difícil|é complicado", thing: "=é difícil|é complicado" }),
    sense("can (?:i|you|u) ride (?:you|me|u)", { sex: "=posso cavalgar em você|posso sentar em você" }),
    sense("can i ride it", { thing: "=posso dar uma volta|posso andar" }),
    sense("did (?:you|u) (?:finish|cum)", { sex: "=você gozou|já gozou" }),
    sense("(?:are |r )?(?:you|u|i'm|im|i am|you're|ur|got|getting|get) (?:so |already |still |getting )?hard", { sex: "de pau duro, excitado" }),
    sense("(?:is it|it's|its|it is|was it|so|too|really) hard", { sex: "duro (o pau)", game: "difícil", thing: "difícil" }),
    sense("rid(?:e|ing) (?:you|u|me|him|her)", { sex: "cavalgar, sentar em cima (sexo)", love: "sentar em cima, montar" }),
    sense("rid(?:e|ing) (?:it|this|that)", { sex: "sentar, cavalgar (sexo)", thing: "dar uma volta, andar (no veículo ou animal)" }),
    sense("(?:finish|finished|finishing)", { sex: "gozar" }),
    sense("(?:i'm|im|i am|gonna|make (?:me|you|u)) (?:come|coming)|come for me", { sex: "gozar" }),
    sense("play with (?:me|you|u)", { sex: "provocar, brincar com o corpo", love: "brincar, provocar", game: "jogar com" }),
    sense("wet", { sex: "molhada (excitada)" }),
    sense("tight", { sex: "apertada" }),
    sense("toys?", { sex: "brinquedo sexual" }),
    sense("top or bottom", { sex: "ativo ou passivo" }),
    sense("(?:go|going) out with (?:me|you|u)", { sex: "sair, namorar", love: "sair, namorar" }),
    sense("(?:are|r) (?:we|you|u|you two|you guys) (?:still )?together", { love: "namorando, juntos como casal", sex: "juntos como casal" }),
    sense("taste", { sex: "gosto, sabor (do corpo)" }),
  ],
  de: [
    sense("(?:willst|wolltest|magst|würdest) du (?:\\p{L}+ )?mit mir gehen", { sex: "=quer namorar comigo|topa namorar comigo", love: "=quer namorar comigo|topa namorar comigo", game: "=quer ir comigo|topa ir comigo", thing: "=quer ir comigo|topa ir comigo" }),
    sense("hart", { sex: "duro, de pau duro; ou com força", game: "difícil, puxado" }),
    sense("(?:ich )?komm(?:e|st)?(?: du)? (?:gleich|jetzt|schon)|ich komme", { sex: "gozar" }),
    sense("fertig", { sex: "gozou, terminou", game: "pronto, acabou" }),
    sense("reiten|reit mich", { sex: "cavalgar, sentar em cima (sexo)", thing: "andar a cavalo" }),
    sense("eng", { sex: "apertada" }),
    sense("feucht|nass", { sex: "molhada (excitada)" }),
    sense("spiel(?:en|st|)? (?:mit mir|du mit mir)|mit mir spielen", { sex: "brincar comigo, me provocar", game: "jogar comigo" }),
    sense("(?:seid|sind) (?:ihr|wir) (?:noch |jetzt )?zusammen|zusammen sein", { sex: "ser um casal, namorar", love: "ser um casal, namorar", game: "estar no mesmo grupo" }),
  ],
  ru: [
    sense("(?:я |ты |уже |сейчас |щас )*конч(?:аю|ил|ила|у|ишь|аешь)", { sex: "gozar", game: "terminar, acabar" }),
    sense("встречат\\p{L}+|встречаемся|встречаешься", { sex: "namorar", love: "namorar", game: "se encontrar", thing: "se encontrar" }),
    sense("(?:у (?:меня|тебя) )?стоит", { sex: "de pau duro", thing: "custa" }),
    sense("тв[её]рд\\p{L}+", { sex: "duro (o pau)" }),
    sense("мокр\\p{L}+", { sex: "molhada (excitada)" }),
    sense("поигра\\p{L}+ (?:со мной|с тобой)|играть со мной", { sex: "brincar comigo, me provocar", game: "jogar comigo" }),
    sense("быть вместе|мы вместе|вы вместе", { sex: "ser um casal", love: "ser um casal, namorar", game: "estar no mesmo grupo" }),
    sense("сесть сверху|сядь сверху|на мне", { sex: "sentar em cima (sexo)" }),
  ],
  pt: [
    sense("t[áa] duro", { sex: "=are you hard|u hard", game: "=is it hard|is it tough" }),
    sense("(?:ela|ele) [ée] (?:minha|meu)", { thing: "=it's mine|that's mine" }),
    sense("dur(?:o|inho)", { sex: "duro = aroused, erect", game: "duro = difficult, tough", thing: "duro = stiff, solid" }),
    sense("fic(?:ar|a|o) (?:comigo|com voc[êe]|com vc|juntos?)", { sex: "ficar = hook up, make out", love: "ficar = be together romantically, hook up", game: "ficar = stay in the same group" }),
    sense("(?:quer|quero|bora|vamos|vem) (?:me |te )?pegar", { sex: "pegar = hook up with, make out with", love: "pegar = hook up with, make out with" }),
    sense("(?:ela|ele) [ée] (?:minha|meu)", { thing: "ela/ele = the object being talked about: say \"it's mine\", not she or he" }),
    sense("gostou del[ae]", { thing: "dela/dele = the object being talked about: \"it\", not her or him" }),
    sense("(?:quer|quero|vou|vem) (?:me |te )?montar", { sex: "montar = ride (sexual)", thing: "montar = ride or assemble" }),
    sense("(?:te|me) comer|comer voc[êe]", { sex: "comer = fuck", love: "comer = fuck" }),
    sense("acab(?:ou|ei|ar)", { game: "acabar = the match is over, to finish it" }),
  ],
};

/** Palavras do texto cujo sentido o assunto da conversa decide. */
export function sensesIn(text: string, lang: Lang | "", topic: Topic | ""): Note[] {
  if (!lang || !topic) return [];
  return (SENSES[lang] ?? []).flatMap(([pattern, meanings]) => {
    const meaning = meanings[topic];
    const m = meaning && pattern.exec(text);
    return m ? [{ term: m[0].trim(), meaning: meaning.replace(/^=/, "").replaceAll("|", " / ") }] : [];
  });
}

/** Tradução pronta quando a mensagem inteira é uma expressão que a conversa já explicou. */
export function readySense(text: string, lang: Lang | "", target: Lang, topic: Topic | ""): { translation: string; alternative: string } | null {
  if (!lang || !topic || target !== (lang === "pt" ? "en" : "pt")) return null;
  const [, body, end] = /^\s*(.*?)([\s.!?]*)$/su.exec(text)!;
  for (const [pattern, meanings] of SENSES[lang] ?? []) {
    const meaning = meanings[topic];
    if (!meaning?.startsWith("=") || pattern.exec(body)?.[0] !== body) continue;
    const [translation, alternative] = meaning.slice(1).split("|");
    return { translation: translation + end, alternative: alternative + end };
  }
  return null;
}
