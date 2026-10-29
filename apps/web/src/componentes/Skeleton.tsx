/** Bloco cinza pulsante. Combine com `SkeletonCard` / `SkeletonLista` e `aria-busy` no contêiner. */
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-sm bg-neutro-bg ${className}`} />
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-md border border-border bg-surface p-4" aria-hidden="true">
      <Skeleton className="h-5 w-24" />
      <Skeleton className="mt-3 h-5 w-full" />
      <Skeleton className="mt-2 h-5 w-2/3" />
    </div>
  );
}

/** Lista de cartões em carregamento, com texto "Carregando" para leitor de tela. */
export function SkeletonLista({
  quantidade = 3,
  rotulo = 'Carregando',
}: {
  quantidade?: number;
  rotulo?: string;
}) {
  return (
    <div aria-busy="true" role="status" className="space-y-3">
      <span className="sr-only">{rotulo}</span>
      {Array.from({ length: quantidade }, (_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}
