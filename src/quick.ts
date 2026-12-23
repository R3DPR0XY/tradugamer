// Janelinha dos atalhos globais. Só lê as configurações; quem grava é a janela principal.
import "@fontsource-variable/onest/wght.css";
import "./styles.css";
import { invoke } from "@tauri-apps/api/core";
import { emitTo, listen } from "@tauri-apps/api/event";
import { $, fillLanguages } from "./dom.ts";
import { installOllamaFetch, listModels, pickModel, systemSpell } from "./ollama.ts";
import { detectLang } from "./language.ts";
import { loadData, type Data } from "./store.ts";
import { LANGUAGES, splitsSlang, translate, type Lang, type Mode, type TalkLine, type TranslationResult } from "./translator.ts";

installOllamaFetch();
const input = $<HTMLTextAreaElement>("quick-input");
const target = $<HTMLSelectElement>("quick-target");
const output = $("quick-output");
fillLanguages(target, false);
target.querySelector('option[value="pt"]')?.remove();

let data: Data;
let mode: Mode = "received";
let running: AbortController | null = null;
let result: TranslationResult | null = null;
let closing = 0;

const say = (id: string, text: string) => {
  $(id).textContent = text;
  $(id).hidden = !text;
};
const waiting = (text: string) => {
  output.classList.add("muted");
  say("quick-output", text);
};

function reset(next: Mode) {
  running?.abort();
  running = null;
  clearTimeout(closing);
  mode = next;
  result = null;
  document.body.dataset.mode = mode;
  $("quick-title").textContent = mode === "send" ? "Vou mandar" : "Recebi";
  for (const id of ["quick-error", "quick-original", "quick-output", "quick-extra"]) say(id, "");
  $("quick-target-field").hidden = input.hidden = mode === "received";
  $("quick-reply").hidden = true;
  $("quick-hint").textContent = mode === "send" ? "Enter traduz e copia. Shift+Enter copia com gírias." : "Esc fecha";
}

let gotTalk: (talk: TalkLine[]) => void = () => {};
/** A conversa fica na janela principal. Se ela não responder logo, traduz sem contexto. */
const askTalk = (text: string, other: Lang | "") =>
  new Promise<TalkLine[]>((resolve) => {
    gotTalk = resolve;
    setTimeout(() => resolve([]), 300);
    emitTo("main", "talk-ask", { text, other }).catch(() => resolve([]));
  });

async function run(text: string): Promise<TranslationResult | null> {
  running?.abort();
  const controller = new AbortController();
  running = controller;
  const stale = () => running !== controller;
  say("quick-error", "");
  waiting("Traduzindo…");
  try {
    const models = await listModels(data.baseUrl).catch(() => {
      throw new Error("O Ollama está desligado. Abra o Ollama e tente de novo.");
    });
    const model = pickModel(models, data.model);
    if (!model) throw new Error("Nenhum modelo baixado. Abra o Tradugamer para ver como baixar.");
    const request = {
      text,
      mode,
      source: mode === "send" ? ("pt" as const) : ("auto" as const),
      target: mode === "send" ? (target.value as Lang) : ("pt" as const),
      tone: data.tone,
      gender: data.gender,
      glossary: data.glossary,
      talk: await askTalk(text, mode === "send" ? (target.value as Lang) : detectLang(text)),
    };
    if (stale()) return null;
    const done = await translate(request, {
      baseUrl: data.baseUrl,
      model,
      spell: systemSpell,
      signal: controller.signal,
      onPartial: (partial) => {
        if (stale() || !partial.translation) return;
        output.classList.remove("muted");
        say("quick-output", partial.translation);
      },
    });
    if (stale()) return null;
    output.classList.remove("muted");
    say("quick-output", done.translation);
    void emitTo("main", "history-add", {
      at: Date.now(),
      mode,
      source: mode === "send" ? "pt" : done.detected,
      target: request.target,
      text,
      translation: done.translation,
      alternative: done.alternative,
    });
    return done;
  } catch (e) {
    if (stale()) return null;
    say("quick-output", "");
    const message = (e as Error)?.message || String(e);
    say("quick-error", /^(O |Não |Nenhum )/.test(message) ? message : `Não consegui traduzir. Tente de novo. (${message})`);
    return null;
  } finally {
    if (!stale()) running = null;
  }
}

async function received() {
  const mine = turn;
  const text = (await invoke<string>("clipboard_text")).trim().slice(0, 4000);
  if (mine !== turn) return;
  if (!text) return say("quick-error", "Não tem texto copiado. Copie a mensagem com Ctrl+C e use o atalho de novo.");
  say("quick-original", text);
  result = await run(text);
  if (!result) return;
  say("quick-extra", [result.intent, ...result.notes.map((n) => `${n.term}: ${n.meaning}`)].filter(Boolean).join("\n"));
  const lang = result.detected;
  if (lang && lang !== "pt") {
    $("quick-reply").textContent = `Responder em ${LANGUAGES[lang].replace(/ \(.*/, "").toLowerCase()}`;
    $("quick-reply").hidden = false;
    $("quick-hint").textContent = "Enter responde, Esc fecha";
  }
}

function write(lang: Lang) {
  reset("send");
  target.value = lang === "pt" ? "en" : lang;
  input.value = "";
  input.focus();
}

async function send(withSlang: boolean) {
  const text = input.value.trim();
  if (!text) return;
  clearTimeout(closing);
  const done = await run(text);
  if (!done) return;
  const slang = withSlang && splitsSlang({ mode, tone: data.tone, target: target.value as Lang });
  const ready = (slang && done.alternative) || done.translation;
  say("quick-output", ready);
  try {
    await invoke("copy_text", { text: ready });
  } catch {
    return say("quick-error", "Não consegui copiar. Selecione o texto e use Ctrl+C.");
  }
  $("quick-hint").textContent = "Copiado. É só colar no jogo.";
  // Já está escrevendo outra coisa: não fecha na cara da pessoa.
  if (input.value.trim() === text) closing = window.setTimeout(close, 1400);
}

function close() {
  reset(mode);
  void invoke("close_quick");
}

let turn = 0;
async function open(next: Mode) {
  const mine = ++turn;
  reset(next);
  const loaded = await loadData(); // as opções podem ter mudado na janela principal
  if (mine !== turn) return; // o outro atalho foi apertado logo em seguida
  ({ data } = loaded);
  document.documentElement.dataset.theme = data.theme;
  if (next === "send") write(data.send.target);
  else await received();
}

input.oninput = () => clearTimeout(closing);
input.onkeydown = (event) => {
  if (event.key !== "Enter" || event.isComposing) return;
  event.preventDefault();
  event.stopPropagation();
  void send(event.shiftKey);
};
target.onchange = () => {
  void emitTo("main", "quick-target", target.value);
  input.focus();
};
$("quick-reply").onclick = () => result?.detected && write(result.detected);
$("quick-close").onclick = close;
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") close();
  else if (event.key === "Enter" && mode === "received" && !$("quick-reply").hidden) {
    event.preventDefault();
    $("quick-reply").click();
  }
});

await listen<TalkLine[]>("talk", (event) => gotTalk(event.payload));
await listen<Mode>("quick-open", (event) => void open(event.payload));
await open(((await invoke<string>("quick_mode")) || "received") as Mode);
