# Deploy no GitHub Pages

O site é publicado automaticamente pelo workflow
[`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) a cada push na branch
`main`.

## Configuração inicial (uma vez)

1. Crie o repositório no GitHub e faça push do projeto.
2. Em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**.
3. Pronto. O próximo push em `main` builda e publica.

## Caminho base (`VITE_BASE`)

O Vite precisa saber sob qual caminho o site é servido:

- **Página de usuário** — repositório chamado `Cassio-Duvoisin.github.io`: o site fica em
  `https://cassio-duvoisin.github.io/`. Mantenha `VITE_BASE: /` (padrão no workflow) e
  `pathSegmentsToKeep = 0` em [`public/404.html`](../public/404.html).
- **Página de projeto** — repositório com outro nome (ex.: `portfolio`): o site fica em
  `https://cassio-duvoisin.github.io/portfolio/`. Ajuste no workflow `VITE_BASE: /portfolio/`
  e mude `pathSegmentsToKeep = 1` em `public/404.html`.

O arquivo `404.html` + o decodificador em `index.html` garantem que links diretos para
rotas (ex.: `/projetos`) funcionem no GitHub Pages (SPA fallback).

## O que o workflow faz

1. Instala dependências (`npm ci`).
2. Atualiza os repositórios do GitHub (`npm run fetch:github`) — não-fatal: em caso de
   falha/limite de API, mantém o snapshot commitado.
3. Roda `npm run lint`, `npm test` e os testes E2E + acessibilidade (`npm run test:e2e`).
4. Builda (`npm run build`) e publica `dist/` no Pages.

## Token do GitHub (opcional)

O workflow usa o `GITHUB_TOKEN` automático das Actions para elevar o limite da API ao
buscar repositórios. Nada precisa ser configurado manualmente.

## Deploy manual

Na aba **Actions**, o workflow "Deploy to GitHub Pages" pode ser disparado à mão
(`workflow_dispatch`).
