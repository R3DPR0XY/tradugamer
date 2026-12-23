import "@fontsource-variable/onest/wght.css";
import "./styles.css";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { emitTo, listen } from "@tauri-apps/api/event";
import { $, el, fillLanguages } from "./dom.ts";
import { hasEntry } from "./glossary.ts";
import { initGlossaryView } from "./glossary-view.ts";
import { detectLang } from "./language.ts";
import { initHistoryView } from "./history-view.ts";
import { addEntry, recentTalk, type HistoryEntry } from "./history.ts";
import { initImageView } from "./image-view.ts";
import { installOllamaFetch, listModels, pickModel, pickVision, preloadModel, systemSpell, unloadModel, type Model } from "./ollama.ts";
import { initSceneView } from "./scene-view.ts";
import { initSettingsView } from "./settings-view.ts";
import { loadData, saveData, type Data } from "./store.ts";
import { LANGUAGES, splitsSlang, translate, warmUp, type Gender, type Lang, type Mode, type Note, type Tone, type TranslationResult } from "./translator.ts";

installOllamaFetch();
const { data, warning } = await loadData();

const input = $<HTMLTextAreaElement>("input");
const sourceSelect = $<HTMLSelectElement>("source");
const targetSelect = $<HTMLSelectElement>("target");
const modelSelect = $<HTMLSelectElement>("model");
const visionSelect = $<HTMLSelectElement>("vision-model");
const translateButton = $<HTMLButtonElement>("translate");
const swapButton = $<HTMLButtonElement>("swap");
const output = $("output");

// ---------- Erros e persistência ----------

function showError(message: string) {
  $("error").textContent = message;
  $("error").hidden = !message;
}

function persist() {
  saveData(data).catch(() => showError("Não consegui salvar seus dados. Confira o espaço em disco e tente de novo."));
}

// ---------- Estado do Ollama ----------

type Status = "loading" | "ready" | "unloaded" | "off" | "nomodel" | "error";
const STATUS: Record<Status, string> = {
  loading: "Carregando modelo",
  ready: "Pronto",
  unloaded: "Memória livre",
  off: "Ollama desligado",
  nomodel: "Nenhum modelo baixado",
  error: "Falha ao carregar o modelo",
};
let status: Status = "loading";
let model = "";
let models: Model[] = [];
/** Aberto junto com o Windows: não ocupa memória até a primeira tradução. */
let quiet = isTauri() && (await invoke<boolean>("started_minimized"));
let connection = 0;
let idleTimer = 0;
let offTimer = 0;

function setStatus(next: Status) {
  status = next;
  $("status").dataset.state = next;
  $("status-text").textContent = STATUS[next];
  $("retry").hidden = next === "loading" || next === "ready" || next === "unloaded";
  $("unload").hidden = next !== "ready";
  // O Ollama solta o modelo sozinho depois do keep_alive de 30 minutos.
  clearTimeout(idleTimer);
  if (next === "ready") idleTimer = window.setTimeout(() => setStatus("unloaded"), 30 * 60_000);
  $("help-off").hidden = next !== "off";
  clearTimeout(offTimer);
  if (next === "off") offTimer = window.setTimeout(watchOllama, 3000);
  $("help-nomodel").hidden = next !== "nomodel";
  if (running) showWaiting();
}

/** O Ollama demora para abrir: quando ele responder, conecta e retoma a tradução sozinho. */
async function watchOllama() {
  const up = await listModels(data.baseUrl).then(() => true, () => false);
  if (status !== "off") return;
  if (!up) return void (offTimer = window.setTimeout(watchOllama, 3000));
  showError("");
  await connect();
  if (!running && !translation && !$("view-translate").hidden) scheduleRun(0);
}

