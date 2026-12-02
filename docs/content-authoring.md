# Guia de autoria de conteúdo

Todo o conteúdo curado do site vive em arquivos JSON versionados na pasta `content/`.
Edite, valide (`npm test`) e faça commit — o site é reconstruído no deploy.

Todos os campos de texto visível são **bilíngues**: um objeto `{ "pt": "...", "en": "..." }`.
Ambos os idiomas são obrigatórios (o build falha se faltar um).

As **tags** de qualquer item devem referenciar o `id` de uma **subárea** declarada em
[`content/taxonomy.json`](../content/taxonomy.json). Uma tag inexistente quebra o build
(teste de integridade referencial).

## `content/taxonomy.json` — áreas e o grafo

Define as áreas e subáreas do "Mapa de Conhecimento" — um grafo de **bolhas aninhadas
(circle-packing)**: cada área é um círculo grande que contém suas subáreas/ferramentas, que
por sua vez contêm os itens (projetos, publicações e certificados). Um item aparece dentro
de **cada** tag que possui. Subáreas e áreas sem nenhum item são omitidas do grafo.

Estruture como uma hierarquia Área → Ferramenta/Subárea (ex.: `Eletrônica → KiCad`). Cada
área tem uma `color` (hex) usada como cor do grupo. O `id` de cada subárea é o valor usado
como tag nos projetos, publicações e certificados.

```
{
  "areas": [
    {
      "id": "computacao",
      "label": { "pt": "Computação", "en": "Computing" },
      "color": "#2563eb",
      "subareas": [
        { "id": "programacao", "label": { "pt": "Programação", "en": "Programming" } }
      ]
    }
  ]
}
```

## `content/projects.json` — projetos curados

Lista dos projetos exibidos em **Projetos** e (os `featured`) na Home.

| Campo         | Obrigatório | Descrição                                                          |
| ------------- | ----------- | ------------------------------------------------------------------ |
| `id`          | sim         | Identificador único (kebab-case).                                  |
| `title`       | sim         | Bilíngue.                                                          |
| `description` | sim         | Bilíngue.                                                          |
| `tags`        | sim         | Lista de ids de subárea (podem ser `[]`).                          |
| `source`      | sim         | `"github"` ou `"manual"`.                                          |
| `repo`        | não         | `owner/repo` no GitHub (liga metadados: estrelas, linguagem).      |
| `repoUrl`     | não         | URL do repositório (preenchido automaticamente se `repo` existir). |
| `url`         | não         | Link de demo/site publicado.                                       |
| `tech`        | não         | Lista de tecnologias (chips).                                      |
| `year`        | não         | Ano (número).                                                      |
| `featured`    | não         | `true` destaca na Home e na seção "Destaques".                     |
| `image`       | não         | Capa explícita do cartão (caminho relativo à base do site).        |
| `media`       | não         | Galeria de imagens. Ver [media.md](media.md).                      |

Projetos com `repo` recebem estrelas/linguagem do `content/generated/github-repos.json`
automaticamente. Como as descrições do GitHub costumam ser vazias, escreva sempre
`title`/`description`/`tags` à mão.

Um projeto **sem** `repo` (`"source": "manual"`) renderiza sem link de código e sem
contador de estrelas — é assim que as placas KiCad aparecem, apoiadas em `media`.

## `content/works.json` — trabalhos acadêmicos

Aparecem na seção **Trabalhos** da página de Projetos. É onde entram TCC, artigos e
relatórios cujo PDF você quer que seja **lido no próprio site**, no visualizador embutido.

Coloque o PDF em `public/works/` (crie a pasta) e aponte `file` para ele. Se o documento
está hospedado em outro lugar (acervo da universidade, DOI), use `url` em vez de `file`.

