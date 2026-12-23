import assert from "node:assert/strict";
import { test } from "node:test";
import { isShortcut, shortcutFrom } from "../src/shortcut.ts";

const press = (code: string, mods = "") => shortcutFrom({ code, ctrlKey: mods.includes("c"), altKey: mods.includes("a"), shiftKey: mods.includes("s") });

test("combinação vira texto na ordem que o Windows espera", () => {
  assert.equal(press("KeyT", "cs"), "Ctrl+Shift+T");
  assert.equal(press("Digit1", "a"), "Alt+1");
  assert.equal(press("F8"), "F8");
});
test("tecla sozinha ou só modificador não vira atalho", () => {
  assert.equal(press("KeyT"), "");
  assert.equal(press("KeyT", "s"), "");
  assert.equal(press("ControlLeft", "c"), "");
  assert.equal(press("KeyC", "c"), "", "copiar continua do Windows");
  assert.equal(press("KeyC", "cs"), "Ctrl+Shift+C");
});
test("valida o que veio do arquivo", () => {
  for (const ok of ["", "Ctrl+Shift+T", "F8", "Alt+Space"]) assert.ok(isShortcut(ok), ok);
  for (const bad of ["Ctrl+", "abc", null, "Shift+Ctrl+T"]) assert.ok(!isShortcut(bad), String(bad));
});
