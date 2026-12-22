// Aba de print: recebe a imagem (colar, soltar ou escolher) e mostra o chat traduzido.
import { $, el } from "./dom.ts";
import { readChat, translateChat, type ChatLine } from "./image.ts";
import { systemSpell } from "./ollama.ts";
import type { Data } from "./store.ts";

interface Host {
  data: Data;
  showError: (message: string) => void;
  /** Garante o Ollama ligado e devolve um modelo que enxerga; lança erro com a mensagem pronta. */
  ensureVision: () => Promise<string>;
  onReady: () => void;
  copy: (button: HTMLButtonElement, text: string) => Promise<void>;
  /** Abre esta aba. */
  show: () => void;
}

// O modelo gasta mais "olhos" quanto maior a imagem, até perto de 1280px. Abaixo disso ele
// pula linhas, mesmo em print pequeno e nítido; por isso os pequenos também são ampliados.
const SIDE = 1280;

export function initImageView({ data, showError, ensureVision, onReady, copy, show }: Host) {
  const drop = $("image-drop");
  const preview = $<HTMLImageElement>("image-preview");
  const hint = $("image-hint");
  const pick = $<HTMLButtonElement>("image-pick");
  const input = $<HTMLInputElement>("image-file");
  const button = $<HTMLButtonElement>("image-run");
  const output = $("image-output");
  const copyButton = $<HTMLButtonElement>("image-copy");
  let running: AbortController | null = null;
  let image = "";
  let large = false;
  let opened = 0;
  let result = "";

  function refresh() {
    button.textContent = running ? "Parar" : "Ler de novo";
    button.disabled = !running && !image;
    copyButton.hidden = !result;
    output.setAttribute("aria-busy", String(!!running));
  }
  function row({ name, text }: ChatLine) {
    const box = el("div", "message line");
    if (name) {
      const title = el("p", "line-name");
      title.append(el("strong", "", name));
      box.append(title);
    }
    const original = el("p", "text muted", text);
    const bubble = el("p", "text bubble", "…");
    box.append(original, bubble);
    return { box, original, bubble };
  }

  async function run() {
    if (!image) return;
    running?.abort();
    const controller = new AbortController();
    running = controller;
    result = "";
    showError("");
    output.replaceChildren(el("p", "muted", "Lendo o print…"));
    refresh();
    try {
      const model = await ensureVision();
      if (running !== controller) return;
      const opts = { baseUrl: data.baseUrl, model, signal: controller.signal };
      const lines = await readChat(image, opts);
      if (running !== controller) return;
      onReady();
      const rows = lines.map(row);
      output.replaceChildren(...rows.map((r) => r.box));
      // Na tela inteira o chat fica miúdo demais para o modelo.
      if (large) output.append(el("p", "muted", "Faltou mensagem? Recorte só o chat (Win+Shift+S) e cole de novo."));
      const done: string[] = [];
      await translateChat(
        lines,
        { ...opts, spell: systemSpell, glossary: data.glossary, tone: data.tone, gender: data.gender },
        (i, translation) => {
          if (running !== controller) return;
          const { name, text } = lines[i];
          rows[i].bubble.textContent = translation;
          if (translation === text) rows[i].original.remove();
          done.push(name ? `${name}: ${translation}` : translation);
          result = done.join("\n");
          refresh();
        },
      );
    } catch (e) {
      if (running !== controller) return;
      output.replaceChildren();
      result = "";
      const message = (e as Error)?.message || String(e);
      showError(/^(O |Não |Nenhum )/.test(message) ? message : `Não consegui terminar. Confira se o Ollama está aberto e tente de novo. (${message})`);
    } finally {
      if (running === controller) {
        running = null;
        refresh();
      }
    }
  }
  function stop() {
    if (!running) return;
    running.abort();
    running = null;
    result = "";
    output.replaceChildren();
    refresh();
  }

  async function open(file: Blob) {
    const turn = ++opened;
    let url: string;
    let side: number;
    try {
      const bitmap = await createImageBitmap(file);
      side = Math.max(bitmap.width, bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round((bitmap.width * SIDE) / side));
      canvas.height = Math.max(1, Math.round((bitmap.height * SIDE) / side));
      const context = canvas.getContext("2d")!;
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      url = canvas.toDataURL("image/png");
    } catch {
      if (turn === opened) showError("Não consegui abrir essa imagem.");
      return;
    }
    if (turn !== opened) return; // chegou outra imagem enquanto esta era preparada
    stop();
    image = url.slice(url.indexOf(",") + 1);
    large = side > 1600;
    preview.src = url;
    preview.hidden = false;
    hint.hidden = true;
    await run();
  }

  const isImage = (file: File) => file.type.startsWith("image/");
  const receive = (file: Blob) => {
    show();
    void open(file);
  };

  document.addEventListener("paste", (event) => {
    const clipboard = event.clipboardData;
    const file = [...(clipboard?.files ?? [])].find(isImage);
    if (!file) return;
    // Office e afins copiam texto junto com uma foto dele: num campo de texto, vale o texto.
    const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
    if (typing && clipboard!.getData("text/plain")) return;
    event.preventDefault();
    receive(file);
  });
  const hasFiles = (event: DragEvent) => !!event.dataTransfer?.types.includes("Files");
  document.addEventListener("dragover", (event) => {
    // Sem isso o webview abre o arquivo no lugar do app.
    if (hasFiles(event)) event.preventDefault();
  });
  document.addEventListener("drop", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    const file = [...event.dataTransfer!.files].find(isImage);
    if (file) receive(file);
    else showError("Esse arquivo não é uma imagem. Solte um print em PNG ou JPG.");
  });

  pick.onclick = () => input.click();
  input.onchange = () => {
    const file = input.files?.[0];
    input.value = ""; // permite escolher o mesmo arquivo de novo
    if (file) void open(file);
  };
  button.onclick = () => (running ? stop() : void run());
  copyButton.onclick = () => void copy(copyButton, result);
  drop.ondragenter = () => drop.classList.add("over");
  drop.ondragleave = (event) => {
    if (!drop.contains(event.relatedTarget as Node | null)) drop.classList.remove("over");
  };
  document.addEventListener("drop", () => drop.classList.remove("over"));
  refresh();
  return { stop, open };
}
