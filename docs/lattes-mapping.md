# Mapeamento do XML do Lattes → modelo do site

Documento da **Fase 2** do plano. Caracteriza a estrutura real do XML exportado do
Lattes (`data/lattes/7075674377712571.xml`) e define, campo a campo, o que o parser
(Fase 4) deve extrair — e o que deve **excluir por privacidade**.

## Fatos do arquivo

- **Root:** `<CURRICULO-VITAE>` com `SISTEMA-ORIGEM-XML="LATTES_OFFLINE"`,
  `NUMERO-IDENTIFICADOR`, `DATA-ATUALIZACAO` (formato `DDMMYYYY`).
- **Encoding:** `ISO-8859-1` (Latin-1). O parser **deve** decodificar como latin1 e emitir
  UTF-8, senão acentos viram mojibake (o arquivo já mostra `Balne�rio`, `Mecatr�nica`).
- **Formato:** dados ficam em **atributos MAIÚSCULOS** de elementos, não em texto interno.
- **Cardinalidade real:** produção bibliográfica/técnica/outra estão **vazias**
  (`<PRODUCAO-BIBLIOGRAFICA/>`, etc.). Não há publicações nem áreas do conhecimento
  preenchidas → **Publicações e tags do grafo virão de conteúdo manual**, não do Lattes.

## ⚠️ Privacidade — campos a EXCLUIR (nunca publicar)

`PERMISSAO-DE-DIVULGACAO="NAO"` está presente. O parser deve emitir uma allowlist e
**descartar** os campos sensíveis abaixo, que existem no XML mas não podem ir ao site:

| Campo no XML                                                                      | Motivo              |
| --------------------------------------------------------------------------------- | ------------------- |
| `CPF`, `NUMERO-IDENTIDADE`, `ORGAO-EMISSOR`, `DATA-DE-EMISSAO`                    | Documentos pessoais |
| `DATA-NASCIMENTO`, `SEXO`, `RACA-OU-COR`, `NACIONALIDADE`, `NUMERO-DO-PASSAPORTE` | Dados pessoais      |
| `NOME-DO-PAI`, `NOME-DA-MAE`                                                      | Terceiros           |
| `<ENDERECO-RESIDENCIAL>` (LOGRADOURO, CEP, CIDADE, BAIRRO, DDD, TELEFONE)         | Endereço/telefone   |

O parser opera por **allowlist** (só copia o que está mapeado abaixo), garantindo que
qualquer campo sensível novo do Lattes fique fora por padrão.

## ✅ Campos a EXTRAIR (allowlist) → modelo do site

### 1. Perfil / identificação — `DADOS-GERAIS`

| Campo do site  | Fonte XML (XPath)                                     | Cardinalidade | Valor no arquivo           |
| -------------- | ----------------------------------------------------- | ------------- | -------------------------- |
| `fullName`     | `/CURRICULO-VITAE/DADOS-GERAIS/@NOME-COMPLETO`        | 1             | "Cassio Vitor Duvoisin"    |
| `citationName` | `.../@NOME-EM-CITACOES-BIBLIOGRAFICAS`                | 1             | "DUVOISIN, C. V."          |
| `email`        | `.../ENDERECO/ENDERECO-PROFISSIONAL/@E-MAIL`          | 0..1          | "cassioduvoisin@gmail.com" |
| `orcid`        | `.../@ORCID-ID`                                       | 0..1          | "" (vazio → omitir)        |
| `lastUpdated`  | `/CURRICULO-VITAE/@DATA-ATUALIZACAO` (DDMMYYYY → ISO) | 1             | 16/05/2024                 |

E-mail de contato profissional é intencionalmente incluído (é contato público desejado).

### 2. Formação acadêmica — `FORMACAO-ACADEMICA-TITULACAO`

Cada filho é um nível. Elementos observados: `GRADUACAO`, `ENSINO-MEDIO-SEGUNDO-GRAU`.
Outros níveis possíveis no padrão Lattes (mapear se aparecerem): `MESTRADO`, `DOUTORADO`,
`ESPECIALIZACAO`, `POS-DOUTORADO`.

