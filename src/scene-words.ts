// Vocabulário do modo /me: que tipo de ação é, o que o modelo repete demais e os exemplos.
import type { Lang } from "./translator.ts";

export type Heat = "auto" | "sensual" | "hot" | "explicit";
export type Kind = "normal" | Exclude<Heat, "auto">;

const word = (list: string) => new RegExp(`(?<!\\p{L})(?:${list})(?!\\p{L})`, "iu");
const EXPLICIT = word(
  "(?:meu|seu|o|no|teu) pau(?! (?:quebr|com)\\p{L}*)|pau (?:dur[oa]|dele)|pint[oã]o? duro|bucet\\p{L}*|xox?ota|boquete|punheta|siririca|tesão|gemend?o?|gemer?|gemid\\p{L}*|" +
  "fod(?:e|er|endo|a)|transa(?:r|ndo|m)?|goza(?:r|ndo)?(?! (?:com a|d[aeo]))|chupa(?:r|ndo)? (?:el[ae]|[oa]s? (?:pau|peito|seio|clit)\\p{L}*)|(?:come|comendo) (?:ela|ele) (?:com|de|gostoso|todinh\\p{L})\\p{L}*|(?:come|fode) (?:ela|ele)|" +
  "met(?:e|er|endo) (?:nel[ae]|fundo|com|tudo|gostoso|mais|em mim|o pau)|peitos|seios|mamilos?|calcinha|sutiã|pelad[ao]|nua|nudes?|cocks?|puss(?:y|ies)|tits|boobs|nipples?|blowjob|cum(?:s|ming)?|horny|naked|moan(?:s|ing)?|fuck(?:s|ing) (?:her|him|me|you)|" +
  "polla|coño|follar?|tetas|gim(?:e|iendo)|desnud[ao]|bite dure|chatte|baiser|cazzo|figa|scopare|schwanz|muschi|ficken|член|киск\\p{L}*|трахат?\\p{L}*|kutas\\p{L}*|cipk\\p{L}*",
);
const TENDER = word(
  "beij\\p{L}*|pescoço|coxas?|(?:no|n[oa]) colo|cintura|quadril|bunda|lamb(?:e|er|endo)|mord\\p{L}* (?:o|os|seu|seus) l[áa]bios?|sussur+a\\p{L}* no ouvido|coladinh\\p{L}*|seduz\\p{L}*|sensual\\p{L}*|(?:tira|abre|levanta|desabotoa) (?:a|o) (?:blusa|roupa|saia|vestido|camisa|calça)|" +
  "kiss\\p{L}*|neck|thighs?|lap|waist|hips|lick\\p{L}*|bites? (?:his|her|my) lips?|seduc\\p{L}*|undress\\p{L}*|bes(?:a|ar|os?|ando)|cuello|muslos?|cintura|embrass\\p{L}*|bacia\\p{L}*|küss\\p{L}*|целу\\p{L}*|całuj\\p{L}*",
);
/** Luta, brincadeira e carinho de família não viram cena romântica por causa de um "pescoço". */
const PLAIN = word(
  "soc\\p{L}+|murr\\p{L}+|chut\\p{L}+|golp\\p{L}+|espada|faca|adaga|machado|arma|tiros?|atir\\p{L}+|lut\\p{L}+|mat(?:a|ar|ou)|ataca\\p{L}*|sangue|enforca\\p{L}*|inimig\\p{L}+|orcs?|monstr\\p{L}+|dragão|(?:testa|bochecha|mão|rosto) d\\p{L}+|cachorro|gato|" +
  "punch\\p{L}*|kick\\p{L}*|sword|knife|guns?|shoot\\p{L}*|stab\\p{L}*|fight\\p{L}*|enemy|blood|forehead|cheek|dog|cat|espada|cuchillo|pelea\\p{L}*",
);

/** No automático, quem decide o clima é a ação escrita, e não o modelo. */
export function kindOf(text: string, heat: Heat): Kind {
  if (heat !== "auto") return heat;
  if (EXPLICIT.test(text) || /肉棒|小穴|操[你她他]|呻吟|裸/u.test(text)) return "explicit";
  if ((TENDER.test(text) || /[吻亲]/u.test(text)) && !PLAIN.test(text)) return "sensual";
  return "normal";
}

