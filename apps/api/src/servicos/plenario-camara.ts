import type { ClienteCamaraBff } from './clientes.js';

/** Id do órgão PLEN confirmado em 29/10/2026; usado se `/orgaos?sigla=PLEN` falhar. */
export const ID_PLENARIO_PADRAO = 180;

/** Resolve (e guarda) o id do Plenário da Câmara. Falhas não ficam em memória. */
export function idPlenarioCamara(camara: Pick<ClienteCamaraBff, 'listarOrgaos'>) {
  let resolvido: number | undefined;
  return async (): Promise<number> => {
    if (resolvido !== undefined) return resolvido;
    try {
      const orgaos = await camara.listarOrgaos({ sigla: 'PLEN' });
      const id = orgaos.find((o) => o.sigla === 'PLEN')?.id;
      if (id !== undefined) {
        resolvido = id;
        return id;
      }
    } catch {
      // usa o id conhecido
    }
    return ID_PLENARIO_PADRAO;
  };
}
