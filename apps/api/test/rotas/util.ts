import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { vi } from 'vitest';
import { criarApp } from '../../src/app.js';
import { lerConfig } from '../../src/config.js';
import {
  normalizarEvento,
  normalizarItemPauta,
  normalizarOrientacao,
  normalizarProposicao,
  normalizarVotacao as normalizarVotacaoCamara,
  normalizarVoto as normalizarVotoCamara,
} from '../../src/clients/camara/normalizadores.js';
import type {
  EventoCamaraDto,
  ItemPautaCamaraDto,
  OrientacaoCamaraDto,
  VotacaoCamaraDto,
  VotoCamaraDto,
} from '../../src/clients/camara/tipos.js';
import {
  normalizarVotacao as normalizarVotacaoSenado,
  normalizarVotos as normalizarVotosSenado,
} from '../../src/clients/senado/normalizadores.js';
import type { VotacaoSenadoDto } from '../../src/clients/senado/tipos.js';
import type { Casa, Parlamentar } from '../../src/dominio/tipos.js';
import { ErroFonte } from '../../src/http/erros.js';
import type { Clientes } from '../../src/servicos/clientes.js';

/** Hoje nos testes: 2026-10-29, meio-dia em Brasília. */
export const AGORA = new Date('2026-10-29T15:00:00Z');

function ler<T>(pasta: 'camara' | 'senado', nome: string): T {
  const url = new URL(`../fixtures/${pasta}/${nome}.json`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), 'utf-8')) as T;
}
export const dadosCamara = <T>(nome: string): T => ler<{ dados: T }>('camara', nome).dados;
export const fixtureSenado = <T>(nome: string): T => ler<T>('senado', nome);

// Modelos de domínio montados a partir das fixtures gravadas.
export const eventosCamara = () =>
  dadosCamara<EventoCamaraDto[]>('eventos').map((d) => normalizarEvento(d));
export const votosCamara = () =>
  dadosCamara<VotoCamaraDto[]>('votacao-votos').map(normalizarVotoCamara);
export const orientacoesCamara = () =>
  dadosCamara<OrientacaoCamaraDto[]>('votacao-orientacoes').map(normalizarOrientacao);
export const votacoesCamara = () =>
  dadosCamara<VotacaoCamaraDto[]>('votacoes').map((d) => normalizarVotacaoCamara(d));
export const pautaCamara = () =>
  dadosCamara<ItemPautaCamaraDto[]>('evento-pauta').map(normalizarItemPauta);
export const votacoesSenadoBrutas = () => fixtureSenado<VotacaoSenadoDto[]>('votacoes');
export const votacoesSenado = () => votacoesSenadoBrutas().map(normalizarVotacaoSenado);
export const votosSenado = (i: number) => normalizarVotosSenado(votacoesSenadoBrutas()[i]!);
export const proposicaoCamara = () =>
  normalizarProposicao(dadosCamara('proposicao-detalhe'), {
    autores: dadosCamara('proposicao-autores'),
    tramitacoes: dadosCamara('proposicao-tramitacoes'),
    temas: dadosCamara('proposicao-temas'),
  });

export const parlamentar = (casa: Casa, id: string, nome: string, extra = {}): Parlamentar => ({
  id,
  casa,
  nome,
  partido: 'ABC',
  uf: 'MG',
  fotoUrl: null,
  email: null,
  situacao: null,
  urlOficial: null,
  ...extra,
});

export const erroFonte = (casa: Casa, codigo: ConstructorParameters<typeof ErroFonte>[0]) =>
  new ErroFonte(codigo, casa === 'camara' ? 'Câmara dos Deputados' : 'Senado Federal');

type Mocks<T> = { [K in keyof T]: ReturnType<typeof vi.fn> };

/** Clientes simulados: todo método não configurado falha, para o teste acusar chamadas inesperadas. */
export function clientesFalsos(
  camara: Partial<Mocks<Clientes['camara']>> = {},
  senado: Partial<Mocks<Clientes['senado']>> = {},
) {
  const base = <T extends object>(sobrescritas: Partial<T>): T =>
    new Proxy(sobrescritas as T, {
      get(alvo, nome: string) {
        if (nome in alvo) return (alvo as Record<string, unknown>)[nome];
        return vi.fn(async () => {
          throw new Error(`Chamada inesperada: ${nome}`);
        });
      },
    });
  const defaultsCamara = {
    listarOrgaos: vi.fn(async () => [{ id: 180, sigla: 'PLEN', nome: 'Plenário' }]),
  };
  const c = base<Mocks<Clientes['camara']>>({ ...defaultsCamara, ...camara });
  const s = base<Mocks<Clientes['senado']>>(senado);
  return { camara: c, senado: s, clientes: { camara: c, senado: s } as unknown as Clientes };
}

export async function appDeTeste(
  clientes: Clientes,
  config = lerConfig({}),
  agora: () => Date = () => AGORA,
) {
  return criarApp({ clientes, config, agora });
}
