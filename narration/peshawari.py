"""Conservative, speech-only frontend for short Peshawari diagnostic prompts."""
import re
import unicodedata

NUMBERS = (
    "صفر", "یو", "دوه", "درې", "څلور", "پنځه", "شپږ", "اووه", "اته", "نهه",
    "لس", "یوولس", "دولس", "دیارلس", "څوارلس", "پنځلس", "شپاړس", "اوولس", "اتلس", "نولس", "شل",
)
DIGITS = "0-9۰-۹٠-٩"
EQUATION = re.compile(rf"(?<![\w.])([{DIGITS}]+)\s*([+−-])\s*([{DIGITS}]+)\s*=\s*([{DIGITS}]+)(?!\w|[.٫٬][{DIGITS}])")
SCRIPT = re.compile(r"[\u0600-\u06ff]")


def number(raw):
    value = int("".join(str(unicodedata.decimal(c)) for c in raw))
    if value >= len(NUMBERS):
        raise ValueError(f"Number outside reviewed 0–20 vocabulary: {raw}")
    return NUMBERS[value]


def equation(match):
    lhs, operation, rhs, result = match.groups()
    a, b, c = map(number, (lhs, rhs, result))
    if int(lhs) + (int(rhs) if operation == "+" else -int(rhs)) != int(result):
        raise ValueError("Incorrect equation requires editorial review")
    if operation == "+":
        return f"{a} جمع {b} مساوي دي له {c} سره"
    return f"{a} منفي {b} مساوي دي له {c} سره"


def prepare(text):
    """Preserve source letters and whitespace structure. Reject ambiguous speech inputs."""
    normalized = unicodedata.normalize("NFC", text)
    if any(unicodedata.category(c) in {"Cf", "Co", "Cs"} or
           (unicodedata.category(c).startswith("C") and c not in "\n\r\t")
           or "\ufb50" <= c <= "\ufdff" or "\ufe70" <= c <= "\ufeff"
           for c in normalized):
        raise ValueError("Invisible control or presentation form requires review")
    if any(c.isalpha() and not SCRIPT.fullmatch(c) for c in normalized):
        raise ValueError("Mixed-script text requires explicit language spans")
    normalized = EQUATION.sub(equation, normalized)
    if re.search(rf"[{DIGITS}]+[.٫٬][{DIGITS}]+", normalized):
        raise ValueError("Decimal or grouped number requires editorial review")
    normalized = re.sub(rf"[{DIGITS}]+", lambda m: number(m.group()), normalized)
    if re.search(r"[+−=×÷*/-]", normalized):
        raise ValueError("Unresolved symbol requires editorial review")
    return normalized
