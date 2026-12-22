// Print de chat: o modelo de visão transcreve as mensagens e cada uma é traduzida para português.
// Sem DOM, para poder ser testado direto no Node.

import { detectLang } from "./language.ts";
import { stripThink, translate, type GlossaryEntry, type Gender, type OllamaOptions, type Tone } from "./translator.ts";

export interface ChatLine {
  name: string;
  text: string;
}

const MAX_LINES = 40;

const PROMPT = `This is a screenshot of a game chat. Transcribe every chat message, from top to bottom.
For each message, "name" is who wrote it and "text" is what was written.
Copy the text exactly as written, in its original language and alphabet, keeping slang and typos. Never translate or correct.
Ignore timestamps, buttons, menus and the rest of the game interface.
If a message shows no author, "name" is empty. If there are no chat messages, "lines" is empty.`;

const SCHEMA = {
  type: "object",
  properties: {
    lines: {
      type: "array",
      items: { type: "object", properties: { name: { type: "string" }, text: { type: "string" } }, required: ["name", "text"] },
    },
  },
  required: ["lines"],
};

export async function readChat(base64: string, opts: { baseUrl: string; model: string; signal?: AbortSignal }): Promise<ChatLine[]> {
  const body: Record<string, unknown> = {
    model: opts.model,
    stream: false,
    format: SCHEMA,
    think: false,
    keep_alive: "10m",
    // O mesmo num_ctx da tradução: mudar o valor faz o Ollama recarregar o modelo.
    options: { temperature: 0, num_ctx: 4096, num_predict: 2048 },
    messages: [{ role: "user", content: PROMPT, images: [base64] }],
  };
  const send = async () => {
    try {
      return await fetch(`${opts.baseUrl.replace(/\/+$/, "")}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: opts.signal,
      });
    } catch (e) {
      if ((e as Error).name === "AbortError") throw e;
      throw new Error("Não consegui falar com o Ollama. Confira se ele está aberto.");
    }
  };

  let res = await send();
  if (!res.ok) {
    let message = await res.text();
    if (/think/i.test(message)) {
      delete body.think;
      res = await send();
      if (!res.ok) message = await res.text();
    }
    if (!res.ok) {
      if (res.status === 404) throw new Error(`O modelo "${opts.model}" não está baixado. Rode: ollama pull ${opts.model}`);
      throw new Error(`O Ollama devolveu um erro: ${message}`);
    }
  }
  const data: { message?: { content?: string } } = await res.json();
  const lines = parseLines(data.message?.content ?? "");
  if (!lines.length) throw new Error("Não achei texto nesse print.");
  return lines;
}

const TIME = /^\s*[[(]\s*\d{1,2}[:h]\d{2}(?::\d{2})?(?:\s*[ap]\.?m\.?)?\s*[\])]\s*/i;
const BARE_TIME = /^\d{1,2}:\d{2}(?::\d{2})?\s*/;

function cleanLine(name: unknown, text: unknown): ChatLine {
  const str = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
  const who = str(name).replace(TIME, "").replace(BARE_TIME, "").replace(/\s*:$/, "");
  let what = str(text).replace(TIME, "");
  if (who && what.toLowerCase().startsWith(`${who.toLowerCase()}:`)) what = what.slice(who.length + 1).trim().replace(TIME, "");
  return { name: who, text: what };
}

/** Lê objeto por objeto: se a resposta vier cortada, as linhas completas se salvam. */
export function parseLines(raw: string): ChatLine[] {
  const lines: ChatLine[] = [];
  let last = "";
  let repeats = 0;
  for (const [object] of stripThink(raw).matchAll(/\{(?:[^{}"]|"(?:\\.|[^"\\])*")*\}/g)) {
    let data: any;
    try {
      data = JSON.parse(object);
    } catch {
      continue;
    }
    const line = cleanLine(data.name, data.text);
    if (!line.text) continue;
    const key = `${line.name}\n${line.text}`;
    repeats = key === last ? repeats + 1 : 1;
    last = key;
    // Duas iguais acontecem em chat; três ou mais é o modelo em laço.
    if (repeats === 3) lines.pop();
    if (repeats < 3) lines.push(line);
  }
  return lines.slice(0, MAX_LINES);
}

export interface ChatOptions extends Omit<OllamaOptions, "onPartial"> {
  glossary: GlossaryEntry[];
  tone: Tone;
  gender?: Gender;
}

export async function translateChat(lines: ChatLine[], options: ChatOptions, onLine: (index: number, translation: string) => void): Promise<void> {
  const { glossary, tone, gender, ...opts } = options;
  for (const [index, { text }] of lines.entries()) {
    opts.signal?.throwIfAborted();
    // Já em português, ou só símbolos: não há o que traduzir.
    if (!/\p{L}/u.test(text) || detectLang(text) === "pt") {
      onLine(index, text);
      continue;
    }
    const result = await translate({ mode: "received", source: "auto", target: "pt", text, glossary, tone, gender }, opts);
    onLine(index, result.translation);
  }
}
