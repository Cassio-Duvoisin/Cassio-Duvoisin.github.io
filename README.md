# Portfólio — Cassio Duvoisin

Site pessoal de portfólio profissional. SPA estática em **React + TypeScript (Vite)**,
estilizada com **Tailwind CSS** (tipografia serifada, paleta neutra com acento âmbar),
bilíngue **PT/EN**, com tema claro/escuro, publicada no **GitHub Pages**.

Conteúdo dinâmico (currículo Lattes e repositórios do GitHub) é resolvido para JSON em
tempo de build; o site final é 100% estático.

## Destaques

- **Home** com um **Mapa de Conhecimento** interativo de **bolhas aninhadas**
  (circle-packing): áreas contêm subáreas/ferramentas que contêm os itens; cada item
  aparece dentro de cada tag que possui.
- **Currículo** — página com o PDF do currículo embutido, atualizável trocando o arquivo.
- **Projetos** curados, com metadados do GitHub (estrelas, linguagem) integrados.
- **Publicações** com título, resumo e link.
- **Certificados** em grade, com visualizador de PDF embutido (carregado sob demanda).

## Scripts

| Comando | Descrição |
| ------- | --------- |
| `npm run dev` | Servidor de desenvolvimento (Vite). |
| `npm run build` | Type-check + build de produção em `dist/`. |
| `npm run preview` | Servir o build de produção localmente. |
| `npm run lint` | ESLint. |
| `npm run format` | Prettier. |
| `npm test` | Testes unitários (Vitest). |
| `npm run test:e2e` | Testes end-to-end + acessibilidade (Playwright). |
| `npm run parse:lattes` | Gera `lattes.json` a partir do XML do Lattes (rodar **localmente**). |
| `npm run fetch:github` | Gera `github-repos.json` a partir da API do GitHub. |

## Estrutura

```
content/            Conteúdo curado (JSON bilíngue): projetos, publicações,
                    certificados, taxonomia (grafo) e perfil.
public/certificates/  PDFs dos certificados (servidos estaticamente).
public/curriculo/   PDF do currículo (curriculo.pdf) — trocável.
documents/          Originais dos certificados (LOCAL — gitignored; CPF / arquivos grandes).
data/lattes/        XML do Lattes (LOCAL — gitignored; contém dados pessoais).
scripts/            Geradores/processadores: parser do Lattes, fetch do GitHub,
                    compressão e ingestão de certificados (Python).
src/content/        Contrato de conteúdo (tipos + schema Zod) e loaders.
src/content/generated/  JSON gerado (lattes.json, github-repos.json) — commitado.
src/graph/          Construção pura do grafo de conhecimento.
src/pages/, src/components/, src/layout/  UI da aplicação.
e2e/                Testes Playwright.
docs/               Documentação de autoria e operação.
```

## Documentação

- [Autoria de conteúdo](docs/content-authoring.md) — como adicionar projetos, publicações,
  certificados e tags.
- [Certificados](docs/certificates.md) — pipeline de compressão e remoção de CPF.
- [Atualizar o Lattes](docs/lattes-refresh.md) — exportar o XML e regenerar o JSON.
- [Deploy](docs/deploy.md) — GitHub Pages e caminho base.
- [Mapeamento do Lattes](docs/lattes-mapping.md) — referência técnica do parser.

Para atualizar o **currículo**, basta substituir o arquivo `public/curriculo/curriculo.pdf`.

## Privacidade do Lattes

⚠️ O XML exportado do Lattes contém dados pessoais sensíveis (CPF, RG, endereço,
telefone, nome dos pais). Ele fica em `data/lattes/` e está **no `.gitignore`** — nunca é
commitado. O parser roda localmente e gera um JSON **sanitizado** (apenas dados
profissionais), que é o único artefato versionado/publicado.

## Plano

O plano de arquitetura e execução está em
[`plans/portfolio-site-plan.md`](plans/portfolio-site-plan.md).
