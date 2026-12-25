# Portfólio AI Builder (arquivo)

**Este repositório não publica mais o portfólio.** O projeto da Vercel que servia portfolioaibuilder.vercel.app foi apagado e o endereço responde 404. O portfólio atual é outro projeto, que não está aqui. Um merge na `main` não coloca nada no ar, nem o filme.

Se o pedido for "coloca no meu portfólio", diga isso antes de editar qualquer arquivo e pergunte onde o dono quer a mudança.

O filme em `/filme` está em https://carimbo-filme.vercel.app. O projeto `carimbo-filme` da Vercel não é ligado ao Git: depois do merge na `main`, é preciso criar um deploy de produção dele (pasta raiz `filme`).

Antes de mudar, leia o que se aplica: `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/SECURITY.md`.

## Conferir

- `node .claude/skills/verify/check.mjs`: fluxo no navegador, sem chaves e sem rede.

## Armadilhas

- O topo de `index.html` é um pacote React compilado, sem código-fonte aqui. As seções seguintes são HTML comum.
- O servidor dos agentes fica no repositório Ouvidoria-Intelligence. Mudou o formato da entrega, mude nos dois.
- Mudou `filme/tempo.js`: o som e o vídeo precisam ser gerados de novo.

## Como trabalhar aqui

- Responda no idioma do pedido (em geral, português do Brasil), curto, com o resultado primeiro.
- Trabalhe em branch. Nada está no ar antes do merge na `main`: diga isso e termine com o link e a única ação que falta ao dono.
- Publicar, apagar e gravar em produção só com OK explícito. Se a permissão for negada, não tente de novo nem contorne: diga o clique exato que resolve.
- Pedido de revisão vale para todas as telas, em 390 e 1440 px, olhando as capturas. Liste o que conferiu e corrija o que achar além do item citado.
- "Funciona" exige teste de ponta a ponta com a skill `verify`. A tela nunca mostra sucesso sem confirmação do servidor.
- Não invente número, nome ou fato. Se faltar, pergunte ou deixe marcado como pendente.
- Chave ou token colado no chat: não use, não repita, não grave. Peça para revogar.
- Se a tarefa depende de algo que não está neste repositório (robô de mensagens, projetos no computador do dono), diga na primeira resposta e pare.
- Este repositório é público: nada de nome de cliente, telefone ou dado interno.
- Link do X: leia por `https://api.fxtwitter.com/2/thread/<id>`.
