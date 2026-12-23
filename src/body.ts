// Palavras de corpo e de sexo. O modelo pequeno não as conhece fora do inglês ("meu pau" virava "mon fric"),
// então a palavra certa já vai dentro do texto, nos dois sentidos.
import type { Lang, Note } from "./translator.ts";

const ORDER = ["en", "es", "fr", "it", "de", "ru", "pl", "zh"] as const;
type Other = (typeof ORDER)[number];
const word = (body: string, flags = "giu") => new RegExp(`(?<![\\p{L}\\p{N}])(?:${body})(?![\\p{L}\\p{N}])`, flags);

/** "Pau", "rola" e "pica" também são madeira, verbo e outras coisas: só valem com dono ou artigo. */
const MINE = "(?<=(?<!\\p{L})(?:meu|minha|seu|sua|teu|tua|esse|essa|desse|dessa|nesse|nessa|o|a|no|na|do|da|um|uma|num|numa|ao|pro|pra|dele|dela) (?:(?:grande|enorme|dur[oa]|gross[oa]|gostos[oa]|lind[oa]|delicios[oa]) )?)";
const NOUNS: [pattern: RegExp, name: string, ...words: string[]][] = [
  [word("bucet(?:a|inha|ão|ona)|xot(?:a|inha)|xox?ot(?:a|inha)|xan(?:a|inha)|xerec(?:a|inha)|pepec(?:a|inha)|pepeka|ppk|perereca"), "buceta", "pussy", "coño", "chatte", "figa", "muschi", "киска", "cipka", "小穴"],
  [word(`(?<!quebr\\p{L}* (?:o|um) )(?<!cara de )(?<!deu )${MINE}(?:pau(?:z[ãa]o|zinho)?|rol(?:a|ona)|pic(?:a|ona)|pinto|piroc(?:a|ona)|caralho)(?! (?:a pau|mandado|de (?:madeira|selfie|sebo)|brasil)| (?:quebr|com)(?:ou|eu|a|e)(?!\\p{L}))`), "pau", "cock", "polla", "bite", "cazzo", "schwanz", "член", "kutas", "鸡巴"],
  [word("piroc(?:a|ona|udo)|paus? duros?|rola dura|pica dura"), "pau", "hard cock", "polla dura", "bite dure", "cazzo duro", "harter schwanz", "твёрдый член", "twardy kutas", "硬鸡巴"],
  [word("bund(?:a|inha|ão|ona)|bumbum|rab(?:a|etão)|popoz[ãa]o|(?<=(?:meu|seu|teu|esse) )rab(?:o|inho)"), "bunda", "ass", "culo", "cul", "culo", "arsch", "попка", "tyłek", "屁股"],
  [word("(?<!tomar no )(?<=(?:meu|seu|teu|esse|no|o) )cu(?:zinho)?(?! d[eo] mundo)"), "cu", "asshole", "culo", "trou du cul", "buco del culo", "arschloch", "очко", "dziurka w dupie", "屁眼"],
  [word("peit(?:os|inhos|ões|udos)|tet(?:as|inhas|ões)"), "peitos", "tits", "tetas", "seins", "tette", "titten", "сиськи", "cycki", "奶子"],
  [word("mamilos?|biquinhos? do peito"), "mamilos", "nipples", "pezones", "tétons", "capezzoli", "nippel", "соски", "sutki", "乳头"],
  [word("grel(?:o|inho)|clit[óo]ris"), "clitóris", "clit", "clítoris", "clito", "clitoride", "kitzler", "клитор", "łechtaczka", "阴蒂"],
  [word("boquete|(?<=(?:uma|sua|tua) )mamada"), "boquete", "blowjob", "mamada", "pipe", "pompino", "blowjob", "минет", "lodzik", "口交"],
  [word("(?<!tomar )porra(?= (?:toda |todinha )?(?:n[ao]s?|dele|sua|quente))"), "porra", "cum", "leche", "sperme", "sborra", "sperma", "сперма", "sperma", "精液"],
];

