import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { ZodError } from 'zod';
import { ClienteCamara } from './clients/camara/index.js';
import { criarClienteSenadoHttp } from './clients/senado/index.js';
import { lerConfig, type Config } from './config.js';
import { ErroApi } from './http/erro-api.js';
import { ErroFonte } from './http/erros.js';
import { registrarRotas } from './rotas/index.js';
import { criarServicos, type Clientes } from './servicos/index.js';

export interface OpcoesApp {
  logger?: boolean;
  /** Clientes das Casas (injetáveis nos testes); por padrão, os clientes HTTP reais. */
  clientes?: Clientes;
  config?: Config;
  /** Relógio injetável (testes). */
  agora?: () => Date;
}

const MB = 1024 * 1024;

function criarClientesReais(config: Config): Clientes {
  // Há uma instância de ClienteHttp por fonte: o orçamento total de cache é dividido entre elas.
  const maxBytesCache = Math.max(1, Math.floor((config.cacheMaxMb * MB) / 2));
  const httpOpcoes = { userAgent: config.userAgent, maxBytesCache };
  return {
    camara: new ClienteCamara({ ttl: config.ttl, httpOpcoes }),
    senado: criarClienteSenadoHttp({ ttl: config.ttl, httpOpcoes }),
  };
}

const erroPadrao = (codigo: string, mensagem: string) => ({
  erro: { codigo, mensagem, fonte: 'api' },
});

export async function criarApp(opcoes: OpcoesApp = {}): Promise<FastifyInstance> {
  const config = opcoes.config ?? lerConfig();
  const agora = opcoes.agora ?? (() => new Date());
  const app = Fastify({
    logger: opcoes.logger ?? false,
    // A API roda atrás do proxy do Railway: sem isso `req.ip` seria sempre o do proxy e o rate
    // limit trataria todos os usuários como um só. Confia só nos saltos configurados, para o
    // cliente não driblar o limite forjando IPs no início do `X-Forwarded-For`.
    trustProxy: (_endereco, salto) => salto < config.trustProxyHops,
  });
  await app.register(cors, { origin: true });
  await app.register(rateLimit, {
    max: config.rateLimit.max,
    timeWindow: config.rateLimit.janelaMs,
    errorResponseBuilder: (_req, contexto) => ({
      statusCode: contexto.statusCode,
      ...erroPadrao(
        'limite_excedido',
        'Muitas consultas em pouco tempo. Aguarde um instante e tente de novo.',
      ),
    }),
  });

  app.setNotFoundHandler((_req, resposta) =>
    resposta
      .status(404)
      .send(erroPadrao('nao_encontrado', 'Essa rota não existe. Confira o endereço consultado.')),
  );

  app.setErrorHandler((erro: unknown, req, resposta) => {
    if (erro instanceof ErroApi) {
      return resposta.status(erro.statusHttp).send(erro.paraResposta());
    }
    if (erro instanceof ErroFonte) {
      req.log.warn({ err: erro, fonte: erro.fonte }, 'falha em fonte externa');
      return resposta.status(erro.statusHttp).send(erro.paraResposta());
    }
    if (erro instanceof ZodError) {
      return resposta
        .status(400)
        .send(erroPadrao('parametro_invalido', erro.issues[0]?.message ?? 'Parâmetros inválidos.'));
    }
    // Resposta pronta do rate-limit.
    const status = (erro as { statusCode?: number }).statusCode;
    if (status === 429) {
      return resposta
        .status(429)
        .send(
          erroPadrao(
            'limite_excedido',
            'Muitas consultas em pouco tempo. Aguarde um instante e tente de novo.',
          ),
        );
    }
    if (status && status >= 400 && status < 500) {
      return resposta
        .status(status)
        .send(erroPadrao('parametro_invalido', 'A requisição enviada é inválida.'));
    }
    req.log.error(erro);
    return resposta.status(500).send({
      erro: { codigo: 'ERRO_INTERNO', mensagem: 'Algo deu errado. Tente novamente.', fonte: 'api' },
    });
  });

  app.get('/api/health', { config: { rateLimit: false } }, async () => ({ status: 'ok' }));

  const servicos = criarServicos({
    clientes: opcoes.clientes ?? criarClientesReais(config),
    agora,
    aoFalhar: (casa, erro) => app.log.warn({ err: erro, casa }, 'Casa indisponível; aviso enviado'),
  });
  registrarRotas(app, servicos, agora);

  return app;
}