/** Muletas: medidas nas respostas, apareciam em quase todas. */
const CRUTCH: Partial<Record<Lang, string>> = {
  pt: "sentindo, calor, suave, suavemente, lentamente, macia, ritmo, respiração, intensidade, explorando, deliberada, promessa, tensão, convite silencioso, palpável, expectativa, intimidade, conexão",
  en: "rhythm, savoring, deliberate, lingering, warmth, gentle, softness, tracing, exploration, intoxicating, shiver, anticipation, intensity, palpable, silent invitation, intimacy, connection",
  es: "ritmo, sintiendo, calor, suave, suavemente, lentamente, intensidad, explorando, deliberada, promesa, tensión, invitación silenciosa, palpable, intimidad, conexión",
  fr: "rythme, sentant, chaleur, doucement, lentement, douceur, intensité, promesse, frisson",
  it: "ritmo, sentendo, calore, dolcemente, lentamente, morbida, intensità, promessa, brivido",
  de: "rhythmus, spürt, wärme, sanft, langsam, weich, intensität, versprechen",
  ru: "ритм, чувствуя, тепло, нежно, медленно, мягкий, напряжение",
  pl: "rytm, czując, ciepło, delikatnie, powoli, miękki, napięcie",
};

let recent: string[][] = [];
const contentWords = (text: string) => [...new Set(text.toLowerCase().match(/\p{L}{6,}/gu) ?? [])];
/** Guarda o que saiu, para a próxima cena não vir com as mesmas palavras. */
export const rememberWords = (texts: string[]): void => void (recent = [...recent, contentWords(texts.join(" "))].slice(-4));

/** O que evitar agora: as muletas do idioma e o que saiu em duas das últimas cenas, menos o que a pessoa escreveu. */
export function avoidWords(source: string, target: Lang): string[] {
  const count = new Map<string, number>();
  for (const w of recent.flat()) count.set(w, (count.get(w) ?? 0) + 1);
  const again = [...count].filter(([, n]) => n > 1).map(([w]) => w);
  const typed = source.toLowerCase();
  return [...new Set([...(CRUTCH[target]?.split(", ") ?? []), ...again])].filter((w) => !typed.includes(w.slice(0, 5))).slice(0, 28);
}

const FOCUS: Record<"normal" | "close", string[]> = {
  normal: ["the sound of it", "the face", "the hands", "the object or place already mentioned"],
  close: ["the hands and their grip", "the eyes", "the voice", "the mouth"],
};
/** Um ângulo diferente a cada vez é o que mais muda o texto. */
export function pickFocus(kind: Kind, random = Math.random): string {
  const list = [...FOCUS[kind === "normal" ? "normal" : "close"]];
  const take = () => list.splice(Math.floor(random() * list.length), 1)[0];
  return `${take()}; in the alternative: ${take()}`;
}