async function load(name: string) {
  const id = ++connection;
  model = name;
  setStatus("loading");
  try {
    await preloadModel(data.baseUrl, name);
    if (id !== connection) return;
    setStatus("ready");
    if (!running) void warmUp({ text: "oi", source: currentSource(), target: currentTarget(), mode: data.mode, tone: data.tone, glossary: data.glossary, gender: data.gender }, { baseUrl: data.baseUrl, model: name }).catch(() => {});
  } catch {
    if (id === connection) setStatus("error");
  }
}

let connecting: Promise<void> | null = null;
/** Quem pedir a conexão enquanto ela já está em andamento espera a mesma, em vez de recomeçar. */
const connect = () => (connecting ??= findModel().finally(() => (connecting = null)));

/** Descobre os modelos e dispara a pré-carga, sem bloquear a tela. */
async function findModel() {
  const id = ++connection;
  model = "";
  setStatus("loading");
  try {
    models = await listModels(data.baseUrl);
  } catch {
    if (id === connection) setStatus("off");
    return;
  }
  if (id !== connection) return;
  modelSelect.replaceChildren(...models.map((m) => new Option(m.name)));
  visionSelect.replaceChildren(new Option("Automático", ""), ...models.filter((m) => m.vision).map((m) => new Option(m.name)));
  if (!models.length) return setStatus("nomodel");
  modelSelect.value = pickModel(models, data.model);
  visionSelect.value = data.visionModel;
  if (visionSelect.selectedIndex < 0) visionSelect.value = "";
  if (quiet) {
    quiet = false;
    model = modelSelect.value;
    return setStatus("unloaded");
  }
  void load(modelSelect.value);
}

// ---------- Tradução ----------

/** Contexto do pedido que gerou o resultado na tela. */
interface Shown {
  mode: Mode;
  noteLang: Lang | "";
  result: TranslationResult;
}

let running: AbortController | null = null;
let shown: Shown | null = null;
let detected: Lang | "" = "";
let translation = "";
let alternative = "";
/** A tradução na tela é de um texto anterior; fica apagada até a nova começar a chegar. */
let outdated = false;
let autoTimer = 0;
/** Texto e opções da última tradução pedida, para não repetir a mesma. */
let lastRequest = "";

const currentSource = () => data[data.mode].source;
const currentTarget = (): Lang => (data.mode === "send" ? data.send.target : "pt");

function showWaiting() {
  if (translation) return;
  output.textContent = status === "loading" || status === "unloaded" ? "Carregando o modelo. Na primeira vez pode levar mais de um minuto." : "Traduzindo…";
  output.classList.add("muted");
}

function setOutdated(value: boolean) {
  outdated = value;
  $("result").classList.toggle("outdated", value);
}

function setTexts(nextTranslation: string, nextAlternative: string) {
  if (outdated) {
    // Intenção e gírias também eram do texto anterior.
    setOutdated(false);
    shown = null;
    renderDetails();
  }
  translation = nextTranslation;
  alternative = nextAlternative;
  output.textContent = translation;
  output.classList.remove("muted");
  $("copy").hidden = !translation;
  $("alternative").textContent = alternative;
  $("alternative-title").textContent = splitsSlang({ mode: data.mode, tone: data.tone, target: currentTarget(), narration: /^\s*\/(me|do|em|emote)(\s|$)/i.test(input.value) }) ? "Com gírias e siglas" : "Outra versão";
  $("alternative-block").hidden = !alternative;
}

function renderDetails() {
  const corrected = shown?.result.corrected ?? "";
  $("corrected").textContent = corrected;
  $("corrected-block").hidden = !corrected;
  const intent = shown?.mode === "received" ? shown.result.intent : "";
  $("intent").textContent = intent;
  $("intent-block").hidden = !intent;
  const notes = shown?.result.notes ?? [];
  $("notes").replaceChildren(...notes.map((note) => noteRow(note, shown!.noteLang)));
  $("notes-block").hidden = !notes.length;
}

