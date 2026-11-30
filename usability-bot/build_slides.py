"""Results slides from out/results.json: HTML (for the PNGs) and an editable PPTX for Canva."""
import html
import json
from pathlib import Path
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

D = Path(__file__).parent
OUT = D / 'out'
R = json.loads((OUT / 'results.json').read_text())
T, S = R['testers'], R['summary']
IDS = ['T1', 'T2', 'T3', 'T4', 'T5']
NAMES = ['T1 Pair', 'T2 Score', 'T3 Heel', 'T4 Change', 'T5 Activity']
HEAD = ['Tester', 'Age', 'Gender', 'Phone use', 'Weekly activity', *NAMES, 'Errors', 'SEQ avg*', 'SUS*', 'Main problem seen']
WIDTHS = [70, 46, 66, 224, 222, 82, 82, 80, 92, 92, 60, 78, 54, 460]  # px, sums to 1708
C = dict(bg='F7F0E6', ink='05221F', body='33463F', muted='4A5B55', green='268240', gold='A8780A', card='FFFDF9', head='24452B', sum='EFE6D6', line='E6DCCB', warnbg='FBF1DA')

rows = [[t['id'], t['age'], t['gender'], t['phone'], t['active'], *[f"{x['result']} {x['time']}" for x in t['tasks']], t['errors'], t['seqAvg'], t['sus'], t['problem']] for t in T]
foot = [
    ['Success % (alone)', '', '', '', '', *[f"{S['successAlone'][i]}%" for i in IDS], '', '', '', f"Done with or without help: {' · '.join(f'{i} {S['successAny'][i]}%' for i in IDS)}"],
    ['Average', '', '', '', '', *[f"{round(S['avgTime'][i])} s" for i in IDS], S['errors'], S['seqAvg'], S['sus'], ''],
]
TITLE = f'Simulated usability results ({len(T)} bot testers)'
LEAD = 'A bot ran the test-plan tasks on the real prototype as 25 personas from our target group. ✓ done alone, ~ with help, ✗ not done, then seconds.'
BANNER = 'Simulated pre-test, not people: Thai adults aged 60–70, active weekly, daily phone users, modelled by a bot. *SEQ and SUS are modelled, not answered by anyone.'
FOOT = 'Young Steps is a wellness guide, not a medical device.'

top = S['findings'][:7]
FIND_TITLE = 'What the bot tripped on'
FIND_LEAD = 'Wrong taps across all 25 runs, most common first: what the bot tapped instead of the right step. Each is a real click in the prototype.'
CAVEATS = [
    'Bots only test whether a task can be found and done. They cannot tell us if people understand the score or trust the advice.',
    'Wrong taps follow word matches and button prominence; real people also guess from icons, colour and habit.',
    'Times are modelled from reading speed and tap speed per persona, not measured on a stopwatch.',
    'Everything ran in English. Run the Thai version with real testers.',
]

# ---------- HTML ----------
e = html.escape
CSS = f"""@import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap');
*{{box-sizing:border-box;margin:0}} body{{width:1920px;height:1080px;background:#{C['bg']};font-family:'DM Sans',sans-serif;color:#{C['ink']};padding:56px 106px 0;position:relative}}
.eb{{color:#{C['gold']};font-weight:700;font-size:22px;letter-spacing:.12em;display:flex;align-items:center;gap:14px}} .eb i{{width:12px;height:12px;border-radius:50%;background:#{C['green']}}}
h1{{font-size:60px;letter-spacing:-.035em;margin:14px 0 10px}} .lead{{font-size:23px;color:#{C['body']}}}
.banner{{margin:16px 0 14px;background:#{C['warnbg']};border:1.5px solid #{C['gold']};border-radius:14px;padding:12px 18px;font-size:19px;color:#{C['ink']}}} .banner b{{color:#{C['gold']}}}
table{{border-collapse:separate;border-spacing:0;width:1708px;background:#{C['card']};border-radius:14px;overflow:hidden;font-size:14px;table-layout:fixed}}
th{{background:#{C['head']};color:#fff;text-align:left;font-weight:700;padding:6px 10px;line-height:1.15}} td{{padding:1px 10px;border-top:1px solid #{C['line']};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;height:24px}}
tr.sum td{{background:#{C['sum']};font-weight:700}}
.ft{{position:absolute;left:106px;bottom:16px;font-size:16px;color:#{C['muted']}}}
.f{{display:flex;gap:18px;align-items:baseline;background:#{C['card']};border-radius:14px;padding:16px 22px;margin-bottom:12px;font-size:22px}} .f b{{font-size:30px;color:#{C['green']};min-width:70px}}
.cols{{display:grid;grid-template-columns:1080px 1fr;gap:48px;margin-top:28px}} .card{{background:#{C['card']};border-radius:14px;padding:22px 26px;font-size:21px;line-height:1.45}} .card p+p{{margin-top:12px}}
.lbl{{color:#{C['gold']};font-weight:700;font-size:16px;letter-spacing:.1em;margin-bottom:10px}}"""


def page(body):
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>{body}<p class="ft">{FOOT}</p></body></html>'


