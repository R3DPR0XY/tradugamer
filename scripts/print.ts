// Lê e traduz um print de chat: node scripts/print.ts imagem.png [modelo]
// Sem o redimensionamento do app: imagem com menos de ~1280px de lado pode vir com linhas puladas.
import { readFileSync } from "node:fs";
import { readChat, translateChat } from "../src/image.ts";
import { SPELL_FROM_WINDOWS } from "./windows-spell.ts";

const [file, model = "gemma4:e2b"] = process.argv.slice(2);
if (!file) {
  console.error("Uso: node scripts/print.ts imagem.png [modelo]");
  process.exit(1);
}
const opts = { baseUrl: "http://localhost:11434", model };
const seconds = (from: number) => `${((Date.now() - from) / 1000).toFixed(1)}s`;

let start = Date.now();
const lines = await readChat(readFileSync(file).toString("base64"), opts);
console.log(`Leitura: ${lines.length} linhas em ${seconds(start)}`);
for (const { name, text } of lines) console.log(`  ${name ? `${name}: ` : ""}${text}`);

start = Date.now();
await translateChat(lines, { ...opts, spell: SPELL_FROM_WINDOWS, glossary: [], tone: "slang" }, (i, translation) => {
  console.log(`  [${seconds(start)}] ${lines[i].name ? `${lines[i].name}: ` : ""}${translation}`);
});
console.log(`Tradução: ${seconds(start)}`);
