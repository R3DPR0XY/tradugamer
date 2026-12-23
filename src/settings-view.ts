// Tela de configurações. Os modelos vêm do main, que é quem fala com o Ollama.
import { invoke, isTauri } from "@tauri-apps/api/core";
import { $ } from "./dom.ts";
import { listModels } from "./ollama.ts";
import { shortcutFrom } from "./shortcut.ts";
import { DEFAULT_SHORTCUTS, isLocalUrl, type Data } from "./store.ts";

interface Host {
  data: Data;
  persist: () => void;
  /** O endereço mudou: procurar os modelos de novo. */
  reconnect: () => void;
}

export function initSettingsView({ data, persist, reconnect }: Host) {
  const url = $<HTMLInputElement>("base-url");
  const tray = $<HTMLInputElement>("setting-tray");
  const history = $<HTMLInputElement>("setting-history");
  const autostart = $<HTMLInputElement>("setting-autostart");
  const themes = [...document.querySelectorAll<HTMLInputElement>('input[name="theme"]')];
  const keys = { received: $<HTMLButtonElement>("shortcut-received"), send: $<HTMLButtonElement>("shortcut-send") };
  type Which = keyof typeof keys;
  let capturing: Which | null = null;

  const report = (id: string, message: string, bad = false) => {
    $(id).textContent = message;
    $(id).classList.toggle("bad", bad);
  };

  function applyDesktop() {
    document.documentElement.dataset.theme = data.theme;
    if (isTauri()) void invoke("apply_settings", { tray: data.tray, light: data.theme === "light" });
  }

  async function registerShortcuts() {
    if (!isTauri()) return;
    const refused = await invoke<string[]>("set_shortcuts", { ...data.shortcuts });
    report("shortcut-message", refused.length ? `Outro programa já usa ${refused.join(" e ")}. Escolha outra combinação.` : "", true);
  }

  function renderKeys() {
    for (const which of Object.keys(keys) as Which[]) {
      keys[which].textContent = capturing === which ? "Aperte as teclas…" : data.shortcuts[which] || "Sem atalho";
      keys[which].setAttribute("aria-pressed", String(capturing === which));
    }
  }

  function startCapture(which: Which) {
    if (capturing === which) return void stopCapture();
    capturing = which;
    report("shortcut-message", "Use Ctrl ou Alt com outra tecla. Esc cancela e Backspace deixa sem atalho.");
    renderKeys();
    // Com os atalhos ligados, apertar o atual abriria a janelinha em vez de chegar aqui.
    if (isTauri()) void invoke("set_shortcuts", { received: "", send: "" });
  }
  async function stopCapture() {
    if (!capturing) return;
    capturing = null;
    report("shortcut-message", "");
    renderKeys();
    await registerShortcuts();
  }

  document.addEventListener(
    "keydown",
    (event) => {
      if (!capturing) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.code === "Escape") return void stopCapture();
      const next = event.code === "Backspace" ? "" : shortcutFrom(event);
      if (!next && event.code !== "Backspace") return;
      const other: Which = capturing === "send" ? "received" : "send";
      if (next && data.shortcuts[other] === next) return report("shortcut-message", "Essa combinação já está no outro atalho.", true);
      data.shortcuts[capturing] = next;
      persist();
      void stopCapture();
    },
    true,
  );
  for (const which of Object.keys(keys) as Which[]) {
    keys[which].onclick = () => startCapture(which);
    keys[which].onblur = () => void stopCapture();
  }
  $("shortcut-reset").onclick = () => {
    data.shortcuts = { ...DEFAULT_SHORTCUTS };
    persist();
    renderKeys();
    void registerShortcuts();
  };

  /** Só guarda endereço deste PC: nada do que se traduz sai daqui. */
  function saveUrl(): boolean {
    const value = url.value.trim().replace(/\/+$/, "") || "http://localhost:11434";
    if (!isLocalUrl(value)) {
      report("connection-message", "Use um endereço deste PC, como http://localhost:11434.", true);
      return false;
    }
    url.value = value;
    if (value !== data.baseUrl) {
      data.baseUrl = value;
      persist();
      reconnect();
    }
    return true;
  }
  url.onchange = () => void saveUrl();
  $("test-connection").onclick = async () => {
    if (!saveUrl()) return;
    report("connection-message", "Testando…");
    try {
      const count = (await listModels(data.baseUrl)).length;
      report("connection-message", count ? `Funcionando, com ${count} ${count === 1 ? "modelo baixado" : "modelos baixados"}.` : "O Ollama respondeu, mas não tem nenhum modelo baixado.", !count);
      reconnect();
    } catch {
      report("connection-message", "O Ollama não respondeu. Abra o Ollama e teste de novo.", true);
    }
  };

  for (const radio of themes) {
    radio.onchange = () => {
      data.theme = radio.value as Data["theme"];
      persist();
      applyDesktop();
    };
  }
  tray.onchange = () => {
    data.tray = tray.checked;
    persist();
    applyDesktop();
  };
  history.onchange = () => {
    data.keepHistory = history.checked;
    persist();
  };
  autostart.onchange = async () => {
    report("autostart-message", "");
    if (!isTauri()) return;
    const on = autostart.checked;
    autostart.disabled = true;
    await invoke("set_autostart", { on }).catch(() => {});
    await readAutostart();
    if (autostart.checked !== on) report("autostart-message", "O Windows não deixou mudar essa opção.", true);
  };

  /** Quem manda aqui é o Windows: a pessoa pode ter desligado pelo Gerenciador de Tarefas. */
  async function readAutostart() {
    if (!isTauri()) return;
    // Travada até a resposta: um clique no meio seria desfeito por ela.
    autostart.disabled = true;
    autostart.checked = await invoke<boolean>("autostart_enabled");
    autostart.disabled = false;
  }

  async function render() {
    url.value = data.baseUrl;
    tray.checked = data.tray;
    history.checked = data.keepHistory;
    for (const radio of themes) radio.checked = radio.value === data.theme;
    report("connection-message", "");
    renderKeys();
    await readAutostart();
  }

  applyDesktop();
  void registerShortcuts();
  return { render };
}