/** Pedidos inteiros: verbo, pronome e tudo mudam de um idioma para o outro. */
const PHRASES: [pattern: RegExp, ...phrases: string[]][] = (
  [
    ["(?:eu )?(?:vou|t[ôo] quase|quase) goza(?:r|ndo)", "i'm gonna cum", "me voy a correr", "je vais jouir", "sto per venire", "ich komm gleich", "я сейчас кончу", "zaraz dojdę", "我要射了"],
    ["(?:eu )?(?:t[ôo]|estou|tava) gozando|gozei", "i'm cumming", "me estoy corriendo", "je jouis", "sto venendo", "ich komme", "я кончаю", "dochodzę", "我高潮了"],
    ["goza (?:bem )?(?:dentro|em mim|gostoso em mim)(?: de mim)?", "cum inside me", "córrete dentro de mí", "jouis en moi", "vienimi dentro", "komm in mir", "кончи в меня", "dojdź we mnie", "射在我里面"],
    ["goza (?:pra|para|comigo) ?(?:mim)?", "cum for me", "córrete para mí", "jouis pour moi", "vieni per me", "komm für mich", "кончи для меня", "dojdź dla mnie", "为我高潮"],
    ["(?:me )?faz (?:eu )?gozar(?: gostoso)?|me faz gozar", "make me cum", "haz que me corra", "fais-moi jouir", "fammi venire", "bring mich zum kommen", "заставь меня кончить", "spraw, żebym doszła", "让我高潮"],
    ["quero gozar (?:dentro|em (?:voc[êe]|vc))(?: de (?:voc[êe]|vc))?", "i wanna cum inside you", "quiero correrme dentro de ti", "je veux jouir en toi", "voglio venirti dentro", "ich will in dir kommen", "хочу кончить в тебя", "chcę dojść w tobie", "我想射在你里面"],
    ["quero gozar", "i wanna cum", "quiero correrme", "je veux jouir", "voglio venire", "ich will kommen", "хочу кончить", "chcę dojść", "我想高潮"],
    ["quero gozar na (?:sua|tua) (?:bunda|raba)", "i wanna cum on your ass", "quiero correrme en tu culo", "je veux jouir sur ton cul", "voglio venirti sul culo", "ich will auf deinen arsch kommen", "хочу кончить тебе на попку", "chcę dojść na twój tyłek", "我想射在你屁股上"],
    ["quero gozar na (?:sua|tua) (?:boca|cara)", "i wanna cum in your mouth", "quiero correrme en tu boca", "je veux jouir dans ta bouche", "voglio venirti in bocca", "ich will in deinen mund kommen", "хочу кончить тебе в рот", "chcę dojść w twoich ustach", "我想射在你嘴里"],
    ["me (?:fode|come|foda)(?: (?:com for[çc]a|forte|bem forte|gostoso))?", "fuck me hard", "fóllame duro", "baise-moi fort", "scopami forte", "fick mich hart", "трахни меня жёстко", "pieprz mnie mocno", "用力操我"],
    ["(?:eu )?quero (?:te (?:foder|comer)|(?:foder|comer) (?:voc[êe]|vc))", "i wanna fuck you", "quiero follarte", "j'ai envie de te baiser", "voglio scoparti", "ich will dich ficken", "хочу тебя трахнуть", "chcę cię przelecieć", "我想操你"],
    ["(?:eu )?quero (?:te (?:foder|comer)|(?:foder|comer) (?:voc[êe]|vc)) de quatro", "i wanna fuck you doggy style", "quiero follarte a cuatro patas", "j'ai envie de te prendre en levrette", "voglio scoparti a pecorina", "ich will dich doggy ficken", "хочу трахнуть тебя раком", "chcę cię wziąć na pieska", "我想从后面操你"],
    ["(?:eu )?quero (?:foder|comer) (?:a )?(?:sua|tua) boca", "i wanna fuck your mouth", "quiero follarte la boca", "je veux te baiser la bouche", "voglio scoparti la bocca", "ich will deinen mund ficken", "хочу трахнуть тебя в рот", "chcę zerżnąć twoje usta", "我想操你的嘴"],
    ["(?:eu )?quero (?:foder|comer) (?:o )?(?:seu|teu) cu(?:zinho)?", "i wanna fuck your ass", "quiero follarte el culo", "je veux te baiser le cul", "voglio scoparti il culo", "ich will deinen arsch ficken", "хочу трахнуть тебя в попку", "chcę cię zerżnąć w dupę", "我想操你的屁眼"],
    ["(?:eu )?quero (?:foder|comer) (?:a )?(?:sua|tua) (?:buceta|bucetinha|xota|xoxota)", "i wanna fuck your pussy", "quiero follarte el coño", "je veux te baiser la chatte", "voglio scoparti la figa", "ich will deine muschi ficken", "хочу трахнуть твою киску", "chcę przelecieć twoją cipkę", "我想操你的小穴"],
    ["(?:eu )?quero (?:chupar|lamber) (?:a )?(?:sua|tua) (?:buceta|bucetinha|xota|xoxota)", "i wanna eat your pussy", "quiero comerte el coño", "j'ai envie de te lécher la chatte", "voglio leccarti la figa", "ich will deine muschi lecken", "хочу полизать твою киску", "chcę wylizać twoją cipkę", "我想舔你的小穴"],
    ["(?:chupa|lambe) (?:a )?minha (?:buceta|bucetinha|xota|xoxota)", "eat my pussy", "cómeme el coño", "lèche-moi la chatte", "leccami la figa", "leck meine muschi", "полижи мою киску", "wyliż moją cipkę", "舔我的小穴"],
    ["(?:chupa|mama|engole) (?:o )?meu (?:pau|pinto|cacete)|chupa minha (?:rola|pica|piroca)", "suck my cock", "chúpame la polla", "suce ma bite", "succhiami il cazzo", "lutsch meinen schwanz", "отсоси мне", "obciągnij mi", "吸我的鸡巴"],
    ["(?:eu )?quero (?:chupar|mamar) (?:o )?(?:seu|teu) pau", "i wanna suck your cock", "quiero chuparte la polla", "j'ai envie de te sucer la bite", "voglio succhiarti il cazzo", "ich will deinen schwanz lutschen", "хочу отсосать тебе", "chcę ci obciągnąć", "我想吸你的鸡巴"],
    ["(?:eu )?quero sentar no (?:seu|teu) (?:pau|colo e no seu pau)|quero sentar na (?:sua|tua) (?:rola|pica|piroca)", "i wanna ride your cock", "quiero cabalgar tu polla", "j'ai envie de chevaucher ta bite", "voglio cavalcare il tuo cazzo", "ich will deinen schwanz reiten", "хочу скакать на твоём члене", "chcę ujeżdżać twojego kutasa", "我想骑你的鸡巴"],
    ["(?:enfia|mete|bota|coloca|soca) (?:(?:a|o) )?(?:seu |sua )?(?:rola|pica|piroca|pau) (?:toda |todo )?em mim|(?:mete|enfia|soca) (?:tudo |todo |toda |gostoso )?em mim", "put your cock in me", "méteme la polla", "mets-moi ta bite", "mettimi dentro il cazzo", "steck deinen schwanz in mich", "вставь в меня член", "wsadź mi kutasa", "把鸡巴插进来"],
    ["(?:enfia|mete|bota|coloca|soca) (?:tudo |gostoso )?no meu cu(?:zinho)?", "put it in my ass", "métemela en el culo", "mets-la-moi dans le cul", "mettimelo nel culo", "steck ihn mir in den arsch", "вставь мне в попку", "wsadź mi go w dupę", "插我的屁眼"],
    ["(?:bate|toca) uma (?:pra|para) mim|bate (?:uma )?punheta (?:pra|para) mim", "jerk me off", "hazme una paja", "branle-moi", "fammi una sega", "hol mir einen runter", "подрочи мне", "zwal mi konia", "帮我打飞机"],
    ["(?:paga|faz) um boquete(?: (?:pra|para|em) mim)?|me chupa(?: gostoso)?", "suck me off", "hazme una mamada", "suce-moi", "fammi un pompino", "blas mir einen", "отсоси мне", "zrób mi loda", "给我口"],
    ["(?:eu )?(?:t[ôo]|estou|tava|fiquei|fico) (?:toda |muito |tão |bem |ficando )?molhad(?:a|inha)", "i'm so wet", "estoy muy mojada", "je suis trempée", "sono tutta bagnata", "ich bin so feucht", "я вся мокрая", "jestem cała mokra", "我好湿"],
    ["(?:eu )?(?:t[ôo]|estou|tava|fiquei) (?:muito |tão |de )?(?:pau )?duro|meu pau (?:t[áa]|est[áa]|ficou) (?:muito |tão |bem )?dur(?:o|ão|inho)", "my cock is so hard", "tengo la polla muy dura", "ma bite est toute dure", "ho il cazzo durissimo", "mein schwanz ist so hart", "у меня стоит", "stoi mi", "我的鸡巴好硬"],
    ["(?:a )?(?:sua|tua) (?:buceta|bucetinha|xota|xoxota) (?:t[áa]|est[áa]) (?:toda |muito |tão |bem )?molhad(?:a|inha)", "your pussy is so wet", "tienes el coño muy mojado", "ta chatte est toute mouillée", "hai la figa tutta bagnata", "deine muschi ist so feucht", "твоя киска такая мокрая", "twoja cipka jest taka mokra", "你的小穴好湿"],
    ["(?:a )?minha (?:buceta|bucetinha|xota|xoxota) (?:t[áa]|est[áa]) (?:toda |muito |tão |bem )?molhad(?:a|inha)", "my pussy is so wet", "tengo el coño muy mojado", "ma chatte est toute mouillée", "ho la figa tutta bagnata", "meine muschi ist so feucht", "моя киска такая мокрая", "moja cipka jest taka mokra", "我的小穴好湿"],
    ["(?:os )?meus mamilos (?:t[ãa]o |est[ãa]o |ficaram )?(?:muito |bem |bastante )?dur(?:os|inhos)", "my nipples are so hard", "tengo los pezones muy duros", "j'ai les tétons tout durs", "ho i capezzoli durissimi", "meine nippel sind so hart", "у меня соски затвердели", "sutki mi stwardniały", "我的乳头好硬"],
    ["(?:chupa|lambe|mama) (?:os )?meus (?:peitos|peitinhos)", "suck my tits", "chúpame las tetas", "suce-moi les seins", "succhiami le tette", "lutsch meine titten", "пососи мои сиськи", "possij moje cycki", "吸我的奶子"],
    ["(?:esfrega|chupa|lambe|toca) (?:o )?meu (?:grelo|grelinho|clit[óo]ris)", "rub my clit", "tócame el clítoris", "caresse-moi le clito", "toccami il clitoride", "reib meinen kitzler", "потри мой клитор", "pieść moją łechtaczkę", "揉我的阴蒂"],
    ["(?:d[áa] um |me d[áa] um )?tapa na minha (?:bunda|raba)|bate na minha (?:bunda|raba)", "slap my ass", "dame un azote en el culo", "mets-moi une fessée", "dammi uno schiaffo sul culo", "schlag mir auf den arsch", "шлёпни меня по попке", "daj mi klapsa w tyłek", "打我的屁股"],
    ["(?:aperta|pega na) (?:a )?minha (?:bunda|raba)", "squeeze my ass", "apriétame el culo", "serre-moi le cul", "stringimi il culo", "pack mir an den arsch", "сожми мою попку", "ściśnij mój tyłek", "捏我的屁股"],
    ["(?:rebola|mexe|balan[çc]a) (?:essa|a|sua) (?:bunda|raba)(?: (?:pra|para) mim)?", "shake that ass", "menea ese culo", "remue ce cul", "muovi quel culo", "wackel mit dem arsch", "покрути попкой", "kręć tym tyłkiem", "扭你的屁股"],
    ["que (?:bunda|raba) (?:gostosa|linda|maravilhosa|deliciosa)", "damn, nice ass", "qué culazo", "quel beau cul", "che bel culo", "was für ein geiler arsch", "какая классная попка", "ale niezły tyłek", "屁股真性感"],
    ["que (?:buceta|bucetinha|xota|xoxota) (?:gostosa|linda|maravilhosa|deliciosa)", "what a pretty pussy", "qué coño más rico", "quelle belle chatte", "che bella figa", "was für eine geile muschi", "какая классная киска", "jaka śliczna cipka", "小穴真美"],
    ["que (?:peitos|peitinhos) (?:gostosos|lindos|maravilhosos|deliciosos)", "damn, nice tits", "qué buenas tetas", "quels beaux seins", "che belle tette", "was für geile titten", "какие классные сиськи", "jakie piękne cycki", "奶子真美"],
    ["(?:eu )?(?:adoro|amo) (?:a )?(?:sua|tua) (?:bunda|raba)", "i love your ass", "me encanta tu culo", "j'adore ton cul", "adoro il tuo culo", "ich liebe deinen arsch", "обожаю твою попку", "uwielbiam twój tyłek", "我爱你的屁股"],
    ["(?:abre|abra) as pernas(?: (?:pra|para) mim)?", "spread your legs for me", "ábrete de piernas para mí", "écarte les jambes pour moi", "apri le gambe per me", "mach die beine breit für mich", "раздвинь ножки", "rozłóż nogi dla mnie", "把腿张开"],
    ["engole tud(?:o|inho)", "swallow it all", "trágatelo todo", "avale tout", "ingoia tutto", "schluck alles runter", "глотай всё", "połknij wszystko", "全吞下去"],
    ["fica de quatro(?: (?:pra|para) mim)?", "get on all fours", "ponte a cuatro patas", "mets-toi à quatre pattes", "mettiti a pecorina", "geh auf alle viere", "встань раком", "wypnij się", "趴下"],
    ["tira a roupa|fica pelad[ao]", "take your clothes off", "quítate la ropa", "déshabille-toi", "spogliati", "zieh dich aus", "раздевайся", "rozbierz się", "把衣服脱了"],
  ] as [string, ...string[]][]
).map(([pattern, ...phrases]) => [word(pattern, "iu"), ...phrases]);