eyebrow = lambda n: f'<p class="eb"><i></i>YOUNG STEPS · UX/UI &amp; USABILITY PACK · {n} · SIMULATED</p>'
cols = ''.join(f'<col style="width:{w}px">' for w in WIDTHS)
trs = ''.join('<tr>' + ''.join(f'<td>{e(str(v))}</td>' for v in r) + '</tr>' for r in rows)
trs += ''.join(f'<tr class="sum"><td colspan="5">{e(r[0])}</td>' + ''.join(f'<td>{e(str(v))}</td>' for v in r[5:]) + '</tr>' for r in foot)
(OUT / 'slide-results.html').write_text(page(
    f'{eyebrow("06 / 06")}<h1>{e(TITLE)}</h1><p class="lead">{e(LEAD)}</p><p class="banner"><b>Note.</b> {e(BANNER)}</p>'
    f'<table><colgroup>{cols}</colgroup><tr>{"".join(f"<th>{e(h)}</th>" for h in HEAD)}</tr>{trs}</table>'))
finds = ''.join(f'<div class="f"><b>{x["testers"]}/{len(T)}</b><span>{e(x["what"])}</span></div>' for x in top)
(OUT / 'slide-findings.html').write_text(page(
    f'{eyebrow("06b / 06")}<h1>{FIND_TITLE}</h1><p class="lead">{e(FIND_LEAD)}</p>'
    f'<div class="cols"><div>{finds}</div><div class="card"><p class="lbl">WHAT A BOT CANNOT TELL US</p>{"".join(f"<p>{e(c)}</p>" for c in CAVEATS)}</div></div>'))

# ---------- PPTX ----------
PX, FONT = 9525, 'DM Sans'
px = lambda v: Emu(round(v * PX))
rgb = RGBColor.from_string
prs = Presentation()
prs.slide_width, prs.slide_height = px(1920), px(1080)


def text(s, x, y, w, h, t, size, color='ink', bold=False, fill=None):
    tb = s.shapes.add_textbox(px(x), px(y), px(w), px(h)); tf = tb.text_frame
    tf.word_wrap = True; tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    if fill: tb.fill.solid(); tb.fill.fore_color.rgb = rgb(fill); tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = px(12)
    r = tf.paragraphs[0].add_run(); r.text = t
    f = r.font; f.name = FONT; f.size = Pt(size * .75); f.bold = bold; f.color.rgb = rgb(C[color])
    return tb


def frame(s, n, title, lead):
    s.background.fill.solid(); s.background.fill.fore_color.rgb = rgb(C['bg'])
    text(s, 106, 80, 1200, 32, f'YOUNG STEPS · UX/UI & USABILITY PACK · {n} · SIMULATED', 22, 'gold', True)
    text(s, 104, 112, 1700, 80, title, 60, bold=True)
    text(s, 106, 192, 1700, 40, lead, 23, 'body')
    text(s, 106, 1034, 900, 24, FOOT, 16, 'muted')


s = prs.slides.add_slide(prs.slide_layouts[6])
frame(s, '06 / 06', TITLE, LEAD)
text(s, 106, 236, 1708, 40, f'Note. {BANNER}', 18, fill=C['warnbg'])
data = [HEAD] + rows + foot
tbl = s.shapes.add_table(len(data), len(HEAD), px(106), px(300), px(1708), px(26 * len(data))).table
for j, w in enumerate(WIDTHS): tbl.columns[j].width = px(w)
for i, r in enumerate(data):
    tbl.rows[i].height = px(25)
    for j, v in enumerate(r):
        c = tbl.cell(i, j); c.text = str(v)
        c.margin_left = c.margin_right = px(8); c.margin_top = c.margin_bottom = px(2); c.vertical_anchor = MSO_ANCHOR.MIDDLE
        c.fill.solid(); c.fill.fore_color.rgb = rgb(C['head'] if i == 0 else C['sum'] if i > len(rows) else C['card'])
        f = c.text_frame.paragraphs[0].runs[0].font if c.text_frame.paragraphs[0].runs else None
        if f: f.name = FONT; f.size = Pt(9.5); f.bold = i == 0 or i > len(rows); f.color.rgb = rgb('FFFFFF' if i == 0 else C['ink'])

for i in range(len(rows) + 1, len(data)): tbl.cell(i, 0).merge(tbl.cell(i, 4))  # summary label spans the persona columns

s = prs.slides.add_slide(prs.slide_layouts[6])
frame(s, '06b / 06', FIND_TITLE, FIND_LEAD)
for k, x in enumerate(top):
    text(s, 106, 270 + k * 90, 1080, 76, f'{x["testers"]}/{len(T)}   {x["what"]}', 22, fill=C['card'])
text(s, 1234, 270, 580, 40, 'WHAT A BOT CANNOT TELL US', 16, 'gold', True)
for k, c in enumerate(CAVEATS):
    text(s, 1234, 310 + k * 120, 580, 110, c, 21, 'body')

prs.save(OUT / 'young-steps-simulated-usability.pptx')
print('ok')