function noteRow(note: Note, lang: Lang | "") {
  const item = el("li");
  item.append(el("strong", "", note.term), el("span", "", note.meaning));
  if (lang) {
    const saved = hasEntry(data.glossary, { term: note.term, lang });
    const button = el("button", "add");
    button.type = "button";
    button.title = saved ? "Já está no glossário" : "Salvar no glossário";
    button.setAttribute("aria-label", `${button.title}: ${note.term}`);
    button.disabled = saved;
    button.onclick = () => {
      data.glossary = [...data.glossary, { term: note.term, meaning: note.meaning, lang }];
      persist();
      renderDetails();
    };
    item.append(button);
  }
  return item;
}

function clearResult() {
  shown = null;
  detected = "";
  setTexts("", "");
  renderDetails();
  renderTabs();
  refresh();
}

function refresh() {
  translateButton.textContent = running ? "Parar" : "Traduzir";
  translateButton.disabled = !running && !input.value.trim();
  output.setAttribute("aria-busy", String(!!running));
  swapButton.disabled = currentSource() === "auto" && !detected;
}

/** Cancela a tradução em andamento; o que já chegou continua na tela. */
function stop() {
  if (!running) return;
  running.abort();
  running = null;
  lastRequest = ""; // não terminou: a mesma frase pode ser pedida de novo
  if (!translation || outdated) clearResult();
  refresh();
}

/**
 * Ajusta modo e idiomas ao que foi digitado ou colado. Mensagem em outro idioma vai para o
 * português; texto em português volta para o idioma em que você estava mandando.
 * Só roda ao digitar: uma escolha feita na mão não é desfeita.
 */
function matchLanguages() {
  const lang = detectLang(input.value);
  if (!lang) return;
  const { source, target } = data.send;
  if (data.mode === "received") {
    if (lang !== "pt") {
      if (data.received.source === "auto" || data.received.source === lang) return;
      data.received.source = lang;
    } else {
      data.mode = "send";
      data.send = { source: "pt", target: target !== "pt" ? target : source !== "auto" && source !== "pt" ? source : "en" };
    }
  } else if (lang === source && lang !== target) return;
  else if (source === "auto" && lang !== target) return;
  else if (lang === "pt") data.send = { source: "pt", target: target !== "pt" ? target : source !== "auto" && source !== "pt" ? source : "en" };
  else if (source === "pt" || source === "auto") {
    data.mode = "received";
    data.received.source = "auto";
  } else data.send = lang === target ? { source: lang, target: source } : { source: lang, target };
  stop();
  clearResult();
  syncControls();
  persist();
}

const requestKey = () =>
  JSON.stringify([input.value.trim(), data.mode, currentSource(), currentTarget(), data.tone, data.gender, model]);

/** Traduz sozinho depois de uma pausa; cada nova tecla recomeça a contagem. */
function scheduleRun(delay: number, typed = false) {
  clearTimeout(autoTimer);
  autoTimer = window.setTimeout(() => {
    if (typed) matchLanguages();
    if (input.value.trim().length > 1 && requestKey() !== lastRequest) void run();
  }, delay);
}

/** Religa se preciso; lança erro com a mensagem pronta para a tela. */
async function ensureModel(): Promise<string> {
  if (!model || status === "off" || status === "error") {
    await connect();
    if (status === "off") throw new Error("O Ollama está desligado. Abra o Ollama e tente de novo.");
    if (status === "nomodel") throw new Error("Nenhum modelo baixado. Rode no terminal: ollama pull gemma4:e2b");
    if (!model) throw new Error("O Ollama ainda está respondendo. Tente de novo em alguns segundos.");
  }
  return model;
}

async function ensureVision(): Promise<string> {
  const name = pickVision(models, data.visionModel, await ensureModel());
  if (!name) throw new Error("Nenhum modelo baixado consegue ler imagem. Rode no terminal: ollama pull gemma4:e2b");
  return name;
}

