"""
Download formats for the project documents: Markdown, Word (with the C5i logo, as the BRD) and PDF.

All three start from the saved Markdown. Tables and headings are laid out; a Mermaid diagram cannot
be drawn in Word or PDF, so its source is included as text and the workspace shows the drawing.
"""

import re
from pathlib import Path

from app.core.errors import api_error
from app.services import mom_documents

C5I_LOGO = Path(__file__).resolve().parents[1] / "assets" / "c5i-logo.png"
FORMATS = {
    "md": ("md", "text/markdown; charset=utf-8"),
    "docx": ("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    "pdf": ("pdf", "application/pdf"),
}
_MERMAID_FENCE = re.compile(r"```mermaid[ \t]*\n(.*?)\n```", re.DOTALL)
DIAGRAM_NOTE = "Diagram (Mermaid source; open the document in Discovery Hub to view the drawing):"


def markdown_blocks(content: str) -> list[tuple]:
    """Markdown as the block list the Word writer reads. Mermaid blocks become their source text."""
    blocks: list[tuple] = []
    parts = _MERMAID_FENCE.split(content)
    for index, part in enumerate(parts):
        if index % 2 == 0:
            blocks += mom_documents.text_to_blocks(part)
        else:
            blocks.append(("para", DIAGRAM_NOTE))
            blocks += [("para", line.rstrip()) for line in part.splitlines() if line.strip()]
    return blocks


def to_markdown(content: str) -> bytes:
    return content.encode("utf-8")


def to_docx(title: str, project_name: str, meta_line: str, content: str) -> bytes:
    return mom_documents.to_docx(
        {
            "title": title,
            "project_name": project_name,
            "meta_line": meta_line,
            "blocks": markdown_blocks(content),
            "output": None,
            "toc": True,
        },
        logo=C5I_LOGO,
    )


def to_pdf(title: str, project_name: str, meta_line: str, content: str) -> bytes:
    try:
        from fpdf import FPDF  # fpdf2
    except ImportError:
        raise api_error(501, "PDF_NOT_AVAILABLE", "PDF export needs the fpdf2 package (pip install -r requirements.txt)") from None

    def latin(text: str) -> str:
        # The built-in PDF fonts cover Latin-1 only; replace the few common characters outside it.
        for a, b in {"–": "-", "—": "-", "‘": "'", "’": "'", "“": '"', "”": '"', "•": "-", "€": "EUR", "…": "..."}.items():
            text = text.replace(a, b)
        return text.encode("latin-1", "replace").decode("latin-1")

    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()
    width = pdf.w - pdf.l_margin - pdf.r_margin

    def para(text: str, size: int = 10, style: str = "", gap: float = 2, indent: float = 0) -> None:
        pdf.set_font("Helvetica", style, size)
        pdf.set_x(pdf.l_margin + indent)
        pdf.multi_cell(width - indent, size * 0.5, latin(text))
        pdf.ln(gap)

    para(project_name or title, 9, "", 0)
    para(title, 18, "B", 2)
    para(meta_line, 9, "I", 4)
    for block in markdown_blocks(content):
        kind = block[0]
        if kind == "heading":
            size = {1: 16, 2: 14, 3: 12}.get(block[1], 11)
            para(block[2], size, "B", 3)
        elif kind == "para":
            para(block[1], 10, "", 2)
        elif kind == "bullet":
            para(f"- {block[1]}", 10, "", 1, indent=4 * (block[2] if len(block) > 2 else 1))
        elif kind == "number":
            para(f"{block[1]}. {block[2]}", 10, "", 1, indent=4)
        elif kind == "table":
            headers, rows = block[1], block[2]
            para(" | ".join(headers), 9, "B", 1)
            for row in rows:
                para(" | ".join(row), 9, "", 1)
            pdf.ln(2)
    return bytes(pdf.output())

