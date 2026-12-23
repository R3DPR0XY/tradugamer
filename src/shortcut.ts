// Lê uma combinação de teclas e escreve no formato que o Rust entende ("Ctrl+Shift+T").

type Keys = Pick<KeyboardEvent, "code" | "ctrlKey" | "altKey" | "shiftKey">;

/** Copiar, colar e afins: como atalho global, deixariam de funcionar em todos os programas. */
const TAKEN = /^Ctrl\+[ACVXZYS]$/;

/** Vazio enquanto a combinação não serve: precisa de Ctrl ou Alt, ou ser uma tecla F, para não roubar a digitação. */
export function shortcutFrom({ code, ctrlKey, altKey, shiftKey }: Keys): string {
  const key = /^(?:Key([A-Z])|Digit(\d)|(F(?:[1-9]|1[0-9]|2[0-4]))|(Space|Insert|Home|End|PageUp|PageDown))$/.exec(code)?.slice(1).find(Boolean);
  if (!key) return "";
  if (!ctrlKey && !altKey && !/^F\d/.test(key)) return "";
  if (TAKEN.test([ctrlKey && "Ctrl", altKey && "Alt", shiftKey && "Shift", key].filter(Boolean).join("+"))) return "";
  return [ctrlKey && "Ctrl", altKey && "Alt", shiftKey && "Shift", key].filter(Boolean).join("+");
}

const FORMAT = /^(?:(?:Ctrl\+)?(?:Alt\+)?(?:Shift\+)?)(?:[A-Z]|\d|F\d{1,2}|Space|Insert|Home|End|PageUp|PageDown)$/;
export const isShortcut = (value: unknown): value is string => typeof value === "string" && (value === "" || FORMAT.test(value));
