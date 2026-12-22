# Como contribuir

Toda ajuda vale: gíria nova, tradução estranha que você encontrou, idioma novo ou código. Se não programa, [abra uma issue](https://github.com/R3DPR0XY/tradugamer/issues/new) com a frase original, o que saiu e o que deveria sair.

Não cole conversas com o nome ou o nick de outras pessoas.

## Rodar o projeto

Você precisa do [Node.js 24](https://nodejs.org) ou mais novo, do [Rust](https://rustup.rs), das [ferramentas C++ do Visual Studio](https://tauri.app/start/prerequisites/#windows) e do [Ollama](https://ollama.com) com o `gemma4:e2b`.

```powershell
npm install
```

```powershell
npm run tauri dev
```

Para gerar o instalador, que sai em `src-tauri/target/release/bundle/nsis`:

```powershell
npm run tauri build
```

## Onde fica cada coisa

| Arquivo | Conteúdo |
|---|---|
| `src/slang-data.ts` | Dicionário de gírias, uma por linha: `termo=significado em português` |
| `src/idioms-data.ts` | Expressões inteiras |
| `src/shorthand.ts` | Siglas da versão com gírias, como `brb` |
| `src/translator.ts` | Instruções para o modelo e correções depois da resposta |
| `src/scene.ts` | Modo /me |
| `src/image.ts` | Leitura de prints |
| `src/quick.ts` | Janelinha dos atalhos |
| `src-tauri/src/desktop.rs` | Atalhos globais, bandeja e início com o Windows |

O modelo é pequeno e às vezes ignora instruções. Um bom exemplo no prompt ajuda mais que uma regra, e o que não pode falhar é corrigido por código.

## Adicionar um idioma

1. Coloque o código e o nome em `LANGUAGES`, em `src/translator.ts`.
2. Rode `npx tsc --noEmit`. O TypeScript aponta quase todos os lugares que faltam: exemplos, dicionário, detecção e siglas.
3. Preencha com frases que um nativo escreveria num chat, não com tradução literal.
4. Coloque o idioma em `SPELL_TAGS`, em `src/ollama.ts`, e umas frases em `tests/language.test.ts`.

## Testar

```powershell
npm test
```

Esses testes não usam o modelo. Para conferir traduções de verdade, com o Ollama aberto:

```powershell
node scripts/quality.ts
```

O modelo varia um pouco a cada vez, então uma ou outra falha nesse segundo teste é normal. Se a sua mudança piorou o total, vale investigar.

## Mandar a mudança

Faça um fork, crie uma branch, confira se `npm test` e `npm run build` passam e abra um pull request contando o que mudou. Ao contribuir, você concorda em publicar sua parte sob a licença MIT.
