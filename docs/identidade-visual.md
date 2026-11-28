# Identidade visual do MATHEO: "papel fiscal"

O MATHEO lida com nota, recibo, carimbo e formulário. A identidade sai desse
mundo, para o sistema não ter a cara do shadcn de fábrica. Ela é só do MATHEO
(não é a biblioteca da empresa prevista no vault).

Vitrine com todos os componentes: `http://localhost:5173/identidade` (só em
desenvolvimento).

## Regras

| Elemento        | Como é                                                                                               | Onde está                            |
| --------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Cor             | Damasco `#FFA463` na ação principal, com texto marrom (AA). Laranja em texto só com `--brand-strong` | `src/index.css`                      |
| Tipografia      | Bricolage Grotesque em títulos e valores; Instrument Sans no resto; números `tabular-nums`           | `src/index.css`                      |
| Superfície      | Folha de papel: `paper` (raio 14px, borda, sombra quente)                                            | utilitário `paper`                   |
| Botão           | Tecla: base mais escura embaixo, afunda 1px no clique                                                | utilitário `key` + `button.tsx`      |
| Campo           | Linha de formulário: traço forte embaixo; no foco, linha laranja e fundo pêssego                     | utilitário `form-line`               |
| Foco de teclado | Contorno nítido de 2px na cor `--ring`, nunca brilho difuso                                          | utilitário `focus-ink`               |
| Situação        | Carimbo: borda e fundo na tinta da própria cor, com ponto                                            | `status-badge.tsx`, `badge.tsx`      |
| Tabela          | Bobina de recibo: linhas tracejadas, cabeçalho discreto, hover pêssego                               | `table.tsx`                          |
| Diálogo         | Folha destacada: borda serrilhada do recibo no topo                                                  | utilitário `receipt-top`             |
| Menus           | Item em foco com marca de tinta à esquerda                                                           | `dropdown-menu`, `select`, `command` |
| Avisos e toasts | Tira de cor à esquerda                                                                               | `notice.tsx`, `sonner.tsx`           |
| Sombras         | Quentes (marrom), nunca cinza neutro                                                                 | `--shadow-paper`, `--shadow-lift`    |

## Ao adicionar um componente do shadcn

1. `npx shadcn add <nome>` e troque o import de `cn` para `@/lib/utils/cn`.
2. Troque o visual de fábrica pelos utilitários acima: `focus-ink` no lugar de
   `ring-[3px]`, `form-line` em campos, `paper` em superfícies, `shadow-lift`
   em camadas flutuantes, `rounded-[6px]`/`rounded-[10px]` conforme o tamanho.
3. Inclua o componente na vitrine (`src/features/style-guide`).
