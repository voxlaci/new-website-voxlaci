from html.parser import HTMLParser
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "eventos/stella/brochure-2027"

class TextSections(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sections = []
        self.section = None
        self.tag = None

    def handle_starttag(self, tag, attrs):
        if tag == "section":
            self.section = []
        if self.section is not None and tag in {"h2", "h3", "p"}:
            self.tag = tag
            self.text = []

    def handle_data(self, data):
        if self.tag:
            self.text.append(data)

    def handle_endtag(self, tag):
        if tag == self.tag:
            self.section.append((tag, "".join(self.text).strip()))
            self.tag = None
        if tag == "section":
            self.sections.append(self.section)
            self.section = None

parser = TextSections()
parser.feed((FOLDER / "index.html").read_text(encoding="utf-8"))
navy = colors.HexColor("#081329")
gold = colors.HexColor("#efd28c")
white = colors.HexColor("#f7f5ef")
styles = {
    "title": ParagraphStyle("title", fontName="Times-Bold", fontSize=32, leading=36, alignment=TA_CENTER, textColor=white, spaceAfter=12),
    "h2": ParagraphStyle("h2", fontName="Times-Bold", fontSize=17, leading=20, textColor=gold, spaceBefore=12, spaceAfter=5, keepWithNext=True),
    "h3": ParagraphStyle("h3", fontName="Times-Bold", fontSize=13, leading=16, textColor=gold, spaceBefore=6, spaceAfter=3, keepWithNext=True),
    "p": ParagraphStyle("p", fontName="Helvetica", fontSize=11, leading=15, textColor=white, spaceAfter=6),
}
def page(canvas, doc):
    w, h = A4
    canvas.setFillColor(navy)
    canvas.rect(0, 0, w, h, fill=1, stroke=0)
    canvas.setStrokeColor(gold)
    canvas.line(48, 46, w-48, 46)
    canvas.setFillColor(gold)
    canvas.setFont("Helvetica", 9)
    canvas.drawString(48, 30, "VOXLACI  /  STELLA FESTIVAL 2027")
    canvas.drawRightString(w-48, 30, str(doc.page))

def para(tag, text):
    return Paragraph(escape(text), styles[tag])

cover = ROOT / "public/stella/2027/poster-en.jpg"
w, h = ImageReader(str(cover)).getSize()
story = [
    Spacer(1, 60), para("title", "STELLA Festival 2027"),
    para("p", "International Festival Brochure · 9th Edition"),
    para("p", "27 November – 8 December 2027 · Cascais, Portugal"),
    Spacer(1, 18), Image(str(cover), width=480, height=480*h/w),
    Spacer(1, 18), para("p", "A star before Christmas."),
    PageBreak(),
]
for sections in [parser.sections[:7], parser.sections[7:10], parser.sections[10:]]:
    if sections[0] is not parser.sections[0]:
        story.append(PageBreak())
    for section in sections:
        story.extend(para(tag, text) for tag, text in section if text)
story.extend([
    para("p", "Email: info@voxlaci.com · WhatsApp: +351 925 075 186"),
    Paragraph('<link href="https://voxlaci.com/eventos/stella/" color="#efd28c">voxlaci.com/eventos/stella/</link>', styles["p"]),
    Paragraph('<link href="https://voxlaci.com/eventos/stella/application-2027/" color="#efd28c">Apply with your choir</link>', styles["p"])
])
SimpleDocTemplate(str(FOLDER / "stella-2027.pdf"), pagesize=A4, topMargin=50,
                  bottomMargin=60, leftMargin=48, rightMargin=48,
                  title="STELLA Festival 2027 · International Festival Brochure",
                  author="VoxLaci").build(story, onFirstPage=page, onLaterPages=page)
