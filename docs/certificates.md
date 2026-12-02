# Certificados — pipeline e manutenção

Os certificados exibidos no site ficam em `public/certificates/` (servidos estaticamente)
e são catalogados em [`content/certificates.json`](../content/certificates.json). Os
arquivos originais ficam em `documents/` — pasta **gitignored** (contém PDFs grandes e
alguns com CPF), nunca publicada.

## Adicionar / atualizar certificados

1. Coloque os PDFs originais em `documents/Certificados_Atividades_Complementares/`.
2. Ajuste o mapa `PLAN` em [`scripts/ingest-certificates.py`](../scripts/ingest-certificates.py)
   (nome do arquivo → slug de saída + ação: `compress`, `redact` ou `copy`).
3. Rode:

   ```
   pip install pymupdf   # uma vez
   python scripts/ingest-certificates.py
   ```

   Isso gera os arquivos processados em `public/certificates/`.

4. Gere as miniaturas dos cartões:

   ```
   npm run build:assets
   ```

   Isso grava um WebP por certificado em `public/certificates/thumbs/`. Detalhes em
   [media.md](media.md).

5. Cadastre/edite as entradas em `content/certificates.json` (título bilíngue, `issuer`,
   `date`, `file`, `thumb`, `tags`). Veja [content-authoring.md](content-authoring.md).
6. Rode `npm test` — um teste garante que todo `file` existe e tem menos de 10 MB.

## Ações do pipeline

- **compress** — para PDFs grandes (scans/imagens de alta resolução). Rasteriza cada
  página a 130 DPI e re-codifica em JPEG. Reduziu os dois certificados de ~63 MB para
  ~0,1 MB mantendo a legibilidade. Script isolado:
  [`scripts/compress-pdfs.py`](../scripts/compress-pdfs.py) (`python scripts/compress-pdfs.py in.pdf out.pdf [dpi] [quality]`).
- **redact** — remove o CPF impresso no documento antes de publicar (privacidade). O
  script apaga o texto do CPF e verifica que ele não permaneceu.
- **copy** — copia o arquivo como está (já pequeno, sem dados sensíveis).

## Limites de tamanho

Mantenha cada PDF publicado abaixo de ~10 MB (o teste falha acima disso). PDFs muito
grandes tornam o clone do repositório e o carregamento no GitHub Pages lentos. Para um
certificado que não comprime bem, use um link externo: deixe `file` de fora da entrada e
informe `url` apontando para o PDF hospedado em outro lugar.
