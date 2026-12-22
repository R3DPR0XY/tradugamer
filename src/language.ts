// Reconhece o idioma de mensagens curtas de chat, sem chamar o modelo.
import { SLANG, findSlang } from "./slang.ts";
import type { Lang } from "./translator.ts";

const WORDS: Record<Lang, string> = {
  pt: "que não nao de do da dos das um uma o os as e é eu você voce vc vcs meu minha seu sua com para pra pro por mais isso esse essa este esta foi tá tô to ta ele ela eles elas quer quero muito mt bem bom boa dia noite tarde hoje amanhã ontem agora aqui ali lá já também tbm mas porque quando onde como cadê quem qual tem tenho tinha vou vai vamos bora fazer faz ser estar está estou são sou era só ainda depois antes nem me te se no na nos em ao à até sem gente cara casa jogo jogar jogando linda lindo amor oi olá obrigado obrigada tudo nada sim falar fala gosto gostou gostei acho sei sabe deixa fica ficar vem dormir comer trabalho saudade",
  en: "the a an you u your is are was were am to of and or but in on at for with from this that these those it its it's i i'm im i'll i've me my mine we us our they them he him his she her what who when where why how not no yes yeah do does did don't dont doesn't didn't can can't cant could would should will won't be been being have has had get got go going gonna wanna want need like love feel feels feeling good great nice bad so too very really just now then here there today tonight tomorrow yesterday morning night time day out up down about because if as by all some any more one know think see look come eat eating color favorite gotta brb let's lets make take tell say said back still never always please thanks thank hello hi hey baby babe amazing game play playing",
  es: "que el la los las lo un una unos unas es son soy eres está estás estoy estar de del no y o u te tu tú ti me mi mí se su sus por qué para con sin eso esa ese esto esta este muy más yo él ella ellos hoy mañana ayer ahora aquí allí ya también pero porque cuando cuándo dónde donde cómo como quién cuál tiene tengo tienes quiero quieres quiere hacer hace vamos voy vas va a en al hola gracias buenos buenas días noches noche tarde bien bueno buena mucho nada todo sí hablar gusta gustó creo sé sabes puedo puedes jugar jugando juego amor linda guapa tía siempre nunca algo echo menos",
  fr: "le la les l' un une des du de et ou est es suis sont sommes êtes pas ne je j'ai tu t'es il elle on nous vous ils elles me te se mon ma mes ton ta tes son sa ses pour par que qui quoi avec sans dans sur en au aux ce cet cette ça c'est c'était très plus moi toi lui bien bon bonne bonjour bonsoir salut merci oui non quand où comment pourquoi combien fait faire fais veux veut peux peut vais va vas viens ai as a avons avez jouer joue jeu ce soir demain hier aujourd'hui maintenant encore jamais toujours mais si trop beau belle amour depuis heure j'attends",
  it: "il lo la gli i le un uno una di del della dei e è o non no sì si che chi cosa come dove quando perché quanto mi ti ci vi me te lui lei noi voi loro mio mia tuo tua suo sua sono sei siamo siete ho hai ha abbiamo hanno per con senza da dal nel nella in su al alla questo questa quello quella molto più bene buono buona buongiorno buonasera ciao grazie prego oggi domani ieri adesso ora qui già ancora mai sempre ma se anche tutto niente voglio vuoi vuole posso puoi fare fai fa vado vai va vieni giocare gioco giochiamo bella bello amore piace",
  de: "der die das den dem des ein eine einen einem einer ist sind bin bist war waren nicht kein keine ich du er sie es wir ihr mich mir dich dir ihn ihm uns euch mein meine dein deine sein und oder aber für mit ohne von vom zu zum zur in im an am auf aus bei nach über was wer wie wo wann warum ja nein doch schon noch nur auch sehr mehr gut schön hallo danke bitte heute morgen gestern jetzt hier da dann wenn weil dass hab habe hast hat haben kann kannst können will willst wollen muss musst machen mach macht spielen spiel gehen geht komm kommst liebe immer nie alles nichts",
  ru: "",
  pl: "i w z na do to że ze się sie nie tak jest są sa jestem jesteś jestes był była być byc mam masz ma co kto gdzie kiedy jak dlaczego czemu czy ale bo więc wiec oraz lub ja ty on ona my wy oni mnie mi ciebie cię cie ci go jej ich mój moja moje twój twoja twoje swój dla od po za przez przed pod nad o u bardzo dobrze dobry dobra dobre dzień dzien dobranoc dziś dzis dzisiaj jutro wczoraj teraz tu tutaj tam już juz jeszcze też tez tylko może moze chcę chce chcesz mogę moge możesz mozesz lubię lubie lubisz wiem wiesz robisz robić idę ide idziesz chodź chodz grać grac gramy grasz gra cześć czesc hej dzięki dzieki dziękuję dziekuje proszę prosze przepraszam noc wieczór rano piękna piekna piękny ładna ładnie wyglądasz kocham tęsknię tesknie miłość wszystko nic zawsze nigdy trochę troche dużo duzo ktoś coś cos spać spac czekam długo dlugo",
  zh: "",
};
const SETS = Object.fromEntries(Object.entries(WORDS).map(([l, w]) => [l, new Set(w.split(" "))])) as Record<Lang, Set<string>>;

