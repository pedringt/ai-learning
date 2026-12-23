"""The time window an Ask question names ("in the last 7 days", "since Monday", "in November"), read by software.

D-04 (Dec 21 QA; Paige's decision Dec 23): asked "What changed in the last 7 days?", the model listed August's
changes and never said that nothing changed in the window. Software now works out the window and picks the History
entries inside it (ask_software_answers.changes_window_answer); the model is not asked to do date arithmetic.

This module is the date arithmetic only: no database, no model, no project data. A window it cannot read exactly is
no window (None), and the question goes to the model as before. It never guesses: "the last few days", "over the
weekend", "in the last 24 hours" and "between March and May" are all None.

Readings that had more than one candidate meaning, so they are easy to find and change:

- "last week" / "last month" / "last year" with no "the" and no number is the previous calendar week (Monday to
  Sunday), month or year. "In the last week", "the past week", "past week" and "last 7 days" count back from today.
- "this week" starts on Monday.
- "since Monday" is the most recent Monday before today.
- A date with no year is the most recent such date that is not in the future.

The answer always prints the dates it used, so a reading the asker didn't mean is visible.
"""
from __future__ import annotations

import calendar
import re
from dataclasses import dataclass
from datetime import date, timedelta

_MONTHS = {name.lower(): number for number, name in enumerate(calendar.month_name) if name}
_MONTH_ABBREVIATIONS = {"jan": 1, "feb": 2, "mar": 3, "apr": 4, "jun": 6, "jul": 7, "aug": 8, "sep": 9, "sept": 9,
                        "oct": 10, "nov": 11, "dec": 12}
_ANY_MONTH = {**_MONTHS, **_MONTH_ABBREVIATIONS}
_WEEKDAYS = {name.lower(): number for number, name in enumerate(calendar.day_name)}       # Monday is 0
_COUNTS = {"a": 1, "an": 1, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8,
           "nine": 9, "ten": 10, "couple of": 2, "a couple of": 2}

_MONTH_RE = "|".join(sorted(_ANY_MONTH, key=len, reverse=True))
_FULL_MONTH_RE = "|".join(_MONTHS)
_WEEKDAY_RE = "|".join(_WEEKDAYS)
_COUNT_RE = r"\d{1,3}|a\s+couple\s+of|couple\s+of|" + "|".join(k for k in _COUNTS if " " not in k)
_UNIT_RE = r"(day|week|month|year)s?"
_ORDINAL = r"(?:st|nd|rd|th)?"

MAX_WINDOW_DAYS = 3660      # ten years: anything longer is not a window worth reading


@dataclass(frozen=True)
class Window:
    start: date
    end: date               # inclusive, never after today
    phrase: str             # how the answer names it: "in the last 7 days", "since Monday", "in November"
    span: tuple[int, int]   # where the window sits in the question


def _count(text: str | None) -> int:
    if not text:
        return 1
    text = " ".join(text.split())
    return int(text) if text.isdigit() else _COUNTS[text]


def _months_back(day: date, months: int) -> date:
    index = day.year * 12 + (day.month - 1) - months
    year, month = divmod(index, 12)
    return date(year, month + 1, min(day.day, calendar.monthrange(year, month + 1)[1]))


def _back(today: date, count: int, unit: str) -> date:
    if unit == "day":
        return today - timedelta(days=count)
    if unit == "week":
        return today - timedelta(days=7 * count)
    return _months_back(today, count if unit == "month" else 12 * count)


def _week_start(day: date) -> date:
    return day - timedelta(days=day.weekday())


