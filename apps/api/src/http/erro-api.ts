export type CodigoErroApi = 'parametro_invalido' | 'nao_encontrado' | 'limite_excedido';

/** Erro de uso da própria API (parâmetro inválido, id inexistente). Resposta no formato padrão, com `fonte: 'api'`. */
export class ErroApi extends Error {
  constructor(
    readonly statusHttp: number,
    readonly codigo: CodigoErroApi | string,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = 'ErroApi';
  }

  paraResposta() {
    return { erro: { codigo: this.codigo, mensagem: this.message, fonte: 'api' } };
  }
}

export const parametroInvalido = (mensagem: string) =>
  new ErroApi(400, 'parametro_invalido', mensagem);

export const naoEncontrado = (mensagem: string) => new ErroApi(404, 'nao_encontrado', mensagem);
