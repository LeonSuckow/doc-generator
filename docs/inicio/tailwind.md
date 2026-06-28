# CSS e estilos

## Como funciona

O doc-generator distribui um arquivo CSS pré-compilado em `dist/styles.css`. Ele contém:

- Todas as classes Tailwind usadas pelos componentes da lib
- As variáveis CSS padrão do sidebar (tema dark)
- As animações de abertura e fechamento do menu collapsible

Ao importar `"doc-generator/styles.css"` no layout raiz do seu projeto, nenhuma outra configuração de CSS é necessária.

## O projeto consumidor não precisa de Tailwind?

Não necessariamente. Se o seu projeto **não usa Tailwind**, o import do `styles.css` é suficiente — os estilos dos componentes da wiki já estão lá.

Se o seu projeto **já usa Tailwind v4**, as classes da lib estarão duplicadas no CSS final (uma vez no styles.css, outra vez gerada pelo Tailwind do projeto), mas isso é inofensivo — CSS idempotente.

## Cores padrão do sidebar

O `styles.css` define estas variáveis no `:root` como ponto de partida (tema dark):

```css
:root {
  --sidebar: #0f172a;
  --sidebar-foreground: #94a3b8;
  --sidebar-accent: #1e293b;
  --sidebar-accent-foreground: #f1f5f9;
  --sidebar-border: #1e293b;
  --sidebar-ring: #1e293b;
}
```

Essas cores são sobrescritas em tempo de execução pelo `<WikiPage>` conforme o tema selecionado (Dark, Light ou Customizado). O `:root` serve apenas como fallback antes da hidratação.

## Customizando as cores padrão

Se quiser mudar as cores do estado inicial (antes da hidratação), sobrescreva as variáveis no CSS global do seu projeto **depois** do import:

```css
/* globals.css */
@import "tailwindcss";

/* Sobrescreve os defaults da lib */
:root {
  --sidebar: #1a1a2e;
  --sidebar-accent: #16213e;
}
```

Os temas configuráveis dentro da wiki (pelo botão de paleta) continuam funcionando normalmente.
