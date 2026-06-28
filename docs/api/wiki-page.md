# WikiPage

Componente React que renderiza a interface completa da wiki: sidebar, conteúdo em Markdown, TOC, busca e temas.

É um **Client Component** (`"use client"`). Deve receber os dados já carregados — tipicamente vindos de um Server Component via `collectDocs`.

## Importação

```ts
import { WikiPage } from "doc-generator";
```

## Props

```ts
interface WikiPageProps {
  docs: WikiDoc[];
}
```

### `docs: WikiDoc[]`

Array de documentos retornado por `collectDocs()`. Cada item tem:

```ts
interface WikiDoc {
  name: string;     // identificador único do documento
  title: string;    // título extraído do H1
  content: string;  // Markdown completo
  section: string;  // grupo/seção na sidebar
}
```

## Funcionalidades

### Autenticação

A wiki exibe uma tela de login antes do conteúdo. A senha padrão é `wiki123`.

Para alterar, edite a constante no arquivo fonte da lib:

```ts
// src/components/wiki-page.tsx
const WIKI_PASSWORD = "sua-senha-aqui";
```

A sessão é mantida via `sessionStorage` — o usuário precisa logar novamente ao fechar o browser.

### Temas

O botão de paleta no canto inferior direito abre o painel de temas:

- **Dark** — fundo escuro (padrão)
- **Light** — fundo claro
- **Customizado** — seleção de cor individual por token

As preferências são salvas em `localStorage`.

### Links internos

Links em Markdown que apontam para outros documentos da wiki são interceptados e navegam internamente (sem reload):

```md
Veja também: [Como instalar](../inicio/instalacao)
```

Caminhos relativos e absolutos (iniciando com `/`) são suportados.

### TOC automático

A Table of Contents lateral é gerada automaticamente a partir dos headings `##` e `###` do documento ativo.

### URL sincronizada

A URL é atualizada ao trocar de documento:

```
/wiki?doc=guia/como-usar
```

Isso permite compartilhar links diretos para um documento específico.

## Exemplo de uso

```tsx
// src/app/wiki/page.tsx
import path from "path";
import { collectDocs } from "doc-generator/server";
import { WikiPage } from "doc-generator";

export default function WikiPageServer() {
  const docs = collectDocs(path.join(process.cwd(), "docs"), {
    sectionMap: { index: "Apresentação" },
  });

  return <WikiPage docs={docs} />;
}
```

```tsx
// src/app/wiki/layout.tsx
import type { ReactNode } from "react";

export default function WikiLayout({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-10 overflow-hidden bg-slate-950">
      {children}
    </div>
  );
}
```
