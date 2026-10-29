import type { Parlamentar } from '@/api';
import { AvatarParlamentar } from '@/componentes/AvatarParlamentar';
import { Card } from '@/componentes/Card';
import { ChipCasa } from '@/componentes/ChipCasa';
import { NOME_CASA } from '@/util/casas';

/** Foto, partido, UF, Casa, contato e link para a página oficial. O nome é o título (h1) da página. */
export function CabecalhoParlamentar({ parlamentar: p }: { parlamentar: Parlamentar }) {
  const email = p.email ?? p.detalhes?.gabinete?.email ?? null;
  const telefone = p.detalhes?.gabinete?.telefone ?? null;
  const partidoUf = [p.partido, p.uf].filter(Boolean).join(' · ');
  return (
    <Card como="section" aria-label="Dados do parlamentar" className="flex gap-4">
      <AvatarParlamentar nome={p.nome} fotoUrl={p.fotoUrl} tamanho={72} />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <ChipCasa casa={p.casa} />
          {partidoUf && <span className="text-corpo font-semibold">{partidoUf}</span>}
          {p.situacao && <span className="text-apoio text-text-muted">{p.situacao}</span>}
        </div>
        <ul className="space-y-1 text-apoio">
          {email && (
            <li>
              E-mail:{' '}
              <a
                href={`mailto:${email}`}
                className="break-all font-semibold text-primary underline"
              >
                {email}
              </a>
            </li>
          )}
          {telefone && (
            <li>
              Telefone:{' '}
              <a
                href={`tel:${telefone.replace(/[^\d+]/g, '')}`}
                className="font-semibold text-primary underline"
              >
                {telefone}
              </a>
            </li>
          )}
        </ul>
        {p.urlOficial && (
          <a
            href={p.urlOficial}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block min-h-8 text-apoio font-semibold text-primary underline"
          >
            Página oficial na {NOME_CASA[p.casa]} (abre em nova aba)
          </a>
        )}
      </div>
    </Card>
  );
}
