# Currículo — gerar e publicar os PDFs

A página `/curriculo` mostra o PDF do currículo embutido, em **duas versões** (português e
inglês), com download e botão de abrir em nova aba. O visitante escolhe a versão; o idioma
da interface apenas define a opção inicial.

Os fontes LaTeX ficam em `documents/Curriculum/` — pasta **gitignored**, porque carrega
fontes proprietárias (Sabon, Calluna, Cronos) e dados pessoais. Por isso o **CI não
compila o currículo**: você gera os PDFs localmente e commita o resultado, igual ao fluxo
do Lattes e dos certificados.

| Arquivo   | Fonte                              | Publicado em                        |
| --------- | ---------------------------------- | ----------------------------------- |
| Português | `documents/Curriculum/main-pt.tex` | `public/curriculo/curriculo-pt.pdf` |
| Inglês    | `documents/Curriculum/main.tex`    | `public/curriculo/curriculo-en.pdf` |

## Atualizar o currículo

1. Edite o `.tex` da versão que mudou. **Edite as duas** quando a mudança for de conteúdo
   (um emprego novo, um projeto novo) — senão as versões divergem.
2. Rode:

   ```
   pip install pymupdf   # uma vez
   npm run build:cv
   ```

3. Confira os PDFs gerados em `public/curriculo/`.
4. Commite os dois PDFs. O site é reconstruído no deploy.

## O que o script faz

[`scripts/build-cv.py`](../scripts/build-cv.py) compila cada fonte com **XeLaTeX** (duas
passadas), a partir de dentro de `documents/Curriculum/` — o `myresume.sty` carrega as
fontes por caminho relativo (`Path=./Fonts/`), então o diretório de trabalho importa.

A compilação acontece em um diretório temporário. O PDF só é copiado para
`public/curriculo/` depois de passar em três verificações:

- abre no PyMuPDF e tem pelo menos uma página;
- ocupa menos de 2 MB;
- **não contém número de telefone** (ver abaixo).

Se qualquer etapa falhar, o script sai com código diferente de zero e `public/curriculo/`
fica intocado — nunca sobra um PDF pela metade.

## Privacidade: o telefone

O `main.tex` original imprimia um celular no cabeçalho. Publicar o PDF tornaria esse número
público e indexável, o que contraria a política de dados pessoais do repositório (a mesma
que mantém o XML do Lattes e os CPFs dos certificados fora do site).

Por isso a linha do telefone está **comentada nos dois `.tex`**, e o script tem uma guarda:
se um número voltar ao documento, ele recusa a publicação com uma mensagem explícita.

Se você decidir publicar o telefone, descomente a linha e rode:

```
python scripts/build-cv.py --keep-phone
```

## Pré-requisitos

- **XeLaTeX** no PATH — [MiKTeX](https://miktex.org) no Windows, TeX Live no Linux/macOS.
- **PyMuPDF** (`pip install pymupdf`), usado nas verificações.
- As fontes em `documents/Curriculum/Fonts/`. Elas não estão no repositório: guarde uma
  cópia própria, senão a compilação falha por fonte ausente.
