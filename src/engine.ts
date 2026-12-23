// Conversa com o /api/chat do Ollama: um pedido por vez, sem nunca cortar um no meio.
export interface EngineOptions {
  baseUrl: string;
  model: string;
  signal?: AbortSignal;
}

export interface Chunk {
  message?: { content?: string };
  done?: boolean;
  error?: string;
  eval_count?: number;
  eval_duration?: number;
}

/** Silêncio máximo. O primeiro é maior porque pode incluir carregar o modelo do disco. */
export const LIMITS = { first: 120_000, next: 30_000 };
const STUCK = "O Ollama parou de responder. Clique com o botão direito no ícone dele, perto do relógio, escolha Quit Ollama e abra de novo.";

let last: Promise<unknown> = Promise.resolve();

/**
 * Cancelar pedidos seguidos trava a fila do Ollama (0.40) até ele ser reiniciado. Por isso
 * o signal só solta quem está esperando: o pedido em andamento termina sozinho, o próximo
 * espera por ele, e os que foram cancelados na fila nem são enviados.
 */
export function ollamaChat(opts: EngineOptions, body: Record<string, unknown>, onText?: (raw: string) => void): Promise<{ raw: string; end: Chunk }> {
  const { signal } = opts;
  const job = last.then(() => {
    signal?.throwIfAborted();
    return request(opts, body, (raw) => signal?.aborted || onText?.(raw));
  });
  last = job.catch(() => {});
  if (!signal) return job;
  return new Promise((resolve, reject) => {
    const quit = () => reject(signal.reason);
    if (signal.aborted) quit();
    signal.addEventListener("abort", quit, { once: true });
    job.then(resolve, reject).finally(() => signal.removeEventListener("abort", quit));
  });
}

async function request({ baseUrl, model }: EngineOptions, extra: Record<string, unknown>, onText: (raw: string) => void): Promise<{ raw: string; end: Chunk }> {
  const { options, ...rest } = extra;
  const body: Record<string, unknown> = {
    model,
    stream: true,
    think: false,
    keep_alive: "30m",
    // Mudar o num_ctx entre pedidos faz o Ollama recarregar o modelo. O num_predict segura um modelo em laço.
    options: { num_ctx: 4096, num_predict: 2048, ...(options as object) },
    ...rest,
  };
  const stuck = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const watch = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => stuck.abort(), ms);
  };
  const post = async () => {
    try {
      return await fetch(`${baseUrl.replace(/\/+$/, "")}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: stuck.signal,
      });
    } catch {
      throw new Error("Não consegui falar com o Ollama. Confira se ele está aberto.");
    }
  };

  watch(LIMITS.first);
  try {
    let res = await post();
    if (!res.ok) {
      let message = await res.text();
      if (/think/i.test(message)) {
        // Modelos sem modo de raciocínio podem recusar o parâmetro.
        delete body.think;
        res = await post();
        if (!res.ok) message = await res.text();
      }
      if (!res.ok) {
        if (res.status === 404) throw new Error(`O modelo "${model}" não está baixado. Rode: ollama pull ${model}`);
        throw new Error(`O Ollama devolveu um erro: ${message}`);
      }
    }

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let raw = "";
    let end: Chunk = {};
    const consume = (line: string) => {
      if (!line.trim()) return;
      const chunk: Chunk = JSON.parse(line);
      if (chunk.error) throw new Error(`O Ollama devolveu um erro: ${chunk.error}`);
      raw += chunk.message?.content ?? "";
      if (chunk.done) end = chunk;
    };
    for (;;) {
      const { done, value } = await reader.read();
      watch(LIMITS.next);
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      lines.forEach(consume);
      if (done) break;
      onText(raw);
    }
    consume(buffer);
    return { raw, end };
  } catch (e) {
    throw stuck.signal.aborted ? new Error(STUCK) : e;
  } finally {
    clearTimeout(timer);
  }
}
