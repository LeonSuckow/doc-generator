# Publicando no npm

Para que alguém possa fazer `npm install doc-generator`, o pacote precisa estar publicado em um registry. Este guia mostra como fazer isso.

## Pré-requisitos

- Conta no [npmjs.com](https://www.npmjs.com)
- Login no npm via terminal: `npm login`

## Verificar se o nome está disponível

```bash
npm view doc-generator
```

Se retornar `404`, o nome está livre. Se já existir, você precisará usar um nome com escopo (ex: `@coonecta/doc-generator`).

**Com escopo**, altere o `package.json`:

```json
{
  "name": "@coonecta/doc-generator"
}
```

E publique com:

```bash
npm publish --access public
```

## Publicar

```bash
npm publish
```

O script `prepublishOnly` roda automaticamente antes — ele executa `npm run build` e garante que o `dist/` está atualizado. Você nunca publica código desatualizado por acidente.

## Versionar

Antes de publicar uma nova versão, atualize o número no `package.json`:

```bash
# patch: 0.1.0 → 0.1.1 (correção de bug)
npm version patch

# minor: 0.1.0 → 0.2.0 (feature nova, sem quebrar compatibilidade)
npm version minor

# major: 0.1.0 → 1.0.0 (breaking change)
npm version major
```

Depois publique normalmente:

```bash
npm publish
```

## Registry privado (opcional)

Se não quiser publicar no npm público, você pode usar o **GitHub Packages** como registry privado:

```bash
# Autenticar com um Personal Access Token com permissão packages:write
npm login --registry=https://npm.pkg.github.com

# Publicar
npm publish --registry=https://npm.pkg.github.com
```

O consumidor precisará adicionar ao `.npmrc` do projeto:

```
@coonecta:registry=https://npm.pkg.github.com
```

E instalar normalmente:

```bash
npm install @coonecta/doc-generator
```

## O que é publicado

O campo `"files": ["dist"]` no `package.json` garante que apenas o `dist/` vai para o registry — sem código-fonte, sem arquivos de configuração de desenvolvimento, sem o demo app. O consumidor baixa só o que precisa.

```
dist/
├── index.js        ← componentes client ("use client")
├── index.d.ts      ← tipos TypeScript
├── server.js       ← collectDocs()
├── server.d.ts     ← tipos TypeScript
└── styles.css      ← CSS pré-compilado
```
