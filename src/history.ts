// Lógica pura do histórico, sem DOM nem Tauri.
import { LANGUAGES, splitCommand, type Lang, type TalkLine } from "./translator.ts";

export interface HistoryEntry {
  id: string;
  at: number;
  mode: "send" | "received";
  source: Lang | "";
  target: Lang;
  text: string;
  translation: string;
  alternative: string;
  favorite: boolean;
}

export type NewEntry = Omit<HistoryEntry, "id" | "favorite">;

const MAX_RECENT = 500;
const DRAFT_MS = 2 * 60 * 1000;

const isLang = (v: unknown): v is Lang => typeof v === "string" && Object.hasOwn(LANGUAGES, v);

function isEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== "object" || value === null) return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    e.id !== "" &&
    typeof e.at === "number" &&
    Number.isFinite(e.at) &&
    (e.mode === "send" || e.mode === "received") &&
    (e.source === "" || isLang(e.source)) &&
    isLang(e.target) &&
    typeof e.text === "string" &&
    e.text.trim() !== "" &&
    typeof e.translation === "string" &&
    typeof e.alternative === "string" &&
    typeof e.favorite === "boolean"
  );
}

export function parseHistory(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  return value.filter((e): e is HistoryEntry => {
    if (!isEntry(e) || ids.has(e.id)) return false;
    ids.add(e.id);
    return true;
  });
}

/** Mais novo primeiro. Os favoritos não contam no limite. */
export function addEntry(list: HistoryEntry[], entry: NewEntry): HistoryEntry[] {
  const text = entry.text.trim();
  if (!text) return list;
  const sameKind = (e: HistoryEntry) => e.mode === entry.mode && e.target === entry.target;
  const same = list.find((e) => sameKind(e) && e.text.trim() === text);
  // O app traduz enquanto a pessoa digita: o rascunho anterior dá lugar ao texto novo.
  const latest = list.find((e) => !e.favorite && sameKind(e));
  const draft = latest && entry.at - latest.at < DRAFT_MS && isPrefix(latest.text, text) ? latest : undefined;
  const kept = same ?? draft;
  const item = { ...entry, id: kept?.id ?? crypto.randomUUID(), favorite: kept?.favorite ?? false };

  let recent = 0;
  return [item, ...list.filter((e) => e !== same && e !== draft)].filter((e) => e.favorite || ++recent <= MAX_RECENT);
}

const TALK_GAP = 15 * 60 * 1000;
const TALK_LINES = 5;
/** Quem fala, quando a mensagem foi copiada com o nome na frente ("Fulana: oi"). */
const speaker = (text: string) => /^(.+):$/.exec(splitCommand(text).command)?.[1].toLowerCase() ?? "";

/** Falas recentes da mesma conversa, da mais antiga para a mais nova. "other" é o idioma da outra pessoa. */
export function recentTalk(list: HistoryEntry[], text: string, other: Lang | "" | "auto", now = Date.now()): TalkLine[] {
  const talk: TalkLine[] = [];
  let who = speaker(text);
  let last = now;
  for (const e of [...list].sort((a, b) => b.at - a.at)) {
    if (last - e.at > TALK_GAP || talk.length === TALK_LINES) break;
    if (isPrefix(e.text, text)) continue; // rascunho desta mesma mensagem
    const lang = e.mode === "send" ? e.target : e.source;
    if (other && other !== "auto" && lang && lang !== other) continue;
    const name = e.mode === "received" ? speaker(e.text) : "";
    if (name && who && name !== who) continue; // outra pessoa do chat
    who ||= name;
    talk.unshift({ who: e.mode === "send" ? "me" : "them", text: e.text, translation: e.translation });
    last = e.at;
  }
  return talk;
}

function isPrefix(a: string, b: string): boolean {
  const x = a.trim().toLowerCase();
  const y = b.trim().toLowerCase();
  return x.startsWith(y) || y.startsWith(x);
}

export function searchHistory(list: HistoryEntry[], query: string, favoritesOnly: boolean): HistoryEntry[] {
  const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const q = fold(query.trim());
  return list.filter(
    (e) => (!favoritesOnly || e.favorite) && [e.text, e.translation, e.alternative].some((s) => fold(s).includes(q)),
  );
}

export function toggleFavorite(list: HistoryEntry[], id: string): HistoryEntry[] {
  return list.map((e) => (e.id === id ? { ...e, favorite: !e.favorite } : e));
}

export function removeEntry(list: HistoryEntry[], id: string): HistoryEntry[] {
  return list.filter((e) => e.id !== id);
}

/** Apaga tudo menos os favoritos. */
export function clearHistory(list: HistoryEntry[]): HistoryEntry[] {
  return list.filter((e) => e.favorite);
}
