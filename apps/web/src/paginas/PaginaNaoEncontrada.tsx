import { Link } from 'react-router-dom';
import { EstadoVazio } from '@/componentes/EstadoVazio';
import { Pagina } from '@/componentes/Pagina';

export function PaginaNaoEncontrada() {
  return (
    <Pagina titulo="Página não encontrada" compartilhar={false}>
      <EstadoVazio titulo="Não encontramos esta página">
        O endereço pode estar errado ou a página mudou.{' '}
        <Link to="/" className="font-semibold text-primary underline">
          Voltar ao início
        </Link>
      </EstadoVazio>
    </Pagina>
  );
}