def _period_start(today: date, unit: str) -> date:
    if unit == "week":
        return _week_start(today)
    if unit == "month":
        return today.replace(day=1)
    if unit == "quarter":
        return date(today.year, 3 * ((today.month - 1) // 3) + 1, 1)
    return date(today.year, 1, 1)


def _previous_period(today: date, unit: str) -> tuple[date, date]:
    """The calendar week (Monday to Sunday), month or year before the one today is in."""
    this_start = _period_start(today, unit)
    end = this_start - timedelta(days=1)
    return _period_start(end, unit), end


def _dated(year: int | None, month: int, day: int, today: date) -> date | None:
    """The date named; with no year, the most recent one that is not in the future. None when there is no such day."""
    try:
        if year is not None:
            return date(year, month, day)
        named = date(today.year, month, day)
        return named if named <= today else date(today.year - 1, month, day)
    except ValueError:
        return None


def _year(text: str | None) -> int | None:
    if not text:
        return None
    return int(text) + (2000 if len(text) == 2 else 0)


def format_day(day: date, today: date) -> str:
    text = f"{day.strftime('%B')} {day.day}"
    return text if day.year == today.year else f"{text}, {day.year}"


def format_range(start: date, end: date, today: date) -> str:
    """ "December 23", "December 16–23", "November 23 – December 23", with years only where they aren't this year."""
    if start == end:
        return format_day(start, today)
    if (start.year, start.month) == (end.year, end.month):
        text = f"{start.strftime('%B')} {start.day}–{end.day}"
        return text if start.year == today.year else f"{text}, {start.year}"
    return f"{format_day(start, today)} – {format_day(end, today)}"


def _rolling(match: re.Match, today: date):
    qualifier, count_text, unit = match.group("qualifier"), match.group("count"), match.group("unit")
    has_the = re.search(r"\bthe\s", match.group(0)) is not None
    if count_text is None and not has_the and qualifier in ("last", "previous") and unit != "day":
        start, end = _previous_period(today, unit)
        return start, end, f"last {unit}"
    count = _count(count_text)
    word = "last" if qualifier == "previous" else qualifier
    phrase = f"in the {word} {unit}" if count == 1 else f"in the {word} {count} {unit}s"
    return _back(today, count, unit), today, phrase


def _this(match: re.Match, today: date):
    unit = match.group("unit")
    return _period_start(today, unit), today, f"this {unit}"


def _today(match: re.Match, today: date):
    return today, today, "today"


def _yesterday(match: re.Match, today: date):
    yesterday = today - timedelta(days=1)
    if match.group("since"):
        return yesterday, today, "since yesterday"
    return yesterday, yesterday, "yesterday"


def _since_weekday(match: re.Match, today: date):
    target = _WEEKDAYS[match.group("weekday")]
    back = (today.weekday() - target) % 7 or 7
    return today - timedelta(days=back), today, f"since {match.group('weekday').capitalize()}"


def _since_period_start(match: re.Match, today: date):
    unit = match.group("unit")
    return _period_start(today, unit), today, f"since the start of the {unit}"


def _since_last_period(match: re.Match, today: date):
    unit = match.group("unit")
    return _previous_period(today, unit)[0], today, f"since last {unit}"


def _since_ago(match: re.Match, today: date):
    start = _back(today, _count(match.group("count")), match.group("unit"))
    return start, today, f"since {format_day(start, today)}"


def _since_date(match: re.Match, today: date):
    groups = match.groupdict()
    if groups.get("iso_year"):
        start = _dated(int(groups["iso_year"]), int(groups["iso_month"]), int(groups["iso_day"]), today)
    elif groups.get("slash_month"):
        start = _dated(_year(groups.get("slash_year")), int(groups["slash_month"]), int(groups["slash_day"]), today)
    else:
        start = _dated(_year(groups.get("year")), _ANY_MONTH[groups["month"]], int(groups.get("day") or 1), today)
    if start is None:
        return None
    return start, today, f"since {format_day(start, today)}"


def _in_month(match: re.Match, today: date):
    month, year = _MONTHS[match.group("month")], _year(match.group("year"))
    if year is None:
        year = today.year if month <= today.month else today.year - 1
    start = date(year, month, 1)
    end = date(year, month, calendar.monthrange(year, month)[1])
    name = start.strftime("%B")
    return start, min(end, today), f"in {name}" if year == today.year else f"in {name} {year}"


_PATTERNS = [
    (re.compile(rf"(?:(?:in|over|during|within|for)\s+)?(?:the\s+)?(?P<qualifier>last|past|previous)\s+"
                rf"(?:(?P<count>{_COUNT_RE})\s+)?(?P<unit>day|week|month|year)s?\b"), _rolling),
    (re.compile(r"(?:so\s+far\s+)?\bthis\s+(?P<unit>week|month|quarter|year)\b(?:\s+so\s+far)?"), _this),
    (re.compile(r"\b(?:so\s+far\s+)?today\b(?:\s+so\s+far)?"), _today),
    (re.compile(r"\b(?P<since>since\s+)?yesterday\b"), _yesterday),
    (re.compile(rf"\bsince\s+(?:last\s+)?(?P<weekday>{_WEEKDAY_RE})\b"), _since_weekday),
    (re.compile(r"\bsince\s+(?:the\s+)?(?:start|beginning)\s+of\s+(?:the|this)\s+(?P<unit>week|month|quarter|year)\b"),
     _since_period_start),
    (re.compile(r"\bsince\s+last\s+(?P<unit>week|month|year)\b"), _since_last_period),
    (re.compile(rf"\bsince\s+(?P<count>{_COUNT_RE})\s+{_UNIT_RE.replace('(', '(?P<unit>', 1)}\s+ago\b"), _since_ago),
    (re.compile(rf"\bsince\s+(?:the\s+)?(?P<month>{_MONTH_RE})\.?\s+(?P<day>\d{{1,2}}){_ORDINAL}(?:,?\s+(?P<year>\d{{4}}))?\b"),
     _since_date),
    (re.compile(rf"\bsince\s+(?:the\s+)?(?P<day>\d{{1,2}}){_ORDINAL}\s+(?:of\s+)?(?P<month>{_MONTH_RE})\b(?:,?\s+(?P<year>\d{{4}})\b)?"),
     _since_date),
    (re.compile(rf"\bsince\s+(?P<month>{_MONTH_RE})\b(?:\s+(?P<year>\d{{4}})\b)?"), _since_date),
    (re.compile(r"\bsince\s+(?P<slash_month>\d{1,2})/(?P<slash_day>\d{1,2})(?:/(?P<slash_year>\d{2}|\d{4}))?(?![\d/])"), _since_date),
    (re.compile(r"\bsince\s+(?P<iso_year>\d{4})-(?P<iso_month>\d{2})-(?P<iso_day>\d{2})(?![\d-])"), _since_date),
    (re.compile(rf"\b(?:in|during)\s+(?P<month>{_FULL_MONTH_RE})\b(?:\s+(?:of\s+)?(?P<year>\d{{4}})\b)?"), _in_month),
]


def parse_window(query: str, today: date) -> Window | None:
    """The one time window the question names, or None: no window, more than one, or one this can't read exactly."""
    text = (query or "").lower().replace("’", "'")
    found: list[tuple[tuple[int, int], object, re.Match]] = []
    for pattern, reader in _PATTERNS:
        for match in pattern.finditer(text):
            found.append((match.span(), reader, match))
    # A reading inside a longer one is part of it: "last week" inside "since last week", "may" inside "since may 3".
    outer = [item for item in found
             if not any(other[0] != item[0] and other[0][0] <= item[0][0] and item[0][1] <= other[0][1] for other in found)]
    spans = {item[0] for item in outer}
    if len(spans) != 1:
        return None
    readings = []
    for span, reader, match in outer:
        result = reader(match, today)
        if result is None:
            return None
        readings.append(result)
    if len({(start, end) for start, end, _ in readings}) != 1:
        return None
    start, end, phrase = readings[0]
    if start > end or end > today or (today - start).days > MAX_WINDOW_DAYS:
        return None
    return Window(start=start, end=end, phrase=phrase, span=next(iter(spans)))