/** Letras que praticamente só um dos idiomas usa. */
const MARKS: [Lang, RegExp][] = [
  ["en", /\b(th(e|is|at|ere|ey)|wh(at|en|o|y))\b|\w{2}ing\b|\w['’](s|re|ll|m|ve)\b|n['’]t\b/i],
  ["pt", /[ãõ]|ç(ão|a|o)|lh[aeo]|nh[aeo]|k{3,}/i],
  ["es", /[ñ¿¡]|ción\b|j(a|e)j\1/i],
  ["fr", /[œêèû]|\b[cjdlnmts]['’][aeiouéêh]|eau/i],
  ["it", /zione\b|\b(gli|dell|nell|all)['’ ]|[aeio]{1}tt[aoei]\b/i],
  ["pl", /[ąćęłńśźż]|\b(prz|trz|krz|szcz)|(cz|sz|rz)(y|e|a|ę|ą)\b/i],
  ["de", /[ßäü]|\bsch|cht\b/i],
];

export interface LangGuess {
  lang: Lang;
  /** Pontos à frente do segundo colocado. */
  margin: number;
  score: number;
}

export function scoreLangs(text: string): LangGuess | null {
  // Nomes ("Fulano:"), menções, links e comandos não dizem nada sobre o idioma.
  const clean = text.replace(/https?:\/\/\S+|@\S+|^\s*\/\w+|^\s*[\p{L}\p{N}_.-]{2,24}:(?=\s)/gmu, " ");
  // Outros alfabetos decidem na hora, mas um nick em chinês no meio de um texto em português, não.
  const count = (re: RegExp) => clean.match(re)?.length ?? 0;
  const latin = count(/\p{Script=Latin}/gu);
  const han = count(/\p{Script=Han}/gu);
  if (count(/\p{Script=Cyrillic}/gu) > latin) return { lang: "ru", margin: 9, score: 9 };
  // Japonês também usa ideogramas, mas sempre com kana.
  if (han * 3 > latin) return count(/[\p{Script=Hiragana}\p{Script=Katakana}]/gu) ? null : { lang: "zh", margin: 9, score: 9 };
  const words = clean.toLowerCase().replace(/’/g, "'").match(/[\p{L}\p{N}']+/gu) ?? [];
  const scores = (Object.keys(SLANG) as Lang[])
    .filter((l) => l !== "ru" && l !== "zh")
    .map((lang) => ({
      lang,
      score:
        words.filter((w) => SETS[lang].has(w)).length +
        findSlang(clean, lang).length +
        (MARKS.some(([l, re]) => l === lang && re.test(clean)) ? 1.5 : 0),
    }))
    .sort((a, b) => b.score - a.score);
  const [first, second] = scores;
  return first.score > second.score ? { ...first, margin: first.score - second.score } : null;
}

/** Palpite do idioma; vazio quando não há pista. */
export const guessLang = (text: string): Lang | "" => scoreLangs(text)?.lang ?? "";

/** Só responde quando dá para confiar: usado para trocar os idiomas da tela sozinho. */
export function detectLang(text: string): Lang | "" {
  const g = scoreLangs(text);
  return g && g.score >= 2 && g.margin >= 1 ? g.lang : "";
}

export const isCommonWord = (word: string, lang: Lang): boolean => SETS[lang].has(word.toLowerCase());
