import { Link, useParams } from 'react-router-dom';
import { ErroDaApi, useProposicao, type Casa, type Proposicao } from '@/api';
import { Aviso } from '@/componentes/Aviso';
import { Card } from '@/componentes/Card';
import { ChipCasa } from '@/componentes/ChipCasa';
import { EstadoConsulta } from '@/componentes/EstadoConsulta';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { IconeDocumento } from '@/componentes/Icones';
import { Pagina, Secao } from '@/componentes/Pagina';
import { RodapeFonte } from '@/componentes/RodapeFonte';
import { TermoGlossario } from '@/componentes/TermoGlossario';
import { tipoPorExtenso } from '@/glossario/termos';
import { ehCasa, NOME_CASA } from '@/util/casas';
import { formatarData } from '@/util/formatar';
import { LinhaDoTempo } from './proposicoes/LinhaDoTempo';
import { naPratica } from './proposicoes/naPratica';

const classeLinkBotao =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-sm px-4 text-corpo font-semibold';

function NaoEncontrado({ mensagem }: { mensagem: string }) {
  return (
    <Pagina titulo="Projeto não encontrado" compartilhar={false}>
      <EstadoVazio titulo="Não encontramos este projeto">
        <p>{mensagem}</p>
        <Link to="/proposicoes" className="mt-3 inline-block font-semibold text-primary underline">
          Ver todos os projetos
        </Link>
      </EstadoVazio>
    </Pagina>
  );
}

export function PaginaDetalheProposicao() {
  const { casa, id } = useParams();
  if (!ehCasa(casa) || !id) {
    return <NaoEncontrado mensagem="O endereço parece estar incompleto ou incorreto." />;
  }
  return <Detalhe casa={casa} id={id} />;
}

function Detalhe({ casa, id }: { casa: Casa; id: string }) {
  const consulta = useProposicao(casa, id);

  if (consulta.error instanceof ErroDaApi && consulta.error.status === 404) {
    return (
      <NaoEncontrado mensagem="Ele pode ter sido digitado errado ou não estar mais disponível na fonte oficial." />
    );
  }

  const p = consulta.data;
  return (
    <Pagina
      titulo={p?.identificacao ?? 'Projeto'}
      descricao={
        p && (
          <span className="inline-flex flex-wrap items-center gap-2">
            <ChipCasa casa={p.casa} />
            <TermoGlossario termo={p.tipo.toLowerCase()}>{tipoPorExtenso(p.tipo)}</TermoGlossario>
            {p.dataApresentacao && <span>· apresentado em {formatarData(p.dataApresentacao)}</span>}
          </span>
        )
      }
    >
      <EstadoConsulta consulta={consulta} esqueleto={2}>
        {(dados) => <Corpo p={dados} atualizadoEm={consulta.dataUpdatedAt} />}
      </EstadoConsulta>
    </Pagina>
  );
}

