```yaml
Status: READY_FOR_EXECUTION
Agent: Planner
Schema Version: 1.2.0
Complexity Tier: LARGE
Confidence: 0.92
Abstain:
  is_abstaining: false
Summary: >
  Expande o portfólio em cinco frentes acopladas por um único contrato de conteúdo:
  (1) currículo bilíngue gerado do LaTeX em documents/Curriculum e publicado como dois
  PDFs visualizáveis e baixáveis; (2) uma seção "Trabalhos" dentro da página de Projetos
  para PDFs acadêmicos (TCC, artigos, relatórios) abertos no visualizador embutido;
  (3) galeria opcional de imagens por projeto, viabilizando os projetos de PCB KiCad sem
  repositório GitHub; (4) miniaturas reais dos certificados nos cartões, geradas em tempo
  de build a partir dos PDFs já publicados; (5) um modelo tipado de publicações que
  distingue artigo, monografia, livro, capítulo, preprint e patente, com referência
  cruzada para o PDF em Trabalhos quando ele existir. A abordagem estende o schema Zod
  existente com campos opcionais (zero migração de dados), acrescenta pipelines locais de
  ativos que commitam apenas artefatos derivados (espelhando o padrão já usado para Lattes
  e certificados), e mantém o CI livre de LaTeX e de Python.
```

# Plano — Expansão de Conteúdo do Portfólio

## 1. Context & Analysis

### Fatos verificados (lidos do repositório)

1. O contrato de conteúdo é Zod-first: [src/content/schema.ts](src/content/schema.ts) é a
   fonte única, [src/content/types.ts](src/content/types.ts) infere os tipos e
   [src/content/index.ts](src/content/index.ts) valida `content/*.json` em tempo de import,
   lançando erro que quebra build e testes.