| Campo      | Obrigatório | Descrição                                                                     |
| ---------- | ----------- | ----------------------------------------------------------------------------- |
| `id`       | sim         | Identificador único (kebab-case).                                             |
| `title`    | sim         | Bilíngue.                                                                     |
| `summary`  | sim         | Bilíngue — 1 a 3 frases.                                                      |
| `type`     | sim         | `tcc`, `article`, `report`, `monograph`, `poster`, `presentation` ou `other`. |
| `file`     | sim*        | Caminho do PDF, ex.: `"works/tcc.pdf"`.                                       |
| `url`      | sim*        | Link externo, quando o PDF não é hospedado aqui.                              |
| `year`     | não         | Ano (número).                                                                 |
| `context`  | não         | Disciplina, laboratório ou evento.                                            |
| `advisor`  | não         | Nome do orientador.                                                           |
| `tags`     | não         | Lista de ids de subárea.                                                      |
| `featured` | não         | Reservado para destaque futuro.                                               |

\* É obrigatório ter **`file` ou `url`** — um trabalho que não pode ser aberto vira um
cartão morto, e o build recusa.

**Limite de tamanho: 12 MB por PDF** (um teste falha acima disso). Documentos acadêmicos
costumam vir com fotos embutidas em resolução de câmera e passam fácil de 90 MB. Para
reduzir **sem rasterizar o texto** (o PDF continua pesquisável e selecionável):

```
python scripts/shrink-pdf.py entrada.pdf public/works/saida.pdf [max_edge] [quality]
```

O script reamostra só as imagens embutidas. Os padrões (1400 px, qualidade 76) servem para
a maioria; use valores menores se ainda estourar. O TCC deste portfólio saiu de 94,8 MB
para 10,2 MB com `1100 70`.

```
[
  {
    "id": "tcc-2026",
    "title": { "pt": "Meu TCC", "en": "My Thesis" },
    "summary": { "pt": "Resumo curto.", "en": "Short summary." },
    "type": "tcc",
    "file": "works/tcc-2026.pdf",
    "year": 2026,
    "context": "Engenharia Mecatrônica — UFSC",
    "advisor": "Prof. Fulano",
    "tags": ["sistemas-embarcados"]
  }
]
```

## `content/publications.json` — publicações

A página de Publicações **apresenta** a produção; ela não é um repositório de PDFs. Cada
gênero é agrupado e formatado com os campos que lhe são próprios. Quando o PDF puder ser
lido no site, cadastre-o em `works.json` e ligue os dois com `workId` — o PDF fica
hospedado uma vez só.

| Campo                                          | Obrigatório | Descrição                                                                   |
| ---------------------------------------------- | ----------- | --------------------------------------------------------------------------- |
| `id`                                           | sim         | Identificador único.                                                        |
| `title`                                        | sim         | Bilíngue.                                                                   |
| `type`                                         | não         | `article` (padrão), `preprint`, `chapter`, `book`, `monograph` ou `patent`. |
| `abstract`                                     | não         | Bilíngue. Omita quando não fizer sentido (patente, livro).                  |
| `authors`                                      | não         | Lista de autores como texto, na ordem da publicação.                        |
| `year`                                         | não         | Ano (número). Ordena a lista dentro do grupo.                               |
| `venue`                                        | não         | Evento, periódico ou coleção.                                               |
| `doi`                                          | não         | Artigo / preprint.                                                          |
| `publisher`, `isbn`                            | não         | Livro / capítulo.                                                           |
| `context`                                      | não         | Instituição (monografia) ou evento.                                         |
| `patentNumber`, `patentOffice`, `patentStatus` | não         | Só para `type: "patent"`. `patentStatus` é bilíngue.                        |
| `link`                                         | não         | Link externo (DOI, acervo, INPI).                                           |
| `workId`                                       | não         | `id` de um trabalho em `works.json` cujo PDF pode ser lido no site.         |
| `tags`                                         | não         | Lista de ids de subárea.                                                    |

Um `workId` que não existe em `works.json` quebra o build — é proposital, evita um botão
"Ler o PDF" que não leva a lugar nenhum.

### Como preencher cada gênero

**Artigo em simpósio ou periódico** (`article`) — o caso mais comum. Use `venue` para o
evento e `doi` quando houver. Se o PDF estiver no site, ligue com `workId`.

