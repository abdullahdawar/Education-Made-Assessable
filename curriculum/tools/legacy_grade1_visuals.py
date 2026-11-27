"""Original lesson diagrams for existing V2 units without an inline illustration."""
from html import escape

# These are worked examples for teaching, independent of assessments.
ENGLISH = [
    ("m  a  p", "Blend the three sounds", "map"),
    ("sh  i  p", "Two letters can make one sound", "ship"),
    ("one cup", "Add the plural ending", "two cups"),
    ("wet + coat", "Use a describing word", "a wet coat"),
    ("sun", "Listen to the ending", "run"),
    ("N", "Start with a capital", "Noor sings."),
    ("Open the bag", "Then put the book inside", "Close the bag"),
    ("Title", "Draw and label", "Add a caption"),
    ("Wet path", "Use a clue", "It may have rained."),
    ("Read", "Say why you chose it", "Read it again"),
    ("Listen", "Wait your turn", "Respond"),
    ("Face your partner", "Speak clearly", "Pause and listen"),
]

MATHS = {
    "counting": ("Same amount, different arrangement", "په بېلابېل ترتیب کې یو شان شمېر", "● ● ● ●", "●●", "●●"),
    "number-names": ("A number in three forms", "د عدد درې بڼې", "● ● ● ● ● ●", "6", "six / شپږ"),
    "maths-03": ("A ten and ones", "لس او یوګوني", "●●●●● ●●●●●", "● ● ● ● ●", "10 + 5"),
    "maths-04": ("Count on by twos", "دوه دوه مخ ته شمېرل", "3", "5", "7"),
    "maths-05": ("Combine two groups", "د دوو ډلو یوځای کول", "● ● ●", "● ●", "● ● ● ● ●"),
    "maths-06": ("Double a group", "یوه ډله دوه برابره کړئ", "● ● ● ●", "● ● ● ●", "8"),
    "maths-07": ("Two equal halves", "دوه برابرې نیمایي", "■■■", "■■■", "■■■■■■"),
    "maths-08": ("Recognize a value", "ارزښت وپېژنئ", "Rs 2", "Rs 5", "Rs 20"),
    "maths-09": ("Compare outlines", "بڼې پرتله کړئ", "△", "□", "○"),
    "maths-10": ("Follow a route", "لار تعقیب کړئ", "●", "→", "↓"),
    "maths-11": ("Compare from one starting line", "له یوې پیلېدونکې کرښې پرتله وکړئ", "■ ■ ■", "■ ■ ■ ■ ■", "3 < 5"),
}


def legacy_illustration(unit):
    slug = unit["slug"]
    if slug.startswith("english-"):
        first, middle, last = ENGLISH[unit["position"] - 1]
        label = dict(en=f"Reading or language model: {first} → {middle} → {last}",
                     ps=f"د انګلیسي لوست یا ژبې بېلګه: {first} → {middle} → {last}")
    elif slug in MATHS:
        en, ps, first, middle, last = MATHS[slug]
        label = dict(en=en,ps=ps)
    else:
        return None
    cards = []
    # Long labels use a smaller font so they remain inside the diagram.
    for i, value in enumerate((first,middle,last)):
        x = 22 + 237*i
        size = min(35, 340/max(len(value),1))
        cards.append(f'<rect x="{x}" y="30" width="209" height="108" rx="16" fill="{("#e4efdf","#f7edcf","#dcebec")[i]}" stroke="#375c49" stroke-width="2"/>'
                     f'<text x="{x+104.5}" y="90" text-anchor="middle" font-size="{size}">{escape(value)}</text>')
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 168" role="img" '
           'font-family="system-ui, Geeza Pro, sans-serif" fill="#1d3d32">'
           f'<title>{escape(label["en"])}</title>' + "".join(cards) + "</svg>")
    return {"label":label,"svg":svg}
