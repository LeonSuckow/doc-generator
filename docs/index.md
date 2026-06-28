# doc-generator

O **doc-generator** é uma biblioteca React para Next.js que transforma arquivos Markdown em uma wiki navegável — com sidebar, busca, table of contents e temas customizáveis.

## O que ele faz

Você escreve sua documentação em arquivos `.md`, organiza em pastas, e o doc-generator cuida de toda a interface: leitura dos arquivos no servidor, renderização no cliente, navegação, busca e temas.

## Características

| Funcionalidade | Descrição |
|----------------|-----------|
| Sidebar | Navegação hierárquica por seções e sub-seções |
| Busca | Filtragem por título e nome do documento |
| TOC | Table of Contents lateral gerado automaticamente |
| Temas | Dark, Light e customização de cores por token |
| Links internos | Links entre documentos `.md` resolvidos automaticamente |
| Senha de acesso | Tela de login simples para proteger a wiki |

## Arquitetura

A lib é dividida em duas partes com responsabilidades distintas:

```
doc-generator
├── /server  →  collectDocs()   — lê os .md do disco (Node.js)
└── /        →  <WikiPage>      — renderiza a interface (Client Component)
```

O **Server Component** do seu projeto chama `collectDocs()` e passa o resultado para `<WikiPage>`, que roda no browser.

## Estrutura de um projeto usando a lib

```
meu-projeto/
├── docs/                    ← seus arquivos .md
│   ├── index.md
│   ├── guia/
│   │   └── como-comecar.md
│   └── api/
│       └── endpoints.md
└── src/
    └── app/
        └── wiki/
            ├── layout.tsx   ← layout fixo (fixed inset)
            └── page.tsx     ← Server Component que usa a lib
```
