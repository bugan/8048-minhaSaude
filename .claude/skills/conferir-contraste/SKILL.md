---
name: conferir-contraste
description: Use SEMPRE que alterar o layout, estilos ou cores do MinhaSaúde (index.css, App.tsx, componentes, cores de gráficos, tema claro/escuro). Faz a conferência de autocontraste (WCAG) de todos os elementos alterados, principalmente quando cores mudam, antes de dizer que terminou.
---

# Conferir contraste (WCAG) após mudanças de layout

Rode esta checagem toda vez que mexer em layout/estilo, e obrigatoriamente quando mudar cor, fundo, gradiente, sombra, borda ou tema. Não diga "pronto" sem ela.

## Limites a atingir
- Texto normal (< 18px, ou < 14px negrito): **≥ 4.5:1**
- Texto grande (≥ 18px, ou ≥ 14px negrito): **≥ 3:1**
- Elementos de interface e gráficos (bordas de inputs, foco, ícones, linhas, pontos, barras de progresso): **≥ 3:1** contra o fundo adjacente
- Informação nunca só por cor (o app já usa rótulos nos badges; mantenha).

## Passos
1. **Liste os elementos alterados**: veja o que mudou (diff do que você editou) e monte a lista de pares texto/fundo, p.ex. título × fundo da página, texto do botão × botão, texto da faixa roxa × gradiente, badge × cor do badge, `--muted` × `--card`, texto dentro de cards flutuantes, labels de gráfico, estado `:focus-visible`, estado `on`/hover.
2. **Resolva as cores reais**: tokens em `src/index.css` (`:root`, `[data-theme='dark']` e o bloco `prefers-color-scheme: dark`). Confira **os dois temas, claro e escuro**. Para `color-mix`, transparências (`#fff4`) e gradientes, calcule a cor resultante sobre o fundo real; em gradiente, teste as **duas pontas** (pior caso).
3. **Calcule** com o script:
   ```
   node .claude/skills/conferir-contraste/scripts/contraste.mjs "<texto>" "<fundo>" "rótulo" [min]
   ```
   Pode passar vários trios de uma vez. `min` padrão 4.5 (use 3 para texto grande/UI). Aceita `#rgb`, `#rrggbb`, `#rrggbbaa` (alpha composto sobre `--over`, opcional via variável de ambiente `OVER`, padrão `#ffffff`). Sai com código 1 se algum par falhar.
4. **Corrija** o que falhar: ajuste o token (escurecer/clarear) em vez de remendar elemento a elemento, e rode de novo os dois temas até tudo passar.
5. **Confirme visualmente** no app rodando (claro e escuro) quando possível; ferramenta calcula, mas o olho pega texto sobre gradiente/imagem.
6. **Reporte** no fim: tabela curta com par, razão e passou/falhou (e o que foi corrigido). Se algo não foi verificado (ex.: um estado hover, o tema escuro), diga explicitamente.

## Armadilhas conhecidas neste projeto
- Texto branco sobre rosa/lilás claro (`--pink`, `--pri` no claro) costuma ficar abaixo de 4.5.
- `--muted` sobre fundos tingidos (`color-mix` com `--pri`) perde contraste.
- Cores fixas nos gráficos (`Charts.tsx`: `#c0392b`, `#2f6fdb`, `#e67e22`, `#2e9e5b`) precisam passar nos dois temas.
- Texto com opacidade (`opacity:.85`) na faixa/banner roxo reduz o contraste real.
