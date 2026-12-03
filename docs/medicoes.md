# Medições (smoke contra as APIs reais, 29/10/2026)

Tempo da primeira consulta (cache frio no BFF) e da segunda (cache quente). A frio, o tempo é dominado pelas APIs do
governo, que variam (de 0,2 s a 10 s para a mesma consulta); algumas rotas já pegam sub-consultas em cache de rotas
anteriores.

| Rota                                                       | Status | A frio | Quente |
| ---------------------------------------------------------- | ------ | ------ | ------ |
| `/api/parlamentares?nome=Nikolas`                          | 200    | 1,44 s | 2 ms   |
| `/api/parlamentares/camara/209787`                         | 200    | 0,08 s | 2 ms   |
| `/api/parlamentares/senado/6335`                           | 200    | 0,09 s | 1 ms   |
| `/api/parlamentares/camara/209787/presenca`                | 200    | 1,13 s | 2 ms   |
| `/api/parlamentares/senado/6335/presenca`                  | 200    | 0,46 s | 3 ms   |
| `/api/parlamentares/camara/209787/votos` (39 votações)     | 200    | 3,57 s | 3 ms   |
| `/api/parlamentares/senado/6335/votos`                     | 200    | 2 ms\* | 1 ms   |
| `/api/votacoes` (7 dias)                                   | 200    | 0,39 s | 2 ms   |
| `/api/votacoes?inicio=2026-09-01&fim=2026-10-28&limite=50` | 200    | 1,88 s | 3 ms   |
| `/api/votacoes/camara/2236186-60` (nominal)                | 200    | 0,09 s | 2 ms   |
| `/api/votacoes/senado/591273-7108` (nominal)               | 200    | 0,07 s | 1 ms   |
| `/api/votacoes/senado/586477-7104` (secreta)               | 200    | 0,06 s | 1 ms   |
| `/api/votacoes/camara/2620905-56` (simbólica)              | 200    | 0,09 s | 1 ms   |
| `/api/agenda`                                              | 200    | 0,50 s | 2 ms   |
| `/api/proposicoes` (30 dias, 100 KB)                       | 200    | 0,48 s | 4 ms   |
| `/api/proposicoes/camara/2560355`                          | 200    | 0,49 s | 1 ms   |
| `/api/proposicoes/senado/160005`                           | 200    | 0,45 s | 1 ms   |

\* reaproveitou a consulta da presença do mesmo senador (mesma chamada ao Senado, em cache).

Essas medições são do MVP e envelhecem: refaça antes de usá-las como referência.