function Corpo({ p, atualizadoEm }: { p: Proposicao; atualizadoEm: number }) {
  const temUrgencia = p.tramitacao.some((t) =>
    /urg[êe]ncia/i.test(`${t.descricao ?? ''} ${t.despacho ?? ''}`),
  );
  return (
    <>
      {p.resumo && (
        <section
          aria-labelledby="resumo"
          className="rounded-md border border-primary/30 bg-primary-soft p-4"
        >
          <h2 id="resumo" className="text-titulo-secao">
            Resumo
          </h2>
          <p className="mt-2 text-corpo">{p.resumo}</p>
          <p className="mt-2 text-legenda text-text-muted">
            Montado só com informações oficiais do projeto (ementa, temas, autores e situação), sem
            interpretação nossa.
          </p>
        </section>
      )}

      <Secao id="ementa" titulo="Ementa">
        <p className="text-apoio text-text-muted">
          A <TermoGlossario termo="ementa" /> é o resumo oficial que acompanha o projeto.
        </p>
        <p className="text-corpo">
          {p.ementa ?? 'Este projeto não tem ementa oficial disponível.'}
        </p>
        {p.ementaDetalhada && (
          <div>
            <h3 className="text-titulo-card">Ementa detalhada</h3>
            <p className="mt-1 text-corpo">{p.ementaDetalhada}</p>
          </div>
        )}
      </Secao>

      <Secao id="situacao" titulo="Situação atual">
        <Card>
          <p className="text-titulo-card">{p.situacaoAtual ?? 'Situação não informada'}</p>
          {p.orgaoAtual && <p className="text-apoio text-text-muted">Onde está: {p.orgaoAtual}</p>}
          <p className="mt-2 text-corpo">
            <strong>Na prática:</strong> {naPratica(p.situacaoAtual, p.orgaoAtual)}
          </p>
        </Card>
      </Secao>

      <Secao id="tramitacao" titulo="Por onde o projeto passou">
        <p className="text-apoio text-text-muted">
          Cada passo da <TermoGlossario termo="tramitacao" />, do mais recente ao mais antigo.
        </p>
        {temUrgencia && (
          <p className="text-apoio text-text-muted">
            Este projeto teve pedido de <TermoGlossario termo="regime-de-urgencia" />.
          </p>
        )}
        {p.tramitacao.length === 0 ? (
          <EstadoVazio titulo="Nenhum passo registrado ainda" />
        ) : (
          <LinhaDoTempo itens={p.tramitacao} />
        )}
      </Secao>

      <Secao id="autores" titulo="Quem apresentou">
        {p.autores.length === 0 ? (
          <p className="text-apoio text-text-muted">Autoria não informada.</p>
        ) : (
          <ul className="space-y-1">
            {p.autores.map((a, i) => (
              <li key={`${a.nome}-${i}`} className="text-corpo">
                {a.nome}
                {a.tipo && <span className="text-apoio text-text-muted"> · {a.tipo}</span>}
              </li>
            ))}
          </ul>
        )}
      </Secao>

      {(p.temas.length > 0 || p.keywords.length > 0) && (
        <Secao id="assuntos" titulo="Assuntos">
          {p.temas.length > 0 && (
            <>
              <h3 className="text-apoio font-semibold">Temas</h3>
              <ul className="flex flex-wrap gap-2">
                {p.temas.map((t) => (
                  <li key={t} className="rounded-pill bg-primary-soft px-3 py-1 text-apoio">
                    {t}
                  </li>
                ))}
              </ul>
            </>
          )}
          {p.keywords.length > 0 && (
            <>
              <h3 className="text-apoio font-semibold">Palavras-chave</h3>
              <ul className="flex flex-wrap gap-2">
                {p.keywords.map((k) => (
                  <li
                    key={k}
                    className="rounded-pill border border-border-forte px-3 py-1 text-apoio"
                  >
                    {k}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Secao>
      )}

      <Secao id="documentos" titulo="Documentos oficiais">
        <div className="flex flex-wrap gap-3">
          {p.urlTextoIntegral ? (
            <a
              href={p.urlTextoIntegral}
              target="_blank"
              rel="noopener noreferrer"
              className={`${classeLinkBotao} bg-primary text-on-primary hover:bg-primary/90`}
            >
              <IconeDocumento tamanho={18} />
              Ler texto oficial
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          ) : (
            <Aviso tipo="info">O texto oficial ainda não está disponível na fonte.</Aviso>
          )}
          {p.urlOficial && (
            <a
              href={p.urlOficial}
              target="_blank"
              rel="noopener noreferrer"
              className={`${classeLinkBotao} border border-border-forte bg-surface text-text hover:bg-primary-soft`}
            >
              Ver na página oficial do {NOME_CASA[p.casa]}
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          )}
        </div>
      </Secao>

      <RodapeFonte casas={[p.casa]} atualizadoEm={atualizadoEm} />
    </>
  );
}