/** As mesmas frases em português, na mesma ordem, para quando elas chegam. */
const PHRASES_PT = [
  "vou gozar",
  "tô gozando",
  "goza dentro de mim",
  "goza pra mim",
  "me faz gozar",
  "quero gozar dentro de você",
  "quero gozar",
  "quero gozar na sua bunda",
  "quero gozar na sua boca",
  "me fode com força",
  "quero te foder",
  "quero te foder de quatro",
  "quero foder sua boca",
  "quero foder seu cu",
  "quero foder sua buceta",
  "quero chupar sua buceta",
  "chupa minha buceta",
  "chupa meu pau",
  "quero chupar seu pau",
  "quero sentar no seu pau",
  "mete seu pau em mim",
  "mete no meu cu",
  "bate uma pra mim",
  "me chupa",
  "tô toda molhada",
  "meu pau tá muito duro",
  "sua buceta tá tão molhada",
  "minha buceta tá tão molhada",
  "meus mamilos tão durinhos",
  "chupa meus peitos",
  "esfrega meu clitóris",
  "dá um tapa na minha bunda",
  "aperta minha bunda",
  "rebola essa bunda",
  "que bunda gostosa",
  "que buceta linda",
  "que peitos gostosos",
  "adoro sua bunda",
  "abre as pernas pra mim",
  "engole tudo",
  "fica de quatro",
  "tira a roupa",
];

/** O que o verbo quer dizer, para quando a frase não é uma das prontas. */
const VERBS: [pattern: RegExp, name: string, ...words: string[]][] = [
  [word("goz(?:a|ar|ando|ei|ou|o|asse|aria)(?! (?:com a|da) (?:minha|sua|tua|cara))", "iu"), "gozar (orgasm)", "cum", "correrse", "jouir", "venire", "kommen", "кончить", "dojść", "高潮/射"],
  [word("fod(?:e|er|endo|eu|i|a)|trans(?:a|ar|ando|ei|ou)", "iu"), "foder", "fuck", "follar", "baiser", "scopare", "ficken", "трахать", "pieprzyć", "操"],
  [word("chup(?:a|ar|ando|ei|ou)|mam(?:a|ar|ando)", "iu"), "chupar", "suck (cock, tits) / eat, lick (pussy)", "chupar / comer (coño)", "sucer / lécher (chatte)", "succhiare / leccare (figa)", "lutschen / lecken (muschi)", "сосать / лизать (киску)", "ssać / lizać (cipkę)", "吸/舔"],
  [word("punheta|siririca", "iu"), "masturbar", "jerk off / finger", "hacer una paja", "branler", "fare una sega", "einen runterholen", "дрочить", "walić konia", "打飞机"],
  [word("de quatro", "iu"), "de quatro", "doggy style, on all fours", "a cuatro patas", "en levrette", "a pecorina", "doggy, auf allen vieren", "раком", "na pieska", "后入"],
];

