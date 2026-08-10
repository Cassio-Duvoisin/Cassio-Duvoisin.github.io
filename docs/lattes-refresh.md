# Atualizando os dados do Lattes

O currículo (formação, idiomas, identificação) é extraído do XML exportado da Plataforma
Lattes. Por privacidade, o XML bruto **nunca** é commitado — apenas um JSON sanitizado.

## Fluxo

1. Acesse seu currículo na [Plataforma Lattes](https://lattes.cnpq.br/) e use a exportação
   oficial **"Exportar / XML"** (gera um `.zip` com o `.xml` do currículo).
2. Coloque o arquivo `.xml` em [`data/lattes/`](../data/lattes/) (qualquer nome `.xml`
   serve; o parser pega o primeiro que encontrar). Esta pasta está no `.gitignore`.
3. Rode o parser localmente:

   ```
   npm run parse:lattes
   ```

4. Isso gera/atualiza `src/content/generated/lattes.json` (sanitizado — só dados
   profissionais). **Faça commit apenas desse JSON.**

## O que é extraído (allowlist)

Nome, nome em citações, e-mail de contato, ORCID, formação acadêmica, idiomas.
O mapeamento completo campo-a-campo está em [`lattes-mapping.md`](lattes-mapping.md).

## O que é descartado (privacidade)

CPF, RG, data de nascimento, endereço residencial, telefone e nomes dos pais **nunca** são
lidos para o JSON. O parser opera por allowlist: só copia o que está explicitamente
mapeado, então campos sensíveis novos ficam de fora por padrão.

## Publicações

As seções de produção do Lattes costumam vir vazias; por isso as publicações do site são
mantidas manualmente em `content/publications.json` (ver
[`content-authoring.md`](content-authoring.md)).
