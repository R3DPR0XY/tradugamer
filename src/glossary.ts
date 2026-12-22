// Lógica pura do glossário, sem DOM nem Tauri.
import { LANGUAGES, type GlossaryEntry, type Lang } from "./translator.ts";

/** Chave de duplicidade: termo + idioma, ignorando maiúsculas. */
const keyOf = (e: { term: string; lang: Lang }) => `${e.lang}\n${e.term.trim().normalize("NFC").toLowerCase()}`;

/** Valida um item vindo de arquivo ou formulário; devolve null se não servir. */
export function cleanEntry(value: unknown): GlossaryEntry | null {
  if (typeof value !== "object" || value === null) return null;
  const { term, meaning, lang } = value as Record<string, unknown>;
  if (typeof term !== "string" || typeof meaning !== "string") return null;
  if (typeof lang !== "string" || !Object.hasOwn(LANGUAGES, lang)) return null;
  // Uma linha só: o glossário vai para o prompt como lista.
  const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
  const entry = { term: oneLine(term), meaning: oneLine(meaning), lang: lang as Lang };
  return entry.term && entry.meaning ? entry : null;
}

export function hasEntry(list: GlossaryEntry[], entry: { term: string; lang: Lang }): boolean {
  const key = keyOf(entry);
  return list.some((e) => keyOf(e) === key);
}

/** Acrescenta os itens que ainda não existem; os existentes são mantidos. */
export function mergeEntries(list: GlossaryEntry[], incoming: GlossaryEntry[]): { list: GlossaryEntry[]; added: number } {
  const keys = new Set(list.map(keyOf));
  const result = [...list];
  for (const entry of incoming) {
    const key = keyOf(entry);
    if (keys.has(key)) continue;
    keys.add(key);
    result.push(entry);
  }
  return { list: result, added: result.length - list.length };
}

/** Troca o item `previous`; devolve null se o novo termo+idioma já for de outro item. */
export function updateEntry(list: GlossaryEntry[], previous: GlossaryEntry, next: GlossaryEntry): GlossaryEntry[] | null {
  if (list.some((e) => e !== previous && keyOf(e) === keyOf(next))) return null;
  return list.map((e) => (e === previous ? next : e));
}

/** Busca no termo e no significado, ignorando maiúsculas e acentos; devolve em ordem alfabética. */
export function searchEntries(list: GlossaryEntry[], query: string): GlossaryEntry[] {
  const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const q = fold(query.trim());
  return list
    .filter((e) => fold(e.term).includes(q) || fold(e.meaning).includes(q))
    .sort((a, b) => a.term.localeCompare(b.term, "pt-BR"));
}

export function exportGlossary(list: GlossaryEntry[]): string {
  return JSON.stringify(list, null, 2);
}

/** Lê um arquivo exportado. Lança erro se o arquivo não for uma lista; itens ruins são contados em `invalid`. */
export function parseImport(json: string): { entries: GlossaryEntry[]; invalid: number } {
  let data: unknown;
  try {
    data = JSON.parse(json.replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("Esse arquivo não é um JSON válido. Escolha um arquivo exportado pelo Tradugamer.");
  }
  if (!Array.isArray(data)) {
    throw new Error("O arquivo precisa ser uma lista de itens com term, meaning e lang.");
  }
  const entries = data.map(cleanEntry).filter((e) => e !== null);
  return { entries, invalid: data.length - entries.length };
}