const at = (target: Lang) => ORDER.indexOf(target as Other);
/** Texto em português com os nomes do corpo já no idioma de destino. */
export function insertBody(text: string, target: Lang): string {
  const i = at(target);
  if (i < 0) return text;
  // "Te comer" e "comer seu cu" nunca são comida.
  const plain = text
    .replace(/(?<!\p{L})(te|me) com(er|e|endo)(?= (?:de quatro|gostoso|todinh[ao]|com for[çc]a|na cama|a noite)|\s*(?:[.!?,]|$))/giu, "$1 fod$2")
    .replace(/(?<!\p{L})com(er|e|endo)(?= (?:(?:o|a) )?(?:seu|sua|teu|tua|meu|minha|esse|essa) (?:cu|cuzinho|buceta|bucetinha|xota|xoxota|bunda|raba|rabo)(?!\p{L}))/giu, "fod$1");
  return NOUNS.reduce((t, [pattern, , ...words]) => t.replace(pattern, words[i]), plain);
}

/** Vocabulário do texto, para a dica que vai junto. */
export function bodyWords(text: string, target: Lang): Note[] {
  const i = at(target);
  if (i < 0) return [];
  return [...NOUNS, ...VERBS].flatMap(([pattern, name, ...words]) => {
    pattern.lastIndex = 0;
    return pattern.test(text) ? [{ term: name, meaning: words[i] }] : [];
  });
}

/** Pedido inteiro com tradução certa; "text" é um pedaço sem pontuação. */
export function bodyPhrase(text: string, target: Lang): string {
  const i = at(target);
  const clean = text.trim();
  return i < 0 ? "" : (PHRASES.find(([pattern]) => pattern.exec(clean)?.[0] === clean)?.[i + 1] as string | undefined) ?? "";
}

/** Palavras certas que o corretor não conhece e "consertaria" ("jouir" virava "jouer"). */
export const bodySpelling = (lang: Lang): string[] => {
  const i = at(lang);
  const phrases = lang === "pt" ? PHRASES_PT : i < 0 ? [] : [...PHRASES.map((row) => row[i + 1] as string), ...NOUNS.map((row) => row[i + 2] as string)];
  return phrases.flatMap((p) => p.toLowerCase().match(/\p{L}+/gu) ?? []);
};

/** Há no texto um pedaço que é frase pronta de sexo ("tira a roupa"), mesmo sem palavra de corpo. */
export const shortBody = (text: string, target: Lang): boolean => text.split(/[^\p{L}\p{N}\s-]+/u).some((part) => part.trim() && bodyPhrase(part, target));

// ---------- O que chega ----------

