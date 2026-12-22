// Texto longo: confere se nada se perde e se o contexto do modelo (num_ctx) aguenta. node scripts/longo.ts
import { translate } from "../src/translator.ts";
const base = "/me chega perto dela devagar, sorrindo de canto enquanto segura sua mão com força e olha nos olhos dela. Ela tava linda naquela noite, e ele não conseguia parar de olhar. ";
const varied = "/me entra no quarto sem fazer barulho, fechando a porta atrás de si. Ela estava sentada na beira da cama, lendo um livro. Ele tira o casaco e joga na cadeira, soltando um suspiro cansado. Depois se aproxima devagar, sorrindo de canto. Pega o livro das mãos dela e deixa em cima da mesa. Senta ao lado dela e encosta a testa no ombro dela. O cheiro do cabelo dela lembrava chuva. Lá fora, os carros passavam sem parar. Ele fecha os olhos por um momento, aproveitando o silêncio. Então segura a mão dela com força e fala baixinho que sentiu muita falta dela. ";
const real = globalThis.fetch;
globalThis.fetch = async (...a) => {
  const res = await real(...a);
  const [x, y] = res.body!.tee();
  new Response(y).text().then((t) => { const m = /"prompt_eval_count":(\d+).*"eval_count":(\d+)/.exec(t); if (m) console.log(`  tokens: ${m[1]} + ${m[2]}`); });
  return new Response(x, res);
};
for (const [name, text] of [["curto", "me abraça com mais força"], ["variado", varied + "Sábado."], ["repetido", base.repeat(5) + "Sábado."]]) {
  const t = Date.now(); let first = 0;
  const r = await translate({ mode: "send", source: "pt", target: "en", tone: "slang", glossary: [], gender: "m", text }, { baseUrl: "http://127.0.0.1:11434", model: "gemma4:e2b", onPartial: (p) => { if (!first && p.translation) first = Date.now() - t; } });
  console.log(`${name}: ${text.length} → ${r.translation.length} letras, 1º texto ${first} ms, total ${Date.now() - t} ms, fim: "${r.translation.slice(-60)}", frases ${(r.translation.match(/[.!?](\s|$)/g) ?? []).length} de ${(text.match(/[.!?](\s|$)/g) ?? []).length}`);
}
