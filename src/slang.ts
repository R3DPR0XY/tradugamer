// Busca no dicionário. Modelos pequenos inventam significados; só os termos que
// aparecem em cada mensagem entram no prompt, então o dicionário pode crescer.
import * as idioms from "./idioms-data.ts";
import { READY_DE, READY_RU, SEND_DE, SEND_RU } from "./phrases-data.ts";
import * as data from "./slang-data.ts";
import { bodyPhrase } from "./body.ts";
import type { Gender, Lang, Note } from "./translator.ts";

const parse = (raw: string): Note[] =>
  raw.trim().split("\n").map((line) => {
    const i = line.indexOf("=");
    return { term: line.slice(0, i), meaning: line.slice(i + 1) };
  });

export const SLANG: Record<Lang, Note[]> = {
  pt: parse(data.PT), en: parse(data.EN), es: parse(data.ES), fr: parse(data.FR),
  it: parse(data.IT), de: parse(data.DE), ru: parse(data.RU), pl: parse(data.PL), zh: parse(data.ZH),
};
/** Termos de jogo e internet usados em qualquer idioma. */
export const COMMON = parse(data.COMMON);
export const EMOJI = parse(data.EMOJI);

const patterns = new Map<string, RegExp>();

/** Procura o termo como palavra inteira, sem diferenciar maiúsculas. */
export function containsTerm(text: string, term: string): boolean {
  const key = term.trim().toLowerCase();
  // O filtro simples evita montar milhares de expressões regulares.
  return key !== "" && text.toLowerCase().includes(key) && termPattern(key).test(text);
}

function termPattern(term: string): RegExp {
  const key = term.trim().toLowerCase();
  let re = patterns.get(key);
  if (!re) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // "t" não pode casar dentro de "t'es" ou "don't".
    const before = key.length === 1 ? "(?<![\\p{L}\\p{N}]['’]?)" : "(?<![\\p{L}\\p{N}])";
    // Chinês não separa palavras com espaço: ali vale em qualquer posição.
    re = /\p{Script=Han}/u.test(key) ? new RegExp(escaped, "iu") : new RegExp(`${before}${escaped}(?!['’]?[\\p{L}\\p{N}])`, "iu");
    patterns.set(key, re);
  }
  return re;
}

const dropNested = (found: Note[]) =>
  found.filter((e) => !found.some((o) => o !== e && o.term.length > e.term.length && containsTerm(o.term, e.term)));

/** Gírias do idioma presentes no texto, sem as que já fazem parte de uma maior. */
export function findSlang(text: string, lang: Lang): Note[] {
  return dropNested([...findIdioms(text, lang), ...SLANG[lang].filter((e) => containsTerm(text, e.term))]);
}

const parseIdioms = (raw: string) =>
  raw.trim().split("\n").filter(Boolean).map((line) => {
    const i = line.indexOf("=");
    return { pattern: new RegExp(`(?<![\\p{L}\\p{N}])(?:${line.slice(0, i)})(?![\\p{L}\\p{N}])`, "iu"), meaning: line.slice(i + 1) };
  });
const IDIOMS: Record<Lang, ReturnType<typeof parseIdioms>> = {
  pt: parseIdioms(idioms.PT), en: parseIdioms(idioms.EN), es: parseIdioms(idioms.ES), fr: parseIdioms(idioms.FR),
  it: parseIdioms(idioms.IT), de: parseIdioms(idioms.DE), ru: parseIdioms(idioms.RU), pl: parseIdioms(idioms.PL), zh: parseIdioms(idioms.ZH),
};

/** Expressões idiomáticas no texto, com o trecho exato em que aparecem. */
export function findIdioms(text: string, lang: Lang): Note[] {
  return IDIOMS[lang].flatMap(({ pattern, meaning }) => {
    const m = pattern.exec(text);
    return m ? [{ term: m[0].trim(), meaning }] : [];
  });
}

const SEND: Partial<Record<Lang, ReturnType<typeof parseIdioms>>> = { de: parseIdioms(SEND_DE), ru: parseIdioms(SEND_RU) };
/** Expressões em português do texto, com o que um nativo digitaria no lugar. */
export const sendPhrases = (text: string, target: Lang, gender: Gender = ""): Note[] =>
  (SEND[target] ?? []).flatMap(({ pattern, meaning }) => {
    const m = pattern.exec(text);
    // {ele~ela}: em russo o passado concorda com quem escreve.
    return m ? [{ term: m[0].trim(), meaning: meaning.replace(/\{(.*?)~(.*?)\}/g, gender === "f" ? "$2" : "$1") }] : [];
  }).slice(0, 6);

