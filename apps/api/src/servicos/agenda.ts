import type { Casa, Evento } from '../dominio/tipos.js';
import { ErroFonte } from '../http/erros.js';
import { aviso, consultarCasas, type Aviso, type ResultadoLista } from './casas.js';
import type { OpcoesServicos } from './clientes.js';
import { mapearComLimite } from './concorrencia.js';
import type { Periodo } from './periodo.js';
import { idPlenarioCamara } from './plenario-camara.js';

const CONCORRENCIA = 5;

export function criarServicoAgenda(opcoes: OpcoesServicos) {
  const { camara, senado } = opcoes.clientes;
  const plenario = idPlenarioCamara(camara);

  /** Eventos do Plenário da Câmara, cada um com a sua pauta. */
  async function agendaCamara(periodo: Periodo): Promise<ResultadoLista<Evento>> {
    const idOrgao = await plenario();
    const eventos = await camara.listarEventos({
      dataInicio: periodo.inicio,
      dataFim: periodo.fim,
      idOrgao,
    });
    const avisos: Aviso[] = [];
    const itens = await mapearComLimite(eventos, CONCORRENCIA, async (e) => {
      try {
        return { ...e, pauta: await camara.obterPautaDoEvento(e.id) };
      } catch (erro) {
        if (!(erro instanceof ErroFonte)) throw erro;
        avisos.push(aviso('camara', `Não foi possível carregar a pauta do evento ${e.id}.`));
        return e;
      }
    });
    return { itens, avisos };
  }

  async function listar(f: { casa?: Casa; periodo: Periodo }): Promise<ResultadoLista<Evento>> {
    const { resultados, avisos } = await consultarCasas(
      f.casa,
      {
        camara: () => agendaCamara(f.periodo),
        senado: async () => ({
          itens: await senado.listarAgenda(f.periodo.inicio, f.periodo.fim),
          avisos: [] as Aviso[],
        }),
      },
      opcoes.aoFalhar,
    );
    const partes = [resultados.camara, resultados.senado].filter((r) => r !== undefined);
    const itens = partes
      .flatMap((r) => r.itens)
      .sort((a, b) => (a.inicio ?? '9').localeCompare(b.inicio ?? '9') || a.id.localeCompare(b.id));
    return { itens, avisos: [...avisos, ...partes.flatMap((r) => r.avisos)] };
  }

  return { listar };
}

export type ServicoAgenda = ReturnType<typeof criarServicoAgenda>;
