# collectDocs

Função que lê arquivos `.md` do disco e retorna um array de documentos prontos para serem passados ao `<WikiPage>`.

Deve ser chamada em um **Server Component** — ela usa `fs` do Node.js.

## Importação

```ts
import { collectDocs } from "doc-generator/server";
```

## Assinatura

```ts
function collectDocs(docsDir: string, config?: WikiConfig): WikiDoc[]
```

## Parâmetros

### `docsDir: string`

Caminho absoluto para a pasta com os arquivos `.md`.

```ts
const docsDir = path.join(process.cwd(), "docs");
```

### `config?: WikiConfig`

Configuração opcional de seções.

```ts
interface WikiConfig {
  sectionMap?: Record<string, string>;  // renomeia seções
  sectionDefault?: string;              // nome padrão para seções sem mapeamento
}
```

**`sectionMap`** — mapeia o nome da pasta raiz para um nome de exibição na sidebar:

```ts
sectionMap: {
  index: "Apresentação",   // docs/index.md → seção "Apresentação"
  guia: "Guia do Usuário", // docs/guia/*.md → seção "Guia do Usuário"
  api: "Referência",       // docs/api/*.md → seção "Referência"
}
```

**`sectionDefault`** — usado quando a pasta não tem mapeamento em `sectionMap`. Padrão: usa o nome da própria pasta.

## Retorno: `WikiDoc[]`

```ts
interface WikiDoc {
  name: string;     // caminho relativo sem extensão, ex: "guia/como-usar"
  title: string;    // primeiro # H1 do arquivo, ou o nome do arquivo
  content: string;  // conteúdo completo do .md
  section: string;  // seção calculada a partir do sectionMap
}
```

## Como as seções são calculadas

A seção de um documento é determinada pela **primeira pasta** do seu caminho:

| Arquivo | `name` | Seção |
|---------|--------|-------|
| `docs/index.md` | `index` | `sectionMap["index"]` ou `"index"` |
| `docs/guia/intro.md` | `guia/intro` | `sectionMap["guia"]` ou `"guia"` |
| `docs/api/auth.md` | `api/auth` | `sectionMap["api"]` ou `"api"` |

## Arquivo `index.md` em pastas

Um arquivo `index.md` dentro de uma subpasta é tratado como a **página da própria pasta**, não como um filho:

```
docs/
└── guia/
    ├── index.md      ← página "Guia" (aparece como "Início" no submenu)
    └── avancado.md   ← sub-página "Avançado"
```

## Exemplo completo

```ts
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
    sectionDefault: "Outros",
  });

  return <WikiPage docs={docs} />;
}
```
