import type { Votacao } from '@/api';

/** Trecho de placar que a Câmara põe na descrição: "Sim: 342; Não: 145; Abstenção: 3; Total: 490." */
const PLACAR = /\s*\(?\bSim:?\s*\d+\s*[;,].*$/is;

/** A lista da Câmara não traz o placar em campo próprio, mas o escreve na descrição das nominais. */
export function temPlacarNaLista(v: Votacao): boolean {
  return (v.nominal && v.placar.sim + v.placar.nao > 0) || PLACAR.test(v.descricao ?? '');
}

/** Descrição sem os totais, para quando o placar já aparece ao lado. */
export function semPlacarNoTexto(descricao: string | null): string {
  return (descricao ?? '').replace(PLACAR, '').trim();
}
