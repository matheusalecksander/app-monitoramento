import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AvisoParcial } from '@/componentes/AvisoParcial';
import { Botao } from '@/componentes/Botao';
import { CartaoProposicao } from '@/componentes/CartaoProposicao';
import { EstadoConsulta } from '@/componentes/EstadoConsulta';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { FiltroCasa } from '@/componentes/FiltroCasa';
import { Pagina } from '@/componentes/Pagina';
import { RodapeFonte } from '@/componentes/RodapeFonte';
import { useFiltroCasa } from '@/casa/useFiltroCasa';
import { casasQueResponderam } from '@/util/casas';
import { FiltrosProposicoes, TIPOS } from './proposicoes/FiltrosProposicoes';
import { lerPeriodo, PERIODO_PADRAO, ultimosDias } from './proposicoes/periodo';
import { usarListaProposicoes } from './proposicoes/usarListaProposicoes';

const PASSO = 30;
const LIMITE_MAXIMO = 200;

/**
 * Lista de projetos. Filtros na URL: `casa`, `periodo` (dias), `tipo` (PL,PEC...), `q`.
 * "Carregar mais": a API não pagina, só aceita `limite`; por isso cada clique pede um limite
 * maior (30, 60... até 200) e a lista anterior fica na tela enquanto chega a nova. É mais simples
 * do que paginar no cliente e não baixa 200 itens à toa na primeira visita. O limite é estado
 * local (não vai para a URL): um link compartilhado sempre abre na primeira página.
 */
export function PaginaProposicoes() {
  const { casaApi } = useFiltroCasa();
  const [params, setParams] = useSearchParams();
  const [limite, setLimite] = useState(PASSO);

  const periodo = lerPeriodo(params.get('periodo'));
  const tipos = (params.get('tipo') ?? '')
    .split(',')
    .filter((t) => (TIPOS as readonly string[]).includes(t));
  const q = params.get('q') ?? '';

  const atualizar = (mudancas: Record<string, string | null>) => {
    setParams((atual) => {
      const p = new URLSearchParams(atual);
      for (const [k, v] of Object.entries(mudancas)) {
        if (v) p.set(k, v);
        else p.delete(k);
      }
      return p;
    });
    setLimite(PASSO);
  };

  const consulta = usarListaProposicoes({
    casa: casaApi,
    ...ultimosDias(periodo),
    tipo: tipos.length ? tipos.join(',') : undefined,
    q: q || undefined,
    limite,
  });

  return (
    <Pagina
      titulo="Projetos"
      descricao="Projetos de lei e outras propostas apresentados recentemente no Congresso."
      naFaixa={<FiltroCasa />}
    >
      <FiltrosProposicoes
        periodo={periodo}
        tipos={tipos}
        q={q}
        aoMudarPeriodo={(d) => atualizar({ periodo: d === PERIODO_PADRAO ? null : String(d) })}
        aoMudarTipos={(t) => atualizar({ tipo: t.length ? t.join(',') : null })}
        aoBuscar={(texto) => atualizar({ q: texto || null })}
      />
      <EstadoConsulta consulta={consulta}>
        {({ itens, avisos }) => (
          <>
            <AvisoParcial avisos={avisos} aoTentarDeNovo={() => void consulta.refetch()} />
            {itens.length === 0 ? (
              <EstadoVazio titulo="Nenhum projeto encontrado">
                Tente um período maior, tire algum filtro de tipo ou busque outra palavra.
              </EstadoVazio>
            ) : (
              <ul
                className="grid gap-x-12 md:grid-cols-2 [&>li]:border-t [&>li]:border-border"
                aria-label="Projetos encontrados"
              >
                {itens.map((p) => (
                  <li key={`${p.casa}-${p.id}`}>
                    <CartaoProposicao proposicao={p} />
                  </li>
                ))}
              </ul>
            )}
            {itens.length >= limite && limite < LIMITE_MAXIMO && (
              <div className="text-center">
                <Botao
                  variante="secundario"
                  carregando={consulta.isPlaceholderData}
                  onClick={() => setLimite(Math.min(limite + PASSO, LIMITE_MAXIMO))}
                >
                  {consulta.isPlaceholderData ? 'Carregando...' : 'Carregar mais'}
                </Botao>
              </div>
            )}
            {itens.length >= LIMITE_MAXIMO && (
              <p className="text-center text-apoio text-text-muted">
                Mostrando os {LIMITE_MAXIMO} projetos mais recentes. Use os filtros para refinar.
              </p>
            )}
            <RodapeFonte
              casas={casasQueResponderam(casaApi, avisos)}
              atualizadoEm={consulta.dataUpdatedAt}
            />
          </>
        )}
      </EstadoConsulta>
    </Pagina>
  );
}
