/** Limita quantas tarefas assíncronas rodam ao mesmo tempo. */
export class Semaforo {
  private emUso = 0;
  private readonly fila: Array<() => void> = [];

  constructor(private readonly limite: number) {}

  async executar<T>(tarefa: () => Promise<T>): Promise<T> {
    await this.adquirir();
    try {
      return await tarefa();
    } finally {
      this.liberar();
    }
  }

  private adquirir(): Promise<void> {
    if (this.emUso < this.limite) {
      this.emUso++;
      return Promise.resolve();
    }
    return new Promise((resolver) => this.fila.push(resolver));
  }

  private liberar(): void {
    const proximo = this.fila.shift();
    if (proximo) proximo();
    else this.emUso--;
  }
}
