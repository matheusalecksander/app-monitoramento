/**
 * DTOs do JSON do Senado (formato bruto, como a API devolve) e a interface do
 * transporte HTTP injetado no cliente.
 *
 * Observações confirmadas na API real em 29/10/2026:
 * - Os serviços "antigos" (envelope em PascalCase, ex.: ListaParlamentarEmExercicio)
 *   trazem datas em AAAA-MM-DD, mas aceitam AAAAMMDD nos parâmetros de caminho/consulta.
 * - Os serviços novos (`/votacao`, `/processo`) devolvem JSON em camelCase, sem envelope.
 * - Qualquer lista pode, em tese, vir como objeto único, null ou ausente: use `toArray()`.
 */

export type TtlSenado = 'listas' | 'perfis' | 'historico';

/**
 * Transporte HTTP mínimo. `caminho` é relativo à base
 * `https://legis.senado.leg.br/dadosabertos` e já inclui a query string
 * (ex.: `/votacao?dataInicio=2026-10-01&dataFim=2026-10-28`).
 * O transporte deve pedir JSON (header `Accept: application/json`), cuidar de
 * timeout, retry, cache e concorrência.
 */
export type ObterJson = <T>(caminho: string, opcoes?: { ttl?: TtlSenado }) => Promise<T>;

/** Valor que a API pode devolver como lista, objeto único, null ou ausente. */
export type ListaOuUnico<T> = T | T[] | null | undefined;

// ---------- Senadores ----------

export interface IdentificacaoParlamentarSenadoDto {
  CodigoParlamentar: string;
  CodigoPublicoNaLegAtual?: string;
  NomeParlamentar: string;
  NomeCompletoParlamentar?: string;
  SexoParlamentar?: string;
  FormaTratamento?: string;
  UrlFotoParlamentar?: string;
  UrlPaginaParlamentar?: string;
  UrlPaginaParticular?: string;
  EmailParlamentar?: string;
  SiglaPartidoParlamentar?: string;
  UfParlamentar?: string;
  Telefones?: { Telefone?: ListaOuUnico<{ NumeroTelefone?: string; IndicadorFax?: string }> };
}

export interface ExercicioSenadoDto {
  CodigoExercicio?: string;
  DataInicio?: string;
  DataFim?: string;
  SiglaCausaAfastamento?: string;
  DescricaoCausaAfastamento?: string;
}

export interface MandatoSenadoDto {
  CodigoMandato?: string;
  UfParlamentar?: string;
  DescricaoParticipacao?: string;
  Titular?: { CodigoParlamentar?: string; NomeParlamentar?: string };
  Exercicios?: { Exercicio?: ListaOuUnico<ExercicioSenadoDto> };
}

export interface ParlamentarListaSenadoDto {
  IdentificacaoParlamentar: IdentificacaoParlamentarSenadoDto;
  Mandato?: MandatoSenadoDto;
}

export interface RespostaListaSenadoresDto {
  ListaParlamentarEmExercicio?: {
    Parlamentares?: { Parlamentar?: ListaOuUnico<ParlamentarListaSenadoDto> } | null;
  };
}

export interface RespostaAfastadosDto {
  AfastamentoAtual?: {
    Parlamentares?: { Parlamentar?: ListaOuUnico<ParlamentarListaSenadoDto> } | null;
  };
}

export interface DetalheSenadorSenadoDto {
  IdentificacaoParlamentar: IdentificacaoParlamentarSenadoDto;
  DadosBasicosParlamentar?: {
    DataNascimento?: string;
    Naturalidade?: string;
    UfNaturalidade?: string;
    EnderecoParlamentar?: string;
  };
  Telefones?: { Telefone?: ListaOuUnico<{ NumeroTelefone?: string; IndicadorFax?: string }> };
}

export interface RespostaDetalheSenadorDto {
  DetalheParlamentar?: { Parlamentar?: DetalheSenadorSenadoDto };
}

export interface LicencaSenadoDto {
  Codigo?: string;
  DataInicio?: string;
  DataFim?: string;
  SiglaTipoAfastamento?: string;
  DescricaoTipoAfastamento?: string;
}

export interface RespostaLicencasDto {
  LicencaParlamentar?: {
    Parlamentar?: { Licencas?: { Licenca?: ListaOuUnico<LicencaSenadoDto> } | null };
  };
}

// ---------- Votações (serviço novo /votacao, camelCase, sem envelope) ----------

export interface VotoSenadoDto {
  codigoParlamentar: number | string;
  nomeParlamentar: string;
  siglaPartidoParlamentar?: string | null;
  siglaUFParlamentar?: string | null;
  siglaVotoParlamentar?: string | null;
  descricaoVotoParlamentar?: string | null;
}

export interface VotacaoSenadoDto {
  codigoSessao: number | string;
  codigoSessaoVotacao: number | string;
  dataSessao: string;
  numeroSessao?: number | string | null;
  siglaTipoSessao?: string | null;
  sequencialSessao?: number | null;
  descricaoVotacao?: string | null;
  resultadoVotacao?: string | null;
  votacaoSecreta?: string | null;
  totalVotosSim?: number | null;
  totalVotosNao?: number | null;
  totalVotosAbstencao?: number | null;
  codigoMateria?: number | string | null;
  idProcesso?: number | string | null;
  identificacao?: string | null;
  sigla?: string | null;
  numero?: string | null;
  ano?: number | string | null;
  ementa?: string | null;
  votos?: ListaOuUnico<VotoSenadoDto>;
}

export interface TipoComparecimentoDto {
  Sigla: string;
  Descricao: string;
}

