# Imagens — miniaturas de certificado e mídia de projeto

Todas as imagens do site são geradas em tempo de build por
[`scripts/build-assets.py`](../scripts/build-assets.py) e commitadas. Nada é processado no
navegador do visitante e nada é processado no CI.

```
pip install pymupdf pillow   # uma vez
npm run build:assets
```

O script é **idempotente**: rodar de novo pula o que já está atualizado. Use
`--force` para refazer tudo, e `--only thumbs` / `--only media` para rodar só um dos jobs.

## Miniaturas dos certificados

Os cartões da página de Certificados mostram a primeira página do documento. O script
rasteriza a página 1 de cada PDF de `public/certificates/` e grava um WebP em
`public/certificates/thumbs/<slug>.webp`, com o mesmo slug do PDF.

A origem são os PDFs **já publicados** — nunca os originais em `documents/`. Assim a
remoção de CPF feita por [`ingest-certificates.py`](../scripts/ingest-certificates.py) é
herdada automaticamente pela miniatura.

Depois de gerar, aponte o campo `thumb` no
[`content/certificates.json`](../content/certificates.json):

```
{
  "id": "curso-x",
  "file": "certificates/curso-x.pdf",
  "thumb": "certificates/thumbs/curso-x.webp",
  ...
}
```

Sem `thumb` o cartão volta ao ícone genérico de documento — nada quebra, mas um teste
avisa que o certificado está sem preview.

## Imagens de projeto

Servem para projetos que não têm repositório no GitHub — as placas KiCad, por exemplo.

1. Coloque as imagens originais (PNG/JPG em resolução alta) em `documents/media/`. A pasta
   é gitignored: só as versões otimizadas são publicadas.
2. Rode `npm run build:assets`. Cada origem vira **duas** saídas em `public/media/`:
   `<nome>-card.webp` (800 px, capa do cartão) e `<nome>-full.webp` (1600 px, galeria).
3. Declare a capa e a galeria no projeto em
   [`content/projects.json`](../content/projects.json). Use a versão **`-card`** em `image`
   (capa leve do cartão) e as versões **`-full`** em `media` (galeria ampliada):

```
{
  "id": "pcb-telemetria",
  "source": "manual",
  "tags": ["kicad"],
  "image": "media/pcb-telemetria-card.webp",
  "media": [
    {
      "src": "media/pcb-telemetria-full.webp",
      "alt": { "pt": "Placa vista de cima", "en": "Board seen from above" },
      "caption": { "pt": "Render 3D no KiCad", "en": "3D render in KiCad" }
    }
  ],
  ...
}
```

Se o projeto não declarar `image`, a primeira imagem de `media` vira a capa — prático, mas
faz o cartão baixar a versão grande. Com duas imagens ou mais, o cartão ganha um link
"Galeria". O `alt` é **bilíngue e obrigatório**: o teste de
acessibilidade (axe) reprova imagem sem alternativa textual.

## Orçamentos de tamanho

Impostos por teste em [`src/content/content.test.ts`](../src/content/content.test.ts) — o
build falha se algum for estourado:

| Ativo                    | Limite por arquivo | Limite agregado                |
| ------------------------ | ------------------ | ------------------------------ |
| Miniatura de certificado | 80 KB              | 600 KB (a grade carrega todas) |
| Imagem de projeto        | 400 KB             | —                              |

Se uma imagem estourar o limite, reduza `MEDIA_QUALITY` ou a largura em
`scripts/build-assets.py`, ou entregue uma origem menos ruidosa.
