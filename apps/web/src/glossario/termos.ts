/**
 * Dicionário do glossário: fonte única dos tooltips (`TermoGlossario`) e da página `/glossario`.
 * `slug` é a âncora (`/glossario#ementa`). `curta` é uma frase para o tooltip; `completa` é o texto da página.
 */
export interface TermoDoGlossario {
  slug: string;
  /** Como aparece na interface e no título do verbete. */
  termo: string;
  /** Nome por extenso quando o termo é sigla. */
  porExtenso?: string;
  curta: string;
  completa: string;
}

export const TERMOS: readonly TermoDoGlossario[] = [
  {
    slug: 'ementa',
    termo: 'Ementa',
    curta: 'Um resumo oficial, em poucas linhas, do que o projeto quer mudar ou criar.',
    completa:
      'A ementa é o resumo oficial que acompanha todo projeto. Ela diz, em poucas linhas, qual é o assunto e o que o texto pretende fazer. É o melhor ponto de partida para entender um projeto antes de ler o texto completo.',
  },
  {
    slug: 'tramitacao',
    termo: 'Tramitação',
    curta: 'O caminho que o projeto percorre dentro do Congresso, etapa por etapa.',
    completa:
      'Tramitação é a trajetória de um projeto no Congresso: em quais comissões ele passou, quem analisou, se foi votado e para onde seguiu. Cada passo fica registrado com data, e a lista completa forma a linha do tempo do projeto.',
  },
  {
    slug: 'regime-de-urgencia',
    termo: 'Regime de urgência',
    curta: 'Faz o projeto andar mais rápido, pulando etapas e prazos normais.',
    completa:
      'No regime de urgência, o projeto tem prazos mais curtos e pode ir direto ao Plenário sem passar por todas as comissões. É um pedido que precisa ser aprovado, e costuma ser usado para assuntos considerados prioritários.',
  },
  {
    slug: 'votacao-nominal',
    termo: 'Votação nominal',
    curta: 'Cada parlamentar vota no painel e o voto de cada um fica registrado.',
    completa:
      'Na votação nominal, cada parlamentar registra o próprio voto e o resultado mostra quem votou Sim, Não ou se absteve. É a única que permite ver como cada um votou.',
  },
  {
    slug: 'votacao-simbolica',
    termo: 'Votação simbólica',
    curta: 'Os parlamentares não votam um a um: o presidente conta quem é a favor ou contra.',
    completa:
      'Na votação simbólica, o presidente da sessão pede que quem for a favor permaneça sentado ou levante a mão, e anuncia o resultado. Não há registro de como cada parlamentar votou, só do resultado final.',
  },
  {
    slug: 'votacao-secreta',
    termo: 'Votação secreta',
    curta: 'Só se sabe quem votou, não como cada um votou.',
    completa:
      'Em alguns casos previstos em lei, o voto é secreto. O Senado divulga quantos senadores votaram e o total de cada opção, mas não revela como cada um votou. Por isso a lista mostra "Votou" no lugar do voto.',
  },
  {
    slug: 'obstrucao',
    termo: 'Obstrução',
    curta: 'Tática para atrasar ou impedir uma votação: o parlamentar não vota.',
    completa:
      'Obstrução é uma estratégia usada por partidos ou parlamentares que querem adiar ou impedir uma votação. Em vez de votar, eles se declaram em obstrução. Não é o mesmo que votar Não.',
  },
  {
    slug: 'abstencao',
    termo: 'Abstenção',
    curta: 'O parlamentar registra presença, mas não vota a favor nem contra.',
    completa:
      'Quem se abstém está presente na votação e aparece no painel, mas escolhe não votar nem a favor nem contra.',
  },
  {
    slug: 'orientacao',
    termo: 'Orientação do partido',
    curta: 'O que o partido ou bloco recomenda que seus parlamentares votem.',
    completa:
      'Antes de votar, cada partido ou bloco indica como seus membros devem votar (Sim, Não, Liberado...). "Liberou" significa que o partido deixou cada parlamentar decidir por conta própria. Só a Câmara publica essa orientação.',
  },
  {
    slug: 'pl',
    termo: 'PL',
    porExtenso: 'Projeto de Lei',
    curta: 'Projeto de Lei: proposta de uma lei comum.',
    completa:
      'Projeto de Lei é o tipo mais comum de proposta. Se for aprovado pelas duas Casas e sancionado pelo presidente da República, vira lei.',
  },
  {
    slug: 'pec',
    termo: 'PEC',
    porExtenso: 'Proposta de Emenda à Constituição',
    curta: 'Proposta de Emenda à Constituição: muda o texto da Constituição.',
    completa:
      'A PEC propõe mudar a Constituição. Exige apoio de pelo menos três quintos dos parlamentares em duas votações em cada Casa, e não precisa de sanção do presidente.',
  },
  {
    slug: 'plp',
    termo: 'PLP',
    porExtenso: 'Projeto de Lei Complementar',
    curta: 'Projeto de Lei Complementar: regulamenta pontos que a Constituição pede.',
    completa:
      'O Projeto de Lei Complementar trata de temas que a Constituição manda detalhar numa lei específica. Para ser aprovado, precisa do voto da maioria absoluta dos parlamentares de cada Casa.',
  },
  {
    slug: 'mpv',
    termo: 'MPV',
    porExtenso: 'Medida Provisória',
    curta: 'Medida Provisória: norma com força de lei editada pelo presidente.',
    completa:
      'A Medida Provisória é uma norma que o presidente da República edita em casos de relevância e urgência. Ela vale desde a publicação, mas perde a validade se o Congresso não a aprovar em até 120 dias.',
  },
  {
    slug: 'sessao-deliberativa',
    termo: 'Sessão deliberativa',
    curta: 'Sessão em que se podem votar projetos e tomar decisões.',
    completa:
      'Sessão deliberativa é a reunião do Plenário em que há votações. As não deliberativas servem para discursos e debates. A presença na Câmara é calculada com base nas sessões deliberativas.',
  },
  {
    slug: 'plenario',
    termo: 'Plenário',
    curta: 'O espaço onde todos os parlamentares de uma Casa se reúnem para votar.',
    completa:
      'O Plenário é a reunião de todos os deputados (na Câmara) ou de todos os senadores (no Senado). As votações mais importantes acontecem aqui.',
  },
  {
    slug: 'relator',
    termo: 'Relator',
    curta: 'O parlamentar que estuda o projeto e dá um parecer sobre ele.',
    completa:
      'O relator é escolhido para analisar um projeto e escrever um parecer, que recomenda aprovar, mudar ou rejeitar o texto. O parecer orienta os demais parlamentares.',
  },
  {
    slug: 'artigo-17',
    termo: 'Artigo 17',
    curta: 'Presidente da sessão: pelo Regimento da Câmara, ele em geral não vota.',
    completa:
      'Na Câmara, quem preside a sessão normalmente não vota: o artigo 17 do Regimento Interno diz que ele só vota em caso de empate ou votação secreta. Por isso o registro aparece como "Presidente da sessão (não vota)".',
  },
  {
    slug: 'ausencia-justificada',
    termo: 'Ausência justificada',
    curta: 'Falta em sessão por motivo reconhecido, como missão oficial ou atividade parlamentar.',
    completa:
      'No indicador de presença do Senado, atividade parlamentar (AP) e missão oficial (MIS) são ausências justificadas. Elas aparecem separadas, mas continuam contando como falta no percentual.',
  },
];

const PORSLUG = new Map(TERMOS.map((t) => [t.slug, t]));

export function buscarTermo(slug: string): TermoDoGlossario | undefined {
  return PORSLUG.get(slug);
}

/** "PL" -> "Projeto de Lei"; sigla sem verbete devolve a própria sigla. */
export function tipoPorExtenso(sigla: string): string {
  return TERMOS.find((t) => t.termo === sigla.toUpperCase())?.porExtenso ?? sigla;
}
