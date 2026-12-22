// Para testes no Node: chama o mesmo corretor do Windows pelo programa de exemplo em Rust.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import type { SpellChecker } from "../src/spelling.ts";

const exe = fileURLToPath(new URL("../src-tauri/target/debug/examples/spell.exe", import.meta.url));

/** Precisa de: cargo build --example spell */
export const SPELL_FROM_WINDOWS: SpellChecker = async (text, lang) => {
  const { stdout } = await promisify(execFile)(exe, [text, lang === "pt" ? "pt-BR" : lang], { encoding: "utf8" });
  return JSON.parse(stdout);
};
