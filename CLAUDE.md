# MinhaSaúde

App front-end de acompanhamento de saúde pessoal (glicemia e peso). Stack: Vite + React + TypeScript, Dexie (IndexedDB), Recharts. Dados 100% locais no navegador.

## Planos
- Salve todo plano (planejamento de fases, features, refactors) em `.claude/plans/`, nunca em `docs/` nem na raiz.
- O plano geral do projeto é `.claude/plans/PLANO.md`; atualize a seção "Status" dele ao concluir etapas.

## Antes de dizer que terminou
- Sempre verifique se a aplicação está funcionando antes de responder que o trabalho está concluído:
  1. `npx tsc -b` e `npm run build` sem erros;
  2. rode o app (`npm run dev`) e confira a mudança de fato, no navegador, sem erros no console;
  3. se não foi possível testar algo, diga explicitamente o que não foi verificado.
- Não afirme "pronto/funcionando" com base só no build.
