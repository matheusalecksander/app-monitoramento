import { mensagemDoErro } from '@/api/cliente';
import { formatarAtualizacao } from '@/util/formatar';
import { Botao } from './Botao';
import { IconeAlerta } from './Icones';

interface Props {
  /** Erro capturado pelo hook (a mensagem amigável da API é usada quando houver). */
  erro?: unknown;
  titulo?: string;
  aoTentarDeNovo?: () => void;
  /** Última atualização com sucesso (`dataUpdatedAt`; 0 = nunca). */
  ultimaAtualizacao?: number;
}

/** Erro de bloco ou de página, com "Tentar de novo". Nunca mostra detalhes técnicos. */
export function ErroPagina({
  erro,
  titulo = 'Não foi possível carregar',
  aoTentarDeNovo,
  ultimaAtualizacao,
}: Props) {
  return (
    <div
      role="alert"
      className="rounded-md border border-rejeitada-fg/30 bg-surface p-6 text-center"
    >
      <IconeAlerta tamanho={28} className="mx-auto text-rejeitada-fg" />
      <p className="mt-2 text-titulo-card">{titulo}</p>
      <p className="mt-1 text-apoio text-text-muted">{mensagemDoErro(erro)}</p>
      {aoTentarDeNovo && (
        <Botao className="mt-4" onClick={aoTentarDeNovo}>
          Tentar de novo
        </Botao>
      )}
      {!!ultimaAtualizacao && (
        <p className="mt-3 text-legenda text-text-muted">
          Última atualização com sucesso: {formatarAtualizacao(ultimaAtualizacao)}
        </p>
      )}
    </div>
  );
}
