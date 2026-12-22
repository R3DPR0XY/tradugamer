// Tela do histórico e gravação em history.json.
import { isTauri } from "@tauri-apps/api/core";
import { BaseDirectory, exists, mkdir, readTextFile, rename, writeTextFile } from "@tauri-apps/plugin-fs";
import { $, el } from "./dom.ts";
import {
  addEntry,
  clearHistory,
  parseHistory,
  removeEntry,
  searchHistory,
  toggleFavorite,
  type HistoryEntry,
  type NewEntry,
} from "./history.ts";
import { LANGUAGES } from "./translator.ts";

const FILE = "history.json";
const appData = { baseDir: BaseDirectory.AppData };
const PAGE = 100;

async function loadHistory(): Promise<{ list: HistoryEntry[]; warning: string }> {
  let text: string | null = null;
  try {
    if (!isTauri()) text = localStorage.getItem(FILE);
    else if (await exists(FILE, appData)) text = await readTextFile(FILE, appData);
    return { list: parseHistory(text === null ? [] : JSON.parse(text)), warning: "" };
  } catch {
    let warning = "Não consegui ler seu histórico. Ele começa vazio.";
    // Guarda uma cópia antes que o próximo salvamento sobrescreva o arquivo.
    if (text !== null && isTauri()) {
      try {
        await writeTextFile(`${FILE}.bak`, text, appData);
        warning += ` O arquivo antigo foi copiado para ${FILE}.bak na pasta de dados do app.`;
      } catch {
        warning += " Não consegui fazer uma cópia do arquivo antigo.";
      }
    }
    return { list: [], warning };
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Grava em fila, via arquivo temporário, como em store.ts. */
function saveHistory(list: HistoryEntry[]): Promise<void> {
  const text = JSON.stringify(list);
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

function when(at: number): string {
  const date = new Date(at);
  const now = new Date();
  const time = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return `hoje ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `ontem ${time}`;
  const year = date.getFullYear() === now.getFullYear() ? undefined : "numeric";
  return `${date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year })} ${time}`;
}

export async function initHistoryView(host: {
  showError(message: string): void;
  copy(button: HTMLButtonElement, text: string): Promise<void>;
  /** Abre o item no tradutor. */
  reuse(entry: HistoryEntry): void;
}) {
  const search = $<HTMLInputElement>("history-search");
  const favorites = $<HTMLButtonElement>("history-favorites");
  const clear = $<HTMLButtonElement>("history-clear");
  let { list, warning } = await loadHistory();
  if (warning) host.showError(warning);
  let limit = PAGE;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function set(next: HistoryEntry[]) {
    list = next;
    saveHistory(list).catch(() => host.showError("Não consegui salvar o histórico."));
    if (!$("view-history").hidden) render();
  }

  function disarm() {
    clearTimeout(timer);
    clear.classList.remove("danger");
    clear.textContent = "Limpar histórico";
  }

  function button(text: string, onclick: (self: HTMLButtonElement) => void) {
    const b = el("button", "", text);
    b.type = "button";
    b.onclick = () => onclick(b);
    return b;
  }

  function row(entry: HistoryEntry) {
    const item = el("li");
    item.dataset.id = entry.id;
    const label = entry.favorite ? "Tirar dos favoritos" : "Favoritar";
    const favorite = button("", () => {
      set(toggleFavorite(list, entry.id));
      // A lista é refeita: devolve o foco ao mesmo botão.
      const again = [...$("history-list").children].find((li) => (li as HTMLElement).dataset.id === entry.id);
      (again?.querySelector<HTMLButtonElement>(".favorite") ?? favorites).focus();
    });
    favorite.className = "favorite";
    favorite.title = label;
    favorite.setAttribute("aria-label", label);
    favorite.setAttribute("aria-pressed", String(entry.favorite));
    const actions = el("div", "history-actions");
    actions.append(
      favorite,
      button("Copiar", (self) => void host.copy(self, entry.translation)),
      button("Abrir", () => host.reuse(entry)),
      button("Apagar", () => {
        set(removeEntry(list, entry.id));
        search.focus();
      }),
    );
    const meta =
      entry.mode === "send" ? `Vou mandar para ${LANGUAGES[entry.target].replace(/ \(.*\)/, "").toLowerCase()}` : "Recebi";
    item.append(
      el("p", "history-text muted", entry.text),
      el("p", "history-translation", entry.translation),
      el("p", "history-meta muted", `${meta}, ${when(entry.at)}`),
      actions,
    );
    return item;
  }

  function render() {
    const onlyFavorites = favorites.getAttribute("aria-pressed") === "true";
    const shown = searchHistory(list, search.value, onlyFavorites);
    const rows = shown.slice(0, limit).map(row);
    if (shown.length > limit) {
      const more = button("Mostrar mais", () => {
        limit += PAGE;
        render();
      });
      more.className = "history-more";
      const item = el("li");
      item.append(more);
      rows.push(item);
    }
    $("history-list").replaceChildren(...rows);
    $("history-empty").hidden = shown.length > 0;
    $("history-empty").textContent = !list.length
      ? "Nada no histórico ainda. Suas traduções aparecem aqui."
      : onlyFavorites && !list.some((e) => e.favorite)
        ? "Você ainda não tem favoritos."
        : "Nada encontrado para essa busca.";
    clear.disabled = !list.some((e) => !e.favorite);
    if (clear.disabled) disarm();
  }

  search.oninput = () => {
    limit = PAGE;
    render();
  };
  favorites.onclick = () => {
    favorites.setAttribute("aria-pressed", String(favorites.getAttribute("aria-pressed") !== "true"));
    limit = PAGE;
    render();
  };
  // Dois cliques para apagar; depois de 4 s o botão volta ao normal.
  clear.onclick = () => {
    if (!clear.classList.contains("danger")) {
      clear.classList.add("danger");
      clear.textContent = "Apagar tudo? Favoritos ficam";
      timer = setTimeout(disarm, 4000);
      return;
    }
    disarm();
    set(clearHistory(list));
  };

  render();

  return {
    add: (entry: NewEntry) => set(addEntry(list, entry)),
    render,
  };
}
