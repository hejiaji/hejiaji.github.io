#!/usr/bin/env python3
"""Build the /resume/ page and its downloadable PDF from resume.json.

Edit _scripts/resume/resume.json, run python3 _scripts/resume/build.py, and
commit the source and both generated files. Use --check to detect stale files.
The PDF uses macOS Avenir Next and Georgia fonts and ReportLab 4.4.10.
"""

import argparse
import json
from html import escape
from io import BytesIO
from pathlib import Path
from string import Template

from reportlab.lib.colors import HexColor as col
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "resume"
PDF = OUT / "Jeremy-He-Resume.pdf"


def job(item, company_links):
    company, role, city, start, end, details = item
    name = escape(company)
    if company in company_links:
        name = f'<a href="{escape(company_links[company])}">{name}</a>'
    bullets = "".join(f"<li>{escape(text)}</li>" for text in details)
    return f"""<article>
    <p class="when">{escape(start)} – {escape(end)}<span>{escape(city)}</span></p>
    <div><h3>{name}</h3><p class="position">{escape(role)}</p>
    <ul>{bullets}</ul></div></article>"""


def build_html(data):
    template = Template((HERE / "index.template.html").read_text(encoding="utf-8"))
    first, last = data["name"].rsplit(" ", 1)
    return template.substitute(
        **{key: escape(data[key]) for key in ("name", "role", "location", "summary")},
        first=escape(first),
        last=escape(last),
        filename=PDF.name,
        links="".join(
            f'<a href="{escape(url)}">{escape(label)}</a>'
            for label, url in data["links"]
        ),
        jobs="\n".join(job(row, data["company_links"]) for row in data["jobs"]),
        skills="".join(
            f"<dt>{escape(label)}</dt><dd>{escape(detail)}</dd>"
            for label, detail in data["skills"]
        ),
    ).encode("utf-8")


