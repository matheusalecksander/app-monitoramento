import type {
  Evento,
  Parlamentar,
  Proposicao,
  ProposicaoResumo,
  Votacao,
  Voto,
} from '../../dominio/tipos.js';
import { ErroFonte } from '../../http/erros.js';
import {
  type Afastamento,
  FONTE_SENADO,
  normalizarAfastamento,
  normalizarProposicaoDetalhe,
  normalizarProposicaoLegada,
  normalizarProposicaoResumoDeProcesso,
  normalizarProposicaoResumoLegado,
  normalizarSenador,
  normalizarSenadorDetalhe,
  normalizarSessaoAgenda,
  normalizarVoto,
  normalizarVotacao,
  normalizarVotos,
} from './normalizadores.js';
import { type PresencaSenador, calcularPresenca } from './presenca.js';
import type {
  ObterJson,
  ProcessoDetalheSenadoDto,
  ProcessoListaSenadoDto,
  RespostaAfastadosDto,
  RespostaAgendaDto,
  RespostaDetalheMateriaDto,
  RespostaDetalheSenadorDto,
  RespostaLicencasDto,
  RespostaListaSenadoresDto,
  RespostaMovimentacaoMateriaDto,
  RespostaPesquisaMateriaDto,
  RespostaTextosMateriaDto,
  VotacaoSenadoDto,
} from './tipos.js';
import {
  dataCompacta,
  diasEntre,
  montarCaminho,
  normalizarData,
  semAcento,
  somarDias,
  texto,
  toArray,
} from './util.js';

export const BASE_URL_SENADO = 'https://legis.senado.leg.br/dadosabertos';

/** O serviço `/votacao` só aceita intervalos de até 1 ano. */
const MAX_DIAS_VOTACAO = 360;

export interface FiltroSenadores {
  nome?: string;
  uf?: string;
  partido?: string;
}

export interface FiltroProposicoesSenado {
  /** AAAA-MM-DD */
  inicio: string;
  /** AAAA-MM-DD */
  fim: string;
  /** Uma ou mais siglas (PL, PEC, PLP, MPV...). A API do Senado aceita uma por consulta; o cliente repete a consulta. */
  tipo?: string | readonly string[];
  /** Termo de busca no texto da proposição. */
  termo?: string;
}

export interface VotoDoSenadorEmVotacao {
  votacao: Votacao;
  voto: Voto;
}

export interface VotacaoComVotos {
  votacao: Votacao;
  votos: Voto[];
}

