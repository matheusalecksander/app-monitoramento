/** Explica a situação atual de um projeto em linguagem simples (a frase "Na prática:"). */
export function naPratica(situacao: string | null, orgao: string | null): string {
  const s = (situacao ?? '').toLowerCase();
  const onde = orgao ? ` No momento, está em: ${orgao}.` : '';
  if (/arquiv/.test(s))
    return `O projeto foi arquivado e, por enquanto, não segue em análise.${onde}`;
  if (/(transformad|sancionad|promulgad|virou lei)/.test(s)) {
    return `O projeto já foi aprovado e virou lei.${onde}`;
  }
  if (/(retirad|devolvid)/.test(s)) return `O projeto saiu da fila de análise.${onde}`;
  if (/(aguardando|pronta? para|pauta)/.test(s)) {
    return `O projeto está na fila, esperando ser analisado ou votado.${onde}`;
  }
  if (/(aprovad)/.test(s))
    return `O projeto foi aprovado nesta etapa e segue para o próximo passo.${onde}`;
  if (/(rejeitad)/.test(s)) return `O projeto foi rejeitado nesta etapa.${onde}`;
  if (/(apresenta|receb)/.test(s))
    return `O projeto acabou de entrar e ainda vai ser encaminhado para análise.${onde}`;
  return `O projeto está em andamento. Veja abaixo por onde ele já passou.${onde}`;
}
