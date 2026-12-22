// Tela do modo /me. Só o que é dela; conexão e gravação vêm do main.
import { $, el } from "./dom.ts";
import { systemSpell } from "./ollama.ts";
import { writeScene, type Heat, type SceneVersion, type Size } from "./scene.ts";
import { LANGUAGES, type Gender, type Lang } from "./translator.ts";
import type { Data } from "./store.ts";

interface Host {
  data: Data;
  persist: () => void;
  showError: (message: string) => void;
  /** Garante o Ollama ligado e devolve o modelo; lança erro com a mensagem pronta. */
  ensureModel: () => Promise<string>;
  /** O modelo já está na memória? Se não, a primeira cena demora. */
  isReady: () => boolean;
  onReady: () => void;
  copy: (button: HTMLButtonElement, text: string) => Promise<void>;
}

export function initSceneView({ data, persist, showError, ensureModel, isReady, onReady, copy }: Host) {
  const input = $<HTMLTextAreaElement>("scene-input");
  const button = $<HTMLButtonElement>("scene-run");
  const output = $("scene-output");
  const target = $<HTMLSelectElement>("scene-target");
  const gender = $<HTMLSelectElement>("scene-gender");
  const partner = $<HTMLSelectElement>("scene-partner");
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[name="scene-heat"], input[name="scene-size"]')];
  let running: AbortController | null = null;

  target.replaceChildren(...Object.entries(LANGUAGES).map(([code, name]) => new Option(name, code)));

  function sync() {
    target.value = data.scene.target;
    gender.value = data.gender;
    partner.value = data.scene.partner;
    for (const r of radios) r.checked = r.value === (r.name === "scene-heat" ? data.scene.heat : data.scene.size);
  }
  function refresh() {
    button.textContent = running ? "Parar" : "Escrever";
    button.disabled = !running && !input.value.trim();
    output.setAttribute("aria-busy", String(!!running));
  }
  function card({ text, meaning }: SceneVersion, title: string) {
    const box = el("div", "message");
    if (title) box.append(el("h2", "", title));
    box.append(el("p", "text bubble", text));
    if (meaning) box.append(el("p", "text muted", meaning));
    const copyButton = el("button", "icon icon-copy", "Copiar");
    copyButton.type = "button";
    copyButton.onclick = () => void copy(copyButton, text);
    box.append(copyButton);
    return box;
  }

  async function run() {
    const text = input.value.trim();
    if (!text) return;
    running?.abort();
    const controller = new AbortController();
    running = controller;
    showError("");
    output.replaceChildren(el("p", "muted", isReady() ? "Escrevendo…" : "Carregando o modelo. Na primeira vez pode levar mais de um minuto."));
    refresh();
    try {
      const model = await ensureModel();
      if (running !== controller) return;
      const versions = await writeScene(
        { text, ...data.scene, gender: data.gender, glossary: data.glossary },
        {
          baseUrl: data.baseUrl,
          model,
          spell: systemSpell,
          signal: controller.signal,
          onPartial: (partial) => {
            if (running === controller && partial) output.replaceChildren(el("p", "text bubble", partial));
          },
        },
      );
      if (running !== controller) return;
      output.replaceChildren(...versions.map((v, i) => card(v, i ? "Outra versão" : "")));
      onReady();
    } catch (e) {
      if (running !== controller) return;
      output.replaceChildren();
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
    output.replaceChildren();
    refresh();
  }

  button.onclick = () => (running ? stop() : void run());
  input.oninput = refresh;
  input.onkeydown = (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void run();
    }
  };
  target.onchange = () => ((data.scene.target = target.value as Lang), persist());
  gender.onchange = () => ((data.gender = gender.value as Gender), persist());
  partner.onchange = () => ((data.scene.partner = partner.value as Gender), persist());
  for (const r of radios) {
    r.onchange = () => {
      if (r.name === "scene-heat") data.scene.heat = r.value as Heat;
      else data.scene.size = r.value as Size;
      persist();
    };
  }
  refresh();
  return { render: sync, stop };
}