/** Mensagem feita só de expressões conhecidas: sai montada, com a pontuação de quem escreveu. */
export function readySend(text: string, target: Lang, gender: Gender = ""): string {
  let found = false;
  const out = text.split(SEPARATOR).map((part) => {
    if (!/[\p{L}\p{N}]/u.test(part)) return part;
    const hit = bodyPhrase(part, target) || sendPhrases(part, target, gender).find((n) => n.term.toLowerCase() === part.trim().toLowerCase())?.meaning;
    if (!hit) return null;
    found = true;
    return part.replace(part.trim(), () => hit.replace(/\?$/, ""));
  });
  return found && !out.includes(null) ? out.join("") : "";
}

const SEPARATOR = /([^\p{L}\p{N}'’()\s-]+\s*|\n+)/u;
const key = (text: string) => text.toLowerCase().replace(/[’`´]/g, "'").replace(/\s+/g, " ").trim();
const parseReady = (raw: string) =>
  new Map(raw.trim().split("\n").map((line) => {
    const [from, to] = line.split("=");
    const [translation, alternative] = to.split("|");
    return [key(from), { translation, alternative }] as const;
  }));
const READY: Partial<Record<Lang, ReturnType<typeof parseReady>>> = { de: parseReady(READY_DE), ru: parseReady(READY_RU) };
/** Palavrinhas que só suavizam a frase: "beruhig dich mal" é "beruhig dich". */
const FILLER = /(?<!\p{L})(?:mal|denn|doch|eigentlich|же|ка)(?!\p{L})/gu;
/** Tradução pronta para o português, quando cada pedaço da mensagem é uma frase feita. */
export function readyPhrase(text: string, lang: Lang | ""): { translation: string; alternative: string } | null {
  const table = lang && READY[lang];
  if (!table) return null;
  // Pontuação, emojis e quebras ficam onde estavam.
  const parts = text.split(SEPARATOR);
  const out = { translation: "", alternative: "" };
  let found = false;
  for (const part of parts) {
    const hit = table.get(key(part)) ?? table.get(key(key(part).replace(FILLER, " ")));
    if (!hit && /[\p{L}\p{N}]/u.test(part)) return null;
    const space = hit ? [/^\s*/.exec(part)![0], /\s*$/.exec(part)![0]] : ["", ""];
    found ||= !!hit;
    out.translation += hit ? space[0] + hit.translation + space[1] : part;
    out.alternative += hit ? space[0] + hit.alternative + space[1] : part;
  }
  return found ? out : null;
}

/** Termos de jogo presentes no texto que o idioma não define de outro jeito. */
export function findCommon(text: string, lang: Lang | ""): Note[] {
  const own = lang ? new Set(SLANG[lang].map((e) => e.term.toLowerCase())) : new Set<string>();
  return dropNested(COMMON.filter((e) => !own.has(e.term.toLowerCase()) && containsTerm(text, e.term)));
}

export const findEmoji = (text: string): Note[] => EMOJI.filter((e) => text.includes(e.term));

/** Trechos em português de um significado: "be right back: já volto" vira ["já volto"]. */
const chunks = (meaning: string) =>
  meaning.slice(meaning.lastIndexOf(": ") + 1).split(/[,;]/).map((c) => c.trim()).filter((c) => c.length > 3 && !c.startsWith("também"));

// Curtas ou genéricas demais para sugerir uma gíria a partir delas.
const VAGUE = new Set(["cara", "muito", "mais", "para", "está", "você", "isso", "esse", "nada", "tudo", "depois", "tipo", "tentando", "sem dúvida", "amor"]);

/** Último recurso: troca gírias portuguesas que sobraram pela equivalente exata do destino. */
export function replaceLeftovers(text: string, terms: string[], target: Lang): string {
  for (const term of terms) {
    const match = SLANG[target].find((e) => chunks(e.meaning).some((c) => c.toLowerCase() === term.toLowerCase()));
    if (!match) continue;
    const all = new RegExp(termPattern(term).source, "giu");
    text = text.replace(all, () => match.term);
  }
  return text;
}

/** Gírias do destino que dizem o que o texto em português diz ("já volto" → brb). */
export function suggestSlang(text: string, target: Lang): Note[] {
  const expanded = `${text} ${findSlang(text, "pt").map((n) => n.meaning).join(" . ")}`;
  const out: Note[] = [];
  const used = new Map<string, number>();
  for (const e of [...SLANG[target], ...COMMON]) {
    const hit = chunks(e.meaning).find((c) => !VAGUE.has(c.toLowerCase()) && containsTerm(expanded, c));
    if (!hit || (used.get(hit) ?? 0) >= 2) continue; // no máximo duas opções por expressão
    used.set(hit, (used.get(hit) ?? 0) + 1);
    out.push(e);
  }
  return out.slice(0, 10);
}
