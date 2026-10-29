import type { Parlamentar } from '@/api';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { RodapeFonte } from '@/componentes/RodapeFonte';
import { NOME_CASA } from '@/util/casas';

/**
 * O BFF ainda não filtra proposições por autor (`/api/proposicoes` aceita casa, tipo, q, período e
 * limite). Até existir algo como `GET /api/parlamentares/:casa/:id/proposicoes`, explicamos e
 * mandamos para a página oficial.
 */
export function AbaProjetos({ parlamentar: p }: { parlamentar: Parlamentar }) {
  return (
    <div className="space-y-4">
      <EstadoVazio titulo="Projetos de autoria ainda não disponíveis aqui">
        <p>
          Ainda não conseguimos listar os projetos que {p.nome} apresentou. Você pode consultá-los
          na página oficial da {NOME_CASA[p.casa]}.
        </p>
        {p.urlOficial && (
          <a
            href={p.urlOficial}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block min-h-8 font-semibold text-primary underline"
          >
            Abrir a página oficial (abre em nova aba)
          </a>
        )}
      </EstadoVazio>
      <RodapeFonte casas={[p.casa]} />
    </div>
  );
}