export interface Example {
  translation: string;
  meaning: string;
  alternative: string;
  alternative_meaning: string;
}
export const ACTION_TEXT = "pula o muro e corre até o portão";
export const ACTION_SHORT = "pula o muro";
const MEANING = "apoia as mãos no muro e passa por cima num salto só, raspando o joelho no tijolo. Cai do outro lado e dispara até o portão, a mochila batendo nas costas.";
const OTHER = "toma impulso, agarra a beirada do muro e joga o corpo para o outro lado. Mal toca o chão e já corre para o portão, olhando por cima do ombro.";
const action = (translation: string, alternative: string): Example => ({ translation, meaning: MEANING, alternative, alternative_meaning: OTHER });
export const ACTION: Record<Lang, Example> = {
  pt: { translation: MEANING, meaning: "", alternative: OTHER, alternative_meaning: "" },
  en: action("plants both hands on the wall and clears it in one jump, scraping a knee on the brick. Drops to the other side and bolts for the gate, backpack thumping against his back.", "takes a run-up, grabs the top of the wall and throws himself over. Barely touches the ground before he's racing to the gate, glancing over his shoulder."),
  es: action("apoya las manos en el muro y lo pasa de un salto, raspándose la rodilla con el ladrillo. Cae al otro lado y sale disparado hacia el portón, con la mochila golpeándole la espalda.", "toma impulso, se agarra al borde del muro y echa el cuerpo al otro lado. Apenas toca el suelo y ya corre hacia el portón, mirando por encima del hombro."),
  fr: action("pose les mains sur le mur et le franchit d'un bond, s'éraflant le genou contre la brique. Retombe de l'autre côté et fonce vers le portail, le sac à dos cognant contre son dos.", "prend son élan, attrape le haut du mur et bascule de l'autre côté. Touche à peine le sol qu'il court déjà vers le portail, jetant un œil par-dessus son épaule."),
  it: action("appoggia le mani sul muro e lo supera con un salto, graffiandosi il ginocchio sul mattone. Atterra dall'altra parte e scatta verso il cancello, lo zaino che gli sbatte sulla schiena.", "prende la rincorsa, afferra il bordo del muro e si butta dall'altra parte. Tocca appena terra e già corre verso il cancello, guardandosi alle spalle."),
  de: action("stützt beide Hände auf die Mauer und setzt mit einem Sprung darüber, wobei das Knie am Ziegel entlangschrammt. Landet auf der anderen Seite und rennt zum Tor, der Rucksack schlägt gegen den Rücken.", "nimmt Anlauf, packt die Mauerkante und schwingt sich hinüber. Berührt kaum den Boden und läuft schon zum Tor, mit einem Blick über die Schulter."),
  ru: action("упирается руками в стену и перемахивает её одним прыжком, ободрав колено о кирпич. Приземляется на другой стороне и мчится к воротам, рюкзак бьёт по спине.", "разбегается, хватается за край стены и перебрасывает тело на другую сторону. Едва касается земли и уже бежит к воротам, оглядываясь через плечо."),
  pl: action("opiera dłonie o mur i przeskakuje go jednym susem, ocierając kolano o cegłę. Ląduje po drugiej stronie i pędzi do bramy, a plecak obija mu się o plecy.", "bierze rozbieg, chwyta krawędź muru i przerzuca ciało na drugą stronę. Ledwo dotyka ziemi, a już biegnie do bramy, zerkając przez ramię."),
  zh: action("双手撑住围墙，一跃而过，膝盖在砖上擦了一下。落到另一边后拔腿冲向大门，背包不停拍打着后背。", "助跑几步，抓住墙沿翻身而过。脚刚着地就朝大门跑去，还回头看了一眼。"),
};

/** O que situa a cena. Em português, porque a explicação também é: serve para conferir qualquer idioma. */
const CONTEXT: [typed: string, kept: string][] = [
  ["(?:por|em) cima|montad[ao]", "cima|sobre|mont|cavalg"], ["por baixo|embaixo|debaixo", "baixo|(?<!\\p{L})sob(?!\\p{L})"], ["por tr[aá]s|de costas|atr[aá]s", "tr[aá]s|costas"],
  ["de quatro", "quatro"], ["de lado", "lado"], ["n[oa] colo", "colo"], ["de joelhos?|ajoelh\\p{L}*", "joelh"], ["em p[eé]|de p[eé]", "(?<!\\p{L})p[eé]s?(?!\\p{L})|ergu|levant"],
  ["deitad[ao]", "deit|estend|estir"], ["sentad[ao]", "sent|acomod"], ["abraçad[ao]", "abra[çc]|braços"], ["amarrad[ao]", "amarr|pres"], ["de olhos fechados", "olhos|pálpebras"],
  ...["cama", "sof[aá]", "parede", "banheiro", "chuveiro", "banheira", "cozinha", "carro", "mesa", "cadeira", "varanda", "praia", "piscina", "quarto", "chuva", "escada", "janela", "floresta", "elevador", "balada", "pista", "rua"].map((w): [string, string] => [`(?:n[oa]s?|d[oa]|pel[oa]|contra [oa]|embaixo d[oa]|atr[aá]s d[oa]) ${w}`, w]),
];
const RULES = CONTEXT.map(([typed, kept]) => ({ typed: new RegExp(`(?<!\\p{L})(?:${typed})(?!\\p{L})(?: d?(?:el[ae]|mim))?`, "iu"), kept: new RegExp(kept, "iu") }));

/** Posição e lugar que a pessoa escreveu ("por cima dela", "na cama"). */
export const contextOf = (text: string): string[] => RULES.flatMap(({ typed }) => typed.exec(text)?.[0] ?? []);
/** Os que sumiram da narração, lida em português. */
export const lostContext = (text: string, portuguese: string): string[] =>
  portuguese ? RULES.flatMap(({ typed, kept }) => { const m = typed.exec(text)?.[0]; return m && !kept.test(portuguese) ? [m] : []; }) : [];
