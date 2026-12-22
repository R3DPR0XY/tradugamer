// Nomes e nicks têm de sair iguais; o modelo varia, então repete: node scripts/nomes.ts
import { translate, type Lang } from "../src/translator.ts";
const cases: [Lang, string, string][] = [
  ["en", "oi 小星, você tá linda hoje, tudo bem?", "小星"], ["es", "小星, bora dançar?", "小星"], ["pl", "boa noite 小雨, dorme bem", "小雨"],
  ["en", "oi StarFox99, chegou cedo hoje", "StarFox99"], ["en", "Oi, Marina! Senti sua falta", "Marina"], ["zh", "oi StarFox99, bora jogar?", "StarFox99"],
];
let ok = 0, n = 0;
for (let i = 0; i < 5; i++) for (const [target, text, name] of cases) {
  const r = await translate({ mode: "send", source: "pt", target, text, tone: "slang", glossary: [] }, { baseUrl: "http://127.0.0.1:11434", model: "gemma4:e2b" });
  n++;
  if (r.translation.includes(name) && (!r.alternative || r.alternative.includes(name))) ok++;
  else console.log(`✖ ${text}\n   T: ${r.translation}\n   A: ${r.alternative}`);
}
console.log(`nomes: ${ok}/${n}`);
