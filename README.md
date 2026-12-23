# Tradugamer

Tradutor de chat para quem joga com gente de outros países. Ele adapta gírias, palavrões e siglas em vez de traduzir ao pé da letra, e roda inteiro no seu PC com [Ollama](https://ollama.com): sem conta, sem API paga e sem telemetria.

![Tela principal do Tradugamer](docs/tradutor.png)

## O que ele faz

- **Vou mandar:** você escreve em português e recebe duas versões, uma limpa e outra com gírias e siglas ("volto logo" vira "be right back" e "brb"). Tem os tons gíria, casual, neutro e formal.
- **Recebi:** traduz para o português e explica as gírias e a intenção da pessoa.
- **Atalhos no jogo:** traduza o que copiou ou escreva uma resposta sem sair do jogo.
- **Print:** cole um print do chat e veja cada mensagem traduzida, com o nome de quem falou.
- **Modo /me:** melhora a escrita e os detalhes de ações de roleplay, de luta e comédia a romance, seguindo o que você escreveu. Pode gerar texto adulto, então essa aba é só para maiores de 18 anos.
- **Histórico, favoritos e glossário** próprio, com importar e exportar.
- Corrige erros de digitação, detecta o idioma e mantém seus nicks e minúsculas como você escreveu.

| Janelinha dos atalhos | Tradução de print |
|---|---|
| ![Janelinha com uma mensagem traduzida](docs/janelinha.png) | ![Print de um chat em inglês traduzido](docs/print.png) |

## Idiomas

O Tradugamer tem estes 9 idiomas:

| Idioma | Situação |
|---|---|
| Português (Brasil) | A interface e as explicações são neste idioma |
| Inglês (EUA) | O mais testado e o melhor resultado |
| Espanhol | Bom, às vezes um pouco formal |
| Francês, italiano, alemão | Bons no chat; o alemão é fraco no modo /me |
| Russo, polonês, chinês simplificado | Bons no chat; dicionários de gíria menores |

**Outros idiomas não estão incluídos.** Se você fala um deles, dá para adicionar: veja [como contribuir](CONTRIBUTING.md#adicionar-um-idioma). Só o inglês e o espanhol foram bastante usados em conversas; correções de nativos ajudam muito em todos.

## Instalar (Windows 10 e 11)

1. Instale o [Ollama](https://ollama.com/download/windows) e deixe ele aberto.
2. Abra o PowerShell e baixe o modelo (cerca de 4,6 GB):

   ```powershell
   ollama pull gemma4:e2b
   ```

3. Baixe o instalador em [Releases](https://github.com/R3DPR0XY/tradugamer/releases/latest) e abra.

O instalador não é assinado, por isso o Windows pode mostrar "O Windows protegeu o computador". Se você confia no projeto, clique em **Mais informações** e em **Executar assim mesmo**. Se preferir, [compile você mesmo](CONTRIBUTING.md#rodar-o-projeto).

Uma placa de vídeo com 6 GB ou mais deixa a tradução rápida. Sem placa também funciona, só que mais devagar.

Se a tradução demorar com o jogo aberto, limite o FPS do jogo (por exemplo, em 60). Sem limite, ele ocupa a placa inteira e o tradutor fica esperando.

## Atalhos

| Atalho | O que faz |
|---|---|
| `Ctrl+Shift+T` | Abre uma janelinha com a tradução do texto que você copiou |
| `Ctrl+Shift+Y` | Abre a janelinha para escrever. `Enter` traduz e copia, `Shift+Enter` copia com gírias |
| `Enter` numa mensagem recebida | Responde no idioma da pessoa |
| `Esc` | Fecha a janelinha e volta para o jogo |
| `Ctrl+Enter` | Traduz na janela principal |

Os dois primeiros funcionam em qualquer programa enquanto o Tradugamer estiver aberto, e dá para trocar nas configurações. `Ctrl+Shift+T` também reabre abas no navegador; se você usa isso, escolha outra combinação. A janelinha aparece por cima de jogos em janela ou em tela cheia sem borda. Em tela cheia exclusiva, o jogo pode cobrir.

## Modelos

O `gemma4:e2b` é o que foi testado, e ele também lê prints. Modelos maiores costumam errar menos, mas pedem mais memória de vídeo. Se um modelo suavizar palavrões, procure uma versão "abliterated" dele no [site do Ollama](https://ollama.com/search?q=abliterated). O modelo é escolhido nas configurações.

## Limites

É um modelo pequeno rodando em casa: às vezes ele erra o sentido ou inventa um detalhe. Confira antes de mandar algo importante. Em prints, recorte só o chat (`Win+Shift+S`): numa imagem da tela inteira ele pula mensagens. Nicks com letras parecidas, como `l` e `I`, podem sair trocados.

## Privacidade

O app só fala com o Ollama do seu próprio PC. Histórico, glossário e configurações ficam em `%APPDATA%\com.tradugamer.app`. Dá para desligar e apagar o histórico dentro do app.

## Contribuir

O código é aberto: use, mude e distribua como quiser. Gírias novas, idiomas, correções e ideias são bem-vindos. Comece pelo [guia de contribuição](CONTRIBUTING.md).

## Licença

[MIT](LICENSE). A fonte Onest usa a [SIL Open Font License](https://openfontlicense.org).
