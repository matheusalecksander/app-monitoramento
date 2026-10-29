export type CodigoErroFonte =
  | 'FONTE_INDISPONIVEL'
  | 'FONTE_TIMEOUT'
  | 'FONTE_SEM_CONEXAO'
  | 'FONTE_NAO_ENCONTRADO'
  | 'FONTE_REQUISICAO_INVALIDA'
  | 'FONTE_RESPOSTA_INVALIDA';

export interface CorpoErro {
  erro: { codigo: CodigoErroFonte; mensagem: string; fonte: string };
}

const MENSAGENS: Record<CodigoErroFonte, (fonte: string) => string> = {
  FONTE_INDISPONIVEL: (f) =>
    `Os dados de ${f} estão temporariamente indisponíveis. Tente novamente em instantes.`,
  FONTE_TIMEOUT: (f) => `${f} demorou demais para responder. Tente novamente em instantes.`,
  FONTE_SEM_CONEXAO: (f) => `Não foi possível conectar a ${f}. Tente novamente em instantes.`,
  FONTE_NAO_ENCONTRADO: (f) => `Não encontramos esse registro em ${f}.`,
  FONTE_REQUISICAO_INVALIDA: (f) => `${f} não aceitou a consulta feita. Revise os filtros.`,
  FONTE_RESPOSTA_INVALIDA: (f) => `${f} enviou uma resposta que não conseguimos interpretar.`,
};

/** Erro de uma fonte externa (Câmara, Senado...). O BFF o converte em resposta 502. */
export class ErroFonte extends Error {
  readonly codigo: CodigoErroFonte;
  readonly fonte: string;
  /** Status HTTP recebido da fonte, quando houve resposta. */
  readonly statusFonte?: number;
  /** Status que o BFF deve devolver ao cliente. */
  readonly statusHttp = 502;

  constructor(
    codigo: CodigoErroFonte,
    fonte: string,
    opcoes: { statusFonte?: number; causa?: unknown; mensagem?: string } = {},
  ) {
    super(opcoes.mensagem ?? MENSAGENS[codigo](fonte), { cause: opcoes.causa });
    this.name = 'ErroFonte';
    this.codigo = codigo;
    this.fonte = fonte;
    this.statusFonte = opcoes.statusFonte;
  }

  paraResposta(): CorpoErro {
    return { erro: { codigo: this.codigo, mensagem: this.message, fonte: this.fonte } };
  }
}