2. A integridade referencial de tags é imposta por `findDanglingTags` em
   [src/content/index.ts:52-59](src/content/index.ts#L52-L59): toda tag precisa existir como
   `id` de subárea em [content/taxonomy.json](content/taxonomy.json). A taxonomia atual tem 4
   áreas e 10 subáreas, incluindo `kicad` e `sistemas-embarcados`.
3. [src/pages/Curriculo.tsx:8](src/pages/Curriculo.tsx#L8) aponta para
   `${BASE_URL}curriculo/curriculo.pdf`, mas [public/curriculo/](public/curriculo/) contém
   apenas `.gitkeep`. A página renderiza hoje o estado "indisponível" de
   [src/components/PdfInline.tsx:44-49](src/components/PdfInline.tsx#L44-L49).
4. `documents/` está integralmente no `.gitignore` ([.gitignore:33](.gitignore#L33),
   confirmado por `git check-ignore`). O fonte LaTeX do currículo, as fontes `.otf`/`.ttf`
   e os PDFs originais dos certificados **não estão versionados**. Portanto o CI não pode
   compilar o currículo; só artefatos derivados chegam ao repositório.
5. [documents/Curriculum/main.tex](documents/Curriculum/main.tex) tem 136 linhas, é XeLaTeX
   (`\usepackage{myresume}`, 120 linhas em `myresume.sty`), está **inteiramente em inglês** e
   depende de fontes proprietárias locais (Sabon, Calluna, Cronos, Courier New) em
   `documents/Curriculum/Fonts/`.
6. `main.tex` imprime dados de contato pessoais no cabeçalho, incluindo um número de
   telefone celular e o e-mail.
7. Ferramentas locais verificadas por execução: XeLaTeX presente
   (`MiKTeX/miktex/bin/x64/xelatex`), PyMuPDF 1.28.0 e Pillow 12.2.0 com encoder WebP
   ativo (`features.check('webp') == True`).
8. PyMuPDF **não** escreve WebP: `Pixmap.tobytes` aceita apenas `png, pnm, pgm, ppm, pbm,
   pam, tga, tpic, psd, ps, jpg, jpeg`. Gerar WebP exige a ponte PyMuPDF → PNG em memória →
   Pillow → WebP.
9. [public/certificates/](public/certificates/) tem 12 PDFs somando 5,3 MB; o maior é
   `artigo-sige.pdf` com 3,04 MB. [src/content/content.test.ts:18-30](src/content/content.test.ts#L18-L30)
   já impõe que todo `file` exista e fique abaixo de 10 MB.
10. [src/components/CertificateCard.tsx:22-31](src/components/CertificateCard.tsx#L22-L31)
    renderiza um ícone SVG genérico de documento como capa de todo cartão — a origem do
    "ícone de papel" relatado.
11. [src/pages/Projects.tsx](src/pages/Projects.tsx) divide os itens em apenas duas seções,
    `featured` e o restante, ambas alimentadas por `enrichProjects` sobre
    [content/projects.json](content/projects.json) (3 projetos, todos `source: "github"`).
    `projectSchema` já declara um campo `image` opcional que **nenhum componente consome**.
12. [content/publications.json](content/publications.json) é `[]` e o parser do Lattes
    devolve `publications: []` por decisão explícita
    ([scripts/parse-lattes.ts:132-133](scripts/parse-lattes.ts#L132-L133)) — publicações são
    curadas à mão. Logo, alterar `publicationSchema` não migra nenhum dado existente.
13. `publicationSchema` exige hoje `abstract` bilíngue e não tem nenhum campo de tipo, DOI,
    ISBN ou número de depósito de patente.
14. O grafo de conhecimento aceita exatamente três tipos de folha —
    `LeafKind = 'project' | 'publication' | 'certificate'` em
    [src/graph/buildPack.ts:3](src/graph/buildPack.ts#L3) — e
    [src/components/KnowledgeGraph.tsx](src/components/KnowledgeGraph.tsx) alimenta o pack com
    as três coleções e resolve o clique via `KIND_ROUTE`.
15. Existem dois componentes de PDF distintos e ambos são carregados com `React.lazy`:
    [PdfInline.tsx](src/components/PdfInline.tsx) (todas as páginas, em fluxo) e
    [PdfViewer.tsx](src/components/PdfViewer.tsx) (modal paginado com botão de download).
16. O deploy ([.github/workflows/deploy.yml](.github/workflows/deploy.yml)) roda apenas Node
    22: `npm ci`, `fetch:github` (tolerante a falha), lint, Vitest, Playwright/axe e build.
    Não há Python nem TeX no runner.
17. A suíte de e2e ([e2e/portfolio.spec.ts](e2e/portfolio.spec.ts)) inclui uma varredura axe
    exigindo zero violações `serious`/`critical` em `/`, `/curriculo`, `/projetos`,
    `/publicacoes` e `/certificados`.
18. i18n é estático e completo: [src/i18n/locales/pt.json](src/i18n/locales/pt.json) e
    [en.json](src/i18n/locales/en.json) são espelhados, e
    [src/i18n/i18n.test.ts](src/i18n/i18n.test.ts) existe para guardar essa paridade.

### Decisões do usuário incorporadas (respondidas nesta sessão)

19. **Trabalhos** ficam como uma **seção dentro de `/projetos`**, com os PDFs legíveis ali.
    Não há rota nova.
20. **Publicações** servem para **apresentar**; no máximo um link cruzado para ler o PDF em
    Trabalhos quando ele existir. Nem toda publicação é legível (a patente, por exemplo).
21. O agente **traduz `main.tex` para `main-pt.tex`**, gerando dois PDFs.
22. Publicações usam **campo `type` com agrupamento** na página; patente entra como
    publicação, com rótulo e campos próprios.
23. Mídia de projeto = **galeria de imagens** (sem vídeo, sem embed de terceiros).

### Suposições (escopo delimitado)

- **A1** — O owner roda os pipelines de ativos localmente e commita as saídas, exatamente
  como já faz para `lattes.json` e `public/certificates/`. Escopo: fases 2 e 3. Se falso,
  seria preciso adicionar TeX e Python ao workflow de deploy, o que este plano não faz.
- **A2** — As fontes proprietárias em `documents/Curriculum/Fonts/` permanecem não
  versionadas; só o PDF compilado é publicado. Escopo: fase 2.
- **A3** — Os projetos de PCB KiCad serão cadastrados com `source: "manual"` e sem `repo`,
  e as imagens de origem serão fornecidas pelo owner em `documents/media/`. Escopo: fases 3 e 7.
- **A4** — Nenhum PDF de trabalho acadêmico está hoje disponível no repositório; a fase 6
  entrega a infraestrutura e ao menos uma entrada de exemplo desabilitada ou o TCC quando o
  arquivo for fornecido. Escopo: fase 6.
- **A5** — O e-mail já é público (aparece em `profile.json` e no README); o telefone não
  deve ser publicado por padrão. Escopo: fase 2, registrado como Q1 em Open Questions.

### Fora de escopo

Vídeo (self-hosted ou embed), busca/filtro por tag nas páginas, CMS ou painel de edição,
mudança de rotas existentes, tradução do conteúdo dos PDFs de certificados, e qualquer
alteração no parser do Lattes.

## 2. Design Decisions

### D1 — Um contrato, cinco features

Todas as cinco frentes tocam `schema.ts`. Alterá-lo em fases paralelas produziria conflito
garantido. Por isso a fase 1 é uma barreira: ela entrega o contrato inteiro (campos de
trabalhos, mídia, miniatura, tipos de publicação) de uma vez, e todas as demais fases
consomem um schema já congelado.

### D2 — Todos os campos novos são opcionais

`content/publications.json` é `[]` e os três `projects` mais os 12 `certificates` atuais não
declaram nenhum campo novo. Definindo `thumb`, `media`, `type` e afins como opcionais (com
`default` onde faz sentido), o conteúdo existente continua validando sem edição. Isso
elimina a categoria de risco de migração e permite adoção incremental.

### D3 — Trabalhos são uma coleção própria, não projetos com PDF

`content/works.json` separado de `projects.json`. Um trabalho acadêmico tem campos que um
projeto não tem (orientador, disciplina/curso, tipo de documento) e não tem os que um
projeto tem (repo, stars, stack). Misturá-los forçaria metade dos campos a serem opcionais
e a UI a ramificar por `source`. A seção "Trabalhos" da página `/projetos` renderiza essa
coleção — atendendo à decisão 19 sem contaminar o modelo de projeto.

### D4 — Miniaturas em tempo de build, não pdf.js no cliente

Renderizar a primeira página de 12 PDFs com pdf.js na grade de certificados carregaria o
worker pesado (hoje isolado em chunk lazy) no primeiro paint e faria 12 downloads de PDF
somando 5,3 MB. A alternativa escolhida gera um WebP de ~20–40 KB por certificado via
PyMuPDF → PNG → Pillow, commitado em `public/certificates/thumbs/`. O `<img>` usa
carregamento preguiçoso; o ícone SVG atual permanece como fallback quando `thumb` está
ausente. Consequência do fato 8: o script precisa da ponte Pillow, não pode usar
`tobytes('webp')`.

### D5 — Dois PDFs de currículo, seleção pelo locale ativo

`curriculo-pt.pdf` e `curriculo-en.pdf` em `public/curriculo/`. A página escolhe pelo
`useLocale()` já existente e oferece um seletor explícito, porque um recrutador brasileiro
pode querer a versão em inglês e vice-versa. O `PdfInline` já degrada bem quando o arquivo
falta (fato 3), então uma versão ausente não quebra a página.

### D6 — Publicação referencia trabalho, não duplica PDF

A publicação ganha `workId` opcional apontando para uma entrada de `works.json`. Quando
presente, a página de Publicações mostra um link "Ler o PDF" que leva à seção Trabalhos.
Quando ausente — o caso da patente — só o link externo (ou nada) aparece. Isso implementa
literalmente a decisão 20 e evita hospedar o mesmo PDF duas vezes.

### D7 — CI permanece Node-only

Nenhuma etapa de TeX ou Python entra em `deploy.yml`. Os scripts novos são utilitários
locais documentados, e o teste de conteúdo passa a exigir que os artefatos derivados
existam — falhando cedo no CI se o owner esquecer de commitar uma saída.

### Temporal Flow

```mermaid
sequenceDiagram
    actor Owner
    participant Tex as documents/Curriculum
    participant Py as scripts (Python/TeX)
    participant Pub as public/
    participant Json as content/*.json
    participant Vite as build Vite
    participant Site as GitHub Pages
    Owner->>Tex: edita main.tex / main-pt.tex
    Owner->>Py: npm run build:cv
    Py->>Pub: curriculo-pt.pdf + curriculo-en.pdf
    Owner->>Py: npm run build:assets
    Py->>Pub: thumbs/*.webp + media/*.webp
    Owner->>Json: cadastra works / media / type
    Json->>Vite: validacao Zod + integridade de tags
    Vite-->>Owner: falha imediata se artefato faltar
    Vite->>Site: dist/ estatico
    Site-->>Owner: PDFs e imagens servidos direto
```

## 3. Implementation Phases

### Fase 1 — Extensão do contrato de conteúdo

- **Objective**: entregar, de uma só vez, o schema Zod, os tipos inferidos, os loaders e os
  arquivos-semente que sustentam trabalhos, mídia de projeto, miniatura de certificado e
  publicações tipadas.
- **Executor Agent**: `CoreImplementer-subagent`
- **Wave**: 1
- **Dependencies**: nenhuma
- **Files**: [src/content/schema.ts](src/content/schema.ts),
  [src/content/types.ts](src/content/types.ts), [src/content/index.ts](src/content/index.ts),
  `content/works.json` (novo), [content/projects.json](content/projects.json),
  [content/publications.json](content/publications.json),
  [content/certificates.json](content/certificates.json)
- **Tests**: [src/content/content.test.ts](src/content/content.test.ts)
- **Acceptance Criteria**:
  1. `npm test` passa com o conteúdo atual **sem nenhuma edição de valor** nos três JSON
     existentes, provando compatibilidade retroativa.
  2. `workSchema` rejeita uma entrada que não tenha nem `file` nem `url`, e o teste cobre os
     dois lados dessa regra.
  3. `publicationSchema` aceita as seis variantes de `type` e rejeita um valor fora do enum.
  4. `works` participa de `findDanglingTags` — uma tag inexistente em um trabalho quebra o
     carregamento com mensagem nomeando o item e a tag.
  5. Uma publicação com `workId` que não resolve para nenhum trabalho falha a validação com
     erro explícito.
- **Quality Gates**: `tests_pass`, `lint_clean`, `schema_valid`
- **Failure Expectations**: o modo de falha esperado é uma mensagem de `parseOrThrow`
  nomeando arquivo, caminho do campo e motivo; qualquer falha silenciosa (campo ignorado,
  `any` implícito) reprova a fase.
- **Steps**:
  1. Definir `workSchema` com `id`, `title` bilíngue, `summary` bilíngue, `type` no enum
     `tcc | article | report | monograph | poster | presentation | other`, `file` opcional
     relativo à base do site, `url` opcional, `year` inteiro opcional, `context` opcional
     (disciplina, laboratório ou evento), `advisor` opcional, `tags` com default vazio e
     `featured` com default falso.
  2. Acrescentar a `workSchema` um refinamento que exige ao menos um entre `file` e `url`,
     com mensagem apontando o `id` do trabalho.
  3. Definir `mediaItemSchema` com `src` obrigatório, `alt` bilíngue obrigatório (requisito
     de acessibilidade, dado o gate axe do fato 17) e `caption` bilíngue opcional.
  4. Estender `projectSchema` com `media` como array de `mediaItemSchema` e default vazio,
     mantendo o `image` já existente como capa explícita do cartão.
  5. Estender `certificateSchema` com `thumb` opcional, caminho relativo à base do site.
  6. Estender `publicationSchema` com `type` no enum
     `article | chapter | book | monograph | preprint | patent` e default `article`; tornar
     `abstract` opcional; e acrescentar `doi`, `isbn`, `publisher`, `patentNumber`,
     `patentOffice`, `patentStatus` e `workId`, todos opcionais.
  7. Exportar os tipos `Work` e `MediaItem` em `types.ts`, seguindo o padrão de inferência
     já usado para os demais.
  8. Carregar e validar `content/works.json` em `index.ts`, incluir os trabalhos na chamada
     de `findDanglingTags` e adicionar uma checagem de integridade de `workId` análoga à de
     tags, com mensagem no mesmo formato.
  9. Criar `content/works.json` como array vazio; a fase 6 o preenche.
  10. Estender `content.test.ts` com casos para cada critério de aceite acima, reusando o
      estilo de asserção já presente no arquivo.

### Fase 2 — Currículo bilíngue: fonte LaTeX e pipeline de build

- **Objective**: produzir uma versão em português do currículo e um script reproduzível que
  compile ambas as versões em PDFs publicáveis.
- **Executor Agent**: `PlatformEngineer-subagent`
- **Wave**: 2
- **Dependencies**: nenhuma (independente da fase 1)
- **Files**: `documents/Curriculum/main-pt.tex` (novo, não versionado),
  [documents/Curriculum/main.tex](documents/Curriculum/main.tex), `scripts/build-cv.py`
  (novo), [package.json](package.json), `public/curriculo/curriculo-pt.pdf` (saída),
  `public/curriculo/curriculo-en.pdf` (saída)
- **Tests**: `scripts/__tests__/docs.test.ts` (estendido)
- **Acceptance Criteria**:
  1. `npm run build:cv` produz os dois PDFs em `public/curriculo/` e imprime o tamanho de
     cada um, no mesmo formato de relatório do `ingest-certificates.py`.
  2. Cada PDF gerado tem menos de 2 MB e ao menos uma página legível.
  3. Extrair o texto de `curriculo-pt.pdf` devolve termos em português — no mínimo
     "Formação" ou "Educação" — confirmando que a tradução foi aplicada e não é um clone do
     inglês.
  4. Extrair o texto de ambos os PDFs **não** encontra a sequência do telefone pessoal,
     conforme o padrão de redação de PII já usado em `ingest-certificates.py`.
  5. O script falha com código de saída diferente de zero e mensagem acionável quando
     `xelatex` não está no PATH, em vez de gerar um PDF parcial.
- **Quality Gates**: `tests_pass`, `safety_clear`, `human_approved_if_required`
- **Failure Expectations**: falha esperada é abortar cedo por ausência de XeLaTeX ou de
  fonte; o modo proibido é gravar em `public/curriculo/` um PDF de uma compilação que
  retornou erro.
- **Steps**:
  1. Ler `main.tex` e `myresume.sty` por inteiro e catalogar todos os comandos de seção e
     de heading definidos no `.sty`, para que a tradução altere apenas texto e nunca macro.
  2. Criar `main-pt.tex` como cópia de `main.tex` com todo o conteúdo textual traduzido para
     português — títulos de seção, cargos, descrições de projeto e notas de rodapé —
     preservando comandos, chaves e a ordem das seções.
  3. Ajustar no `main-pt.tex` as convenções locais: datas e nomes de instituições em
     português, e o nome do curso conforme registrado na UFSC.
  4. Parametrizar o bloco de contato de ambos os `.tex` para omitir o telefone na variante
     publicada, mantendo e-mail e GitHub, conforme A5 e Q1.
  5. Escrever `scripts/build-cv.py` que valide a presença de `xelatex`, compile cada fonte
     em um diretório temporário fora de `public/`, faça duas passadas quando necessário e
     só então mova o PDF final para o destino.
  6. Fazer o script verificar, com PyMuPDF, que o PDF produzido abre, tem ao menos uma
     página e não contém o telefone; abortar sem publicar se qualquer checagem falhar.
  7. Registrar o script como `build:cv` em `package.json`, ao lado de `parse:lattes` e
     `fetch:github`.
  8. Estender o teste de documentação para exigir que `public/curriculo/curriculo-pt.pdf` e
     `curriculo-en.pdf` existam e respeitem o orçamento de tamanho.

### Fase 3 — Pipeline de ativos estáticos: miniaturas e imagens

- **Objective**: gerar, com um único script re-executável, as miniaturas WebP dos
  certificados e as imagens otimizadas dos projetos.
- **Executor Agent**: `PlatformEngineer-subagent`
- **Wave**: 2
- **Dependencies**: Fase 1 (nomes de campo `thumb`, `media.src`)
- **Files**: `scripts/build-assets.py` (novo), [package.json](package.json),
  `public/certificates/thumbs/` (saída), `public/media/` (saída),
  [.gitignore](.gitignore), [src/content/content.test.ts](src/content/content.test.ts)
- **Tests**: [src/content/content.test.ts](src/content/content.test.ts)
- **Acceptance Criteria**:
  1. Rodar o script gera um `.webp` para cada um dos 12 PDFs de `public/certificates/`, e a
     soma de todas as miniaturas fica abaixo de 600 KB.
  2. Nenhuma miniatura individual passa de 80 KB nem de 640 px na maior dimensão.
  3. Rodar o script duas vezes seguidas produz saída idêntica byte a byte para entradas
     inalteradas (idempotência).
  4. Toda imagem referenciada em `media.src` ou em `thumb` existe em `public/`; um teste
     falha nomeando o arquivo ausente.
  5. O script reporta e pula, sem abortar, um PDF ilegível ou uma imagem de origem
     corrompida.
- **Quality Gates**: `tests_pass`, `schema_valid`
- **Failure Expectations**: falha esperada é um item pulado com aviso nomeando o arquivo; o
  modo proibido é sobrescrever um ativo de saída com conteúdo vazio ou truncado.
- **Steps**:
  1. Implementar a rasterização da primeira página de cada PDF com PyMuPDF em DPI moderado,
     seguindo o padrão já estabelecido em `compress-pdfs.py`.
  2. Converter o pixmap para bytes PNG em memória e reencodar como WebP via Pillow, porque
     PyMuPDF não suporta WebP (fato 8); manter um caminho de fallback para JPEG caso o
     encoder WebP esteja ausente no ambiente do owner.
  3. Redimensionar preservando proporção até o limite de borda longa e gravar em
     `public/certificates/thumbs/` com o mesmo slug do PDF de origem.
  4. Implementar a segunda função do script: ler imagens de origem de `documents/media/`,
     otimizar para WebP em duas larguras (cartão e visualização ampliada) e gravar em
     `public/media/`.
  5. Garantir idempotência pulando saídas cuja origem não mudou, comparando data de
     modificação e tamanho, e oferecendo uma flag de reprocessamento forçado.
  6. Registrar o script como `build:assets` em `package.json`.
  7. Confirmar que `documents/` permanece ignorado e que apenas as saídas em `public/`
     entram no versionamento.
  8. Estender `content.test.ts` com a verificação de existência e de orçamento de tamanho
     para `thumb` e para cada `media.src`, espelhando o teste de certificados já presente.

### Fase 4 — Página de Currículo bilíngue

- **Objective**: exibir o PDF correspondente ao idioma ativo, com alternância explícita
  entre versões e download de cada uma.
- **Executor Agent**: `UIImplementer-subagent`
- **Wave**: 3
- **Dependencies**: Fases 1 e 2
- **Files**: [src/pages/Curriculo.tsx](src/pages/Curriculo.tsx),
  [src/components/PdfInline.tsx](src/components/PdfInline.tsx),
  [src/i18n/locales/pt.json](src/i18n/locales/pt.json),
  [src/i18n/locales/en.json](src/i18n/locales/en.json)
- **Tests**: [src/pages/pages.test.tsx](src/pages/pages.test.tsx),
  [src/i18n/i18n.test.ts](src/i18n/i18n.test.ts)
- **Acceptance Criteria**:
  1. Com o locale em `pt`, a página aponta para `curriculo-pt.pdf`; com `en`, para
     `curriculo-en.pdf`, verificado por asserção sobre o `href` do link de download.
  2. Acionar o seletor de versão troca o documento exibido sem recarregar a página e sem
     alterar o idioma da interface.
  3. Os links de download e de abrir em nova aba refletem sempre a versão selecionada.
  4. Quando o PDF selecionado falha ao carregar, o estado "indisponível" aparece e o
     seletor continua operável para a outra versão.
  5. `npm run test:e2e` não reporta nenhuma violação axe `serious` ou `critical` em
     `/curriculo`, incluindo o seletor novo.
- **Quality Gates**: `tests_pass`, `lint_clean`
- **Failure Expectations**: falha esperada é o estado "indisponível"; o modo proibido é uma
  tela em branco ou um erro de console não tratado quando um dos arquivos falta.
- **Steps**:
  1. Introduzir em `Curriculo.tsx` um estado de versão inicializado pelo `useLocale()` já
     existente, mantendo o comportamento de idioma como default e não como imposição.
  2. Derivar a URL do PDF a partir da versão selecionada e de `import.meta.env.BASE_URL`,
     preservando o padrão de caminho já usado na página.
  3. Renderizar o seletor como um grupo de botões acessível, com estado ativo anunciado por
     atributo ARIA e rótulos vindos do i18n.
  4. Passar a versão selecionada como chave de remontagem do `PdfInline`, forçando reset
     limpo do estado de falha ao alternar.
  5. Acrescentar as chaves de tradução novas nos dois locales, mantendo a paridade que
     `i18n.test.ts` verifica.
  6. Estender `pages.test.tsx` cobrindo os critérios 1 a 3, reusando o helper `renderAt`.

### Fase 5 — Miniatura real nos cartões de certificado

- **Objective**: substituir o ícone genérico pela primeira página do certificado, com
  degradação segura.
- **Executor Agent**: `UIImplementer-subagent`
- **Wave**: 3
- **Dependencies**: Fases 1 e 3
- **Files**: [src/components/CertificateCard.tsx](src/components/CertificateCard.tsx),
  [content/certificates.json](content/certificates.json),
  [src/i18n/locales/pt.json](src/i18n/locales/pt.json),
  [src/i18n/locales/en.json](src/i18n/locales/en.json)
- **Tests**: [src/pages/pages.test.tsx](src/pages/pages.test.tsx)
- **Acceptance Criteria**:
  1. Um certificado com `thumb` renderiza um elemento de imagem cujo `src` termina no
     caminho da miniatura e cujo texto alternativo inclui o título localizado.
  2. Um certificado sem `thumb` continua renderizando o ícone SVG atual, sem erro.
  3. Todas as 12 entradas de `certificates.json` passam a declarar `thumb`.
  4. A imagem usa carregamento preguiçoso e dimensões declaradas, de modo que a grade não
     sofra deslocamento de layout.
  5. O clique no cartão continua abrindo o modal — o teste existente de `CertificateCard`
     segue passando sem alteração de intenção.
- **Quality Gates**: `tests_pass`, `lint_clean`
- **Failure Expectations**: falha esperada é o fallback para o ícone; o modo proibido é um
  ícone de imagem quebrada ou um texto alternativo vazio, que reprovaria o gate axe.
- **Steps**:
  1. Ramificar a área de capa do cartão entre imagem e ícone conforme a presença de `thumb`.
  2. Preencher o texto alternativo com o título localizado do certificado, mantendo o
     `aria-label` do botão como está para não quebrar as consultas de teste existentes.
  3. Declarar carregamento preguiçoso, proporção fixa e recorte que preserve o topo do
     documento, onde costuma ficar o brasão ou o título.
  4. Tratar o erro de carregamento da imagem revertendo para o ícone em tempo de execução.
  5. Preencher `thumb` nas 12 entradas de `certificates.json` com os caminhos gerados na
     fase 3.
  6. Estender `pages.test.tsx` com os critérios 1 e 2.

### Fase 6 — Página de Projetos: seção Trabalhos

- **Objective**: reorganizar `/projetos` em Destaques, Trabalhos e Repositórios, com os PDFs
  acadêmicos abrindo no visualizador modal.
- **Executor Agent**: `UIImplementer-subagent`
- **Wave**: 3
- **Dependencies**: Fase 1
- **Files**: [src/pages/Projects.tsx](src/pages/Projects.tsx), `src/components/WorkCard.tsx`
  (novo), `content/works.json`, [src/graph/buildPack.ts](src/graph/buildPack.ts),
  [src/components/KnowledgeGraph.tsx](src/components/KnowledgeGraph.tsx),
  [src/i18n/locales/pt.json](src/i18n/locales/pt.json),
  [src/i18n/locales/en.json](src/i18n/locales/en.json)
- **Tests**: [src/graph/buildPack.test.ts](src/graph/buildPack.test.ts),
  [src/pages/pages.test.tsx](src/pages/pages.test.tsx)
- **Acceptance Criteria**:
  1. `/projetos` renderiza três seções rotuladas e a de Trabalhos só aparece quando
     `works.json` tem ao menos um item.
  2. Um trabalho com `file` abre o `PdfViewer` modal ao ser acionado, e o modal expõe o
     título e o botão de download já existentes.
  3. Um trabalho apenas com `url` renderiza um link externo e **não** monta o visualizador.
  4. `LeafKind` passa a incluir `work`, e `buildPack` posiciona um trabalho sob cada uma de
     suas tags, com teste unitário comprovando a duplicação por tag.
  5. O clique em uma folha do tipo trabalho no grafo navega para `/projetos`.
  6. Nenhuma violação axe `serious`/`critical` em `/projetos` com o modal aberto.
- **Quality Gates**: `tests_pass`, `lint_clean`, `schema_valid`
- **Failure Expectations**: falha esperada é a seção ausente por lista vazia; o modo
  proibido é um botão de leitura que abre um modal vazio para um trabalho sem `file`.
- **Steps**:
  1. Criar `WorkCard.tsx` reusando a linguagem visual de `CertificateCard`, exibindo tipo,
     ano, contexto e as tags via `TagChip`.
  2. Fazer o cartão expor ação de leitura apenas quando `file` existe, e link externo quando
     só há `url`.
  3. Reestruturar `Projects.tsx` em três blocos `Section`, mantendo `enrichProjects` para os
     dois primeiros e introduzindo a coleção de trabalhos no terceiro.
  4. Elevar para `Projects.tsx` o estado de trabalho ativo e montar `PdfViewer` de forma
     lazy, replicando o padrão já validado em `Certificates.tsx`.
  5. Acrescentar `work` a `LeafKind` em `buildPack.ts` e incluir os trabalhos na montagem do
     pack em `KnowledgeGraph.tsx`.
  6. Mapear `work` para `/projetos` em `KIND_ROUTE` e acrescentar o rótulo do tipo em
     `graph.kind` nos dois locales.
  7. Popular `content/works.json` com as entradas que o owner fornecer, ou deixá-lo vazio
     com a estrutura documentada quando os PDFs ainda não existirem (A4).
  8. Estender `buildPack.test.ts` e `pages.test.tsx` conforme os critérios 1 a 5.

### Fase 7 — Galeria de imagens dos projetos

- **Objective**: permitir que um projeto sem repositório — como as PCBs KiCad — se apresente
  por imagens, com capa no cartão e visualização ampliada.
- **Executor Agent**: `UIImplementer-subagent`
- **Wave**: 4
- **Dependencies**: Fases 1, 3 e 6
- **Files**: [src/components/ProjectCard.tsx](src/components/ProjectCard.tsx),
  `src/components/MediaGallery.tsx` (novo), [src/pages/Projects.tsx](src/pages/Projects.tsx),
  [content/projects.json](content/projects.json),
  [src/i18n/locales/pt.json](src/i18n/locales/pt.json),
  [src/i18n/locales/en.json](src/i18n/locales/en.json)
- **Tests**: [src/pages/pages.test.tsx](src/pages/pages.test.tsx)
- **Acceptance Criteria**:
  1. Um projeto com `media` renderiza a primeira imagem como capa do cartão; um projeto sem
     `media` mantém exatamente o layout atual.
  2. Acionar a capa abre a galeria ampliada, navegável por teclado com setas e fechável com
     Escape, seguindo o comportamento já implementado em `PdfViewer`.
  3. Toda imagem renderizada tem texto alternativo não vazio vindo do campo bilíngue `alt`.
  4. Um projeto `source: "manual"` sem `repo` renderiza sem link de código e sem contador de
     estrelas — comprovado por teste com os projetos de PCB cadastrados.
  5. Nenhuma violação axe `serious`/`critical` em `/projetos` com a galeria aberta.
- **Quality Gates**: `tests_pass`, `lint_clean`
- **Failure Expectations**: falha esperada é o cartão sem capa quando não há mídia; o modo
  proibido é uma armadilha de foco na galeria ou uma imagem sem alternativa textual.
- **Steps**:
  1. Criar `MediaGallery.tsx` como sobreposição acessível com papel de diálogo, rótulo,
     devolução de foco ao fechar e navegação por teclado.
  2. Fazer a galeria consumir `MediaItem` e localizar `alt` e `caption` via `useLocalized`.
  3. Acrescentar a área de capa em `ProjectCard.tsx`, condicionada à presença de `media` ou
     `image`, com carregamento preguiçoso e proporção fixa.
  4. Gerenciar em `Projects.tsx` o estado do projeto com galeria aberta, mantendo o mesmo
     padrão do modal de trabalhos da fase 6.
  5. Cadastrar em `projects.json` os dois projetos de PCB KiCad com `source: "manual"`, tags
     `kicad` e o array `media` apontando para as saídas da fase 3 (A3).
  6. Acrescentar as chaves de tradução da galeria nos dois locales.
  7. Estender `pages.test.tsx` conforme os critérios 1 a 4.

### Fase 8 — Publicações tipadas

- **Objective**: apresentar publicações agrupadas por tipo, com formatação correta por
  gênero e referência cruzada para o PDF em Trabalhos quando existir.
- **Executor Agent**: `UIImplementer-subagent`
- **Wave**: 4
- **Dependencies**: Fases 1 e 6
- **Files**: [src/pages/Publications.tsx](src/pages/Publications.tsx),
  [src/components/PublicationItem.tsx](src/components/PublicationItem.tsx),
  [content/publications.json](content/publications.json), `src/lib/publications.ts` (novo),
  [src/i18n/locales/pt.json](src/i18n/locales/pt.json),
  [src/i18n/locales/en.json](src/i18n/locales/en.json)
- **Tests**: `src/lib/publications.test.ts` (novo),
  [src/pages/pages.test.tsx](src/pages/pages.test.tsx)
- **Acceptance Criteria**:
  1. Uma função pura agrupa e ordena as publicações por tipo e, dentro de cada tipo, por ano
     decrescente; o teste unitário cobre entrada vazia, tipo único e tipos mistos.
  2. Cada tipo renderiza os campos que lhe são próprios: DOI e `venue` para artigo, ISBN e
     `publisher` para livro, instituição e `context` para monografia, e número, órgão e
     situação para patente.
  3. Uma publicação com `workId` válido exibe uma ação de leitura que leva à seção Trabalhos
     em `/projetos`; sem `workId`, essa ação não é renderizada.
  4. Uma publicação sem `abstract` renderiza sem espaço vazio nem valor indefinido visível.
  5. A página mantém o estado vazio atual quando `publications.json` é `[]`, preservando o
     teste e2e existente enquanto o arquivo não for preenchido.
- **Quality Gates**: `tests_pass`, `lint_clean`, `schema_valid`
- **Failure Expectations**: falha esperada é a omissão silenciosa de um campo ausente; o
  modo proibido é renderizar rótulo de campo sem valor ou `workId` pendurado sem alvo.
- **Steps**:
  1. Criar `src/lib/publications.ts` com o agrupamento e a ordenação como funções puras,
     seguindo o padrão de `src/lib/projects.ts`.
  2. Definir a ordem de exibição dos grupos, colocando produção científica antes de patentes.
  3. Refatorar `PublicationItem.tsx` para ramificar a linha de metadados por `type`,
     mantendo o estilo visual atual da borda lateral.
  4. Tornar `abstract` opcional na renderização e omitir o parágrafo quando ausente.
  5. Renderizar a referência cruzada quando `workId` estiver presente, usando roteamento
     interno e não link externo.
  6. Reescrever `Publications.tsx` para renderizar grupos com cabeçalho por tipo.
  7. Acrescentar os rótulos de tipo e de campo nos dois locales.
  8. Deixar `publications.json` pronto para o owner, com o mapeamento de cada gênero para
     seus campos registrado na documentação da fase 10.
  9. Escrever `publications.test.ts` e estender `pages.test.tsx` conforme os critérios.

### Fase 9 — Cobertura de testes end-to-end e acessibilidade

- **Objective**: estender a suíte Playwright/axe para cobrir os cinco fluxos novos e
  garantir que o gate de acessibilidade continue verde.
- **Executor Agent**: `BrowserTester-subagent`
- **Wave**: 5
- **Dependencies**: Fases 4, 5, 7 e 8
- **Files**: [e2e/portfolio.spec.ts](e2e/portfolio.spec.ts)
- **Tests**: [e2e/portfolio.spec.ts](e2e/portfolio.spec.ts)
- **Acceptance Criteria**:
  1. Um teste verifica que `/curriculo` renderiza um PDF real — não o estado
     "indisponível" — e que alternar a versão troca o `href` de download.
  2. Um teste verifica que a grade de certificados exibe ao menos uma imagem de miniatura
     carregada, com dimensão natural maior que zero.
  3. Um teste verifica que a seção Trabalhos existe e que acionar um item abre o diálogo do
     visualizador de PDF.
  4. Um teste verifica que a galeria de um projeto com mídia abre, navega e fecha com
     Escape, devolvendo o foco ao gatilho.
  5. A varredura axe existente segue com zero violações `serious`/`critical` nas cinco
     rotas, agora incluindo os estados com modal e galeria abertos.
  6. A asserção de console limpo continua valendo em todas as rotas.
- **Quality Gates**: `tests_pass`, `safety_clear`
- **Failure Expectations**: falha esperada é um teste marcado como condicional enquanto o
  conteúdo correspondente não existir; o modo proibido é relaxar o limiar do axe ou remover
  a asserção de console limpo para fazer a suíte passar.
- **Steps**:
  1. Acrescentar os quatro testes de fluxo descritos nos critérios 1 a 4, reusando os
     helpers `trackErrors` e `expectNoSeriousA11y` já presentes.
  2. Estender a varredura de acessibilidade para incluir os estados abertos de modal e
     galeria, não apenas o carregamento inicial da rota.
  3. Ajustar o teste de publicações para o estado real do arquivo no momento da execução,
     mantendo o caso de lista vazia coberto.
  4. Rodar a suíte completa e registrar o resultado na seção Outcomes deste artefato.

### Fase 10 — Documentação

- **Objective**: deixar cada pipeline e cada campo novo operável pelo owner sem consultar o
  código.
- **Executor Agent**: `TechnicalWriter-subagent`
- **Wave**: 6
- **Dependencies**: Fases 1 a 9
- **Files**: [docs/content-authoring.md](docs/content-authoring.md), `docs/curriculo.md`
  (novo), `docs/media.md` (novo), [docs/certificates.md](docs/certificates.md),
  [README.md](README.md)
- **Tests**: `scripts/__tests__/docs.test.ts`
- **Acceptance Criteria**:
  1. `content-authoring.md` documenta, em tabela no formato já usado, todos os campos de
     `works.json`, os campos novos de projeto, certificado e publicação.
  2. Há uma seção que responde explicitamente como preencher cada gênero de publicação —
     artigo de simpósio, monografia, livro, capítulo, preprint e patente — com um exemplo
     preenchido de cada.
  3. `docs/curriculo.md` descreve o ciclo completo: editar o `.tex`, rodar `build:cv`,
     conferir os PDFs e commitar as saídas, incluindo a política sobre o telefone.
  4. `docs/media.md` descreve como adicionar imagens de projeto e regenerar miniaturas, com
     os orçamentos de tamanho vigentes.
  5. Todo link relativo nos documentos resolve para um arquivo existente, verificado pelo
     teste de documentação.
  6. `README.md` reflete a estrutura de pastas real após as fases 2, 3, 6 e 7.
- **Quality Gates**: `tests_pass`, `human_approved_if_required`
- **Failure Expectations**: falha esperada é o teste de links apontando um alvo inexistente;
  o modo proibido é documentar um script ou campo que não foi implementado.
- **Steps**:
  1. Estender as tabelas de `content-authoring.md` para os campos novos, mantendo idioma e
     formato existentes.
  2. Escrever a seção de gêneros de publicação com um exemplo por tipo.
  3. Escrever `docs/curriculo.md` e `docs/media.md`.
  4. Acrescentar a etapa de geração de miniaturas em `certificates.md`.
  5. Atualizar a árvore de pastas e a tabela de scripts em `README.md`.
  6. Rodar o teste de documentação e corrigir os links quebrados.

## 4. Inter-Phase Contracts

- **Fase 1 → todas** — Entregável: `schema.ts` com `workSchema`, `mediaItemSchema`,
  `certificateSchema.thumb` e `publicationSchema.type`; `types.ts` exportando `Work` e
  `MediaItem`. Validação a jusante: cada fase de UI importa o tipo e o `tsc -b` do
  `npm run build` falha se o campo consumido não existir com o nome acordado.
- **Fase 2 → Fase 4** — Entregável: `public/curriculo/curriculo-pt.pdf` e
  `curriculo-en.pdf`. Validação: o teste de documentação afirma existência e tamanho antes
  de a UI depender deles; o e2e da fase 9 confirma renderização real.
- **Fase 3 → Fases 5 e 7** — Entregável: `public/certificates/thumbs/<slug>.webp` e
  `public/media/<slug>-<largura>.webp`, nomeados de forma determinística a partir do slug de
  origem. Validação: `content.test.ts` afirma que todo `thumb` e todo `media.src` referenciado
  resolve para um arquivo existente dentro do orçamento.
- **Fase 1 → Fase 6** — Entregável: `content/works.json` validado e integrado a
  `findDanglingTags`. Validação: `buildPack.test.ts` afirma que uma folha `work` aparece sob
  cada tag declarada.
- **Fase 6 → Fase 8** — Entregável: a seção Trabalhos existe em `/projetos` e cada trabalho
  tem `id` estável. Validação: a checagem de integridade de `workId` na fase 1 falha o build
  se uma publicação apontar para um trabalho inexistente.
- **Fases 4–8 → Fase 9** — Entregável: seletores acessíveis e estáveis (papéis ARIA e
  rótulos i18n) para seletor de versão, miniatura, cartão de trabalho e galeria. Validação:
  os testes Playwright consultam por papel e nome acessível, não por classe CSS.

## 5. Open Questions

- **Q1 — Telefone pessoal no currículo publicado.** `main.tex` imprime um número de celular
  no cabeçalho. Publicar o PDF o torna público e indexável, o que contraria a disciplina de
  PII já adotada no repositório para o Lattes e os certificados. **Default assumido (A5):**
  gerar os PDFs publicados sem o telefone, mantendo e-mail e GitHub. Reversível em uma
  linha do `.tex`. Não bloqueia a fase 2. Confirmar antes do primeiro deploy.
- **Q2 — Quais trabalhos acadêmicos existem hoje.** O repositório não contém o TCC nem os
  relatórios. A fase 6 entrega a infraestrutura e fica pronta para receber os PDFs; a
  entrada de conteúdo depende de o owner colocar os arquivos em `documents/`. Não bloqueia.
- **Q3 — Origem das imagens das PCBs.** Renders 3D do KiCad, capturas do editor e fotos da
  placa montada têm proporções diferentes. A fase 3 assume recorte com proporção fixa no
  cartão e imagem inteira na galeria. Confirmar ao fornecer os arquivos.
- **Q4 — Patente com pedido em sigilo.** Se o depósito ainda estiver em período de sigilo,
  o número não deve ser divulgado. O campo `patentStatus` cobre o caso, mas a decisão de
  publicar o número é do owner. Não bloqueia o schema.

## 6. Risks

| Risk | Impact | Likelihood | Mitigation |
| --- | --- | --- | --- |
| Telefone pessoal exposto no PDF público do currículo | HIGH | MEDIUM | Fase 2 remove o campo por default e verifica com PyMuPDF que a sequência não está no texto extraído; a checagem aborta a publicação. |
| CI não tem XeLaTeX nem Python, e alguém espera que ele gere os artefatos | HIGH | MEDIUM | D7 e as fases 2, 3 e 10 fixam o modelo "gerar local, commitar saída"; o teste de conteúdo falha no CI se um artefato referenciado não estiver versionado. |
| Fontes proprietárias do currículo entrarem no repositório por engano | MEDIUM | LOW | `documents/` já está no `.gitignore` (fato 4); a fase 3 reconfirma e nenhuma etapa move fontes para `public/`. |
| Crescimento do repositório com imagens e miniaturas | MEDIUM | MEDIUM | Orçamentos por arquivo e agregados nas fases 3, 5 e 7, impostos por teste; WebP em duas larguras em vez de originais. |
| Tradução do currículo quebrar a compilação LaTeX (acentos, macros) | MEDIUM | MEDIUM | Fase 2 passo 1 cataloga as macros antes de traduzir; o script aborta com código diferente de zero e não publica PDF de compilação falha. |
| Regressão de acessibilidade nos novos modais e imagens | MEDIUM | MEDIUM | Texto alternativo bilíngue obrigatório no schema (fase 1), papéis ARIA nas fases 5–7 e varredura axe estendida na fase 9, sem relaxar o limiar. |
| Conflito de edição em `schema.ts` entre fases paralelas | MEDIUM | HIGH sem mitigação | D1: a fase 1 é barreira de onda única; nenhuma outra fase edita `schema.ts`. |
| Miniatura revelar informação que a redação de CPF deveria ter removido | MEDIUM | LOW | As miniaturas derivam dos PDFs **já publicados** em `public/certificates/`, que passaram pela redação verificada de `ingest-certificates.py`; nenhuma origem de `documents/` é usada. |
| `publications.json` vazio fazer a fase 8 parecer concluída sem evidência | LOW | MEDIUM | Critério 1 da fase 8 exige teste unitário da função pura com tipos mistos, independente do conteúdo real. |

## 7. Semantic Risk Review

| Categoria | Aplicabilidade | Impacto | Fonte de evidência | Disposição |
| --- | --- | --- | --- | --- |
| `data_volume` | applicable | MEDIUM | `du -sh public/certificates` = 5,3 MB; `content.test.ts:18-30` já impõe teto de 10 MB por PDF; GitHub Pages tem limite de ~1 GB por repositório | resolved — fases 3, 5 e 7 impõem orçamento por arquivo e agregado via teste; WebP em duas larguras substitui originais |
| `performance` | applicable | MEDIUM | `Certificates.tsx` e `Curriculo.tsx` carregam react-pdf com `React.lazy`; 12 PDFs somam 5,3 MB | resolved — D4 gera miniaturas em build (~20–40 KB cada) em vez de pdf.js na grade; imagens com carregamento preguiçoso e proporção declarada |
| `concurrency` | not_applicable | LOW | SPA estática servida por GitHub Pages, sem backend, sem estado compartilhado mutável; os scripts de build são processos únicos e sequenciais executados manualmente pelo owner | not_applicable — justificativa: não existe caminho de execução concorrente sobre estado compartilhado neste sistema; a única paralelização é entre fases de desenvolvimento, mitigada por D1 |
| `access_control` | applicable | HIGH | `main.tex` imprime telefone celular no cabeçalho; `.gitignore:33` isola `documents/`; `ingest-certificates.py` redige CPF e verifica o resultado | open_question — Q1; default seguro aplicado (omitir telefone) e verificado programaticamente no critério 4 da fase 2; requer confirmação do owner antes do deploy |
| `migration_rollback` | applicable | MEDIUM | `content/publications.json` é `[]`; os 3 projetos e 12 certificados atuais não declaram campo novo | resolved — D2: todo campo novo é opcional ou tem default; o critério 1 da fase 1 exige que o conteúdo atual valide sem edição. Rollback = reverter o commit; os artefatos em `public/` são derivados e regeneráveis |
| `dependency` | applicable | MEDIUM | Verificado por execução: XeLaTeX (MiKTeX) presente, PyMuPDF 1.28.0, Pillow 12.2.0 com WebP; PyMuPDF **não** escreve WebP (lista de formatos suportados) | resolved — D7 mantém o CI Node-only; a fase 3 passo 2 usa a ponte PyMuPDF→PNG→Pillow e prevê fallback JPEG; a fase 2 aborta com mensagem acionável se `xelatex` faltar |
| `operability` | applicable | MEDIUM | Padrão existente: `docs/certificates.md`, `docs/lattes-refresh.md` e scripts registrados em `package.json` | resolved — fases 2 e 3 registram `build:cv` e `build:assets`; a fase 10 documenta cada ciclo; o teste de documentação impede link quebrado |

## 8. Architecture Visualization

```mermaid
flowchart TD
    P1[F1 contrato de conteudo]
    P2[F2 curriculo LaTeX bilingue]
    P3[F3 pipeline de ativos]
    P4[F4 pagina Curriculo]
    P5[F5 miniatura de certificado]
    P6[F6 secao Trabalhos]
    P7[F7 galeria de imagens]
    P8[F8 publicacoes tipadas]
    P9[F9 e2e e acessibilidade]
    P10[F10 documentacao]
    P1 --> P3
    P1 --> P4
    P1 --> P5
    P1 --> P6
    P1 --> P7
    P1 --> P8
    P2 --> P4
    P3 --> P5
    P3 --> P7
    P6 --> P7
    P6 --> P8
    P4 --> P9
    P5 --> P9
    P7 --> P9
    P8 --> P9
    P9 --> P10
```

```mermaid
sequenceDiagram
    participant User as Visitante
    participant App as SPA React
    participant Json as content validado
    participant Pdf as react-pdf lazy
    participant Static as public/
    User->>App: abre /projetos
    App->>Json: le projects + works
    Json-->>App: itens validados por Zod
    App->>Static: img thumbs e media webp
    Static-->>User: cartoes com capa real
    User->>App: aciona um Trabalho
    App->>Pdf: import dinamico do viewer
    Pdf->>Static: busca o PDF do trabalho
    Static-->>Pdf: bytes do documento
    Pdf-->>User: modal paginado + download
    User->>App: abre /publicacoes
    App->>Json: agrupa por type
    Json-->>User: grupos com link para Trabalhos
```

## 9. Success Criteria

1. `/curriculo` exibe um PDF real em ambos os idiomas e permite baixar cada versão —
   substituindo o estado "indisponível" de hoje (fato 3). Verificado pelos critérios 1–3 da
   fase 4 e pelo critério 1 da fase 9.
2. Os dois PDFs de currículo existem em `public/curriculo/`, cada um abaixo de 2 MB, e o
   texto extraído do PT contém termos em português e nenhum dos dois contém o telefone.
   Critérios 2–4 da fase 2.
3. Os 12 cartões de certificado exibem a primeira página do documento em vez do ícone
   genérico, com todas as miniaturas somando menos de 600 KB. Critérios 1 e 3 da fase 5 e
   critério 1 da fase 3.
4. `/projetos` apresenta três seções e permite ler um PDF acadêmico no visualizador embutido
   sem sair da página. Critérios 1–2 da fase 6 e critério 3 da fase 9.
5. Um projeto sem repositório GitHub — as PCBs KiCad — se apresenta com capa e galeria
   navegável, sem link de código nem contador de estrelas. Critérios 1 e 4 da fase 7.
6. As publicações renderizam agrupadas por gênero, com os campos próprios de cada um, e a
   patente aparece com número, órgão e situação, sem exigir PDF legível. Critérios 2–3 da
   fase 8.
7. `npm run lint`, `npm test` e `npm run test:e2e` passam, com zero violações axe
   `serious`/`critical` nas cinco rotas, inclusive com modal e galeria abertos. Critérios 5–6
   da fase 9.
8. `npm run build` conclui sem erro de tipo e o CI segue Node-only, sem etapa de TeX ou
   Python. D7 e critério 5 da fase 10.
9. O owner consegue cadastrar um trabalho, uma imagem e cada gênero de publicação seguindo
   apenas a documentação. Critérios 1–4 da fase 10.

## 10. Handoff & Execution Notes

- **Artefato**: [plans/portfolio-content-expansion-plan.md](plans/portfolio-content-expansion-plan.md).
  Toda execução deve ler este arquivo; o plano não é reproduzido no chat.
- **Rota de revisão**: tier LARGE → executar
  `/controlflow-claude-code:controlflow-verify` nas fases 1 a 3 (auditoria estrutural,
  detecção de suposições/miragens e simulação de execução a frio) **antes** da implementação.
- **Ordem de execução por onda**:
  - Onda 1 — Fase 1 (barreira; nada roda em paralelo com ela).
  - Onda 2 — Fases 2 e 3 em paralelo.
  - Onda 3 — Fases 4, 5 e 6 em paralelo.
  - Onda 4 — Fases 7 e 8 em paralelo.
  - Onda 5 — Fase 9.
  - Onda 6 — Fase 10.
- **Máximo de agentes em paralelo**: 3.
- **Restrição de paralelismo**: `src/i18n/locales/*.json` é tocado pelas fases 4, 5, 6, 7 e
  8. Em ondas paralelas, cada fase acrescenta apenas o seu próprio namespace de chaves
  (`cv.*`, `certificates.*`, `works.*`, `media.*`, `publications.*`) para manter os conflitos
  triviais de resolver.
- **Pré-requisitos locais do owner**: XeLaTeX no PATH, `pip install pymupdf pillow`, e os
  arquivos de origem em `documents/` (fonte LaTeX, imagens das PCBs, PDFs dos trabalhos).
- **Confirmação antes do deploy**: Q1 (telefone no currículo publicado).

## Progress

- Planejamento concluído em 2026-08-21 após leitura direta de 24 arquivos do repositório e
  verificação por execução das dependências locais (XeLaTeX, PyMuPDF 1.28.0, Pillow 12.2.0).
- Execução concluída em 2026-08-21, a pedido do owner, direto (sem a rota de verificação).
  As 10 fases foram implementadas na ordem de ondas do plano.
- Verificação final: `npm run lint` limpo, `npm test` 70/70, `npm run build` sem erro de
  tipo, `npx playwright test` 22 passaram e 4 pularam (trabalhos e galeria, por ausência de
  conteúdo cadastrado).

## Discoveries

- `public/curriculo/` contém apenas `.gitkeep`, portanto a página de currículo já publicada
  renderiza o estado "indisponível" — a feature pedida corrige um defeito ativo, não apenas
  adiciona capacidade.
- `documents/` está integralmente no `.gitignore`, confirmado por `git check-ignore`, o que
  descarta compilar o currículo no CI e determina o modelo "gerar local, commitar saída".
- PyMuPDF 1.28.0 não escreve WebP; a lista de formatos aceitos por `Pixmap.tobytes` foi
  obtida por execução, o que fixa a ponte via Pillow no desenho da fase 3.
- `projectSchema` já declara um campo `image` opcional que nenhum componente consome — a
  fase 7 passa a usá-lo como capa em vez de introduzir um campo redundante.
- O parser do Lattes devolve `publications: []` por decisão explícita comentada no código,
  então a mudança de `publicationSchema` não tem dado legado para migrar.

## Decision Log

- D1 — Fase 1 como barreira de onda única, porque cinco features editariam `schema.ts` e o
  conflito seria certo em execução paralela.
- D2 — Todos os campos novos opcionais ou com default, verificado contra os 3 projetos e 12
  certificados existentes, eliminando a categoria de risco de migração.
- D3 — `works.json` como coleção própria, porque trabalho acadêmico e projeto de software
  não compartilham campos suficientes para justificar um modelo único.
- D4 — Miniaturas em tempo de build via PyMuPDF→Pillow, porque pdf.js na grade traria o
  worker pesado e 5,3 MB de downloads ao primeiro paint.
- D5 — Dois PDFs com seleção explícita além do locale, porque idioma da interface e idioma
  do documento são escolhas independentes do visitante.
- D6 — Publicação referencia trabalho por `workId` em vez de hospedar PDF próprio,
  implementando a decisão do owner de que publicações apresentam e nem tudo é legível.
- D7 — CI permanece Node-only; artefatos derivados são versionados, seguindo o padrão já
  estabelecido para `lattes.json` e `public/certificates/`.

## Outcomes

- **Fase 1** — contrato estendido com `workSchema`, `mediaItemSchema`, `certificate.thumb`,
  `publication.type` e `findDanglingWorkRefs`; `content.test.ts` passou 14/14 sem que
  nenhum valor dos JSON existentes precisasse ser editado, confirmando o critério de
  compatibilidade retroativa.
- **Fase 2** — `main-pt.tex` criado e `npm run build:cv` produziu `curriculo-pt.pdf` e
  `curriculo-en.pdf`, 0,04 MB e 1 página cada. Extração com PyMuPDF confirmou termos em
  português no PT ("Formação", "Estágios") e ausência do telefone nos dois.
- **Fase 3** — `npm run build:assets` gerou 12 miniaturas WebP somando 287,8 KB (orçamento
  600 KB), maior arquivo 53,9 KB (orçamento 80 KB). Segunda execução reportou "up to date"
  em todas, comprovando idempotência.
- **Fase 4** — `Curriculo.tsx` com seletor de versão acessível; testes confirmam que o PDF
  default segue o locale e que alternar troca o `href` sem mudar o idioma da interface.
- **Fase 5** — `CertificateCard` renderiza a miniatura com `loading="lazy"` e fallback para
  o ícone; as 12 entradas de `certificates.json` receberam `thumb`.
- **Fase 6** — `/projetos` reorganizada em Destaques / Trabalhos / Repositórios, com
  `WorkCard` e `PdfViewer` lazy; `LeafKind` ganhou `work` e o grafo roteia para `/projetos`.
- **Fase 7** — `MediaGallery` acessível (teclado, devolução de foco) e capa no
  `ProjectCard`; testes cobrem capa com `alt`, ausência de link de repositório em projeto
  manual e abertura da galeria.
- **Fase 8** — `groupPublications` puro com 5 testes (vazio, tipo único, tipos mistos,
  ordenação com ano ausente, imutabilidade); `PublicationItem` ramifica por gênero e o
  link cruzado só aparece com `workId`.
- **Fase 9** — 6 testes e2e novos; `naturalWidth` precisou de `expect.poll` porque
  `toBeVisible()` não garante que a imagem preguiçosa já decodificou. Varredura axe
  estendida aos overlays segue com zero violações `serious`/`critical`.
- **Fase 10** — `docs/curriculo.md` e `docs/media.md` criados; `content-authoring.md` ganhou
  as tabelas de `works.json` e das publicações mais um exemplo preenchido por gênero;
  `certificates.md` e `README.md` atualizados. Teste de links passa.
- **Correções colaterais exigidas pela Fase 1**: `PublicationItem` passou a tratar
  `abstract` opcional e o fixture de `projects.test.ts` recebeu `media: []` — ambos
  detectados por `tsc -b`, não em tempo de execução.

## Idempotence & Recovery

- Os scripts `build:cv` e `build:assets` são re-executáveis: compilam em diretório temporário
  e só substituem o destino após verificação, e `build:assets` pula saídas cuja origem não
  mudou (critério 3 da fase 3).
- Reexecutar uma fase de UI é seguro: são edições determinísticas de arquivos versionados,
  revertíveis por `git checkout` do caminho afetado.
- Recuperação de artefato corrompido ou perdido em `public/`: regerar com `npm run build:cv`
  ou `npm run build:assets`; nenhum ativo publicado é insubstituível, todos derivam de
  `documents/`.
- Recuperação de falha na fase 1: reverter o commit do contrato restaura o schema anterior,
  e como nenhum JSON de conteúdo precisou de edição de valor (critério 1), não há dado a
  reconstruir.
- Ponto de não-retorno: nenhum. Não há migração destrutiva, exclusão de arquivo publicado
  nem alteração de rota existente em todo o plano.
