// Chamadas ao Ollama além da tradução: lista de modelos e pré-carga.
import { invoke, isTauri } from "@tauri-apps/api/core";
import { fetch as tauriFetch } from "@tauri-apps/plugin-http";
import type { Misspelling, SpellChecker } from "./spelling.ts";

/**
 * O Ollama recusa (403) a origem tauri.localhost da webview. No app, as chamadas a ele
 * saem pelo Rust e sem o header Origin. translate() usa o fetch global, por isso a troca é aqui.
 */
export function installOllamaFetch(): void {
  if (!isTauri()) return;
  const native = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    // Só o Ollama; o IPC do Tauri (ipc.localhost) continua no fetch da webview.
    if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(url)) return native(input, init);
    const headers = new Headers(init?.headers);
    headers.set("Origin", "");
    return tauriFetch(url, { ...init, headers });
  };
}

const SPELL_TAGS = { pt: "pt-BR", en: "en-US", es: "es-ES", fr: "fr-FR", it: "it-IT", de: "de-DE", ru: "ru-RU", pl: "pl-PL", zh: "zh-CN" };

/** Corretor do Windows; fora do app não existe, e o modelo corrige sozinho. */
export const systemSpell: SpellChecker = async (text, lang) =>
  isTauri() ? invoke<Misspelling[] | null>("misspellings", { text, lang: SPELL_TAGS[lang] }) : null;

const endpoint = (baseUrl: string, path: string) => `${baseUrl.replace(/\/+$/, "")}${path}`;

export interface Model {
  name: string;
  /** Consegue ler imagem. */
  vision: boolean;
}

export const pickModel = (models: Model[], wanted: string): string => (models.find((m) => m.name === wanted) ?? models[0])?.name ?? "";

/** O escolhido; senão o de texto, se ele também enxerga; senão o primeiro que enxerga. */
export const pickVision = (models: Model[], wanted: string, text: string): string => {
  const able = models.filter((m) => m.vision).map((m) => m.name);
  return [wanted, text].find((name) => able.includes(name)) ?? able[0] ?? "";
};

/** Modelos baixados que geram texto. Lança erro se o Ollama não responder. */
export async function listModels(baseUrl: string): Promise<Model[]> {
  const res = await fetch(endpoint(baseUrl, "/api/tags"), { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`/api/tags: ${res.status}`);
  const data: { models?: { name: string; capabilities?: string[] }[] } = await res.json();
  return (data.models ?? []).filter((m) => m.capabilities?.includes("completion") ?? true).map((m) => ({ name: m.name, vision: m.capabilities?.includes("vision") ?? false }));
}

/** Tira o modelo da RAM e da placa de vídeo na hora. */
export async function unloadModel(baseUrl: string, model: string): Promise<void> {
  const res = await fetch(endpoint(baseUrl, "/api/generate"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, keep_alive: 0 }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(text);
}

/** Carrega o modelo na memória (sem prompt). Pode levar mais de um minuto. */
export async function preloadModel(baseUrl: string, model: string): Promise<void> {
  const res = await fetch(endpoint(baseUrl, "/api/generate"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, keep_alive: "30m", options: { num_ctx: 4096 } }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(text);
}