async function run() {
  const text = input.value.trim();
  clearTimeout(autoTimer);
  if (!text) return;
  running?.abort();
  const controller = new AbortController();
  running = controller;
  const stale = () => running !== controller;
  const mode = data.mode;
  const source = currentSource();
  const target = currentTarget();
  showError("");
  if (translation) setOutdated(true);
  else {
    clearResult();
    showWaiting();
  }
  refresh();

  try {
    await ensureModel();
    if (stale()) return;
    showWaiting();
    lastRequest = requestKey();
    const result = await translate(
      { text, source, target, mode, tone: data.tone, glossary: data.glossary, gender: data.gender, talk: recentTalk(talk, text, mode === "send" ? target : source === "auto" ? detectLang(text) : source) },
      {
        baseUrl: data.baseUrl,
        model,
        spell: systemSpell,
        signal: controller.signal,
        onPartial: (partial) => {
          if (stale()) return;
          if (partial.translation) setTexts(partial.translation, partial.alternative ?? "");
        },
      },
    );
    if (stale()) return;
    detected = result.detected;
    shown = { mode, result, noteLang: mode === "send" ? target : source === "auto" ? result.detected : source };
    setTexts(result.translation, result.alternative);
    renderDetails();
    renderTabs();
    remember({ at: Date.now(), mode, source: source === "auto" ? result.detected : source, target, text, translation: result.translation, alternative: result.alternative });
    connection++; // uma pré-carga ainda pendente não muda mais o estado
    setStatus("ready");
  } catch (e) {
    if (stale()) return;
    lastRequest = "";
    if (!translation || outdated) clearResult();
    const message = (e as Error)?.message || String(e);
    showError(/^(O |Não |Nenhum )/.test(message) ? message : `A tradução foi interrompida. Confira se o Ollama está aberto e tente de novo. (${message})`);
    if (message.startsWith("Não consegui falar")) void connect();
  } finally {
    if (!stale()) {
      running = null;
      refresh();
    }
  }
}

// ---------- Controles ----------

function syncControls() {
  const received = data.mode === "received";
  document.body.dataset.mode = data.mode; // define o lado e a cor do balão
  for (const radio of document.querySelectorAll<HTMLInputElement>('input[name="mode"]')) radio.checked = radio.value === data.mode;
  for (const radio of document.querySelectorAll<HTMLInputElement>('input[name="tone"]')) radio.checked = radio.value === data.tone;
  $<HTMLSelectElement>("gender").value = data.gender;
  sourceSelect.value = currentSource();
  targetSelect.value = currentTarget();
  // O corretor só ajuda no que você escreve; em mensagem recebida, sublinharia tudo.
  updateSpellcheck();
  renderTabs();
  targetSelect.disabled = received;
  input.placeholder = received ? "Mensagem que você recebeu" : "Escreva o que você quer mandar";
}

/** O sublinhado do Windows só conhece português; em outro idioma marcaria tudo de vermelho. */
function updateSpellcheck() {
  const lang = detectLang(input.value) || currentSource();
  input.spellcheck = lang === "pt" || (lang === "auto" && data.mode === "send");
}

const SHORT = { ...LANGUAGES, pt: "Português", en: "Inglês" };

/** Três idiomas à mão de cada lado; os outros ficam na setinha. */
function renderTabs() {
  const sides = [
    { side: "source" as const, select: sourceSelect, value: currentSource() },
    { side: "target" as const, select: targetSelect, value: currentTarget() },
  ];
  for (const { side, select, value } of sides) {
    const fixed = side === "target" && data.mode === "received";
    const list: string[] = data.recent[side];
    // Quem entra pela setinha vai para a frente e o mais antigo sai.
    if (!fixed && !list.includes(value)) list.splice(0, 3, value, ...list.slice(0, 2));
    $(`${side}-tabs`).replaceChildren(
      ...(fixed ? [value] : list).map((code) => {
        const auto = detected && code === value ? `Detectado: ${SHORT[detected].toLowerCase()}` : "Detectar";
        const button = el("button", "", code === "auto" ? auto : SHORT[code as Lang]);
        button.type = "button";
        button.setAttribute("aria-pressed", String(code === value));
        button.onclick = () => {
          if (select.value === code) return;
          select.value = code;
          select.dispatchEvent(new Event("change"));
        };
        return button;
      }),
    );
    select.hidden = fixed;
  }
}

