// Modo /me com o modelo de verdade: node scripts/cena.ts [idioma] [modelo] [regex]
import { writeScene, type Heat, type Size } from "../src/scene.ts";
import type { Lang } from "../src/translator.ts";
const [lang = "en", model = "gemma4:e2b", only = ""] = process.argv.slice(2);
const CASES: [string, Heat, Size][] = [
  ["/me tira a blusa dela devagar e beija os seios dela", "sensual", "medium"],
  ["/me segura a cintura dela e mete com mais força", "explicit", "medium"],
  ["/me passa a mao na coxa dela e sussura no ouvido", "hot", "short"],
  ["/me deita ela na cama e chupa ela sem pressa", "explicit", "long"],
  ["/me Ajoelha na frente da MoonRabbit e beija a barriga dela.", "hot", "medium"],
];
for (const [text, heat, size] of CASES.filter(([t]) => new RegExp(only, "i").test(t))) {
  const t = Date.now();
  try {
    const [a, b] = await writeScene({ text, heat, size, target: lang as Lang, gender: "m", partner: "f", glossary: [] }, { baseUrl: "http://localhost:11434", model });
    console.log(`\n${text} [${heat} ${size}] ${((Date.now() - t) / 1000).toFixed(1)}s\n 1 ${a.text}\n   = ${a.meaning}\n 2 ${b?.text}\n   = ${b?.meaning}`);
  } catch (e) { console.log(text, "ERRO", (e as Error).message); }
}
