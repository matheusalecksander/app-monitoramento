/** Cliente fetch do BFF. A base vem de `VITE_API_URL`; vazia, usa o proxy `/api` do Vite. */

export type ParametrosApi = Record<string, string | number | undefined | null>;

/** Erro de chamada à API, já com a mensagem amigável em português (a do BFF, quando houver). */
export class ErroDaApi extends Error {
  constructor(
    /** Status HTTP; 0 quando nem chegou ao servidor. */
    readonly status: number,
    /** `parametro_invalido`, `nao_encontrado`, `FONTE_*`, `rede`... */
    readonly codigo: string,
    mensagem: string,
    /** `api` ou o nome da Casa que falhou. */
    readonly fonte: string | null = null,
  ) {
    super(mensagem);
    this.name = 'ErroDaApi';
  }

  /** Erro do cliente (400, 404...): repetir a chamada não adianta. */
  get definitivo(): boolean {
    return this.status >= 400 && this.status < 500 && this.status !== 429;
  }
}

export const MENSAGEM_REDE =
  'Não conseguimos falar com o servidor. Confira sua conexão com a internet e tente de novo.';
export const MENSAGEM_GENERICA = 'Algo deu errado ao buscar os dados. Tente de novo em instantes.';

export function urlDaApi(caminho: string, params?: ParametrosApi): string {
  const base = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');
  const busca = new URLSearchParams();
  for (const [chave, valor] of Object.entries(params ?? {})) {
    if (valor !== undefined && valor !== null && valor !== '') busca.set(chave, String(valor));
  }
  const texto = busca.toString();
  return `${base}${caminho}${texto ? `?${texto}` : ''}`;
}

export async function apiGet<T>(
  caminho: string,
  params?: ParametrosApi,
  sinal?: AbortSignal,
): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(urlDaApi(caminho, params), {
      headers: { Accept: 'application/json' },
      signal: sinal,
    });
  } catch (erro) {
    if (erro instanceof DOMException && erro.name === 'AbortError') throw erro;
    throw new ErroDaApi(0, 'rede', MENSAGEM_REDE);
  }

  let corpo: unknown = null;
  try {
    corpo = await resposta.json();
  } catch {
    // corpo vazio ou não JSON
  }

  if (!resposta.ok) {
    const e = (corpo as { erro?: { codigo?: string; mensagem?: string; fonte?: string } } | null)
      ?.erro;
    throw new ErroDaApi(
      resposta.status,
      e?.codigo ?? 'desconhecido',
      e?.mensagem ?? MENSAGEM_GENERICA,
      e?.fonte ?? null,
    );
  }
  if (corpo === null) throw new ErroDaApi(resposta.status, 'resposta_invalida', MENSAGEM_GENERICA);
  return corpo as T;
}

/** Mensagem amigável de qualquer erro capturado por um hook. */
export function mensagemDoErro(erro: unknown): string {
  return erro instanceof ErroDaApi ? erro.message : MENSAGEM_GENERICA;
}
