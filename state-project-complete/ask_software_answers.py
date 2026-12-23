"""Ask answers that software writes from the record, with no model call (Paige's directions, Nov 16).

Each one replaces a model answer for a kind of question the model answered badly in the Nov 16 production QA:

- #692 re-checks and confirmation dates: the model never sees `last_confirmed_at` or `needs_recheck` (DEC-026 kept them
  out of its context), so it said nothing was flagged beside a "needs re-check" chip. Software answers these from the
  same fields Current State shows.
- #693 another project by name: asked from Juniper about Northstar, the model presented Juniper's records as
  Northstar's. Software says which project Ask is answering from and declines.
- #687 follow-ups without the earlier answer: "What source supports that?" was answered about unrelated records.
  Software asks for the whole question; earlier answers are still not passed through (a separate product change).
- D-04 (Dec 21 QA; Paige, Dec 23) what changed in a time window: asked "What changed in the last 7 days?", the model
  listed August's changes and never said nothing changed in the window. Software reads the window, lists the History
  entries inside it, or says there are none and when the last accepted change was.

Every answer here is an ordinary Ask envelope (claims and sections citing real records of the active project), so the
drawer, Copy and the eval scorers read it like any other answer. `timing.pipeline` says which software answer it was.
"""
from __future__ import annotations

import re
import time
from datetime import date, datetime, timedelta, timezone, tzinfo
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from typing import Any, Mapping

from ask_contract import AskAnswerItem, AskAnswerSection, AskClaim, AskSelection, AskSynthesis
from ask_claims import fixed_headline
from ask_display import claim_lines
from ask_time_window import Window, format_range, parse_window
from db import project_id_of
from review_service import list_history, list_presented_reviews, list_questions, list_state

STATE_LABEL = "Current State"
MAX_LISTED = 8          # AskAnswerSection.items limit

# --------------------------------------------------------------------------------------------------------------------
# Shared helpers


