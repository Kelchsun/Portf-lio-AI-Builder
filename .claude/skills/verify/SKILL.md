---
name: verify
description: Confere o portfólio e a página /agentes de ponta a ponta no navegador (abas, simulação, links, os quatro agentes, aprovação, erro, celular). Use depois de mudar index.html, agentes/ ou vercel.json, e antes de dizer que uma mudança está pronta.
---

# Verificar o portfólio

1. Tenha o repositório `Ouvidoria-Intelligence` ao lado deste. É lá que roda o servidor dos agentes. Se estiver em outro lugar, defina `OUVIDORIA_DIR`.
2. `node .claude/skills/verify/check.mjs`: abre as duas páginas num navegador e roda os quatro agentes.
3. Olhe as capturas de tela que o script salva (o caminho sai no fim). Teste verde não garante que a tela está bonita.
4. Exercite o que você mudou. O script cobre só o fluxo principal. Rode `node .claude/skills/verify/check.mjs --servir`, abra o endereço e tente quebrar a mudança: clique duplo, teclado, texto longo, 390 px de largura.
5. Mudou um fluxo principal? Atualize o `check.mjs` no mesmo commit.

O script usa as páginas daqui e o `api/agente.js` real do outro repositório, com as ferramentas e conferências de verdade. Só o Gemini é simulado: nada sai do computador e nenhuma chave é necessária. Por isso ele não prova que o encaminhamento do `vercel.json`, a chave ou a cota funcionam no site publicado.

Requer o Playwright com Chromium. Se faltar: `npm i --no-save playwright && npx playwright install chromium`.

Ao relatar, diga o que passou, o que falhou (com a mensagem) e o que não foi testado.
