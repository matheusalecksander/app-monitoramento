import { useState } from 'react';
import type { Tramitacao } from '@/api';
import { Botao } from '@/componentes/Botao';
import { formatarData } from '@/util/formatar';

const LIMITE_RECOLHIDA = 8;

/** Mais recente primeiro: data (texto aaaa-mm-dd) e sequência decrescentes; sem data vai para o fim. */
export function ordenarTramitacao(itens: Tramitacao[]): Tramitacao[] {
  return [...itens].sort((a, b) => {
    if (!a.data !== !b.data) return a.data ? -1 : 1;
    const porData = (b.data ?? '').localeCompare(a.data ?? '');
    return porData !== 0 ? porData : (b.sequencia ?? 0) - (a.sequencia ?? 0);
  });
}

/** Linha do tempo em lista ordenada; quando longa, mostra só os mais recentes e oferece "Ver tudo". */
export function LinhaDoTempo({ itens }: { itens: Tramitacao[] }) {
  const [verTudo, setVerTudo] = useState(false);
  const ordenados = ordenarTramitacao(itens);
  const longa = ordenados.length > LIMITE_RECOLHIDA;
  const visiveis = longa && !verTudo ? ordenados.slice(0, LIMITE_RECOLHIDA) : ordenados;

  return (
    <div>
      <ol
        className="space-y-4 border-l-2 border-border-forte pl-4"
        aria-label="Passos da tramitação, do mais recente ao mais antigo"
      >
        {visiveis.map((t, i) => (
          <li key={`${t.data}-${t.sequencia}-${i}`} className="relative">
            <span
              aria-hidden
              className="absolute -left-[1.4rem] top-1.5 h-2.5 w-2.5 rounded-full bg-primary"
            />
            <p className="text-apoio font-semibold">
              {t.data ? (
                <time dateTime={t.data}>{formatarData(t.data)}</time>
              ) : (
                'Data não informada'
              )}
              {t.orgao ? <span className="font-normal text-text-muted"> · {t.orgao}</span> : null}
            </p>
            {t.descricao && <p className="text-corpo">{t.descricao}</p>}
            {t.situacao && <p className="text-apoio text-text-muted">Situação: {t.situacao}</p>}
            {t.despacho && <p className="text-apoio text-text-muted">{t.despacho}</p>}
          </li>
        ))}
      </ol>
      {longa && (
        <Botao
          variante="secundario"
          className="mt-4"
          aria-expanded={verTudo}
          onClick={() => setVerTudo((v) => !v)}
        >
          {verTudo ? 'Mostrar só os mais recentes' : `Ver tudo (${ordenados.length} passos)`}
        </Botao>
      )}
    </div>
  );
}