```
{
  "id": "sige-2024",
  "type": "article",
  "title": { "pt": "Aprendizado de Máquina no Monitoramento...", "en": "Machine Learning for..." },
  "authors": "DUVOISIN, C. V.; SOBRENOME, N.",
  "venue": "XXVI SIGE — ITA/DCTA",
  "year": 2024,
  "doi": "10.0000/exemplo",
  "workId": "artigo-sige",
  "tags": ["ia-ml"]
}
```

**Monografia no acervo acadêmico** (`monograph`) — TCC, dissertação. Use `context` para a
instituição e `link` para o acervo. Se você também publica o PDF aqui, cadastre em
`works.json` e ligue com `workId`.

```
{
  "id": "tcc-2026-pub",
  "type": "monograph",
  "title": { "pt": "Título do TCC", "en": "Thesis title" },
  "context": "Universidade Federal de Santa Catarina",
  "year": 2026,
  "link": "https://repositorio.ufsc.br/...",
  "workId": "tcc-2026"
}
```

**Livro** (`book`) — `publisher` e `isbn`. **Capítulo de livro** (`chapter`) usa os mesmos
campos, com `venue` para o título do livro que contém o capítulo.

```
{
  "id": "livro-x",
  "type": "book",
  "title": { "pt": "Título do Livro", "en": "Book Title" },
  "publisher": "Editora Y",
  "isbn": "978-85-000-0000-0",
  "year": 2025
}
```

**Preprint** (`preprint`) — igual ao artigo, com `venue` sendo o servidor (arXiv, SSRN) e
`doi` do preprint.

**Patente** (`patent`) — sim, vale cadastrar aqui: aparece em um grupo próprio, no fim da
lista, porque não é publicação científica. Use `patentNumber`, `patentOffice` e
`patentStatus` (bilíngue: "Depositada", "Concedida", "Em sigilo"). Normalmente **não** tem
`workId`, porque o documento não é público.

```
{
  "id": "patente-dispositivo",
  "type": "patent",
  "title": { "pt": "Dispositivo de ...", "en": "Device for ..." },
  "patentNumber": "BR 10 2025 000000 0",
  "patentOffice": "INPI",
  "patentStatus": { "pt": "Depositada", "en": "Filed" },
  "year": 2025,
  "tags": ["instrumentacao"]
}
```

Se o pedido ainda estiver em período de sigilo, omita `patentNumber` e deixe só o
`patentStatus`.

## `content/certificates.json` + PDFs

Cada certificado aponta para um PDF servido estaticamente em
[`public/certificates/`](../public/certificates/). O fluxo de ingestão (compressão de PDFs
grandes e remoção de CPF) está documentado em [certificates.md](certificates.md). Depois de
gerar os arquivos, referencie-os por caminho relativo à base do site.

| Campo    | Obrigatório | Descrição                                                                            |
| -------- | ----------- | ------------------------------------------------------------------------------------ |
| `id`     | sim         | Identificador único.                                                                 |
| `title`  | sim         | Bilíngue.                                                                            |
| `issuer` | sim         | Instituição emissora (texto simples).                                                |
| `date`   | não         | ISO (`YYYY`, `YYYY-MM` ou `YYYY-MM-DD`).                                             |
| `file`   | sim         | Caminho, ex.: `"certificates/meu-certificado.pdf"`.                                  |
| `thumb`  | não         | Miniatura da 1ª página, gerada por `npm run build:assets`. Ver [media.md](media.md). |
| `url`    | não         | Link externo de verificação.                                                         |
| `tags`   | não         | Lista de ids de subárea.                                                             |

Exemplo:

```
[
  {
    "id": "curso-x",
    "title": { "pt": "Curso X", "en": "Course X" },
    "issuer": "Instituição Y",
    "date": "2024-05",
    "file": "certificates/curso-x.pdf",
    "tags": ["programacao"]
  }
]
```

## `content/profile.json` — bio e contato

Dados que o Lattes não fornece: `headline` (bilíngue), `bio` (bilíngue), `location`
(bilíngue) e `socials` (lista de `{ type, url }`, onde `type` é um de
`github | linkedin | email | orcid | lattes | website`).

## Validando

Rode `npm test` — a suíte valida todos os arquivos contra o schema (Zod) e verifica a
integridade referencial das tags. Erros apontam o arquivo e o campo problemático.
