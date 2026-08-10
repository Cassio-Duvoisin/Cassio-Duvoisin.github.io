#!/usr/bin/env python3
"""
One-off (re-runnable) ingestion of certificate PDFs into public/certificates/.

For each source file it applies one action:
  - compress: rasterize + JPEG (for the oversized scans) -> a few hundred KB
  - redact:   white-out the owner's CPF (PII) before publishing, then copy
  - copy:     copy as-is (already small, no PII)

Originals in documents/ are never modified. Requires PyMuPDF (`pip install pymupdf`).
"""
import os
import shutil
import fitz

SRC = "documents/Certificados_Atividades_Complementares"
DST = "public/certificates"
CPF = "072.254.489-86"

# source filename -> (output slug, action)
PLAN = {
    "Artigo_SIGE.pdf": ("artigo-sige.pdf", "copy"),
    "BOTCEM.pdf": ("botcem.pdf", "copy"),
    "Certificado_ETECHjr.pdf": ("etech-jr.pdf", "copy"),
    "Certificado_Hackathon_NASA_spaceapps.pdf": ("hackathon-nasa-spaceapps.pdf", "copy"),
    "Certificado_Monitoria_20221_20203991.pdf": ("monitoria-2022-1.pdf", "copy"),
    "Certificado_Monitoria_20222_20203991.pdf": ("monitoria-2022-2.pdf", "copy"),
    "Certificado_Monitoria_20232_20203991.pdf": ("monitoria-2023-2.pdf", "copy"),
    "Certificado_SIGE_apresentação.pdf": ("sige-apresentacao.pdf", "copy"),
    "Curso_de_atualização_em_sistemas_operacionais.pdf": ("curso-sistemas-operacionais.pdf", "redact"),
    "DEMIBAV_Demonstrador_de_moldes_para_injeção_de_peças_plasticas_de_baixo_volume.pdf": (
        "demibav-pibic.pdf",
        "compress",
    ),
    "Instrumentação_de_moldes_e_Estudo_sobre_ciclo_de_vida.pdf": ("instrumentacao-moldes-pibic.pdf", "compress"),
    "Machine_learning_fundamentals_and_applications_using_Python.pdf": ("machine-learning-python.pdf", "redact"),
}


def compress(src, dst, dpi=130, quality=70):
    doc = fitz.open(src)
    out = fitz.open()
    for page in doc:
        pix = page.get_pixmap(dpi=dpi)
        img = pix.tobytes(output="jpeg", jpg_quality=quality)
        newpage = out.new_page(width=page.rect.width, height=page.rect.height)
        newpage.insert_image(newpage.rect, stream=img)
    out.save(dst, deflate=True, garbage=4)
    out.close()
    doc.close()


def redact(src, dst):
    doc = fitz.open(src)
    removed = 0
    for page in doc:
        for rect in page.search_for(CPF):
            page.add_redact_annot(rect, fill=(1, 1, 1))
            removed += 1
        page.apply_redactions()
    doc.save(dst, deflate=True, garbage=4)
    doc.close()
    return removed


def main():
    os.makedirs(DST, exist_ok=True)
    for src_name, (slug, action) in PLAN.items():
        src = os.path.join(SRC, src_name)
        dst = os.path.join(DST, slug)
        if not os.path.exists(src):
            print(f"MISSING {src}")
            continue
        if action == "compress":
            compress(src, dst)
        elif action == "redact":
            n = redact(src, dst)
            # verify the CPF is gone
            check = fitz.open(dst)
            leaked = any(CPF in p.get_text() for p in check)
            check.close()
            assert not leaked, f"CPF still present in {dst}"
        else:
            shutil.copyfile(src, dst)
        mb = os.path.getsize(dst) / 1_048_576
        print(f"{action:8} {slug:32} {mb:6.2f} MB")


if __name__ == "__main__":
    main()