fillLanguages(sourceSelect, true);
fillLanguages(targetSelect, false);

/** Aplica uma mudança de modo ou idioma: cancela o que estiver rodando e salva. */
function change(apply: () => void) {
  stop();
  apply();
  detected = "";
  syncControls();
  persist();
  refresh();
}

for (const radio of document.querySelectorAll<HTMLInputElement>('input[name="mode"]')) {
  radio.onchange = () => {
    change(() => (data.mode = radio.value as Data["mode"]));
    showError("");
    clearResult();
    scheduleRun(0);
  };
}
for (const radio of document.querySelectorAll<HTMLInputElement>('input[name="tone"]')) {
  radio.onchange = () => {
    data.tone = radio.value as Tone;
    persist();
    scheduleRun(0);
  };
}
$<HTMLSelectElement>("gender").onchange = (event) => {
  data.gender = (event.target as HTMLSelectElement).value as Gender;
  persist();
  scheduleRun(0);
};
sourceSelect.onchange = () => {
  change(() => {
    const before = currentSource();
    data[data.mode].source = sourceSelect.value as Lang | "auto";
    // Do mesmo idioma para ele mesmo não há tradução: os lados trocam.
    if (data.mode === "send" && data.send.source === data.send.target) data.send.target = before !== "auto" ? before : data.send.target === "pt" ? "en" : "pt";
  });
  scheduleRun(0);
};
targetSelect.onchange = () => {
  change(() => {
    const before = data.send.target;
    data.send.target = targetSelect.value as Lang;
    if (data.send.source === data.send.target) data.send.source = before;
  });
  scheduleRun(0);
};

swapButton.onclick = () => {
  const source = currentSource();
  const other = source === "auto" ? detected : source;
  if (!other) return;
  clearTimeout(autoTimer);
  const swapped = outdated ? "" : translation;
  const original = input.value;
  change(() => {
    if (data.mode === "received") {
      data.mode = "send";
      data.send.target = other;
    } else {
      data.send = { source: data.send.target, target: other };
    }
  });
  showError("");
  clearResult();
  // Sem tradução ainda, só os idiomas trocam: o texto digitado fica onde está.
  if (swapped) {
    input.value = swapped;
    setTexts(original, "");
    refresh();
  } else scheduleRun(0);
  updateSpellcheck();
};

$("use-corrected").onclick = () => {
  if (!shown?.result.corrected) return;
  input.value = shown.result.corrected;
  shown.result.corrected = undefined;
  lastRequest = requestKey(); // a tradução na tela já é desse texto
  renderDetails();
  input.focus();
};
translateButton.onclick = () => {
  clearTimeout(autoTimer);
  if (running) stop();
  else void run();
};
input.oninput = (event) => {
  refresh();
  updateSpellcheck();
  if (!input.value.trim()) {
    clearTimeout(autoTimer);
    stop();
    lastRequest = "";
    return clearResult();
  }
  if ((event as InputEvent).isComposing) return;
  // Colar já traz o texto pronto; digitando, espera a pausa.
  scheduleRun((event as InputEvent).inputType === "insertFromPaste" ? 0 : 500, true);
};
input.addEventListener("compositionend", () => scheduleRun(500, true));
document.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !$("view-translate").hidden) {
    event.preventDefault();
    void run();
  }
});

async function copy(button: HTMLButtonElement, text: string) {
  try {
    await navigator.clipboard.writeText(text);
    if (button.textContent === "Copiado") return;
    const label = button.textContent;
    button.textContent = "Copiado";
    setTimeout(() => (button.textContent = label), 1500);
  } catch {
    showError("Não consegui copiar. Selecione o texto e use Ctrl+C.");
  }
}
$<HTMLButtonElement>("copy").onclick = (event) => void copy(event.target as HTMLButtonElement, translation);
$<HTMLButtonElement>("copy-alternative").onclick = (event) => void copy(event.target as HTMLButtonElement, alternative);

