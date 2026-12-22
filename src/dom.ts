import { LANGUAGES, type Lang } from "./translator.ts";

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Cria um elemento; o texto sempre entra como texto, nunca como HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function fillLanguages(select: HTMLSelectElement, withAuto: boolean): void {
  if (withAuto) select.add(new Option("Detectar idioma", "auto"));
  for (const [code, name] of Object.entries(LANGUAGES) as [Lang, string][]) select.add(new Option(name, code));
}