| Campo do site              | Fonte XML                                    | Cardinalidade | Exemplo no arquivo                       |
| -------------------------- | -------------------------------------------- | ------------- | ---------------------------------------- |
| `degree` (rótulo do nível) | nome do elemento (`GRADUACAO` → "Graduação") | 1 por item    | Graduação; Ensino Médio                  |
| `course`                   | `@NOME-CURSO`                                | 0..1          | "Engenharia Mecatrônica"                 |
| `institution`              | `@NOME-INSTITUICAO`                          | 1             | "Universidade Federal de Santa Catarina" |
| `status`                   | `@STATUS-DO-CURSO`                           | 1             | `EM_ANDAMENTO` / `CONCLUIDO`             |
| `startYear`                | `@ANO-DE-INICIO`                             | 0..1          | "2020"; "2017"                           |
| `endYear`                  | `@ANO-DE-CONCLUSAO`                          | 0..1          | "" (em andamento); "2019"                |
| `order`                    | `@SEQUENCIA-FORMACAO` (ordenar desc)         | 1             | "2"; "1"                                 |

Normalizações: `STATUS-DO-CURSO` `EM_ANDAMENTO`→"Em andamento", `CONCLUIDO`→"Concluído".
Nomes de elemento → rótulo PT/EN via tabela no parser.

### 3. Idiomas — `IDIOMAS/IDIOMA`

| Campo do site   | Fonte XML                      | Cardinalidade | Exemplos                        |
| --------------- | ------------------------------ | ------------- | ------------------------------- |
| `code`          | `@IDIOMA`                      | 1 por idioma  | PT, EN, DE                      |
| `name`          | `@DESCRICAO-DO-IDIOMA`         | 1             | "Português", "Inglês", "Alemão" |
| `reading`       | `@PROFICIENCIA-DE-LEITURA`     | 1             | BEM, RAZOAVELMENTE              |
| `speaking`      | `@PROFICIENCIA-DE-FALA`        | 1             | BEM, RAZOAVELMENTE, POUCO       |
| `writing`       | `@PROFICIENCIA-DE-ESCRITA`     | 1             | BEM, RAZOAVELMENTE              |
| `comprehension` | `@PROFICIENCIA-DE-COMPREENSAO` | 1             | BEM, POUCO                      |

Proficiência normalizada: `BEM`→"Avançado/Fluente", `RAZOAVELMENTE`→"Intermediário",
`POUCO`→"Básico" (mapa PT/EN no parser).

### 4. Publicações — `PRODUCAO-BIBLIOGRAFICA`

**Vazio neste currículo.** Estrutura esperada quando preenchida (mapear defensivamente):
`PRODUCAO-BIBLIOGRAFICA/ARTIGOS-PUBLICADOS/ARTIGO-PUBLICADO/DADOS-BASICOS-DO-ARTIGO`
(`@TITULO-DO-ARTIGO`, `@ANO-DO-ARTIGO`, `@DOI`) + `DETALHAMENTO-DO-ARTIGO`
(`@TITULO-DO-PERIODICO-OU-REVISTA`). Por ora o parser retorna `publications: []` e a
página de Publicações usa `content/publications.json` (manual).

### 5. Áreas do conhecimento (tags do grafo)

Fonte potencial: `DADOS-COMPLEMENTARES/INFORMACOES-ADICIONAIS-CURSOS/
INFORMACAO-ADICIONAL-CURSO/@NOME-GRANDE-AREA-DO-CONHECIMENTO` (+ `@NOME-DA-AREA...`,
`@NOME-DA-SUB-AREA...`). No arquivo está `"OUTROS"` com sub-área vazia → **não utilizável**
como tag significativa. **Conclusão:** a taxonomia de áreas/subáreas do grafo é **autorada
manualmente** em `content/taxonomy.json` (Fase 3), não derivada do Lattes.

## Consequências para a Fase 4 (parser)

1. Ler o arquivo como Latin-1 e emitir UTF-8.
2. `fast-xml-parser` com `ignoreAttributes: false`, `attributeNamePrefix: ''`.
3. Extrair **apenas** os campos da allowlist acima; nunca copiar o bloco inteiro.
4. Tratar seções vazias como listas vazias (sem crash).
5. Converter datas `DDMMYYYY` → `YYYY-MM-DD`.
6. Saída validada contra o schema Zod da Fase 3, gravada em
   `src/content/generated/lattes.json`.

## Campos que o site quer mas o Lattes NÃO fornece (preencher manualmente)

- Resumo/bio profissional (headline) — `content` manual.
- Publicações — `content/publications.json`.
- Áreas/subáreas e tags do grafo — `content/taxonomy.json`.
- Tradução EN de cursos/instituições — fallback PT ou override manual.
