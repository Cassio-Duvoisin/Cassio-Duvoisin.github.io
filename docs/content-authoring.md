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

| Campo | Obrigatório | Descrição |
| ----- | ----------- | --------- |
| `id` | sim | Identificador único (kebab-case). |
| `title` | sim | Bilíngue. |
| `description` | sim | Bilíngue. |
| `tags` | sim | Lista de ids de subárea (podem ser `[]`). |
| `source` | sim | `"github"` ou `"manual"`. |
| `repo` | não | `owner/repo` no GitHub (liga metadados: estrelas, linguagem). |
| `repoUrl` | não | URL do repositório (preenchido automaticamente se `repo` existir). |
| `url` | não | Link de demo/site publicado. |
| `tech` | não | Lista de tecnologias (chips). |
| `year` | não | Ano (número). |
| `featured` | não | `true` destaca na Home e na seção "Destaques". |

Projetos com `repo` recebem estrelas/linguagem do `content/generated/github-repos.json`
automaticamente. Como as descrições do GitHub costumam ser vazias, escreva sempre
`title`/`description`/`tags` à mão.

## `content/publications.json` — publicações

Lista (pode ser `[]`). Campos: `id`, `title` (bilíngue), `abstract` (bilíngue), `link`
(opcional), `venue`, `authors`, `year`, `tags`.

## `content/certificates.json` + PDFs

Cada certificado aponta para um PDF servido estaticamente em
[`public/certificates/`](../public/certificates/). O fluxo de ingestão (compressão de PDFs
grandes e remoção de CPF) está documentado em [certificates.md](certificates.md). Depois de
gerar os arquivos, referencie-os por caminho relativo à base do site.

| Campo | Obrigatório | Descrição |
| ----- | ----------- | --------- |
| `id` | sim | Identificador único. |
| `title` | sim | Bilíngue. |
| `issuer` | sim | Instituição emissora (texto simples). |
| `date` | não | ISO (`YYYY`, `YYYY-MM` ou `YYYY-MM-DD`). |
| `file` | sim | Caminho, ex.: `"certificates/meu-certificado.pdf"`. |
| `url` | não | Link externo de verificação. |
| `tags` | não | Lista de ids de subárea. |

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
