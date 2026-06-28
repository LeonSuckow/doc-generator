# Instalação

## 1. Instalar via npm

```bash
npm install doc-generator
```

Isso baixa o pacote do registry npm — igual a qualquer outra dependência. Não é necessário ter o código-fonte da lib no seu projeto.

---

## 2. Importar o CSS da lib

No layout raiz do seu projeto Next.js, importe o CSS pré-compilado:

```tsx
// src/app/layout.tsx
import "doc-generator/styles.css";

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
```

O arquivo `styles.css` traz todas as classes Tailwind dos componentes, as variáveis de cor do sidebar e as animações — sem nenhuma configuração adicional de Tailwind no seu projeto.

---

## 3. Criar o layout da wiki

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

---

## 4. Criar a página da wiki

```tsx
// src/app/wiki/page.tsx
import path from "path";
import { collectDocs } from "doc-generator/server";
import { WikiPage } from "doc-generator";

export default function WikiPageServer() {
  const docs = collectDocs(path.join(process.cwd(), "docs"), {
    sectionMap: {
      index: "Apresentação",
      guia: "Guia",
      api: "Referência",
    },
  });

  return <WikiPage docs={docs} />;
}
```

---

## 5. Criar a pasta `docs/`

Na raiz do seu projeto, crie a pasta `docs/` com os arquivos Markdown:

```
docs/
├── index.md           ← página inicial
├── guia/
│   └── como-usar.md
└── api/
    └── endpoints.md
```

Acesse `/wiki` no browser — pronto.

---

## Alterando a senha de acesso

A senha padrão é `wiki123`. Para alterar, passe a prop `password` para o componente:

```tsx
<WikiPage docs={docs} password="minha-senha" />
```

---

## Desenvolvimento local (contribuindo com a lib)

Se você está trabalhando na lib em si (não apenas usando-a), use `file:` ou workspace para apontar para a pasta local sem precisar publicar:

```json
// package.json do seu projeto de teste
{
  "dependencies": {
    "doc-generator": "file:../doc-generator"
  }
}
```

Rode `npm run build` dentro de `doc-generator` para gerar o `dist/` antes de usar.