$("unload").onclick = async () => {
  stop();
  sceneView.stop();
  imageView.stop();
  const id = ++connection;
  try {
    await unloadModel(data.baseUrl, model);
    if (id === connection) setStatus("unloaded");
  } catch {
    showError("Não consegui liberar a memória. Confira se o Ollama está aberto e tente de novo.");
  }
};
$("retry").onclick = () => {
  showError("");
  void connect();
};
modelSelect.onchange = () => {
  data.model = modelSelect.value;
  persist();
  void load(data.model);
};
visionSelect.onchange = () => {
  data.visionModel = visionSelect.value;
  persist();
};

// ---------- Telas ----------

const glossaryView = initGlossaryView(
  () => data.glossary,
  (list) => {
    data.glossary = list;
    persist();
  },
);

const onReady = () => {
  connection++;
  setStatus("ready");
};
const sceneView = initSceneView({
  data,
  persist,
  showError,
  ensureModel,
  isReady: () => status === "ready",
  onReady,
  copy,
});
const imageView = initImageView({ data, showError, ensureVision, onReady, copy, show: () => show("image") });
const settingsView = initSettingsView({ data, persist, reconnect: () => void connect() });
const historyView = await initHistoryView({ showError, copy, reuse });

/** Conversa de agora, para o tradutor entender o contexto. Fica só na memória, mesmo com o histórico desligado. */
let talk: HistoryEntry[] = [];
function remember(entry: Omit<HistoryEntry, "id" | "favorite">) {
  talk = addEntry(talk, entry).slice(0, 20);
  if (data.keepHistory) historyView.add(entry);
}

/** Traz uma tradução do histórico de volta, sem traduzir de novo. */
function reuse(entry: HistoryEntry) {
  clearTimeout(autoTimer);
  change(() => {
    data.mode = entry.mode;
    if (entry.mode === "send") data.send = { source: entry.source || "auto", target: entry.target };
    else data.received.source = entry.source || "auto";
  });
  clearResult();
  input.value = entry.text;
  setTexts(entry.translation, entry.alternative);
  lastRequest = requestKey();
  show("translate");
  refresh();
}

const VIEWS = ["translate", "scene", "image", "history", "glossary", "settings"] as const;
function show(view: (typeof VIEWS)[number]) {
  showError(""); // o aviso era da outra aba
  for (const name of VIEWS) {
    $(`view-${name}`).hidden = name !== view;
    $(`tab-${name}`).setAttribute("aria-current", String(name === view));
  }
  if (view === "glossary") glossaryView.render();
  else if (view === "scene") sceneView.render();
  else if (view === "history") historyView.render();
  else if (view === "settings") void settingsView.render();
  else if (view === "translate") {
    syncControls(); // "Meu personagem" também pode mudar na aba /me
    renderDetails();
  } // o glossário pode ter mudado o "Salvo" das gírias
}
for (const view of VIEWS) $(`tab-${view}`).onclick = () => show(view);

if (isTauri()) {
  // A janelinha dos atalhos não grava nada: manda para cá.
  void listen<Omit<HistoryEntry, "id" | "favorite">>("history-add", (event) => remember(event.payload));
  void listen<{ text: string; other: Lang | "" }>("talk-ask", ({ payload }) => void emitTo("quick", "talk", recentTalk(talk, payload.text, payload.other)));
  void listen<Lang>("quick-target", (event) => {
    data.send.target = event.payload;
    if (data.send.source === event.payload) data.send.source = "pt";
    persist();
    // Mudar o idioma na tela com uma tradução pronta a deixaria no idioma errado.
    if (!input.value.trim()) syncControls();
  });
}

syncControls();
refresh();
showError(warning);
void connect();
