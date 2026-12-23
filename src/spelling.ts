// Correção de digitação antes de traduzir. O corretor do sistema aponta as palavras
// suspeitas; o modelo decide, pelo contexto, o que é erro e o que é gíria, nome ou inglês.
import { bodySpelling } from "./body.ts";
import { isCommonWord } from "./language.ts";
import { COMMON, SLANG } from "./slang.ts";
import type { Lang } from "./translator.ts";

export interface Misspelling {
  word: string;
  suggestions: string[];
}

/** Devolve null quando não há corretor para o idioma. */
export type SpellChecker = (text: string, lang: Lang) => Promise<Misspelling[] | null>;

export const SPELL_PROMPT = `You are a spelling corrector for chat messages. Rewrite the message in the same language, fixing only typos: swapped, missing or extra letters. Pick the real word closest in letters to what was typed and that fits the sentence.
Keep everything else identical: word order, slang, abbreviations (vc, hj, mt, cmg, blz, krl, tmj, naum, wyd, brb), names, English gaming words, swear words, punctuation and emojis. Never translate, never replace a word with a synonym. If there is no typo, return the message unchanged.
"Unknown words" lists words a spell checker did not recognize, with its suggestions. Many are slang, names or English and must stay; replace only the real typos.`;

export const SPELL_EXAMPLES: [string, string][] = [
  ["to indo pro mercdao, qeur algo?\nUnknown words: mercdao (mercado), qeur (quer)", "to indo pro mercado, quer algo?"],
  ["entra no server, a Lexi ta de healer krl\nUnknown words: server (servir, serve), healer (heler)", "entra no server, a Lexi ta de healer krl"],
  ["i cant beleive it, thsi is sick", "i cant believe it, this is sick"],
];

export const spellRequest = (text: string, unknown: Misspelling[]): string =>
  unknown.length ? `${text}\nUnknown words: ${unknown.map((m) => `${m.word} (${m.suggestions.slice(0, 4).join(", ")})`).join(", ")}` : text;

/** Distância de edição que conta letras trocadas de lugar como um erro só. */
export function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

const WORD = /\p{L}[\p{L}\p{M}'’-]*/gu;

/** Palavras que nunca são erro: dicionário de gírias, termos de jogo e glossário do usuário. */
export function knownWords(lang: Lang, glossaryTerms: string[]): Set<string> {
  const terms = [...SLANG[lang], ...COMMON].map((e) => e.term).concat(glossaryTerms, bodySpelling(lang));
  return new Set(terms.flatMap((t) => t.toLowerCase().match(WORD) ?? []));
}

const keep = (word: string, known: Set<string>) => known.has(word.toLowerCase()) || isCommonWord(word, "en") || /\p{Ll}\p{Lu}/u.test(word);

const sorted = (w: string) => [...w].sort().join("");

/**
 * Sugestão com exatamente as mesmas letras ("lidna" e "linda"): é o sinal mais forte de
 * erro de digitação, então vale mesmo que o modelo não troque. Maiúscula pode ser nome.
 */
export function swappedLetters(m: Misspelling): string | undefined {
  if (m.word.length < 4 || m.word !== m.word.toLowerCase()) return undefined;
  return m.suggestions.find((s) => s === s.toLowerCase() && sorted(s) === sorted(m.word));
}

/**
 * Aceita do modelo só as trocas que parecem mesmo erro de digitação, palavra por palavra.
 * Com `unknown`, só mexe no que o corretor do sistema não reconheceu.
 */
export function applyCorrection(original: string, corrected: string, known: Set<string>, unknown: Misspelling[] | null): string {
  const before = original.match(WORD) ?? [];
  const after = corrected.match(WORD) ?? [];
  const sure = new Map((unknown ?? []).map((m) => [m.word, swappedLetters(m)]));
  // Se a contagem não bate, a resposta do modelo não serve; ficam só as trocas certas.
  const usable = before.length === after.length;
  const flagged = unknown && new Set(unknown.map((m) => m.word.toLowerCase()));
  let i = 0;
  return original.replace(WORD, (word) => {
    const next = usable ? after[i++] : word;
    const from = word.toLowerCase();
    const swap = sure.get(word);
    if (swap && !keep(word, known)) return swap;
    const to = next.toLowerCase();
    if (from === to || keep(word, known) || (flagged && !flagged.has(from))) return word;
    const limit = from.length >= 6 ? 2 : 1;
    if (from.length < 3 || editDistance(from, to) > limit) return word;
    return word[0] !== word[0].toLowerCase() ? to[0].toUpperCase() + to.slice(1) : to;
  });
}