def _words(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", (text or "").lower())


def _stem(word: str) -> str:
    return word[:-1] if len(word) > 3 and word.endswith("s") and not word.endswith("ss") else word


def zone_for_asker(name: str | None, offset: int | None) -> tzinfo | None:
    """The asker's time zone: the browser's IANA name when the server knows it (daylight saving included, as the
    browser applies it), else its current offset (Date.getTimezoneOffset(), minutes behind UTC), else None (UTC)."""
    if name:
        try:
            return ZoneInfo(name)
        except (ZoneInfoNotFoundError, ValueError):
            pass
    if offset is not None:
        return timezone(-timedelta(minutes=offset))
    return None


def _local_datetime(value: str | None, asker_zone: tzinfo | None) -> datetime | None:
    """A stored timestamp in the asker's time zone. The database stores UTC without a zone, and Current State reads it
    the same way (context-backend-sync.js parseServerTime) and shows it in the browser's zone, so both show the same
    day: k-escalation's "2026-08-04 06:31:47" is August 3 in Seattle and August 4 in London."""
    if not value:
        return None
    try:
        moment = datetime.strptime(str(value)[:19], "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc)
    except ValueError:
        return None
    return moment.astimezone(asker_zone or timezone.utc)


def format_confirmed(value: str | None, asker_zone: tzinfo | None, today: date | None = None) -> str:
    """"August 4" (Paige, Nov 16); the year is added only when it isn't this year."""
    moment = _local_datetime(value, asker_zone)
    if moment is None:
        return "on an unknown date"
    text = f"{moment.strftime('%B')} {moment.day}"
    if moment.year != (today or date.today()).year:
        text += f", {moment.year}"
    return text


def _envelope(connection: Any, answer: AskSynthesis, *, pipeline: str, started: float, state_ids: list[str] | None = None,
              history_ids: list[str] | None = None) -> dict[str, Any]:
    answer.summary = "\n".join(claim_lines(answer.model_dump()))
    selection = AskSelection(job=answer.job, state_ids=list(dict.fromkeys(state_ids or []))[:12],
                             history_ids=list(dict.fromkeys(history_ids or []))[:12])
    reviews = list_presented_reviews(connection, "open")
    questions = list_questions(connection, "open")
    total_ms = round((time.perf_counter() - started) * 1000)
    return {
        "answer": answer.model_dump(),
        "selection": selection.model_dump(),
        "open_items_remaining": {"count": len(reviews) + len(questions), "reviews": len(reviews)},
        "followup_mode": "new",
        "timing": {"pipeline": pipeline, "context_ms": total_ms, "provider_ms": 0, "validation_ms": 0, "total_ms": total_ms},
    }


# --------------------------------------------------------------------------------------------------------------------
# #692: re-checks and confirmation dates

_RECHECK_QUESTION = re.compile(
    r"\bre[\s-]?check|\blast\s+(?:re-?)?confirm(?:ed|ation)\b|\bconfirmation\s+dates?\b|\bwhen\s+(?:was|were)\b.*\blast\b.*\bconfirmed\b",
    re.IGNORECASE,
)
# Words that say what kind of question it is, not which item it is about.
_RECHECK_FILLER = {
    "a", "an", "the", "and", "or", "of", "for", "in", "on", "to", "by", "at", "is", "are", "was", "were", "be", "been",
    "has", "have", "had", "do", "does", "did", "it", "its", "this", "that", "these", "those", "our", "we", "us", "me",
    "my", "you", "your", "i", "there", "any", "anything", "all", "every", "which", "what", "when", "who", "whom",
    "how", "long", "ago", "list", "show", "tell", "give", "please", "can", "could", "would", "should", "need", "needs",
    "needed", "needing", "require", "requires", "due", "overdue", "flag", "flagged", "item", "items", "fact", "facts",
    "current", "state", "record", "records", "last", "lastly", "confirm", "confirmed", "confirmation", "confirmations",
    "reconfirm", "reconfirmed", "reconfirming", "confirming", "date", "dates", "dated", "re", "check", "recheck", "rechecks", "rechecked",
    "checked", "checking", "still", "true", "past", "interval", "intervals", "reminder", "reminders", "formally",
    "time", "project", "so", "far", "yet", "now", "right", "currently", "explicitly", "marked", "as", "being",
    "most", "recent", "recently", "ever", "one", "ones", "some", "where", "from", "with", "about", "s",
    # #703: freshness wording
    "stale", "outdated", "out", "up", "getting", "gone", "become", "becoming", "look", "looks", "seem", "seems",
    "considered", "anymore", "already",
}
_WHO = re.compile(r"\b(who|whom|by whom)\b", re.IGNORECASE)


# #703 (Nov 16): freshness wording asks the same thing. "Is the VIP exception stale?", "Is anything in Current State
# outdated?", "Which items are out of date?", "Is the escalation path up to date?" went to the model, which has no
# confirmation data (DEC-026) and answered "not stale" under a "needs re-check" chip. The word must be the predicate
# (after "is/are/any/which...", and ending the clause), so "How do we handle stale tickets?" or "Is the stale-ticket
# policy approved?" are still ordinary questions.
_FRESH = r"(?:stale|outdated|out[\s-]+of[\s-]+date|up[\s-]+to[\s-]+date)"
_FRESHNESS_QUESTION = re.compile(
    r"\b(?:is|are|was|were|be|been|being|getting|gone|become|becoming|look|looks|seem|seems|considered|anything|"
    r"any|which|what['’]?s)\b[^.?!;]{0,80}?\b" + _FRESH +
    r"(?=\s*(?:[?.!,;:)]|$|\b(?:or|and|in|now|yet|anymore|any\s+more|at\s+this\s+point|by\s+now|already)\b))",
    re.IGNORECASE,
)


def is_recheck_question(query: str) -> bool:
    return bool(_RECHECK_QUESTION.search(query or "") or _FRESHNESS_QUESTION.search(query or ""))


# --------------------------------------------------------------------------------------------------------------------
# #710 (Paige, Nov 17): how much unresolved work the project has
#
# For a broad request about unresolved work ("What's still open?", "What's unresolved?", "What's pending?", "What's
# outstanding?", "What's left to decide?"), Ask shows one software line under its headline with both totals: every open
# Question and every pending Review in the active project, never only the records the answer used. Questions and Reviews
# stay distinct: a pending Review that proposes a Question counts as a Review. The request must be about the project as
# a whole, so a question with its own subject ("Is the vendor question still open?", "What's pending on the VIP
# carve-out?") does not trigger it: every word has to be one of the words below.

_OPEN_WORK_SIGNALS = {"open", "unresolved", "pending", "outstanding", "undecided"}
_OPEN_WORK_DECIDE = re.compile(r"\b(?:left|still|yet|remain(?:s|ing)?)\s+(?:for\s+us\s+)?to\s+(?:be\s+)?decide(?:d)?\b")
_OPEN_WORK_WORDS = _OPEN_WORK_SIGNALS | {
    "what", "whats", "s", "is", "are", "was", "be", "there", "still", "currently", "right", "now", "at", "the",
    "moment", "in", "on", "for", "this", "our", "project", "here", "overall", "anything", "any", "everything", "else",
    "all", "list", "show", "me", "us", "we", "tell", "give", "please", "can", "you", "item", "items", "work", "things",
    "stuff", "left", "to", "decide", "decided", "remain", "remains", "remaining", "yet", "a", "of", "and", "or",
    "questions", "question", "reviews", "review", "decisions", "decision", "how", "many", "much", "which", "do", "have",
    "has", "need", "needs", "unresolved", "awaiting", "waiting", "so", "far", "today",
}


def is_open_work_question(query: str) -> bool:
    """True when the whole request asks what is unresolved in the project, not about one subject."""
    text = (query or "").lower().replace("\u2019", "'")
    words = re.findall(r"[a-z]+", text)
    if not words or len(words) > 14:
        return False
    if not (_OPEN_WORK_SIGNALS & set(words) or _OPEN_WORK_DECIDE.search(text)):
        return False
    return all(word in _OPEN_WORK_WORDS for word in words)


def open_work_totals(connection: Any) -> dict[str, int]:
    """Open Questions and pending Reviews in the connection's project (the project the request named, #709)."""
    return {
        "questions": len(list_questions(connection, "open")),
        "reviews": len(list_presented_reviews(connection, "open")),
    }


# #717 (Paige, Nov 30): a short, hand-kept list of words people use for an item's topic word. "Is the VIP carve-out
# stale?" names k-vip ("VIP exception") but shares only "vip" with it. Keys are stemmed subject words. It knows only the
# words listed here; add to it when QA finds another.
_SUBJECT_SYNONYMS = {
    "carve": "exception",       # "carve-out" ("out" is a filler word)
    "carveout": "exception",
    "exemption": "exception",
    "waiver": "exception",
}


def _subject_words(query: str) -> set[str]:
    stems = {_stem(w) for w in _words(query) if w not in _RECHECK_FILLER and len(w) > 1}
    return {_SUBJECT_SYNONYMS.get(w, w) for w in stems}


def _matching_items(query: str, items: list[Mapping[str, Any]]) -> tuple[list[Mapping[str, Any]], bool]:
    """The Current State items the question is about, and whether it names a subject at all.

    An item matches when its topic and statement hold every subject word of the question (or at least two of them);
    the best matches win, topic words breaking ties ("escalation path" is k-escalation, not every statement that
    mentions escalation). More than three equally good matches is no match: software can't tell which one is meant."""
    subject = _subject_words(query)
    if not subject:
        return [], False
    scored = []
    for item in items:
        topic = {_stem(w) for w in _words(str(item.get("topic") or ""))}
        words = topic | {_stem(w) for w in _words(str(item.get("statement") or ""))}
        coverage = len(subject & words)
        if coverage == len(subject) or coverage >= 2:
            scored.append(((coverage, len(subject & topic)), item))
    if not scored:
        return [], True
    best = max(key for key, _ in scored)
    top = [item for key, item in scored if key == best]
    return (top if len(top) <= 3 else []), True


def _days_phrase(days: int | None) -> str:
    return f"{days}-day" if days else ""


def _item_claim(item: Mapping[str, Any], reminders_on: bool, asker_zone: tzinfo | None, today: date | None) -> AskClaim:
    topic = str(item.get("topic") or "This item").strip()
    when = format_confirmed(item.get("last_confirmed_at"), asker_zone, today)
    days = item.get("effective_recheck_days")
    if item.get("needs_recheck"):
        text = f"{topic} was last confirmed {when}. Its {_days_phrase(days)} re-check interval has passed, so it needs a re-check."
    elif reminders_on and days:
        text = f"{topic} was last confirmed {when}, within its {_days_phrase(days)} re-check interval."
    else:
        text = f"{topic} was last confirmed {when}."
    return AskClaim(text=text[:300], basis="current_state", primary_record_id=str(item["id"]), label=STATE_LABEL)


def _flagged_card(item: Mapping[str, Any], asker_zone: tzinfo | None, today: date | None) -> AskAnswerItem:
    days = item.get("effective_recheck_days")
    detail = f"{item.get('topic')} · last confirmed {format_confirmed(item.get('last_confirmed_at'), asker_zone, today)}"
    if days:
        detail += f" · re-check every {days} days"
    return AskAnswerItem(text=str(item.get("statement") or item.get("topic") or "Current State item")[:700],
                         record_type="state", record_id=str(item["id"]), detail=detail[:1000], wording="record")


def recheck_answer(connection: Any, query: str, *, asker_zone: tzinfo | None = None, today: date | None = None,
                   started: float | None = None) -> dict[str, Any] | None:
    """#692 (Paige, Nov 16): answer re-check and confirmation-date questions from `last_confirmed_at` and
    `needs_recheck` (DEC-026), never from the model. None when the question isn't one."""
    if not is_recheck_question(query):
        return None
    started = time.perf_counter() if started is None else started
    items = [x for x in list_state(connection) if "needs_recheck" in x]
    if not items:
        return None     # a database before migration 026 has no confirmation dates; the model answers as before
    reminders_on = any(x.get("effective_recheck_days") for x in items)
    flagged = [x for x in items if x.get("needs_recheck")]
    claims: list[AskClaim] = []
    sections: list[AskAnswerSection] = []
    shown_ids: list[str] = []
    named, has_subject = _matching_items(query, items)
    if named:
        for item in named:
            claims.append(_item_claim(item, reminders_on, asker_zone, today))
            shown_ids.append(str(item["id"]))
        if not reminders_on:
            claims.append(AskClaim(text="Re-check reminders are off for this project, so no item is flagged for a re-check."))
        job = "current_fact"
    else:
        job = "attention_check"
        if has_subject:
            claims.append(AskClaim(text="State couldn't tell which Current State item this is about, so here is every "
                                        "item that needs a re-check."))
        if not reminders_on:
            claims.append(AskClaim(text="Re-check reminders are off for this project, so no Current State item is flagged "
                                        "for a re-check. They can be turned on in Settings."))
        elif not flagged:
            claims.append(AskClaim(text="No Current State item needs a re-check: each was last confirmed within its "
                                        "re-check interval."))
        else:
            count = len(flagged)
            noun = "item needs" if count == 1 else "items need"
            claims.append(AskClaim(text=f"{count} Current State {noun} a re-check: last confirmed longer ago than "
                                        f"{'its' if count == 1 else 'their'} re-check interval."))
            listed = sorted(flagged, key=lambda x: str(x.get("last_confirmed_at") or ""))[:MAX_LISTED]
            sections.append(AskAnswerSection(kind="open_attention", title="Needs a re-check",
                                             items=[_flagged_card(x, asker_zone, today) for x in listed]))
            shown_ids.extend(str(x["id"]) for x in listed)
            if count > MAX_LISTED:
                claims.append(AskClaim(text=f"The {MAX_LISTED} confirmed longest ago are listed here; Current State "
                                            "lists all of them."))
    if _WHO.search(query):
        claims.append(AskClaim(text="State records when this was confirmed, but not who confirmed it."))
    answer = AskSynthesis(job=job, headline="Re-check dates", claims=claims[:4], sections=sections)
    return _envelope(connection, answer, pipeline="software_recheck", started=started, state_ids=shown_ids)


def confirmation_fingerprint(connection: Any) -> list[list[Any]]:
    """What a re-check answer depends on beyond the Ask candidates, for the Ask cache key: a "Still true" moves an
    item's date without changing any record the model sees."""
    return [[x.get("id"), x.get("last_confirmed_at"), x.get("effective_recheck_days"), bool(x.get("needs_recheck"))]
            for x in list_state(connection) if "needs_recheck" in x]


# --------------------------------------------------------------------------------------------------------------------
# #693: questions about another project


def _phrase_in(phrase: str, text: str) -> bool:
    return bool(phrase) and re.search(rf"(?<![a-z0-9]){re.escape(phrase.lower())}(?![a-z0-9])", text) is not None


def _active_project_text(connection: Any) -> str:
    """Everything the active project's own records say, to tell another project's name from an ordinary word."""
    parts: list[str] = []
    for item in list_state(connection):
        parts += [str(item.get("topic") or ""), str(item.get("statement") or "")]
    for review in list_presented_reviews(connection, "open"):
        parts += [str(review.get("decision_question") or ""), str(review.get("why_consequential") or "")]
    for question in list_questions(connection, "open"):
        parts.append(str(question.get("text") or ""))
    return " ".join(parts).lower()


# #705 (Paige, Nov 18): a one-word project name ("Northstar", "juniper") is also an ordinary word ("Juniper routers",
# "the Northstar Cafe"), so it names the other project only with a cue. Multi-word names ("Juniper Office Move",
# "Harbor Lights") always count, as before (#693). Cue 3 reads that project's own records, so it depends on data:
# if Juniper's records start mentioning routers, "Juniper routers" is declined again. That errs toward declining.
_NAME_STOPWORDS = {
    "a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "with", "is", "are", "was", "be", "by", "at", "as", "it",
    "its", "this", "that", "what", "which", "who", "how", "do", "does", "did", "our", "we", "us", "you", "your", "from",
    "about", "vs", "versus", "than",
}
_NAME_SUBJECT_VERBS = {
    "is", "are", "was", "were", "has", "have", "had", "does", "do", "did", "will", "would", "can", "could", "should",
    "compare", "compares", "decide", "decided", "plan", "plans", "planned", "approve", "approved", "stand", "stands",
}
_NAME_STANDS_ALONE = re.compile(r"\s*(?:[?.!,;:)]|$|\b(?:and|or|with|vs|versus|than)\b)")
_NAME_OWNED = re.compile(r"\b(?:our|your|their|my)\s+$")
# #716 (Paige, Nov 30): "the Northstar folks/team/..." names the project's people. "the" is required, so "Northstar Cafe
# staff" or "Juniper group policy" stay ordinary words, and "team" no longer depends on the project's records (cue 3).
_NAME_GROUP_NOUNS = {"folks", "people", "crew", "guys", "team", "teams", "group", "staff", "side", "leads"}
_NAME_AFTER_THE = re.compile(r"\bthe\s+$")


def _project_record_words(connection: Any, project_id: str) -> set[str]:
    """The words another project's own records use (Current State, open Reviews, open Questions)."""
    active = connection.project_id
    connection.project_id = project_id
    try:
        return set(_words(_active_project_text(connection))) - _NAME_STOPWORDS
    finally:
        connection.project_id = active


def _one_word_name_is_a_reference(text: str, word: str, full_name: str, record_words: set[str]) -> bool:
    """#705, #716: the cues that make a one-word project name a reference to that project, not an ordinary word."""
    for match in re.finditer(rf"(?<![a-z0-9]){re.escape(word)}(?![a-z0-9])", text):
        after = text[match.end():]
        following = re.match(r"\s*([a-z0-9]+)", after)
        next_word = following.group(1) if following else None
        if (after.startswith(("'s", "\u2019s"))                                        # 1 possessive: "Northstar's"
                or next_word == "project" or next_word in set(_words(full_name)) - {word}  # 2 "the juniper project / office move"
                or (next_word is not None and next_word in record_words)                  # 3 a word from its records: "Northstar pilot"
                or _NAME_STANDS_ALONE.match(after)                                       # 4 alone: "Compare Juniper with Northstar"
                or next_word in _NAME_SUBJECT_VERBS                                      # 5 a subject: "How does Juniper compare"
                or _NAME_OWNED.search(text[:match.start()])                              # 6 owned: "our Northstar badge readers"
                or (next_word in _NAME_GROUP_NOUNS                                        # 7 its people: "the Northstar folks"
                    and _NAME_AFTER_THE.search(text[:match.start()]))):
            return True
    return False


def other_projects_named(connection: Any, query: str) -> tuple[str, list[str]]:
    """The active project's name, and the names of other projects the question names.

    A multi-word project name counts wherever it appears. A one-word name, or a plain-word id (the demo projects'
    "northstar" and "juniper"), counts only with a cue (#705, `_one_word_name_is_a_reference`). A name that also appears
    in the active project's own records ("Budget", say) is an ordinary word there, not a reference to the other project."""
    active_id = project_id_of(connection)
    rows = [dict(row) for row in connection.execute("SELECT id, name FROM projects").fetchall()]
    active_name = next((str(r["name"]) for r in rows if r["id"] == active_id), active_id)
    text = (query or "").lower()
    own = None
    named = []
    for row in rows:
        if row["id"] == active_id:
            continue
        full_name = str(row["name"] or "").strip()
        one_word = [w for w in {full_name.lower(), str(row["id"])} if re.fullmatch(r"[a-z]{4,}", w)]
        multi_word = len(_words(full_name)) > 1
        if not (multi_word and _phrase_in(full_name, text)) and not any(_phrase_in(w, text) for w in one_word):
            continue
        if own is None:
            own = _active_project_text(connection) + " " + active_name.lower()
        if multi_word and _phrase_in(full_name, text) and not _phrase_in(full_name, own):
            named.append(full_name or str(row["id"]))
            continue
        candidates = [w for w in one_word if _phrase_in(w, text) and not _phrase_in(w, own)]
        if candidates:
            record_words = _project_record_words(connection, str(row["id"])) | set(_words(full_name))
            if any(_one_word_name_is_a_reference(text, w, full_name, record_words) for w in candidates):
                named.append(full_name or str(row["id"]))
    return active_name, named


def _join(names: list[str]) -> str:
    return names[0] if len(names) == 1 else ", ".join(names[:-1]) + " and " + names[-1]


def other_project_answer(connection: Any, query: str, *, started: float | None = None) -> dict[str, Any] | None:
    """#693 (Paige, Nov 16): asked about another project by name, Ask says which project it is answering from and
    declines; it never answers from the active project's records, and never offers to track the other project's
    Question here. None when the question names no other project."""
    active, others = other_projects_named(connection, query)
    if not others:
        return None
    started = time.perf_counter() if started is None else started
    # Paige's wording (Nov 16).
    claims = [AskClaim(text=f"You have {active} open. To ask about {_join(others)}, switch to that project and ask again."[:300])]
    answer = AskSynthesis(job="general_project_synthesis", headline="Another project", claims=claims)
    return _envelope(connection, answer, pipeline="software_other_project", started=started)


# --------------------------------------------------------------------------------------------------------------------
# #687: follow-ups that depend on an earlier answer Ask doesn't have

# Whole questions that only make sense after an earlier answer.
_FOLLOWUP_EXACT = {
    "why", "why not", "how", "how so", "how come", "really", "are you sure", "is that right", "is that true",
    "is that correct", "says who", "who says", "tell me more", "more", "more detail", "more details", "go on",
    "continue", "elaborate", "explain", "explain more", "expand", "and", "so", "what else", "who else", "anything else",
    "such as", "for example", "like what", "source", "sources", "proof", "shorter", "longer", "simpler",
}
# Words that point back at an earlier answer.
_DEICTIC = re.compile(r"\b(that|this|it|those|these|them|they|above|previous|earlier|you said|your answer)\b", re.IGNORECASE)
_NOT_POINTING = re.compile(r"\b(?:this|that|the)\s+(?:project|week|month|quarter|year|morning|afternoon|time)\b")
# Words that carry no subject of their own: function words, and what a follow-up asks to do with an earlier answer.
_FOLLOWUP_FILLER = {
    "a", "an", "the", "and", "or", "but", "of", "for", "in", "on", "to", "by", "at", "with", "from", "about", "as",
    "is", "are", "was", "were", "be", "been", "being", "do", "does", "did", "has", "have", "had", "can", "could",
    "would", "should", "will", "may", "might", "must", "it", "its", "this", "that", "these", "those", "them", "they",
    "their", "above", "previous", "earlier", "you", "your", "said", "say", "says", "me", "my", "i", "we", "us", "our",
    "what", "which", "who", "whom", "whose", "why", "how", "when", "where", "there", "here", "so", "then", "just",
    "please", "make", "give", "tell", "show", "put", "turn", "into", "more", "less", "again", "also", "really", "sure",
    "right", "true", "correct", "mean", "means", "meant", "source", "sources", "support", "supports", "supported",
    "supporting", "backs", "back", "evidence", "proof", "come", "came", "from", "know", "shorter", "longer",
    "simpler", "shorten", "simplify", "summarize", "summarise", "rephrase", "reword", "rewrite", "explain",
    "expand", "elaborate", "detail", "details", "version", "bullet", "bullets", "points", "one", "s", "t", "not",
    "no", "yes", "ok", "okay", "thanks", "thank", "all", "any", "some", "else", "other", "only", "first", "part",
}


def is_dependent_followup(query: str) -> bool:
    """A question that needs an earlier answer to mean anything: "Why?", "What source supports that?", "Make this
    shorter". It points back ("that", "this", "it") and names at most one subject word of its own, or it is one of
    the bare follow-ups above. A question that names its subject ("What does that mean for the pilot budget?" names
    two) is answered as asked."""
    words = _words(query)
    if not words:
        return False
    if " ".join(words) in _FOLLOWUP_EXACT:
        return True
    # "this project", "this week": a subject, not a pointer back at an earlier answer.
    pointing = _NOT_POINTING.sub(" ", (query or "").lower())
    if not _DEICTIC.search(pointing):
        return False
    subject = [w for w in words if w not in _FOLLOWUP_FILLER]
    return len(subject) <= 1


def followup_answer(connection: Any, query: str, previous_answer: Mapping[str, Any] | None, *,
                    started: float | None = None) -> dict[str, Any] | None:
    """#687 (Paige, Nov 16): a follow-up asked without the earlier answer gets a request for the complete question,
    never an answer about unrelated records. Ask does not carry earlier answers forward (the drawer sends each
    question alone); when a caller does send the previous answer, the existing follow-up handling applies."""
    if previous_answer or not is_dependent_followup(query):
        return None
    started = time.perf_counter() if started is None else started
    # Paige's wording (Nov 16).
    claims = [AskClaim(text="Ask answers each question separately. Please ask the full question, including what you're "
                            "referring to.")]
    answer = AskSynthesis(job="general_project_synthesis", headline="Full question needed", claims=claims)
    return _envelope(connection, answer, pipeline="software_followup", started=started)


# --------------------------------------------------------------------------------------------------------------------
# D-04: what changed in a time window

HISTORY_LABEL = "History"
_CHANGE_WORDS = {"changed", "changes", "updated", "updates"}
# "change" and "new" count only in these shapes: "did anything change", "any change", "what's new", "anything new".
_CHANGE_PHRASES = re.compile(
    r"\b(?:did|does|has|have|had)\b[^?.!]*\bchange\b|\bany\s+change\b"
    r"|\b(?:what(?:'s|\s+is|s)?|anything|something|nothing)\s+new\b"
)
# Every other word of the question must be one of these. A word that isn't (a subject: "budget", "Dana"; a different
# question: "why", "who", "should", "pending", "next") sends the question to the model as before. Software answers only
# the plain question, where "the History entries in the window" is the whole answer.
_CHANGE_FILLER = _CHANGE_WORDS | {
    "change", "new",
    "what", "whats", "s", "is", "are", "was", "were", "has", "have", "had", "did", "do", "does", "been", "be", "there",
    "the", "a", "an", "any", "anything", "something", "nothing", "everything", "all", "in", "on", "at", "of", "to",
    "for", "from", "over", "during", "within", "so", "far", "and", "me", "us", "we", "our", "i", "you", "it", "that",
    "this", "please", "tell", "show", "list", "give", "summarize", "summarise", "summary", "recap", "quick", "brief",
    "briefly", "project", "record", "records", "state", "current", "history", "here", "just", "only", "exactly",
    "else", "how", "many", "much", "number", "count", "got", "get", "made", "make", "accepted", "approved", "things",
    "stuff", "items", "item", "facts", "fact", "up", "with", "about", "by", "hi", "hey", "ok", "okay", "thanks",
}


def changes_window(query: str, today: date) -> Window | None:
    """The window of a plain "what changed in <window>" question, or None when the model should answer it."""
    text = (query or "").lower().replace("’", "'")
    window = parse_window(text, today)
    if window is None:
        return None
    rest = text[:window.span[0]] + " " + text[window.span[1]:]
    words = _words(rest)
    if not (_CHANGE_WORDS & set(words) or _CHANGE_PHRASES.search(rest)):
        return None
    if any(word not in _CHANGE_FILLER for word in words):
        return None
    return window


def _timestamp_text(value: Any) -> str:
    return str(value or "").replace("T", " ")


def _history_card(entry: Mapping[str, Any], asker_zone: tzinfo | None, today: date) -> AskAnswerItem:
    """One History entry in the record's own words (the same shapes ask_claims.canonical_card writes), dated in the
    asker's time zone like the History view."""
    quoted = lambda value: f"“{' '.join(str(value or '').split())[:300]}”"    # noqa: E731
    old, new = entry.get("old_statement"), entry.get("new_statement")
    kind = str(entry.get("transition_type") or "")
    if kind == "retired":
        text = f"Removed: {quoted(old or new)}"
    elif old:
        text = f"Changed from {quoted(old)} to {quoted(new)}"
    else:
        text = f"Added: {quoted(new)}"
    detail = f"Accepted {format_confirmed(_timestamp_text(entry.get('changed_at')), asker_zone, today)}"
    return AskAnswerItem(text=text[:700], record_type="history", record_id=str(entry["id"]), detail=detail, wording="record")


def changes_window_answer(connection: Any, query: str, *, asker_zone: tzinfo | None = None, today: date | None = None,
                          started: float | None = None) -> dict[str, Any] | None:
    """D-04 (Paige, Dec 23): "What changed in the last 7 days?" is answered from History by date, never by the model.

    It lists the accepted changes to Current State (History entries) whose date falls in the window, in the asker's
    time zone, or says there are none and when the last accepted change was. Pending Reviews and notes added in the
    window are not changes and are not listed; when Reviews are waiting, one closing line gives their count and says
    they have not changed Current State. None when the question isn't a plain one about a window this can read."""
    today = today or date.today()
    window = changes_window(query, today)
    if window is None:
        return None
    started = time.perf_counter() if started is None else started
    history = list_history(connection)      # newest first
    inside = []
    for entry in history:
        moment = _local_datetime(_timestamp_text(entry.get("changed_at")), asker_zone)
        if moment is not None and window.start <= moment.date() <= window.end:
            inside.append(entry)
    when = f"{window.phrase} ({format_range(window.start, window.end, today)})"
    claims: list[AskClaim] = []
    sections: list[AskAnswerSection] = []
    shown: list[Mapping[str, Any]] = []
    if inside:
        count = len(inside)
        claims.append(AskClaim(text=f"{count} accepted {'change' if count == 1 else 'changes'} to Current State {when}."))
        shown = inside[:MAX_LISTED]
        sections.append(AskAnswerSection(kind="changes", title=f"Changed {window.phrase}",
                                         items=[_history_card(x, asker_zone, today) for x in shown]))
        if count > MAX_LISTED:
            claims.append(AskClaim(text=f"The {MAX_LISTED} most recent are listed here; History lists all of them."))
    else:
        claims.append(AskClaim(text=f"No accepted change to Current State {when}."))
        if history:
            last = history[0]
            last_when = format_confirmed(_timestamp_text(last.get("changed_at")), asker_zone, today)
            last_when = last_when if last_when.startswith("on ") else f"on {last_when}"
            claims.append(AskClaim(text=f"The last accepted change was {last_when}."[:300], basis="history",
                                   primary_record_id=str(last["id"]), label=HISTORY_LABEL))
            shown = [last]
            sections.append(AskAnswerSection(kind="changes", title="Last accepted change",
                                             items=[_history_card(last, asker_zone, today)]))
        else:
            claims.append(AskClaim(text="This project's History has no accepted changes yet."))
    # Paige, Dec 23: a Review that is waiting has changed nothing, and the answer says so in one line instead of
    # leaving it out. It counts the Reviews waiting now (whenever they were proposed) and never lists them as changes.
    waiting = len(list_presented_reviews(connection, "open"))
    if waiting:
        claims.append(AskClaim(text=(
            "1 Review is waiting and has not changed Current State." if waiting == 1
            else f"{waiting} Reviews are waiting and have not changed Current State.")))
    answer = AskSynthesis(job="historical", headline=fixed_headline("historical"), claims=claims, sections=sections)
    return _envelope(connection, answer, pipeline="software_changes_window", started=started,
                     history_ids=[str(x["id"]) for x in shown])


# --------------------------------------------------------------------------------------------------------------------


def software_answer(connection: Any, query: str, previous_answer: Mapping[str, Any] | None = None, *,
                    today: date | None = None, asker_zone: tzinfo | None = None) -> dict[str, Any] | None:
    """The software-written answer for this question, or None when the model should answer it."""
    started = time.perf_counter()
    return (other_project_answer(connection, query, started=started)
            or followup_answer(connection, query, previous_answer, started=started)
            or recheck_answer(connection, query, asker_zone=asker_zone, today=today, started=started)
            or changes_window_answer(connection, query, asker_zone=asker_zone, today=today, started=started))
