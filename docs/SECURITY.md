# Modelo de ameaças

Site estático e público, sem login, banco ou cookies. O risco é baixo: não acrescente proteção que não protege nada.

## O que proteger

1. **A reputação do Kelvin.** Página fora do ar, alterada ou com informação falsa é o pior caso.
2. **A chave do Gemini.** Fica só no servidor, no projeto do Ouvidoria Intelligence. Nunca coloque chave neste repositório: tudo aqui é público.
3. **Dados de terceiros.** Nenhum dado real do MPRJ, do Bradesco Seguros, da UFRRJ ou de participantes de eventos, nem em captura de tela.

## Regras

- `/agentes` só fala com `/api/agente`, que o `vercel.json` encaminha ao Ouvidoria Intelligence. Não chame o Gemini direto do navegador.
- A resposta do agente é não confiável: escape com `esc` antes de montar HTML.
- O texto digitado pelo visitante vai para o Google. Não peça dados pessoais.
- Origem permitida, limite de uso e validação ficam no servidor (`api/agente.js`, no outro repositório). Mudou o domínio do portfólio, atualize a lista de lá.
- Aprovar um agente não executa nada. Se um dia executar, este documento precisa ser revisto antes.

## Riscos aceitos

- Qualquer pessoa pode gastar a cota de demonstração do Gemini. O limite por IP reduz, e a página avisa quando a cota acaba.
- Um visitante pode levar o agente a escrever algo estranho. Só ele vê o resultado, que não é salvo.
