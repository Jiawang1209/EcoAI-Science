"""Rebuild the teaching PDF with Python 3 and ReportLab 4."""
import csv
from pathlib import Path
from statistics import mean
from reportlab.lib.colors import HexColor
from reportlab.pdfgen.canvas import Canvas

root = Path(__file__).resolve().parents[1]
case = root / 'examples/biomass'
series = []
for group in 'ab':
    with (case / f'plots-{group}.csv').open(encoding='utf-8-sig', newline='') as f:
        rows = [r['biomass'].strip() for r in csv.DictReader(f)]
    series.append(([float(v) for v in rows if v not in ('', 'NA')], len(rows)))

pdf = Canvas(str(case / 'Grassland-biomass.pdf'), pagesize=(550, 678), invariant=1)
pdf.setTitle('Observed biomass at two grassland sites')
pdf.setAuthor('EcoAI-Science')
ink, green, muted, amber = '#12372f', '#107661', '#44635c', '#ab5b17'


def text(x, y, value, size=12, color=ink, bold=False):
    pdf.setFont('Helvetica-Bold' if bold else 'Helvetica', size)
    pdf.setFillColor(HexColor(color))
    pdf.drawString(x, y, value)


def line(x, y, x2, y2, color, width=1):
    pdf.setStrokeColor(HexColor(color))
    pdf.setLineWidth(width)
    pdf.line(x, y, x2, y2)


pdf.drawImage(str(root.parent / 'packaging/brand/ecoai-mark.png'), 34, 608, 41, 41,
              preserveAspectRatio=True, mask='auto')
text(82, 623, 'EcoAI-Science', 16, green, True)
text(354, 624, 'FIELD NOTES    /    01     GRASSLAND', 9, green, True)
line(42, 597, 508, 597, green, 1.5)
text(42, 547, 'Biomass at two grassland sites', 29, ink, True)
text(42, 518, 'A field exercise on missing data and sample means', 15, muted)
text(42, 470, 'Sampling and analysis', 15, green, True)
text(42, 447, 'The simulated survey has three plots at site A and five at site B.')
text(42, 429, 'One measurement is missing at each site. We calculated the mean using')
text(42, 411, 'only plots with observed biomass. A measured zero would count as data.')
text(42, 367, 'Observed biomass (g/m²)', 12, ink, True)
for tick in range(0, 31, 10):
    y = 162 + tick * 5.7
    line(79, y, 505, y, '#cbded6')
    text(48, y - 4, str(tick), 11, muted)
for (values, count), x, group, color in zip(series, (185, 386), 'AB', (green, amber)):
    for i, observation in enumerate(values):
        pdf.setFillColor(HexColor(color))
        pdf.circle(x + (i - (len(values) - 1) / 2) * 20, 162 + observation * 5.7, 5, stroke=0, fill=1)
    y = 162 + mean(values) * 5.7
    line(x - 55, y, x + 55, y, color, 2.4)
    text(x + 62, y - 4, f'{mean(values):g}', 12, color, True)
    text(x - 42, 139, f'Site {group}  (n = {len(values)})', 12, ink, True)
text(42, 101, 'Figure 1.', 11, ink, True)
text(97, 101, 'Points show individual plots. Horizontal lines show site means.', 11)
line(42, 76, 508, 76, '#cbded6')
text(42, 47, 'SYNTHETIC DATA     /     FOR TEACHING ONLY', 9, muted, True)
text(451, 47, '01   /   01', 10, muted)
pdf.save()
