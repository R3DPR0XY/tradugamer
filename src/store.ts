// Glossário e preferências num JSON na pasta de dados do app.
// Fora do Tauri (npm run dev no navegador) usa localStorage.
import { isTauri } from "@tauri-apps/api/core";
import { BaseDirectory, exists, mkdir, readTextFile, rename, writeTextFile } from "@tauri-apps/plugin-fs";
import { cleanEntry, mergeEntries } from "./glossary.ts";
import type { Heat, Size } from "./scene.ts";
import { isShortcut } from "./shortcut.ts";
import { LANGUAGES, type Gender, type GlossaryEntry, type Lang, type Tone } from "./translator.ts";

export interface Data {
  mode: "send" | "received";
  tone: Tone;
  gender: Gender;
  send: { source: Lang | "auto"; target: Lang };
  received: { source: Lang | "auto" };
  /** Idiomas nas abas de troca rápida, no máximo três por lado. */
  recent: { source: (Lang | "auto")[]; target: Lang[] };
  /** Opções da aba /me. */
  scene: { target: Lang; partner: Gender; heat: Heat; size: Size };
  model: string;
  /** Modelo que lê prints. Vazio: escolhe sozinho entre os baixados. */
  visionModel: string;
  baseUrl: string;
  theme: "dark" | "light";
  /** Fechar a janela deixa o app na bandeja. */
  tray: boolean;
  keepHistory: boolean;
  /** Atalhos globais; vazio é sem atalho. */
  shortcuts: { received: string; send: string };
  glossary: GlossaryEntry[];
}

export const DEFAULT_SHORTCUTS = { received: "Ctrl+Shift+T", send: "Ctrl+Shift+Y" };
/** O app só fala com o Ollama deste PC. */
export const isLocalUrl = (url: string): boolean => /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/i.test(url);

const FILE = "data.json";
const appData = { baseDir: BaseDirectory.AppData };

/** Lê um arquivo do app; null se não existe. Insiste um pouco: antivírus e gravação em curso travam o arquivo por instantes. */
export async function readSaved(file: string): Promise<string | null> {
  if (!isTauri()) return localStorage.getItem(file);
  for (let tries = 0; ; tries++) {
    try {
      return (await exists(file, appData)) ? await readTextFile(file, appData) : null;
    } catch (e) {
      if (tries === 5) throw e;
      await new Promise((r) => setTimeout(r, 200));
    }
  }
}

function recentList<T extends string>(value: unknown, fallback: T[], valid: (v: string) => boolean): T[] {
  const list = Array.isArray(value) ? [...new Set(value.filter((v) => typeof v === "string" && valid(v)))] : [];
  return [...list, ...fallback.filter((v) => !list.includes(v))].slice(0, 3) as T[];
}

function parseData(value: unknown): Data {
  const d = (typeof value === "object" && value !== null ? value : {}) as Record<string, any>;
  const lang = <T>(v: unknown, fallback: T): Lang | T =>
    typeof v === "string" && Object.hasOwn(LANGUAGES, v) ? (v as Lang) : fallback;
  const str = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v : fallback);
  const entries = Array.isArray(d.glossary) ? d.glossary.map(cleanEntry).filter((e) => e !== null) : [];
  return {
    mode: d.mode === "received" ? "received" : "send",
    tone: ["slang", "casual", "neutral", "formal"].includes(d.tone) ? d.tone : "slang",
    gender: d.gender === "m" || d.gender === "f" ? d.gender : "",
    send: { source: lang(d.send?.source, d.send?.source === "auto" ? ("auto" as const) : "pt"), target: lang(d.send?.target, "en") },
    received: { source: lang(d.received?.source, "auto" as const) },
    recent: {
      source: recentList<Lang | "auto">(d.recent?.source, ["auto", "pt", "en"], (v) => v === "auto" || Object.hasOwn(LANGUAGES, v)),
      target: recentList<Lang>(d.recent?.target, ["en", "pt", "es"], (v) => Object.hasOwn(LANGUAGES, v)),
    },
    scene: {
      target: lang(d.scene?.target, "en"),
      partner: d.scene?.partner === "m" || d.scene?.partner === "f" ? d.scene.partner : "",
      heat: ["auto", "sensual", "hot", "explicit"].includes(d.scene?.heat) ? d.scene.heat : "auto",
      size: ["short", "medium", "long"].includes(d.scene?.size) ? d.scene.size : "medium",
    },
    model: str(d.model, "gemma4:e2b"),
    visionModel: str(d.visionModel, ""),
    baseUrl: typeof d.baseUrl === "string" && isLocalUrl(d.baseUrl) ? d.baseUrl : "http://localhost:11434",
    theme: d.theme === "light" ? "light" : "dark",
    tray: d.tray === true,
    keepHistory: d.keepHistory !== false,
    shortcuts: {
      received: isShortcut(d.shortcuts?.received) ? d.shortcuts.received : DEFAULT_SHORTCUTS.received,
      send: isShortcut(d.shortcuts?.send) ? d.shortcuts.send : DEFAULT_SHORTCUTS.send,
    },
    glossary: mergeEntries([], entries).list,
  };
}

/** Nunca falha: arquivo ausente ou ilegível vira o padrão, com aviso quando houve perda. */
export async function loadData(): Promise<{ data: Data; warning: string }> {
  let text: string | null = null;
  try {
    text = await readSaved(FILE);
    return { data: parseData(text === null ? {} : JSON.parse(text)), warning: "" };
  } catch {
    let warning = "Não consegui ler seus dados salvos. O Tradugamer abriu com as configurações padrão.";
    // Guarda uma cópia antes que o próximo salvamento sobrescreva o arquivo.
    if (text !== null && isTauri()) {
      try {
        await writeTextFile(`${FILE}.bak`, text, appData);
        warning += ` O arquivo antigo foi copiado para ${FILE}.bak na pasta de dados do app.`;
      } catch {
        warning += " Não consegui fazer uma cópia do arquivo antigo.";
      }
    }
    return { data: parseData({}), warning };
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Grava em fila, via arquivo temporário, para não deixar um JSON pela metade. */
export function saveData(data: Data): Promise<void> {
  const text = JSON.stringify(data, null, 2);
  const write = async () => {
    if (!isTauri()) return localStorage.setItem(FILE, text);
    await mkdir("", { ...appData, recursive: true });
    await writeTextFile(`${FILE}.tmp`, text, appData);
    await rename(`${FILE}.tmp`, FILE, { oldPathBaseDir: BaseDirectory.AppData, newPathBaseDir: BaseDirectory.AppData });
  };
  const result = queue.then(write);
  queue = result.catch(() => {});
  return result;
}