// ---------- Agenda do plenário ----------

export interface MateriaAgendaSenadoDto {
  CodigoMateria?: string;
  SiglaMateria?: string;
  NumeroMateria?: string;
  AnoMateria?: string;
  DescricaoIdentificacaoMateria?: string;
  Ementa?: string;
  Apreciacao?: string;
  NomeAutor?: string;
  DescricaoTipoPauta?: string;
  SequenciaOrdem?: string;
}

export interface SessaoAgendaSenadoDto {
  Data?: string;
  Hora?: string;
  NumeroSessao?: string;
  TipoSessao?: string;
  LocalSessao?: string;
  CodigoSessao?: string;
  Casa?: string;
  SituacaoSessao?: string;
  Evento?: { DescricaoTipoEvento?: string; DescricaoEvento?: string };
  Materias?: { Materia?: ListaOuUnico<MateriaAgendaSenadoDto> } | null;
}

export interface RespostaAgendaDto {
  AgendaPlenario?: { Sessoes?: { Sessao?: ListaOuUnico<SessaoAgendaSenadoDto> } | null };
}

// ---------- Processo legislativo (serviço novo /processo) ----------

export interface ProcessoListaSenadoDto {
  id: number | string;
  codigoMateria?: number | string | null;
  identificacao: string;
  ementa?: string | null;
  dataApresentacao?: string | null;
  situacaoAtual?: string | null;
  autoria?: string | null;
  urlDocumento?: string | null;
  tipoDocumento?: string | null;
}

export interface AutoriaProcessoDto {
  autor: string;
  siglaTipo?: string | null;
  descricaoTipo?: string | null;
  ordem?: number | null;
  siglaPartido?: string | null;
  uf?: string | null;
  cargo?: string | null;
}

export interface ColegiadoDto {
  sigla?: string | null;
  nome?: string | null;
}

export interface InformeLegislativoDto {
  id?: number;
  data?: string | null;
  descricao?: string | null;
  colegiado?: ColegiadoDto | null;
  enteAdministrativo?: ColegiadoDto | null;
  idSituacaoIniciada?: number | null;
  siglaSituacaoIniciada?: string | null;
}

export interface SituacaoProcessoDto {
  idTipo?: number;
  sigla?: string;
  descricao?: string;
  inicio?: string;
}

export interface AutuacaoProcessoDto {
  numero?: number;
  siglaColegiadoControleAtual?: string | null;
  nomeColegiadoControleAtual?: string | null;
  siglaEnteControleAtual?: string | null;
  nomeEnteControleAtual?: string | null;
  situacoes?: ListaOuUnico<SituacaoProcessoDto>;
  informesLegislativos?: ListaOuUnico<InformeLegislativoDto>;
}

export interface ProcessoDetalheSenadoDto {
  id: number | string;
  codigoMateria?: number | string | null;
  identificacao: string;
  sigla?: string | null;
  numero?: string | number | null;
  ano?: number | string | null;
  conteudo?: { ementa?: string | null } | null;
  documento?: {
    dataApresentacao?: string | null;
    indexacao?: string | null;
    url?: string | null;
    autoria?: ListaOuUnico<AutoriaProcessoDto>;
    resumoAutoria?: string | null;
  } | null;
  autoriaIniciativa?: ListaOuUnico<AutoriaProcessoDto>;
  situacaoAtual?: string | null;
  classificacoes?: ListaOuUnico<{ descricao?: string | null }>;
  autuacoes?: ListaOuUnico<AutuacaoProcessoDto>;
}

// ---------- /materia (legado, usado só como fallback) ----------

export interface MateriaPesquisaDto {
  Codigo?: string;
  IdentificacaoProcesso?: string;
  DescricaoIdentificacao?: string;
  Sigla?: string;
  Numero?: string;
  Ano?: string;
  Ementa?: string;
  Autor?: string;
  Data?: string;
}

export interface RespostaPesquisaMateriaDto {
  PesquisaBasicaMateria?: { Materias?: { Materia?: ListaOuUnico<MateriaPesquisaDto> } | null };
}

export interface RespostaDetalheMateriaDto {
  DetalheMateria?: {
    Materia?: {
      IdentificacaoMateria?: {
        CodigoMateria?: string;
        SiglaSubtipoMateria?: string;
        NumeroMateria?: string;
        AnoMateria?: string;
        DescricaoIdentificacaoMateria?: string;
      };
      DadosBasicosMateria?: {
        EmentaMateria?: string;
        IndexacaoMateria?: string;
        Autor?: string;
        DataApresentacao?: string;
      };
      Classificacoes?: { Classificacao?: ListaOuUnico<{ DescricaoClasse?: string }> } | null;
    };
  };
}

export interface RespostaMovimentacaoMateriaDto {
  MovimentacaoMateria?: {
    Materia?: {
      Autuacoes?: {
        Autuacao?: ListaOuUnico<{
          SituacoesAtuais?: {
            SituacaoAtual?: ListaOuUnico<{ DescricaoSituacao?: string }>;
          } | null;
          InformesLegislativos?: {
            InformeLegislativo?: ListaOuUnico<{
              Data?: string;
              Descricao?: string;
              Colegiado?: { SiglaColegiado?: string };
              Local?: { SiglaLocal?: string };
            }>;
          } | null;
        }>;
      } | null;
    };
  };
}

export interface RespostaTextosMateriaDto {
  TextoMateria?: {
    Materia?: {
      Textos?: {
        Texto?: ListaOuUnico<{ DescricaoTipoTexto?: string; UrlTexto?: string }>;
      } | null;
    };
  };
}
