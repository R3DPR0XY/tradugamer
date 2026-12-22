// Painel do glossário: lista, busca, formulário, importar e exportar.
import { isTauri } from "@tauri-apps/api/core";
import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";
import { $, el, fillLanguages } from "./dom.ts";
import { cleanEntry, exportGlossary, hasEntry, mergeEntries, parseImport, searchEntries, updateEntry } from "./glossary.ts";
import { LANGUAGES, type GlossaryEntry } from "./translator.ts";

export function initGlossaryView(get: () => GlossaryEntry[], set: (list: GlossaryEntry[]) => void) {
  const form = $<HTMLFormElement>("glossary-form");
  const term = $<HTMLInputElement>("entry-term");
  const meaning = $<HTMLInputElement>("entry-meaning");
  const lang = $<HTMLSelectElement>("entry-lang");
  const search = $<HTMLInputElement>("glossary-search");
  const file = $<HTMLInputElement>("glossary-file");
  let editing: GlossaryEntry | null = null;

  fillLanguages(lang, false);
  lang.value = "en";

  function report(message: string, isError = false) {
    const box = $("glossary-message");
    box.textContent = message;
    box.classList.toggle("error", isError);
  }

  function stopEditing() {
    editing = null;
    form.reset();
    lang.value = "en";
    $("entry-submit").textContent = "Adicionar";
    $("entry-cancel").hidden = true;
  }

  function row(entry: GlossaryEntry) {
    const item = el("li");
    const edit = el("button", "", "Editar");
    const remove = el("button", "", "Excluir");
    edit.type = remove.type = "button";
    edit.setAttribute("aria-label", `Editar ${entry.term}`);
    edit.onclick = () => {
      editing = entry;
      term.value = entry.term;
      meaning.value = entry.meaning;
      lang.value = entry.lang;
      $("entry-submit").textContent = "Salvar alteração";
      $("entry-cancel").hidden = false;
      term.focus();
    };
    // Dois cliques para excluir; sair do botão cancela.
    remove.onclick = () => {
      if (!remove.classList.contains("danger")) {
        remove.classList.add("danger");
        remove.textContent = "Confirmar exclusão";
        return;
      }
      if (editing === entry) stopEditing();
      set(get().filter((e) => e !== entry));
      report(`"${entry.term}" excluído.`);
      render();
      search.focus();
    };
    remove.onblur = () => {
      remove.classList.remove("danger");
      remove.textContent = "Excluir";
    };
    item.append(el("strong", "", entry.term), el("span", "", entry.meaning), el("span", "muted", LANGUAGES[entry.lang]), edit, remove);
    return item;
  }

  function render() {
    const all = get();
    const shown = searchEntries(all, search.value);
    $("glossary-list").replaceChildren(...shown.map(row));
    $("glossary-empty").hidden = shown.length > 0;
    $("glossary-empty").textContent = all.length
      ? "Nada encontrado para essa busca."
      : "Seu glossário está vazio. Adicione um termo acima ou salve uma gíria de uma tradução.";
    $<HTMLButtonElement>("glossary-export").disabled = all.length === 0;
  }

  form.onsubmit = (event) => {
    event.preventDefault();
    const entry = cleanEntry({ term: term.value, meaning: meaning.value, lang: lang.value });
    if (!entry) return report("Preencha o termo e o significado.", true);
    const list = get();
    const next = editing ? updateEntry(list, editing, entry) : hasEntry(list, entry) ? null : [...list, entry];
    if (!next) return report(`"${entry.term}" já existe nesse idioma. Edite o item existente.`, true);
    set(next);
    report(editing ? "Alteração salva." : `"${entry.term}" adicionado.`);
    stopEditing();
    render();
    term.focus();
  };

  $("entry-cancel").onclick = () => {
    stopEditing();
    report("");
  };
  search.oninput = render;

  $("glossary-import").onclick = () => file.click();
  file.onchange = async () => {
    const chosen = file.files?.[0];
    file.value = "";
    if (!chosen) return;
    try {
      const { entries, invalid } = parseImport(await chosen.text());
      const { list, added } = mergeEntries(get(), entries);
      stopEditing();
      set(list);
      const skipped = entries.length - added;
      report(
        `${added} ${added === 1 ? "item entrou" : "itens entraram"} no glossário.` +
          (skipped ? ` Já existiam: ${skipped}.` : "") +
          (invalid ? ` Inválidos, ignorados: ${invalid}.` : ""),
      );
      render();
    } catch (e) {
      report((e as Error).message, true);
    }
  };

  $("glossary-export").onclick = async () => {
    const json = exportGlossary(get());
    const name = "glossario-tradugamer.json";
    try {
      if (!isTauri()) {
        const link = el("a");
        link.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
        link.download = name;
        link.click();
        URL.revokeObjectURL(link.href);
      } else {
        const path = await save({ defaultPath: name, filters: [{ name: "JSON", extensions: ["json"] }] });
        if (!path) return;
        await writeTextFile(path, json);
      }
      report("Glossário exportado.");
    } catch {
      report("Não consegui salvar o arquivo. Escolha outra pasta e tente de novo.", true);
    }
  };

  return { render };
}
