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
- **Currículo** — PDF embutido em **duas versões** (PT/EN), com seletor, download e
  abertura em nova aba. Gerado do LaTeX por `npm run build:cv`.
- **Projetos** em três seções: destaques curados (com metadados do GitHub), **Trabalhos**
  acadêmicos com PDF legível no próprio site, e demais repositórios. Projetos sem
  repositório (placas KiCad) se apresentam por **galeria de imagens**.
- **Publicações** agrupadas por gênero — artigos, preprints, capítulos, livros,
  monografias e patentes — cada um com seus campos próprios.
- **Certificados** em grade, com **miniatura real** da primeira página e visualizador de
  PDF embutido (carregado sob demanda).

## Scripts

| Comando                | Descrição                                                                      |
| ---------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`          | Servidor de desenvolvimento (Vite).                                            |
| `npm run build`        | Type-check + build de produção em `dist/`.                                     |
| `npm run preview`      | Servir o build de produção localmente.                                         |
| `npm run lint`         | ESLint.                                                                        |
| `npm run format`       | Prettier.                                                                      |
| `npm test`             | Testes unitários (Vitest).                                                     |
| `npm run test:e2e`     | Testes end-to-end + acessibilidade (Playwright).                               |
| `npm run parse:lattes` | Gera `lattes.json` a partir do XML do Lattes (rodar **localmente**).           |
| `npm run fetch:github` | Gera `github-repos.json` a partir da API do GitHub.                            |
| `npm run build:cv`     | Compila os PDFs do currículo (PT/EN) a partir do LaTeX (rodar **localmente**). |
| `npm run build:assets` | Gera miniaturas dos certificados e imagens dos projetos (**localmente**).      |

## Estrutura

```
content/            Conteúdo curado (JSON bilíngue): projetos, trabalhos, publicações,
                    certificados, taxonomia (grafo) e perfil.
public/certificates/  PDFs dos certificados (servidos estaticamente).
public/certificates/thumbs/  Miniaturas WebP geradas (build:assets).
public/curriculo/   PDFs do currículo (curriculo-pt.pdf, curriculo-en.pdf) — gerados.
public/media/       Imagens otimizadas dos projetos (build:assets).
public/works/       PDFs dos trabalhos acadêmicos.
documents/          Originais: certificados, fonte LaTeX do currículo e imagens de
                    origem dos projetos (LOCAL — gitignored; CPF / arquivos grandes).
data/lattes/        XML do Lattes (LOCAL — gitignored; contém dados pessoais).
scripts/            Geradores/processadores: parser do Lattes, fetch do GitHub,
                    build do currículo, ingestão de certificados e otimização de
                    imagens (Python).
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
- [Currículo](docs/curriculo.md) — compilar os PDFs PT/EN a partir do LaTeX.
- [Imagens](docs/media.md) — miniaturas de certificado e galeria dos projetos.
- [Atualizar o Lattes](docs/lattes-refresh.md) — exportar o XML e regenerar o JSON.
- [Deploy](docs/deploy.md) — GitHub Pages e caminho base.
- [Mapeamento do Lattes](docs/lattes-mapping.md) — referência técnica do parser.

Para atualizar o **currículo**, edite os `.tex` em `documents/Curriculum/` e rode
`npm run build:cv`. Detalhes em [docs/curriculo.md](docs/curriculo.md).

## Privacidade do Lattes

⚠️ O XML exportado do Lattes contém dados pessoais sensíveis (CPF, RG, endereço,
telefone, nome dos pais). Ele fica em `data/lattes/` e está **no `.gitignore`** — nunca é
commitado. O parser roda localmente e gera um JSON **sanitizado** (apenas dados
profissionais), que é o único artefato versionado/publicado.

## Plano

O plano de arquitetura e execução está em
[`plans/portfolio-site-plan.md`](plans/portfolio-site-plan.md); a expansão de conteúdo
(currículo bilíngue, trabalhos, mídia, miniaturas e publicações tipadas) está em
[`plans/portfolio-content-expansion-plan.md`](plans/portfolio-content-expansion-plan.md).
