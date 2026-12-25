# Princípios de design

Os valores em uso ficam no `:root` de `index.html` e de `agentes/index.html`. São dois arquivos independentes: mudou um token, mude nos dois.

## Identidade

- Papel e tinta: fundo `--paper` #f3efe5, texto `--ink` #171915, cartões `--card` #fffdf7.
- Verde-limão `--acc` #c5f36b é o destaque da marca, sempre com texto escuro por cima.
- Apoio: `--aqua`, `--lilac`, `--amber` e `--coral`, para separar assuntos, não para enfeitar.
- Archivo Black nos títulos, Inter no texto e JetBrains Mono em nomes de ferramentas e dados técnicos.
- Contorno escuro e jeito de adesivo e papel. Não use degradê genérico nem visual de painel corporativo.

## Regras

- O portfólio tem cara própria: não herda o vermelho do Ouvidoria nem o azul da SEMAD.
- Contraste mínimo de 4,5:1 no texto. É a mesma regra que o agente de layout cobra.
- Abas, passos e carrosséis funcionam pelo teclado, com `aria-selected` e foco visível.
- Movimento desligado com `prefers-reduced-motion`. O conteúdo não pode depender de animação para aparecer.
- Sem rolagem lateral em 390 px. O que se arrasta com o mouse também funciona no toque.
- Textos em português do Brasil, frases curtas, sem jargão. Se usar um termo técnico, explique ao lado.
