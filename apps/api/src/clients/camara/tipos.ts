/** Formatos brutos devolvidos pela API de Dados Abertos da Câmara (só os campos usados). */

export interface RespostaCamara<T> {
  dados: T;
  links?: Array<{ rel: string; href: string }>;
}

export interface DeputadoCamaraDto {
  id: number;
  nome: string;
  siglaPartido?: string | null;
  siglaUf?: string | null;
  urlFoto?: string | null;
  email?: string | null;
}

export interface DeputadoDetalheCamaraDto {
  id: number;
  nomeCivil?: string | null;
  ultimoStatus: DeputadoCamaraDto & {
    nomeEleitoral?: string | null;
    situacao?: string | null;
    condicaoEleitoral?: string | null;
    gabinete?: {
      sala?: string | null;
      predio?: string | null;
      telefone?: string | null;
      email?: string | null;
    } | null;
  };
  redeSocial?: string[] | null;
  dataNascimento?: string | null;
  municipioNascimento?: string | null;
  ufNascimento?: string | null;
}

export interface OrgaoCamaraDto {
  id: number;
  sigla: string;
  nome: string;
  apelido?: string | null;
}

export interface EventoCamaraDto {
  id: number;
  dataHoraInicio?: string | null;
  dataHoraFim?: string | null;
  situacao?: string | null;
  descricaoTipo?: string | null;
  descricao?: string | null;
  localExterno?: string | null;
  localCamara?: { nome?: string | null } | null;
  orgaos?: OrgaoCamaraDto[] | null;
}

export interface ProposicaoResumoCamaraDto {
  id: number;
  siglaTipo: string;
  numero: number | string | null;
  ano: number | string | null;
  ementa?: string | null;
  dataApresentacao?: string | null;
}

export interface ItemPautaCamaraDto {
  ordem?: number | null;
  topico?: string | null;
  regime?: string | null;
  titulo?: string | null;
  proposicao_?: ProposicaoResumoCamaraDto | null;
  relator?: DeputadoCamaraDto | null;
  situacaoItem?: string | null;
}

export interface VotacaoCamaraDto {
  id: string;
  data?: string | null;
  dataHoraRegistro?: string | null;
  siglaOrgao?: string | null;
  descricao?: string | null;
  aprovacao?: number | null;
  proposicaoObjeto?: string | null;
  uriProposicaoObjeto?: string | null;
}

export interface VotacaoDetalheCamaraDto extends VotacaoCamaraDto {
  idEvento?: number | null;
  proposicoesAfetadas?: ProposicaoResumoCamaraDto[] | null;
  objetosPossiveis?: ProposicaoResumoCamaraDto[] | null;
}

export interface VotoCamaraDto {
  tipoVoto: string;
  dataRegistroVoto?: string | null;
  deputado_: DeputadoCamaraDto;
}

export interface OrientacaoCamaraDto {
  orientacaoVoto: string;
  siglaPartidoBloco: string;
}

export interface ProposicaoListaCamaraDto extends ProposicaoResumoCamaraDto {
  siglaTipo: string;
}

export interface ProposicaoDetalheCamaraDto extends ProposicaoResumoCamaraDto {
  descricaoTipo?: string | null;
  ementaDetalhada?: string | null;
  keywords?: string | null;
  urlInteiroTeor?: string | null;
  statusProposicao?: {
    dataHora?: string | null;
    siglaOrgao?: string | null;
    descricaoSituacao?: string | null;
    descricaoTramitacao?: string | null;
    despacho?: string | null;
  } | null;
}

export interface AutorCamaraDto {
  nome: string;
  tipo?: string | null;
  ordemAssinatura?: number | null;
  proponente?: number | boolean | null;
}

export interface TramitacaoCamaraDto {
  dataHora?: string | null;
  sequencia?: number | null;
  siglaOrgao?: string | null;
  descricaoTramitacao?: string | null;
  descricaoSituacao?: string | null;
  despacho?: string | null;
}

export interface TemaCamaraDto {
  codTema: number;
  tema: string;
}