export function criarClienteSenado(obterJson: ObterJson) {
  // ---------- Senadores ----------

  async function listarSenadores(filtro: FiltroSenadores = {}): Promise<Parlamentar[]> {
    const r = await obterJson<RespostaListaSenadoresDto>('/senador/lista/atual', { ttl: 'listas' });
    const itens = toArray(r.ListaParlamentarEmExercicio?.Parlamentares?.Parlamentar);
    const nome = filtro.nome ? semAcento(filtro.nome.trim()) : null;
    const uf = filtro.uf?.trim().toUpperCase();
    const partido = filtro.partido ? semAcento(filtro.partido.trim()) : null;
    return itens
      .filter((p) => {
        const i = p.IdentificacaoParlamentar;
        if (uf && i.UfParlamentar?.toUpperCase() !== uf) return false;
        if (partido && semAcento(i.SiglaPartidoParlamentar ?? '') !== partido) return false;
        if (nome) {
          const alvo = semAcento(`${i.NomeParlamentar} ${i.NomeCompletoParlamentar ?? ''}`);
          if (!alvo.includes(nome)) return false;
        }
        return true;
      })
      .map((p) => normalizarSenador(p))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  async function obterSenador(codigo: string): Promise<Parlamentar> {
    const r = await obterJson<RespostaDetalheSenadorDto>(`/senador/${encodeURIComponent(codigo)}`, {
      ttl: 'perfis',
    });
    const d = r.DetalheParlamentar?.Parlamentar;
    // Para código inexistente o Senado responde 200 com o envelope sem o parlamentar.
    if (!d) throw new ErroFonte('FONTE_NAO_ENCONTRADO', FONTE_SENADO);
    return normalizarSenadorDetalhe(d);
  }

  /** Senadores atualmente fora de exercício (titulares afastados e suplentes que já deixaram o cargo). */
  async function listarSenadoresAfastados(): Promise<Parlamentar[]> {
    const r = await obterJson<RespostaAfastadosDto>('/senador/afastados', { ttl: 'listas' });
    return toArray(r.AfastamentoAtual?.Parlamentares?.Parlamentar).map((p) =>
      normalizarSenador(p, { situacao: 'Fora de exercício' }),
    );
  }

  /** Licenças e afastamentos de um senador (`/senador/{codigo}/licencas`; datas em AAAAMMDD nos parâmetros). */
  async function listarAfastamentos(
    codigo: string,
    periodo: { inicio?: string; fim?: string } = {},
  ): Promise<Afastamento[]> {
    const caminho = montarCaminho(`/senador/${encodeURIComponent(codigo)}/licencas`, {
      dataInicio: periodo.inicio ? dataCompacta(periodo.inicio) : undefined,
      dataFim: periodo.fim ? dataCompacta(periodo.fim) : undefined,
    });
    const r = await obterJson<RespostaLicencasDto>(caminho, { ttl: 'perfis' });
    return toArray(r.LicencaParlamentar?.Parlamentar?.Licencas?.Licenca).map(normalizarAfastamento);
  }

  // ---------- Votações ----------

  /** Votações do plenário no período, no formato bruto. Divide períodos longos em janelas de até 1 ano. */
  async function buscarVotacoesBrutas(
    inicio: string,
    fim: string,
    extra: { codigoParlamentar?: string } = {},
  ): Promise<VotacaoSenadoDto[]> {
    const janelas: Array<[string, string]> = [];
    let atual = inicio;
    while (atual <= fim) {
      const fimJanela =
        diasEntre(atual, fim) > MAX_DIAS_VOTACAO ? somarDias(atual, MAX_DIAS_VOTACAO) : fim;
      janelas.push([atual, fimJanela]);
      atual = somarDias(fimJanela, 1);
    }
    const ttl = fim < new Date().toISOString().slice(0, 10) ? 'historico' : 'listas';
    const resultados = await Promise.all(
      janelas.map(([i, f]) =>
        obterJson<VotacaoSenadoDto[] | VotacaoSenadoDto | null>(
          montarCaminho('/votacao', {
            dataInicio: i,
            dataFim: f,
            codigoParlamentar: extra.codigoParlamentar,
          }),
          { ttl },
        ),
      ),
    );
    return resultados.flatMap((r) => toArray(r));
  }

  /** Votações nominais e secretas do plenário no período (sem os votos individuais, só placar e resultado). */
  async function listarVotacoes(inicio: string, fim: string): Promise<Votacao[]> {
    const brutas = await buscarVotacoesBrutas(inicio, fim);
    return brutas.map(normalizarVotacao).sort(porDataDesc);
  }

  /** Votações do período com os votos nominais de cada senador. */
  async function listarVotacoesComVotos(inicio: string, fim: string): Promise<VotacaoComVotos[]> {
    const brutas = await buscarVotacoesBrutas(inicio, fim);
    return brutas
      .map((b) => ({ votacao: normalizarVotacao(b), votos: normalizarVotos(b) }))
      .sort((a, b) => porDataDesc(a.votacao, b.votacao));
  }

  /**
   * Detalhe de uma votação. `id` tem o formato `{codigoSessao}-{codigoSessaoVotacao}`
   * (o mesmo `id` devolvido por `listarVotacoes`).
   */
  async function obterVotacao(id: string): Promise<VotacaoComVotos | null> {
    const [codigoSessao, codigoVotacao] = id.split('-');
    if (!codigoSessao || !codigoVotacao) return null;
    const r = await obterJson<VotacaoSenadoDto[] | VotacaoSenadoDto | null>(
      montarCaminho('/votacao', { codigoSessao }),
      { ttl: 'historico' },
    );
    const bruta = toArray(r).find((v) => String(v.codigoSessaoVotacao) === codigoVotacao);
    return bruta ? { votacao: normalizarVotacao(bruta), votos: normalizarVotos(bruta) } : null;
  }

  /** Como um senador votou em cada votação do período (`/votacao?codigoParlamentar=`). */
  async function listarVotacoesDoSenador(
    codigo: string,
    inicio: string,
    fim: string,
  ): Promise<VotoDoSenadorEmVotacao[]> {
    const brutas = await buscarVotacoesBrutas(inicio, fim, { codigoParlamentar: codigo });
    const saida: VotoDoSenadorEmVotacao[] = [];
    for (const b of brutas) {
      const meu = toArray(b.votos).find((v) => String(v.codigoParlamentar) === codigo);
      if (meu) saida.push({ votacao: normalizarVotacao(b), voto: normalizarVoto(meu) });
    }
    return saida.sort((a, b) => porDataDesc(a.votacao, b.votacao));
  }

  // ---------- Presença ----------

  async function obterPresenca(
    codigo: string,
    inicio: string,
    fim: string,
  ): Promise<PresencaSenador> {
    const [votacoes, afastamentos] = await Promise.all([
      buscarVotacoesBrutas(inicio, fim, { codigoParlamentar: codigo }),
      listarAfastamentos(codigo, { inicio, fim }),
    ]);
    return calcularPresenca({ codigoSenador: codigo, inicio, fim, votacoes, afastamentos });
  }

  // ---------- Agenda ----------

  /** Agenda do plenário (Senado e Congresso) no período, com itens de pauta. */
  async function listarAgenda(inicio: string, fim: string): Promise<Evento[]> {
    const chamadas: string[] = [];
    if (inicio === fim) chamadas.push(`/plenario/agenda/dia/${dataCompacta(inicio)}`);
    else {
      // `/plenario/agenda/mes/{AAAAMMDD}` devolve da data informada até o fim do mês.
      let ponteiro = inicio;
      while (ponteiro <= fim) {
        chamadas.push(`/plenario/agenda/mes/${dataCompacta(ponteiro)}`);
        const [a, m] = ponteiro.split('-').map(Number) as [number, number];
        const proximo = m === 12 ? `${a + 1}-01-01` : `${a}-${String(m + 1).padStart(2, '0')}-01`;
        ponteiro = proximo;
      }
    }
    const hoje = new Date().toISOString().slice(0, 10);
    const respostas = await Promise.all(
      chamadas.map((c) =>
        obterJson<RespostaAgendaDto>(c, { ttl: fim < hoje ? 'historico' : 'listas' }),
      ),
    );
    const vistos = new Set<string>();
    const eventos: Evento[] = [];
    for (const r of respostas) {
      for (const s of toArray(r.AgendaPlenario?.Sessoes?.Sessao)) {
        const data = normalizarData(s.Data);
        if (!data || data < inicio || data > fim) continue;
        const e = normalizarSessaoAgenda(s);
        if (vistos.has(e.id)) continue;
        vistos.add(e.id);
        eventos.push(e);
      }
    }
    return eventos.sort((a, b) => (a.inicio ?? '').localeCompare(b.inicio ?? ''));
  }

  // ---------- Proposições ----------

  /** Busca por período, tipo e termo (`/processo`); se falhar, tenta `/materia/pesquisa/lista`. */
  async function buscarProposicoes(filtro: FiltroProposicoesSenado): Promise<ProposicaoResumo[]> {
    const siglas = [
      ...new Set(
        toArray(filtro.tipo as string | readonly string[] | undefined)
          .flatMap((t) => t.split(','))
          .map((t) => t.trim().toUpperCase())
          .filter(Boolean),
      ),
    ];
    const consultas: Array<string | undefined> = siglas.length ? siglas : [undefined];
    try {
      const listas = await Promise.all(
        consultas.map((sigla) =>
          obterJson<ProcessoListaSenadoDto[] | ProcessoListaSenadoDto | null>(
            montarCaminho('/processo', {
              dataInicioApresentacao: filtro.inicio,
              dataFimApresentacao: filtro.fim,
              sigla,
              termo: texto(filtro.termo) ?? undefined,
            }),
            { ttl: 'listas' },
          ),
        ),
      );
      return unicos(
        listas.flatMap((l) => toArray(l)).map(normalizarProposicaoResumoDeProcesso),
      ).sort((a, b) => (b.ano ?? 0) - (a.ano ?? 0) || (b.numero ?? 0) - (a.numero ?? 0));
    } catch (erroProcesso) {
      try {
        const listas = await Promise.all(
          consultas.map((sigla) =>
            obterJson<RespostaPesquisaMateriaDto>(
              montarCaminho('/materia/pesquisa/lista', {
                dataInicioApresentacao: dataCompacta(filtro.inicio),
                dataFimApresentacao: dataCompacta(filtro.fim),
                sigla,
                palavraChave: texto(filtro.termo) ?? undefined,
              }),
              { ttl: 'listas' },
            ),
          ),
        );
        return unicos(
          listas
            .flatMap((r) => toArray(r.PesquisaBasicaMateria?.Materias?.Materia))
            .map(normalizarProposicaoResumoLegado),
        );
      } catch {
        throw erroProcesso;
      }
    }
  }

  /**
   * Detalhe de uma proposição. `id` é o código da matéria (`codigoMateria`), o mesmo
   * devolvido por `buscarProposicoes`, pela agenda e pelas votações. Usa `/processo`;
   * se indisponível, cai para `/materia`.
   */
  async function obterProposicao(id: string): Promise<Proposicao | null> {
    try {
      const lista = toArray(
        await obterJson<ProcessoListaSenadoDto[] | ProcessoListaSenadoDto | null>(
          montarCaminho('/processo', { codigoMateria: id }),
          { ttl: 'perfis' },
        ),
      );
      const achado = lista[0];
      if (!achado) return await obterProposicaoLegada(id);
      const detalhe = await obterJson<ProcessoDetalheSenadoDto>(`/processo/${achado.id}`, {
        ttl: 'perfis',
      });
      return normalizarProposicaoDetalhe(detalhe);
    } catch (erroProcesso) {
      try {
        return await obterProposicaoLegada(id);
      } catch {
        throw erroProcesso;
      }
    }
  }

  async function obterProposicaoLegada(codigoMateria: string): Promise<Proposicao | null> {
    const cod = encodeURIComponent(codigoMateria);
    const detalhe = await obterJson<RespostaDetalheMateriaDto>(`/materia/${cod}`, {
      ttl: 'perfis',
    });
    if (!detalhe.DetalheMateria?.Materia) return null;
    const [mov, textos] = await Promise.all([
      obterJson<RespostaMovimentacaoMateriaDto>(`/materia/movimentacoes/${cod}`, {
        ttl: 'perfis',
      }).catch(() => null),
      obterJson<RespostaTextosMateriaDto>(`/materia/textos/${cod}`, { ttl: 'perfis' }).catch(
        () => null,
      ),
    ]);
    const lista = toArray(textos?.TextoMateria?.Materia?.Textos?.Texto);
    const principal = lista.find((t) => !/^avulso/i.test(t.DescricaoTipoTexto ?? '')) ?? lista[0];
    return normalizarProposicaoLegada(detalhe, mov, principal?.UrlTexto ?? null);
  }

  return {
    listarSenadores,
    obterSenador,
    listarSenadoresAfastados,
    listarAfastamentos,
    listarVotacoes,
    listarVotacoesComVotos,
    obterVotacao,
    listarVotacoesDoSenador,
    obterPresenca,
    listarAgenda,
    buscarProposicoes,
    obterProposicao,
    obterProposicaoLegada,
  };
}

export type ClienteSenado = ReturnType<typeof criarClienteSenado>;

function porDataDesc(a: Pick<Votacao, 'data' | 'id'>, b: Pick<Votacao, 'data' | 'id'>): number {
  return (b.data ?? '').localeCompare(a.data ?? '') || b.id.localeCompare(a.id);
}

function unicos(itens: ProposicaoResumo[]): ProposicaoResumo[] {
  const m = new Map<string, ProposicaoResumo>();
  for (const i of itens) if (!m.has(i.id)) m.set(i.id, i);
  return [...m.values()];
}