type Swap = [RegExp, string];
const swaps = (rows: [string, string][]): Swap[] => rows.map(([pattern, to]) => [word(pattern), to]);
/** Palavra do outro idioma trocada pela nossa, só onde o sentido é claro ("cunt" também é xingamento). */
const RECEIVED: Partial<Record<Lang, Swap[]>> = {
  en: swaps([
    ["(?:eat|lick) my (?:pussy|cunt|kitty)", "chupa minha buceta"], ["(?:eat|lick|taste) (?:your|ur|that|u) (?:pussy|cunt|kitty)", "chupar sua buceta"],
    ["(?:eat|lick) my ass", "chupa meu cu"], ["(?:eat|lick) (?:your|ur|that) ass", "chupar seu cu"],
    ["(?:slap|spank) my ass", "dá um tapa na minha bunda"], ["(?:slap|spank) (?:your|ur|that) ass", "dar um tapa na sua bunda"],
    ["(?:damn,? )?(?:nice|great|sexy|hot|perfect|amazing) (?:ass|butt|booty)", "que bunda gostosa"], ["(?:damn,? )?(?:nice|great|sexy|hot|perfect|amazing) (?:tits|boobs|titties)", "que peitos gostosos"],
    ["suck my (?:tits|boobs|titties|nipples)", "chupa meus peitos"], ["suck (?:my|this|on my) (?:cock|dick)", "chupa meu pau"], ["suck (?:your|ur|that|on your) (?:cock|dick)", "chupar seu pau"],
    ["ride (?:your|ur|that) (?:cock|dick)", "sentar no seu pau"], ["ride my (?:cock|dick)", "senta no meu pau"],
    ["rub my clit", "esfrega meu clitóris"], ["cum (?:in|inside|deep in|deep inside)(?: of)? me", "goza dentro de mim"], ["cum (?:in|inside) my (?:pussy|cunt)", "goza na minha buceta"], ["cum (?:in|inside)(?: of)? (?:you|u)", "gozar dentro de você"], ["cum (?:for|with) me", "goza pra mim"], ["make me cum", "me faz gozar"],
    ["make (?:you|u) cum", "te fazer gozar"], ["cum on (?:your|ur) (?:face|tits)", "gozar na sua cara"], ["(?:did (?:you|u) cum|(?:you|u) came)", "você gozou"], ["i came(?: so hard)?", "gozei"],
    ["my (?:pussy|cunt) is (?:so |really |all |already |soaking )*wet", "minha buceta tá toda molhada"], ["(?:your|ur) (?:pussy|cunt) is (?:so |really |all |already |soaking )*wet", "sua buceta tá toda molhada"], ["(?:i'm|im|i am) (?:so |really |all |already |soaking )*(?:wet|soaked) for (?:you|u)", "tô toda molhada por você"],
    ["my (?:cock|dick) is (?:so |really |already |rock )*hard", "meu pau tá muito duro"],
    ["(?:pussy|pussies|coochie|cooch|kitty cat)", "buceta"],
    ["(?<=(?:my|your|ur|her|wet|tight|that|this) )cunt", "buceta"],
    ["cocks?", "pau"],
    ["(?<=(?:my|your|ur|his|that|big|hard|the|fat|thick|huge) )dick", "pau"],
    ["(?<!(?:kick|kicks|kicked|kicking|get|whoop|beat|beating|move|bust|busted|save|saved|work|worked|kiss|pain in|cover|haul|drag) (?:(?:my|your|ur|his|her|that|the) )?)(?<=(?:my|your|ur|his|her|that|this|nice|fat|big|the|hot|sexy|cute|perfect|juicy|tight|thick|great|amazing) )(?:ass|booty|butt)(?! off| hole)", "bunda"],
    ["tits|titties|boobs|boobies", "peitos"],
    ["clit", "clitóris"],
    ["(?:i'm |im |i am )?(?:about to|gonna|going to) cum", "vou gozar"],
    ["(?:i'm|im|i am) cumming", "tô gozando"],
    ["cum(?=ming|\\b)", "gozar"], ["cumming", "gozando"], ["came (?=inside|in me|on me|so hard|twice)", "gozou "],
    ["(?:jerk|jack|wank)(?:ing)? (?:me |him |it )?off", "bater punheta"],
    ["blowjobs?|(?:a )?bj", "boquete"], ["doggy ?style|doggy", "de quatro"],
  ]),
  es: swaps([
    ["(?:comerte|comerme|comer|lamerte|chuparte) (?:el|tu|la|ese) (?:coño|concha|chocho|panocha)", "chupar tu buceta"],
    ["c[óo]meme (?:el|la) (?:coño|concha|chocho|panocha)", "chupa mi buceta"],
    ["(?<=(?:el|tu|mi|su|un|ese|la|esa|una) )(?:coño|coñito|chocho|panocha|concha)", "buceta"],
    ["ch[úu]pame (?:la|mi) (?:polla|verga|pija)", "chupa meu pau"], ["chuparte (?:la|tu) (?:polla|verga|pija)", "chupar seu pau"],
    ["(?<=(?:la|tu|mi|su|una|esa) )(?:polla|verga|pija)", "pau"],
    ["(?:dame|d[ée]jame darte|quiero que me des) por el culo", "come meu cu"],
    ["(?<!por )(?<=(?:tu|mi|su|qu[ée]|el|un|ese|buen) )(?:culo|culito|trasero|culazo)", "bunda"],
    ["tetas|tetitas", "peitos"],
    ["(?:c[óo]rrete|v[ée]nte) (?:para|conmigo|por) ?(?:m[íi])?", "goza pra mim"], ["qu[ée] (?:culo|culazo)(?: (?:tienes|m[áa]s rico|m[áa]s bueno))?", "que bunda gostosa"], ["qu[ée] (?:buenas )?tetas(?: tienes)?", "que peitos gostosos"], ["estoy (?:toda |muy |tan |bien )?mojada", "tô toda molhada"], ["tengo la (?:polla|verga|pija) (?:muy |tan |bien )?dura", "meu pau tá muito duro"], ["hazme una paja", "bate uma pra mim"],
    ["me voy a (?:correr|venir)|voy a (?:correrme|venirme|acabar ya)", "vou gozar"], ["me (?:corro|vengo|estoy corriendo)", "tô gozando"],
    ["(?:c[óo]rrete|v[ée]nte|acaba) (?:dentro(?: de m[íi])?|en m[íi])", "goza dentro de mim"], ["correrme|correrte", "gozar"],
    ["f[óo]llame|c[óo]geme", "me fode"], ["follarte|cogerte", "te foder"], ["follar", "foder"], ["paja", "punheta"], ["mamada", "boquete"],
  ]),
  fr: swaps([
    ["l[èe]che(?:-moi)? (?:ma|la) chatte", "chupa minha buceta"], ["(?:te )?l[ée]cher (?:la|ta) chatte", "chupar sua buceta"],
    ["suce(?:-moi)? (?:ma|la) (?:bite|queue)", "chupa meu pau"], ["(?:te )?sucer (?:la|ta) (?:bite|queue)", "chupar seu pau"],
    ["(?<=(?:ma|ta|sa|la|une|cette) (?:petite |belle )?)chatte", "buceta"], ["(?<=(?:ma|ta|sa|la|une|grosse|cette) )(?:bite|queue)", "pau"],
    ["(?<=(?:le|ton|mon|son|beau|un|ce|petit|gros) )cul", "bunda"], ["seins|nichons", "peitos"], ["clito", "clitóris"],
    ["(?:quel|t'as un) (?:beau |sacr[ée] )?cul", "que bunda gostosa"], ["je suis (?:toute |trop |tellement |si )?(?:mouill[ée]e|tremp[ée]e)", "tô toda molhada"], ["je vais jouir", "vou gozar"], ["je jouis", "tô gozando"], ["jouis (?:en|dans) moi", "goza dentro de mim"], ["jouir", "gozar"],
    ["baise[- ]moi", "me fode"], ["te baiser", "te foder"], ["branle[- ]moi", "bate uma punheta pra mim"], ["une pipe", "um boquete"], ["en levrette", "de quatro"],
  ]),
  it: swaps([
    ["leccarti (?:la|tua) (?:figa|fica)", "chupar sua buceta"], ["leccami (?:la|mia) (?:figa|fica)", "chupa minha buceta"],
    ["succhiami (?:il|mio)(?: mio)? cazzo", "chupa meu pau"], ["succhiarti (?:il|tuo) cazzo", "chupar seu pau"],
    ["(?<=(?:la|tua|mia|sua|una|quella) )(?:figa|fica)", "buceta"], ["(?<=(?:il|mio|tuo|suo|un|quel) )cazzo", "pau"],
    ["(?<=(?:il|tuo|mio|suo|un|bel|quel|gran) )(?:culo|culetto)", "bunda"], ["tette", "peitos"], ["clitoride", "clitóris"],
    ["che (?:bel |gran )?(?:culo|culetto)", "que bunda gostosa"], ["che belle tette", "que peitos gostosos"], ["sono (?:tutta |tanto |così )?bagnata", "tô toda molhada"], ["sto per venire", "vou gozar"], ["sto venendo", "tô gozando"], ["vienimi dentro|vieni dentro di me", "goza dentro de mim"], ["fammi venire", "me faz gozar"],
    ["scopami", "me fode"], ["scoparti", "te foder"], ["scopare", "foder"], ["una sega", "uma punheta"], ["pompino", "boquete"], ["a pecorina", "de quatro"],
  ]),
  de: swaps([
    ["leck (?:meine|mir die) (?:muschi|fotze|möse)", "chupa minha buceta"], ["(?:deine|dir die) (?:muschi|fotze|möse) lecken", "chupar sua buceta"],
    ["(?:lutsch|blas) (?:meinen|mir den) schwanz", "chupa meu pau"], ["(?:deinen|dir den) schwanz (?:lutschen|blasen)", "chupar seu pau"],
    ["muschi|möse|(?<=(?:meine|deine|ihre|nasse|enge) )fotze", "buceta"], ["(?<=(?:mein|meinen|dein|deinen|seinen|sein|harten|harter|dicken|dicker|den|der) )schwanz", "pau"],
    ["(?<!leck mich am )(?<=(?:mein|meinen|dein|deinen|ihr|ihren|geiler|geilen|süßer|knackiger|den) )(?:arsch|hintern|po)", "bunda"], ["titten|möpse", "peitos"], ["kitzler", "clitóris"],
    ["ich spritz(?:e)?(?: \\p{L}+)? ab|ich komm(?:e)? gleich, (?:fick|oh)", "vou gozar"], ["(?:komm|spritz) in (?:mir|mich)(?: ab)?", "goza dentro de mim"],
    ["(?:was für ein )?geiler arsch", "que bunda gostosa"], ["ich bin (?:so |ganz |total |schon )?(?:feucht|nass)", "tô toda molhada"], ["dich (?:\\p{L}+ )?ficken", "te foder"], ["fick mich hart", "me fode com força"],
  ]),
  ru: swaps([
    ["(?:полизать|лизать|вылизать) твою (?:киску|пизду|письку)", "chupar sua buceta"], ["(?:полижи|лижи|вылижи) (?:мою|мне) (?:киску|пизду|письку)", "chupa minha buceta"],
    ["(?:соси|пососи|возьми в рот) мой (?:член|хуй)", "chupa meu pau"], ["(?:пососать|отсосать|сосать) (?:твой|тебе) (?:член|хуй)", "chupar seu pau"],
    ["(?<=(?:моя|мою|моей|твоя|твою|твоей|мокрая|мокрую|узкая) )(?:киск|пизд|письк)\\p{L}+", "buceta"], ["член(?:а|у|ом|е)?", "pau"], ["(?<=(?:мой|твой|моём|твоём|моего|твоего) )ху[йея]\\p{L}*", "pau"],
    ["попк\\p{L}+|(?<=(?:твоя|твою|моя|мою|моей|твоей|классная|классную) )(?:жоп|задниц)\\p{L}+", "bunda"], ["сись(?:ки|ек|ками)|титьки", "peitos"], ["клитор\\p{L}?", "clitóris"],
    ["(?:у тебя )?(?:классная|красивая|охуенная|шикарная|сочная) (?:попка|жопа|задница)", "que bunda gostosa"], ["я (?:вся |такая |уже )*мокрая", "tô toda molhada"], ["(?:трахни|выеби) меня", "me fode"], ["тебя трахнуть|трахнуть тебя", "te foder"], ["(?:я )?(?:сейчас |щас |ща )кончу", "vou gozar"], ["я кончаю", "tô gozando"], ["кончи в меня", "goza dentro de mim"],
  ]),
  pl: swaps([
    ["(?:liż|wyliż|poliż) (?:mi |moją )(?:cipkę|cipę|pizdę)", "chupa minha buceta"], ["(?:lizać|wylizać|polizać) (?:ci |twoją )(?:cipkę|cipę|pizdę)", "chupar sua buceta"],
    ["(?:ssij|obciągnij) (?:mi|mojego)(?: kutasa| chuja| fiuta)?", "chupa meu pau"],
    ["cip(?:k|c)\\p{L}+|cip[aęyo]", "buceta"], ["kutas\\p{L}*|fiut\\p{L}*", "pau"], ["(?<=(?:mój|twój|niezły|fajny|zgrabny|ten|twoją|moją|twoja|moja) )(?:tyłek|tyłeczek|dup[aęy]|dupeczk[aęi])", "bunda"], ["cyck\\p{L}+", "peitos"], ["łechtaczk\\p{L}+", "clitóris"],
    ["(?:ale |jaki )?(?:niezły|fajny|zajebisty|śliczny) (?:tyłek|tyłeczek)", "que bunda gostosa"], ["jestem (?:cała |taka |już )*mokra", "tô toda molhada"], ["(?:zaraz|już) (?:dojdę|dochodzę)", "vou gozar"], ["dochodzę", "tô gozando"], ["dojdź we mnie", "goza dentro de mim"], ["(?:pieprz|zerżnij|wyruchaj|ruchaj) mnie", "me fode"], ["loda", "boquete"],
  ]),
  zh: [
    [/舔(?:你|妳)的(?:小穴|骚穴|骚逼|小逼|逼)/gu, "chupar sua buceta"], [/舔我的(?:小穴|骚穴|骚逼|小逼|逼)/gu, "chupa minha buceta"], [/(?:吸|舔|吃)我的(?:鸡巴|肉棒|屌)/gu, "chupa meu pau"], [/我(?:好|都|已经)?湿了?/gu, "tô toda molhada"],
    [/(?:小穴|骚穴|骚逼|小逼|阴道|嫩逼)/gu, "buceta"], [/(?:鸡巴|肉棒|大屌|阴茎|几把(?=插|好|硬|大))/gu, "pau"], [/屁股/gu, "bunda"], [/屁眼|菊花/gu, "cu"], [/奶子|大奶|咪咪/gu, "peitos"], [/阴蒂/gu, "clitóris"],
    [/(?:我)?(?:要|快要|快)射了/gu, "vou gozar"], [/射在我?里面|内射/gu, "goza dentro"], [/操我|干我/gu, "me fode"], [/口交/gu, "boquete"], [/打飞机/gu, "bater punheta"],
  ],
};
/** "Quero" antes do que já virou português. */
const WANT = word("i (?:really )?(?:wanna|want to|need to|would love to)|let me|(?:yo )?quiero|je (?:veux|voudrais)(?: te)?|j'ai envie de(?: te)?|voglio|ich (?:will|möchte|würde gern)|(?:я )?хочу|chcę|chcialbym|chciałbym") ;
const OPEN = "\u0001";
const CLOSE = "\u0002";
const SAME: Swap[] = [[word("want to"), "wanna"], [word("going to"), "gonna"], [word("ur"), "your"], [word("u"), "you"], [word("im"), "i'm"], [/[’`´]/g, "'"], [/\s+/g, " "]];
const same = (text: string) => SAME.reduce((t, [p, to]) => t.replace(p, to), text.toLowerCase()).trim();
const INVERSE = new Map(PHRASES.flatMap(([, ...phrases], i) => phrases.map((p) => [same(p), PHRASES_PT[i]] as const)));

function marked(text: string, from: Lang): string {
  const parts = text.split(/([^\p{L}\p{N}'’\s-]+\s*|\n+)/u).map((part) => {
    const whole = INVERSE.get(same(part));
    return whole ? part.replace(part.trim(), OPEN + whole + CLOSE) : part;
  });
  let out = parts.join("");
  // O que já foi trocado não entra de novo.
  for (const [pattern, to] of RECEIVED[from] ?? []) out = out.split(/(\u0001[^\u0002]*\u0002)/).map((p) => (p.startsWith(OPEN) ? p : p.replace(pattern, OPEN + to + CLOSE))).join("");
  if (from === "zh") return out.replace(/我(?:好|很)?(?:想|要)(?=\u0001(?:chupar|gozar|foder|sentar|te ))/gu, `${OPEN}quero${CLOSE} `);
  return out.replace(new RegExp(`${WANT.source}(?=\\s+\u0001(?:chupar|gozar|foder|sentar|bater|dar|te ))`, "giu"), `${OPEN}quero${CLOSE}`);
}
const unmark = (text: string) => text.replace(/[\u0001\u0002]/g, "");
export const receivedBody = (text: string, from: Lang): string => unmark(marked(text, from));
/** Mensagem inteira já resolvida pelo vocabulário: não precisa do modelo, que a estragaria. */
export function readyBody(text: string, from: Lang | ""): string {
  if (!from || from === "pt") return "";
  const out = marked(text, from);
  return out.includes(OPEN) && !/[\p{L}\p{N}]/u.test(out.replace(/\u0001[^\u0002]*\u0002/g, "")) && /\s|goz/.test(unmark(out).trim()) ? unmark(out) : "";
}

const OTHERS: Partial<Record<Lang, [original: RegExp, wrong: RegExp, right: string][]>> = {
  en: [
    [NOUNS[0][0], word("cunt|vagina|twat|cooch(?:ie)?|vajayjay"), "pussy"],
    [NOUNS[3][0], word("butt|booty|bum|buttocks|behind|rear"), "ass"],
    [NOUNS[5][0], word("breasts|bosoms?"), "tits"],
    [VERBS[0][0], word("come(?= (?:inside|in|on|for|with|again|so hard|now)|[.!?]|$)"), "cum"], [VERBS[0][0], word("coming"), "cumming"],
  ],
};
const NAMES = /(?<!\p{L})(?:buceta|pau|bunda|peitos|clitóris)(?!\p{L})/giu;
const STAND_IN: Record<string, string> = {
  buceta: "pussy|cunt|vagina|vulva|chatte|coño|muschi|figa|p[*.]+\\p{L}*|b[*.]+\\p{L}*|bosta|bunda|gata|puta",
  pau: "cock|dick|p[êe]nis|polla|bite|cazzo|schwanz|p[*.]+\\p{L}*",
  bunda: "ass|bumbum|traseiro|rabo|b[*.]+\\p{L}*",
  peitos: "seios|tits|mamas",
  clitóris: "clit",
};
/** Última rede: troca o sinônimo que ninguém usa ("cunt", "vagina") pelo que se digita no chat. */
export function fixBody(original: string, sent: string, translation: string, target: Lang): string {
  let out = translation;
  const has = (i: number) => ((NOUNS[i][0].lastIndex = 0), NOUNS[i][0].test(original));
  // "Bite" o modelo lê em inglês e escreve "cul" ou "fric".
  if (target === "fr" && has(1) && !has(3) && !has(4) && !/(?<!\p{L})(?:bite|queue)(?!\p{L})/iu.test(out)) out = out.replace(/(?<!\p{L})([tms])on (?:cul|fric|pau|p[ée]nis)(?!\p{L})/giu, "$1a bite");
  if (target === "de") out = out.replace(/(?<!\p{L})([dms]ein)(?= (?:\p{L}+e )?muschi(?!\p{L}))/giu, "$1e");
  for (const [pattern, wrong, right] of OTHERS[target] ?? []) {
    pattern.lastIndex = 0;
    if (pattern.test(original)) out = out.replace(wrong, right);
  }
  if (target !== "pt" || sent === original) return out;
  // A palavra que foi dentro do texto e não voltou: o modelo a censurou ou trocou.
  const wanted = [...new Set((sent.match(NAMES) ?? []).map((w) => w.toLowerCase()))];
  for (const name of wanted) {
    if (new RegExp(`(?<!\\p{L})${name}(?!\\p{L})`, "iu").test(out)) continue;
    const others = wanted.filter((w) => w !== name).join("|") || "\\u0000";
    out = out.replace(new RegExp(`(?<![\\p{L}*])(?:(me[ua]|se[ua]|tu?[eu]a?|n?[oa]|d[oa]|uma?) )?(?!(?:${others})(?!\\p{L}))(?:${STAND_IN[name]})(?![\\p{L}*])`, "iu"), (_, d?: string) => (d ? `${agree(d, name === "buceta" || name === "bunda")} ` : "") + name);
  }
  return out;
}
const FEMALE: Record<string, string> = { meu: "minha", seu: "sua", teu: "tua", o: "a", no: "na", do: "da", um: "uma" };
const MALE = Object.fromEntries(Object.entries(FEMALE).map(([m, f]) => [f, m]));
const agree = (d: string, female: boolean) => (female ? FEMALE : MALE)[d.toLowerCase()] ?? d;

// ---------- /me ----------

/** O que a ação cita e como se reconhece em cada idioma, em qualquer flexão. */
const STEMS: [typed: number, name: string, stems: Record<Lang, string>, soft?: Partial<Record<Lang, [soft: string, right: string]>>][] = [
  [0, "buceta", { pt: "bucet|xot|xox|boceta", en: "puss|cunt", es: "coñ", fr: "chatte", it: "fig|fic", de: "muschi|fotze|möse", ru: "киск|пизд", pl: "cip", zh: "穴|逼" }, { en: ["vagina|womanhood|folds|slit", "pussy"], es: ["vagina|vulva", "coño"], fr: ["vagin|vulve", "chatte"], it: ["vagina|vulva", "figa"], pt: ["vagina|vulva|intimidade", "buceta"] }],
  [1, "pau", { pt: "pau|rola|pica|cacete", en: "cock", es: "poll|verg", fr: "bite|queue", it: "cazz", de: "schw[aä]nz", ru: "член|ху[йея]", pl: "kutas", zh: "鸡巴|肉棒" }, { en: ["dick|shaft|member|manhood", "cock"], es: ["pene|miembro", "polla"], fr: ["pénis|membre", "bite"], it: ["pene|membro", "cazzo"], de: ["penis", "schwanz"], pt: ["pênis|membro", "pau"] }],
  [3, "bunda", { pt: "bund|rab", en: "ass(?!\\p{L})|asses", es: "cul", fr: "cul", it: "cul", de: "arsch|ärsch", ru: "поп|жоп|задниц|ягодиц", pl: "tył|dup|poślad", zh: "屁股|臀" }, { en: ["bottom|butt|behind|rear|backside|buttocks|bum", "ass"], es: ["glúteos?|trasero|nalgas", "culo"], fr: ["derrière|postérieur", "cul"], it: ["sedere|fondoschiena", "culo"], de: ["popp?o?|hintern|hinterteil", "arsch"], pt: ["bumbum|traseiro|nádegas", "bunda"] }],
  [5, "peitos", { pt: "peit|tet", en: "tit", es: "tet", fr: "sein|nichon", it: "tett", de: "titt|brüst", ru: "сис|груд", pl: "cyc|pier", zh: "奶|乳|胸" }, { en: ["breasts|bosom|bust", "tits"], es: ["pechos|senos", "tetas"], fr: ["poitrine", "seins"], it: ["seni|seno", "tette"], de: ["brüste", "titten"], pt: ["seios", "peitos"] }],
  [7, "clitóris", { pt: "clit|grel", en: "clit", es: "clít|clit", fr: "clit", it: "clit", de: "kitzl|klit", ru: "клит", pl: "łecht", zh: "阴蒂" }],
];
const GOZAR: Record<Lang, [stems: string, say: string]> = {
  pt: ["goz", "gozar"], en: ["cum|came", "cums"], es: ["corr[eií]|corriendo|acab", "se corre"], fr: ["joui", "jouit"], it: ["ven(?:ire|endo|uto)|vien|god", "viene"], de: ["komm|kam|spritz", "kommt"], ru: ["конч", "кончает"], pl: ["doch|doj|dosz|spuszcz", "dochodzi"], zh: ["射|高潮", "射"],
};
const LEFTOVER: Record<string, string> = { buceta: "bucet\\p{L}+|bucin\\p{L}+", pau: "pau", bunda: "bund\\p{L}+|bumb\\p{L}+", peitos: "peit\\p{L}+" };

export interface BodyNeed {
  name: string;
  /** Como dizer no idioma da narração. */
  say: string;
  kept: RegExp;
  soften?: RegExp;
  /** Palavra que ficou em português no meio da narração. */
  leftover?: RegExp;
}
/** Palavras de sexo que a ação cita e que a narração tem de manter. */
export function bodyNeeds(text: string, target: Lang): BodyNeed[] {
  const i = at(target);
  const stem = (s: string) => (target === "zh" ? new RegExp(s, "u") : new RegExp(`(?<!\\p{L})(?:${s})`, "iu"));
  const needs = STEMS.flatMap(([n, name, stems, soft]) => {
    NOUNS[n][0].lastIndex = 0;
    const row = NOUNS[n];
    if (!row[0].test(text)) return [];
    const list = soft?.[target]?.[0];
    const left = target !== "pt" && LEFTOVER[name];
    return [{ name, say: i < 0 ? name : (row[i + 2] as string), kept: stem(stems[target]), soften: list ? word(list, "iu") : undefined, leftover: left ? word(left) : undefined }];
  });
  const [stems, say] = GOZAR[target];
  return VERBS[0][0].test(text) ? [...needs, { name: "gozar", say, kept: stem(stems), leftover: target === "pt" ? undefined : word("goza") }] : needs;
}
/** "Bottom", "glúteo" e "sa bunda" pelo nome certo; devolve o que ainda falta. */
export function sayBody(text: string, needs: BodyNeed[]): string {
  // Só entra no lugar do sinônimo quando a palavra faltou: repetir a mesma na frase fica feio.
  const out = needs.reduce((t, { kept, soften, leftover, say }) => {
    const own = leftover ? t.replace(leftover, say) : t;
    return soften && !kept.test(own) ? own.replace(soften, say) : own;
  }, text);
  return needs.length ? out.replace(/(?<!\p{L})cette cul(?!\p{L})/giu, "ce cul").replace(/(?<!\p{L})(he|she) cum(?!\p{L})/giu, "$1 cums").replace(/(?<!\p{L})([mts])a cul(?!\p{L})/giu, "$1on cul").replace(/(?<!\p{L})([mts])on (chatte|bite)(?!\p{L})/giu, "$1a $2") : out;
}
/** "Goza dentro dela" já com o verbo do outro idioma, para o modelo não o ler como "aproveita". */
export const insertVerb = (text: string, target: Lang): string => (target === "pt" ? text : text.replace(/(?<!\p{L})goza(?!\p{L}| (?:com a|da) (?:cara|minha|sua))/giu, GOZAR[target][1]));
export const missingBody = (text: string, needs: BodyNeed[]): BodyNeed[] => needs.filter(({ kept }) => !kept.test(text));

/** Dedo ou pau "na bunda" virava "pussy": a ação diz onde entra e isso não muda. */
const IN_ASS = /(?<!\p{L})(?:enfi|met|enterr|penetr|coloc|soc|bot|pass|introdu)\p{L}*(?: [\p{L}]+){0,7}? (?:d?entro d[ao]|n[ao]|n?ess[ae]|o|a) (?:(?:seu|sua) )?(?:bunda|bundinha|raba|rabo|cu|cuzinho)(?!\p{L})|(?<!\p{L})dentro d[ao] (?:bunda|bundinha|raba|rabo|cu|cuzinho)(?!\p{L})/iu;
export const inAss = (text: string): boolean => {
  NOUNS[0][0].lastIndex = 0;
  return IN_ASS.test(text) && !NOUNS[0][0].test(text);
};
const TO_ASS: Record<Lang, [RegExp, string][]> = {
  pt: [[word("bucet(?:a|inha)|xot(?:a|inha)|vagina|vulva"), "bunda"]],
  en: [[word("pussy|cunt|vagina|folds|slit"), "ass"], [word("(deep (?:inside|into|in)|inside) her (?:(?:tight|wet|hot|warm|yielding|slick|damp),? )*(?:flesh|heat|core|wetness|crease|entrance|opening)"), "$1 her ass"]],
  es: [[word("la vagina|la vulva"), "el culo"], [word("coño|vagina|vulva"), "culo"]],
  fr: [[word("la (?:chatte|vulve)"), "le cul"], [word("sa (?:chatte|vulve)"), "son cul"], [word("chatte|vulve|vagin|entrejambe"), "cul"]],
  it: [[word("nella sua (?:figa|fica|vagina)"), "nel suo culo"], [word("la sua (?:figa|fica|vagina)"), "il suo culo"], [word("della (?:figa|fica|vagina)"), "del culo"], [word("nella (?:figa|fica|vagina)"), "nel culo"], [word("la (?:figa|fica|vagina)"), "il culo"], [word("figa|fica|vagina"), "culo"]],
  de: [[/(?<!\p{L})(ihre|die|eine) (?=(?:\p{L}+e )?(?:muschi|fotze|möse|vagina|schlitz)(?!\p{L}))/giu, "$1n "], [/(?<!\p{L})dien (?=\p{L})/giu, "den "], [word("(\\p{L}+)e (?:muschi|fotze|möse|vagina|schlitz)"), "$1en arsch"], [word("muschi|fotze|möse|vagina|schlitz"), "arsch"]],
  ru: [[word("киску|пизду|вагину|щель"), "попку"], [word("киске|киски"), "попке"], [word("киска"), "попка"]],
  pl: [[word("cipkę|cipę"), "dupę"], [word("cipce"), "dupie"], [word("cipki|cipy"), "dupy"], [word("cipka"), "dupa"]],
  zh: [[/(?:小穴|骚穴|阴道|阴户)/gu, "屁眼"]],
};
export const toAss = (text: string, lang: Lang): string => TO_ASS[lang].reduce((t, [p, to]) => t.replace(p, to), text);

const HAIR: Partial<Record<Lang, [RegExp, string][]>> = {
  fr: [[word("([smt])on cheveu"), "$1es cheveux"], [word("le cheveu"), "les cheveux"]],
  it: [[word("(su|da|ne|de|a)l suo capello"), "$1i suoi capelli"], [word("il suo capello"), "i suoi capelli"], [word("il capello"), "i capelli"]],
};
/** "Son cheveu" é um fio só. */
export const fixHair = (text: string, lang: Lang): string => (HAIR[lang] ?? []).reduce((t, [p, to]) => t.replace(p, to), text);
/** Explicação que ficou com "ass" ou "arsch" no meio do português. */
export const explainAss = (original: string, meaning: string): string =>
  /(?<!\p{L})(?:bund|rab[ao])/iu.test(original)
    ? meaning
        .replace(/(?<!\p{L})(n?aquel|n?ess|dess|n?est|o seu|no|do|o)(e?) (?:ass|cul|culo|cu|arsch|tyłek)(?!\p{L})/giu, (_, d: string) => `${({ "o seu": "a sua", no: "na", do: "da", o: "a" } as Record<string, string>)[d.toLowerCase()] ?? `${d}a`} bunda`)
        .replace(word("ass|cul|culo|arsch|tyłek|porraca"), "bunda")
        .replace(/(?<!\p{L})bunda (gostos|suculent|apertad|perfeit|redond|quent|úmid|durinh|lind|maci|firm)o(?!\p{L})/giu, "bunda $1a")
    : meaning;

const LET_GO: Record<Other, [her: string, his: string]> = {
  en: ["lets go of her hair", "lets go of his hair"], es: ["le suelta el pelo a ella", "le suelta el pelo a él"], fr: ["lâche ses cheveux", "lâche ses cheveux"], it: ["le lascia andare i capelli", "gli lascia andare i capelli"],
  de: ["lässt ihr haar los", "lässt sein haar los"], ru: ["отпускает её волосы", "отпускает его волосы"], pl: ["puszcza jej włosy", "puszcza jego włosy"], zh: ["松开她的头发", "松开他的头发"],
};
/** "Larga o cabelo dela" virava "joga o cabelo dela para trás". */
export const insertLetGo = (text: string, target: Lang): string =>
  text.replace(/(?<!\p{L})(?:larga|solta) o cabelo d(ela|ele)(?!\p{L})/giu, (m, who: string) => LET_GO[target as Other]?.[who.toLowerCase() === "ela" ? 0 : 1] ?? m);