def build_pdf(data):
    out = BytesIO()
    for nm, idx in [("Reg", 7), ("Med", 5), ("Demi", 2), ("Bold", 0)]:
        fm.registerFont(
            TTFont(nm, "/System/Library/Fonts/Avenir Next.ttc", subfontIndex=idx)
        )
    for nm, wt in [("Serif", "Bold"), ("Italic", "Bold Italic")]:
        fm.registerFont(
            TTFont(nm, "/System/Library/Fonts/Supplemental/Georgia " + wt + ".ttf")
        )
    c = Canvas(out, pagesize=A4, invariant=1, pageCompression=1)
    W, H = A4
    c.setTitle(data["name"] + " | " + data["role"])
    c.setAuthor(data["name"])
    c.setSubject("Software engineering experience and skills")
    L = 42
    R = W - L
    navy = "#112D50"
    ink = "#20374D"
    muted = "#495E71"
    blue = "#0656A8"
    bright = "#0C64BA"
    yellow = "#FFB619"
    pale = "#C3D5DF"

    def label(x, y, t, font="Reg", size=10.4, clr=ink, right=False):
        c.setFillColor(col(clr))
        c.setFont(font, size)
        w = fm.stringWidth(t, font, size)
        if right:
            x -= w
        c.drawString(x, H - y, t)
        if x + w > R + 0.1:
            raise ValueError(f"Text exceeds the PDF margin: {t}")
        return x + w

    def line(x, y, x2, y2, color=pale, weight=0.6):
        c.setLineWidth(weight)
        c.setStrokeColor(col(color))
        c.line(x, H - y, x2, H - y2)

    def dot(x, y, r, fill):
        c.setFillColor(col(fill))
        c.circle(x, H - y, r, fill=1, stroke=0)

    def hull(pts, color):
        p = c.beginPath()
        for i, (x, y) in enumerate(pts):
            (p.moveTo if i == 0 else p.lineTo)(x, H - y)
        p.close()
        c.setFillColor(col(color))
        c.drawPath(p, fill=1, stroke=0)

    def vignette():
        c.saveState()
        c.translate(R - 118, 0)
        c.setLineCap(1)
        dot(78, 57, 19, "#FFC448")
        hull([(48, 39), (48, 73), (23, 73)], blue)
        hull([(51, 49), (51, 73), (70, 73)], navy)
        hull([(17, 76), (74, 76), (67, 82), (23, 82)], navy)
        hull([(51, 38), (62, 41), (51, 44)], yellow)
        line(50, 38, 50, 46, navy, 1)
        for x, y in [(90, 37), (104, 47), (12, 55)]:
            c.setStrokeColor(col(navy))
            c.setLineWidth(0.95)
            c.bezier(x - 4, H - y, x - 1, H - y, x, H - y - 2, x, H - y - 2)
            c.bezier(x, H - y - 2, x + 1, H - y, x + 3, H - y - 1, x + 5, H - y - 1)
        for x, y, dx, dy, cc in [
            (0, 84, 38, 2, "#3A8BBD"),
            (19, 89, 25, 1.45, "#90BACC"),
        ]:
            c.setStrokeColor(col(cc))
            c.setLineWidth(1.25)
            for j in range(3):
                a = x + j * dx
                c.bezier(
                    a,
                    H - y,
                    a + dx * 0.4,
                    H - y - dy * 2,
                    a + dx * 0.64,
                    H - y + dy * 2,
                    a + dx,
                    H - y,
                )
        c.restoreState()

    def section(y, title):
        x = label(L, y, title, "Serif", 16, navy)
        line(x + 12, y - 4.5, R, y - 4.5)

    def nameplate(y, size):
        first, last = data["name"].rsplit(" ", 1)
        name = c.beginText(L, H - y)
        name.setFont("Serif", size)
        name.setFillColor(col(navy))
        name.textOut(first + " ")
        name.setFont("Italic", size)
        name.setFillColor(col(blue))
        name.textOut(last)
        end = name.getX()
        name.textLine()
        c.drawText(name)
        dot(end + size * 0.155, y - size * 0.09, size * 0.098, yellow)
        return end + size * 0.25

    def link(x, baseline, end, url, size):
        c.linkURL(
            url,
            (x, H - baseline - 3, end, H - baseline + size),
            relative=1,
            thickness=0,
        )

    def header():
        nameplate(70, 36)
        x = label(L, 94, data["role"], "Demi", 12.5, navy)
        dot(x + 10, 90.6, 1.55, blue)
        label(x + 20, 94, data["location"], "Med", 11.6, muted)
        c.saveState()
        c.translate(0, -7)
        vignette()
        c.restoreState()
        widths = [fm.stringWidth(text, "Med", 10.1) for text, url in data["links"]]
        gap = (R - L - sum(widths)) / (len(widths) - 1)
        x = L
        for i, (text, url) in enumerate(data["links"]):
            end = label(x, 120, text, "Med", 10.1, blue)
            link(x, 120, end, url, 10.1)
            if i + 1 < len(widths):
                line(end + gap / 2, 112.5, end + gap / 2, 120, pale, 0.9)
            x = end + gap
        line(L, 134, R, 134)
        y = 157
        for s in simpleSplit(data["summary"], "Med", 11.5, R - L):
            label(L, y, s, "Med", 11.5)
            y += 17.3
        return y + 18

    def next_header():
        x = nameplate(60, 21)
        line(x + 13, 45, x + 13, 61, pale, 1)
        label(x + 26, 58, data["role"], "Med", 11.1, muted)
        text, url = data["links"][0]
        end = label(R, 58, text, "Med", 10.2, blue, right=True)
        link(end - fm.stringWidth(text, "Med", 10.2), 58, end, url, 10.2)
        return 113

    def finish_page():
        line(L, 780, R, 780)
        text, url = data["links"][1]
        end = label(L, 800, text, "Demi", 10, blue)
        link(L, 800, end, url, 10)
        label(R, 800, str(c.getPageNumber()).zfill(2), "Demi", 10, muted, right=True)
        c.showPage()

    body_size = 12
    leading = 17.4
    bullet_gap = 6

    def bullet_lines(t):
        parts = simpleSplit(t, "Reg", body_size, R - L - 14)
        # Keep a short ending with several preceding words rather than orphaning it.
        if len(parts) > 1:
            while len(parts[-1]) < 32 and " " in parts[-2]:
                left, word = parts[-2].rsplit(" ", 1)
                rest = word + " " + parts[-1]
                if fm.stringWidth(rest, "Reg", body_size) > R - L - 14:
                    break
                parts[-2:] = [left, rest]
        return parts

    def render_job(y, row, draw):
        employer, title, loc, frm, to, bullets = row
        if draw:
            x = label(L, y, employer, "Bold", 14.5, navy)
            if employer in data["company_links"]:
                link(L, y, x, data["company_links"][employer], 14)
            label(R, y, frm + " - " + to, "Demi", 10.7, muted, right=True)
            label(L, y + 18, title, "Demi", 11.5, blue)
            label(R, y + 18, loc, "Med", 10.4, muted, right=True)
        y += 40
        for bullet in bullets:
            if draw:
                dot(L + 3.3, y - 3.4, 1.65, bright)
            for s in bullet_lines(bullet):
                if draw:
                    label(L + 14, y, s, "Reg", body_size)
                y += leading
            y += bullet_gap
        return y - leading - bullet_gap

    def experience(y):
        section(y, "Experience")
        return y + 31

    def render_skills(y, draw):
        if draw:
            section(y, "Technical skills")
        y += 37
        for group, skills in data["skills"]:
            if draw:
                label(L, y, group, "Demi", body_size, blue)
            for s in simpleSplit(skills, "Reg", body_size, R - L - 112):
                if draw:
                    label(L + 112, y, s, "Reg", body_size, ink)
                y += leading
            y += 17
        return y - leading - 17

    # Measure each complete role before drawing it. Continue on a fresh page as needed.
    limit = 751
    y = experience(header())
    for row in data["jobs"]:
        if render_job(y, row, False) > limit:
            finish_page()
            y = experience(next_header())
        end = render_job(y, row, True)
        if end > limit:
            raise ValueError(f"Role cannot fit on a single page: {row[0]}")
        y = end + 41
    if render_skills(y + 7, False) > limit:
        finish_page()
        y = next_header() - 7
    end = render_skills(y + 7, True)
    if end > limit:
        raise ValueError("Skills exceed the available space on a fresh page")
    finish_page()
    c.save()
    return out.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check", action="store_true", help="Compare both outputs without writing them"
    )
    args = parser.parse_args()
    data = json.loads((HERE / "resume.json").read_text(encoding="utf-8"))
    outputs = {OUT / "index.html": build_html(data), PDF: build_pdf(data)}
    if args.check:
        stale = [
            p.name
            for p, content in outputs.items()
            if not p.exists() or p.read_bytes() != content
        ]
        if stale:
            raise SystemExit("Rebuild the résumé: " + ", ".join(stale))
        print("Résumé HTML and PDF match resume.json.")
        return
    for path, content in outputs.items():
        path.write_bytes(content)
        print(f"Wrote {path}")


if __name__ == "__main__":
    main()
