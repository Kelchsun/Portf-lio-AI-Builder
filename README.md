# Portfólio AI Builder · Kelvin de Souza Silva

Arquivo. O endereço antigo (portfolioaibuilder.vercel.app) foi desativado; só o filme segue no ar, em https://carimbo-filme.vercel.app.

## Agentes de IA ao vivo (`/agentes`)

Quatro agentes reais, com dados fictícios. O Gemini decide quais ferramentas chamar (function calling); o código faz as contas, confere as regras e só aceita a entrega se ela passar; uma pessoa aprova no fim.

| Agente | Ferramentas | O que o código confere |
|---|---|---|
| Distribuição de demandas | `listar_demandas`, `listar_equipe`, `avaliar_plano`, `entregar_plano` | Especialidade, carga de cada pessoa, demanda sem responsável |
| Controle de prazos | `calcular_prazos`, `detalhar_processo`, `entregar_briefing` | Dias restantes; vencidos e urgentes não podem ficar de fora |
| Análise de vendas | `info_base`, `resumo_periodo`, `top_produtos`, `comparar_periodos`, `vendas_por_dia_da_semana`, `entregar_resposta` | Todas as contas; cada número da resposta traz a origem |
| Layout de site | `listar_secoes`, `listar_fontes`, `verificar_contraste`, `entregar_proposta` | Seções do catálogo, fontes válidas, contraste WCAG ≥ 4,5:1 |

- `agentes/index.html`: a página, com o caminho do agente e o botão de aprovação.
- `vercel.json`: encaminha `/api/agente` para a função serverless que roda no projeto do Ouvidoria Intelligence, onde fica a chave do Gemini.
- O código do servidor e os testes estão no repositório [Ouvidoria-Intelligence](https://github.com/Kelchsun/Ouvidoria-Intelligence): `api/agente.js` (laço do agente, até 8 passos), `api/_agentes.js` (dados fictícios, ferramentas e regras) e `tests/agentes.test.js`.

## Filme "Carimbo" (`/filme`)

Curta 3D de 42 s, feito só com código. Uma folha de reclamação passa por "a IA sugere, o código confere, uma pessoa aprova". Aos 24 s o filme para e só continua quando quem assiste clica em **Carimbar**.

- `filme/tempo.js`: todos os tempos. A imagem e o som leem daqui.
- `filme/filme.js`: cena em three.js, calculada em função do tempo.
- `filme/som.mp3`: trilha gerada por `filme/feito/som.py` (só numpy).
- `filme/carimbo.mp4`: a versão em vídeo, para publicar em outros lugares e para navegadores sem WebGL.
- `filme/three.js`: three.js 0.188.0 (MIT), só com os módulos usados.

Mudou o `tempo.js`? Gere o som de novo: `python3 filme/feito/som.py som.wav` e converta para MP3. O vídeo também precisa ser renderizado de novo (`filme/feito/render.js`).
