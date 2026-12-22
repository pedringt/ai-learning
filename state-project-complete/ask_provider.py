"""Provider-neutral model adapter for State Ask."""
from __future__ import annotations

from model_request_options import request_options

import json
import re
import time
from contextvars import ContextVar
from typing import Any, Iterator, Mapping

from ask_contract import ANSWER_JSON_SCHEMA, ONE_CALL_ASK_JSON_SCHEMA, SELECTOR_JSON_SCHEMA


# Ask returns both a grounded selection and a user-facing answer in one structured
# response. Live staging QA showed 1650 and 1800 can truncate valid structured
# responses. 2400 is headroom, not a target: concise answers still stop naturally.
ASK_ONE_CALL_MAX_TOKENS = 2400
# Ask is interactive. The Anthropic SDK defaults to two retries, which can turn a
# transient 30-second timeout into a ~70-second user wait. Evidence interpretation
# keeps the provider's normal retry behavior; Ask uses a single bounded attempt.
ASK_TIMEOUT_SECONDS = 30.0
ASK_MAX_RETRIES = 0

# Per-request model-call metadata for Product Health. ContextVar keeps concurrent
# Ask requests isolated even though the LiveAskProvider instance is cached.
_ASK_CALL_METRICS: ContextVar[list[dict[str, Any]] | None] = ContextVar(
    "_ASK_CALL_METRICS", default=None
)


_RELEVANCE_GUARD = """\
CRITICAL RELEVANCE CHECK — apply before answering:
- The newest user request is the primary task. Previous-answer text is context only when the new request explicitly depends on it.
- A record being related to a word in the request does not mean it answers the request.
- For specific lookups (person/contact, owner, date/deadline, budget, count/percentage, vendor, location, phone/email/address), answer only when a supplied record actually establishes the requested value.
- A record about billing scope does not establish a billing contact. A record about routing does not establish a contact person. A record about launch planning does not establish a launch date. A record about cost concerns does not establish a budget.
- If the supplied records do not directly support the requested value, say that State does not have enough confirmed information to answer. Do not substitute adjacent project context just because it is available.
- If only part of the request is supported, answer the supported part and state what remains unknown.
- Grounded is not the same as relevant: omit records that do not help answer the actual question.
"""

_STOP_WORDS = {
    "the", "a", "an", "and", "or", "to", "for", "of", "in", "on", "me", "my", "we", "our",
    "this", "that", "what", "which", "who", "when", "where", "why", "how", "is", "are", "be",
    "with", "about", "do", "does", "did", "have", "has", "had", "can", "could", "would", "should",
    "please", "tell", "give", "show", "other", "else", "current", "project", "state",
}

_BROAD_HINTS = (
    "catch me up", "what should i know", "meeting brief", "meeting prep", "prepare me", "what changed",
    "what needs my attention", "what is unresolved", "what's unresolved", "still unresolved", "open items",
    "project update", "status update", "summarize the project", "summary of the project",
)

_DEPENDENT_HINTS = (
    "source supports that", "sources support that", "what source supports that", "where did that come from",
    "where did you get that", "how do you know", "how do you know that", "why is that", "why does that",
    "tell me more about that", "expand on that", "more about that", "what do you mean by that",
    "what about that", "and that", "those items", "those points", "that source", "that review",
    "that question", "that item", "that decision", "that change",
)

_TRANSFORM_HINTS = (
    "shorten", "shorter", "concise", "condense", "3 bullets", "three bullets", "focus only on blockers",
    "turn it into an agenda", "agenda format", "leadership-ready", "leadership ready", "exec-ready",
    "executive summary", "make it more detailed", "more detail", "expand this", "go deeper",
)

_LOOKUP_ANCHORS = {
    "contact", "owner", "budget", "date", "deadline", "phone", "email", "address", "percent", "percentage",
    "count", "number", "vendor", "location", "office", "person", "name",
}

# Anchors that name an entity rather than a requested attribute. They only make
# the lookup guard strict when nothing else in the question gives it a topic
# ("Who is the vendor?"); see _filter_candidate_payload and #223.
_ENTITY_ANCHORS = {"vendor", "office", "person"}

# "date"/"deadline" lookups (e.g. "has the launch date been decided?") were
# being stripped from candidates entirely: the strict anchor-match below only
# checked for the literal token "date" in a record's text, but a record that
# actually names a date ("committed for November 3rd") never contains that
# word. Confirmed live (2026-09-13, state.md #105 long-note stress test
# follow-up): a genuinely relevant open Review was silently removed here,
# before the model ever saw it, no matter how the Ask prompt itself was
# worded -- this is a mechanical retrieval bug, not a model judgment gap.
_MONTH_NAMES = {
    "january", "february", "march", "april", "may", "june", "july", "august",
    "september", "october", "november", "december",
    "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec",
}
_DATE_VALUE_PATTERN = re.compile(
    r"\b(?:\d{4}-\d{1,2}-\d{1,2}|\d{1,2}/\d{1,2}/\d{2,4}|\d{1,2}(?:st|nd|rd|th)\b)"
)


def _record_mentions_a_date_value(text: str) -> bool:
    if _DATE_VALUE_PATTERN.search(text):
        return True
    return bool(_MONTH_NAMES & set(re.findall(r"[a-z]+", text)))


def _parse_json(text: str) -> Mapping[str, Any]:
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
        if not match:
            raise
        return json.loads(match.group(1))


def _normalize_token(token: str) -> str:
    token = token.lower().strip()
    if len(token) > 4 and token.endswith("ies"):
        return token[:-3] + "y"
    if len(token) > 4 and token.endswith("es"):
        return token[:-2]
    if len(token) > 3 and token.endswith("s"):
        return token[:-1]
    return token


def _query_terms(query: str) -> set[str]:
    return {
        _normalize_token(token)
        for token in re.findall(r"[a-z0-9]+", query.lower())
        if len(token) > 2 and token not in _STOP_WORDS
    }


def _extract_user_request(prompt: str) -> str:
    match = re.search(r"^User request:\s*(.+)$", prompt, re.MULTILINE)
    return match.group(1).strip() if match else ""


def _normalized_query_text(query: str) -> str:
    """Match frontend Ask normalization for intent classification."""
    return " ".join(re.sub(r"[^a-z0-9\s]", " ", query.lower()).split())


def _is_broad_request(query: str) -> bool:
    q = _normalized_query_text(query)
    return any(_normalized_query_text(hint) in q for hint in _BROAD_HINTS)


def _is_dependent_followup(query: str) -> bool:
    q = _normalized_query_text(query)
    if q in {"why", "how", "who else", "what else", "which ones", "which one"}:
        return True
    if any(_normalized_query_text(hint) in q for hint in _DEPENDENT_HINTS):
        return True
    # Short pronoun-heavy prompts usually refer to the immediately preceding
    # answer. Longer prompts such as "what other contacts do I have?" are not
    # treated as dependent merely because they contain generic words.
    words = q.split()
    return len(words) <= 5 and bool(re.search(r"\b(it|that|those|them|this|these)\b", q))


def _is_transform_request(query: str) -> bool:
    q = _normalized_query_text(query)
    return any(_normalized_query_text(hint) in q for hint in _TRANSFORM_HINTS)


# #536: "Draft the customer email announcing the new price" asks for something to be written, so
# "email" names the deliverable, not an attribute to look up; the strict lookup filter kept only records
# containing "email" and dropped the pricing State item and its pending Review.
_DRAFTING_RE = re.compile(
    r"\b(?:draft|write|compose)\b(?:\W+\w+){0,6}?\W+"
    r"(?:email|e-mail|message|note|announcement|update|post|letter|memo|reply|summary|brief)s?\b",
    re.I,
)


def _is_drafting_request(query: str) -> bool:
    return bool(_DRAFTING_RE.search(query or ""))


# #569: "What's our pilot budget, and can we start implementation planning?" was filtered as a budget
# lookup, which removed every Current State record without "budget" in it, including "Implementation
# planning can proceed". A question is split into parts at "?", ";" or ", and/but/also/plus" followed by
# a new clause; the strict filter runs only when every part is itself a lookup.
_QUESTION_PART_SPLIT = re.compile(
    r"[?;]+|,?\s+(?:and|but|also|plus)\s+(?=(?:can|could|should|may|is|are|do|does|did|will|what|when|who|"
    r"how|why|where|has|have|was|were|which)\b)",
    re.I,
)


def _question_parts(query: str) -> list[str]:
    return [part for part in (piece.strip() for piece in _QUESTION_PART_SPLIT.split(query or "")) if _query_terms(part)]


def _is_lookup_part(part: str) -> bool:
    """Same test as _filter_candidate_payload's, applied to one part of the question."""
    terms = {_normalize_token(term) for term in _query_terms(part)}
    anchors = terms & _LOOKUP_ANCHORS
    if not anchors:
        return False
    # An entity noun next to other content terms is the subject, not the attribute (#223).
    return not (terms - anchors and not (anchors - _ENTITY_ANCHORS))


# D-03 (Dec 21 production QA): "Accept the budget review." was filtered as a "budget" lookup whose other words
# ("accept", "review") had to appear in a record's text. A Review's text never says "review": that is its kind, not
# its content. So the pending budget Review was removed before the model saw it, and Ask answered that none existed.
# A record of the kind the request names matches that word by being that kind. It still needs the lookup word itself
# ("budget"), and records of other kinds are matched on their own words as before.
_RECORD_KIND_TERMS: dict[str, frozenset[str]] = {"reviews": frozenset({"review"})}


def _record_text(record: Mapping[str, Any]) -> str:
    parts: list[str] = []
    for key, value in record.items():
        if key in {"authority", "id", "state_item_id", "evidence_ids", "affected_state_ids", "question_ids",
                   "answered_by_review_id", "answer_evidence_id"}:
            continue
        if isinstance(value, (str, int, float)):
            parts.append(str(value))
    return " ".join(parts).lower()


def _filter_candidate_payload(query: str, payload: Mapping[str, Any]) -> dict[str, Any]:
    """Drop obvious bystanders only for explicit attribute lookups.

    This is a final safety gate, not the primary retriever. Broad prompts,
    dependent follow-ups, transformations, and semantically phrased lookups such
    as "who leads the pilot?" keep the bounded retriever output so the model can
    match synonyms. Explicit attribute lookups such as "billing contact" or
    "pilot budget" get the stricter lexical guard that prevents nearby-but-not-
    answering records from masquerading as the answer. Rules are always kept.
    """
    data = {key: list(value) if isinstance(value, list) else value for key, value in payload.items()}
    if (_is_broad_request(query) or _is_dependent_followup(query) or _is_transform_request(query)
            or _is_drafting_request(query)):
        return data
    if not all(_is_lookup_part(part) for part in _question_parts(query)):
        return data

    terms = _query_terms(query)
    if not terms:
        return data

    normalized_query = {_normalize_token(term) for term in terms}
    anchor_terms = normalized_query & _LOOKUP_ANCHORS
    if not anchor_terms:
        return data
    topic_terms = normalized_query - anchor_terms
    # An entity noun that is the only anchor and sits alongside other content
    # terms is the subject of the question, not the attribute being looked up
    # ("Does the vendor train on customer content?"). Filtering on it would drop
    # the governing fact and any pending Review that qualifies it (#223).
    if topic_terms and not (anchor_terms - _ENTITY_ANCHORS):
        return data

    for bucket in ("state", "reviews", "questions", "answered_questions", "history", "evidence"):
        records = data.get(bucket)
        if not isinstance(records, list):
            continue
        kept = []
        for record in records:
            if not isinstance(record, Mapping):
                continue
            record_text = _record_text(record)
            body_tokens = {_normalize_token(token) for token in re.findall(r"[a-z0-9]+", record_text)}
            anchor_matched = bool(anchor_terms & body_tokens)
            if not anchor_matched and anchor_terms & {"date", "deadline"} and _record_mentions_a_date_value(record_text):
                anchor_matched = True
            if not anchor_matched:
                continue
            # If the lookup names a subject as well as an attribute, require the
            # record to match that subject too. "Security contact" must not
            # survive a lookup for "billing contact" merely because both say
            # contact. A word that names the record's own kind ("review") counts as matched (D-03).
            if topic_terms and not (topic_terms & (body_tokens | _RECORD_KIND_TERMS.get(bucket, frozenset()))):
                continue
            kept.append(dict(record))
        data[bucket] = kept
    return data


def _replace_json_after_label(prompt: str, label: str, transform) -> str:
    marker = f"{label}:\n"
    marker_index = prompt.find(marker)
    if marker_index < 0:
        return prompt
    json_start = marker_index + len(marker)
    tail = prompt[json_start:]
    leading = len(tail) - len(tail.lstrip())
    json_start += leading
    try:
        payload, consumed = json.JSONDecoder().raw_decode(prompt[json_start:])
    except (json.JSONDecodeError, TypeError):
        return prompt
    replacement = json.dumps(transform(payload), ensure_ascii=False)
    return prompt[:json_start] + replacement + prompt[json_start + consumed:]


def _remove_previous_answer_for_topic_shift(prompt: str, query: str) -> str:
    if _is_dependent_followup(query) or _is_transform_request(query):
        return prompt
    # Both one-call and synthesis prompts use this exact field label. A fresh
    # question should not inherit the prior answer's framing by default.
    pattern = r"(Previous answer(?: \(for refinement only\))?:\s*)(.*?)(\n\n(?:Authority-tagged candidate records|Candidate records|Selected validated context):)"
    return re.sub(pattern, r"\1null\3", prompt, count=1, flags=re.DOTALL)


def _harden_prompt_for_relevance(prompt: str) -> str:
    query = _extract_user_request(prompt)
    if not query:
        return _RELEVANCE_GUARD + "\n" + prompt

    hardened = _remove_previous_answer_for_topic_shift(prompt, query)
    hardened = _replace_json_after_label(
        hardened,
        "Authority-tagged candidate records",
        lambda payload: _filter_candidate_payload(query, payload) if isinstance(payload, Mapping) else payload,
    )
    hardened = _replace_json_after_label(
        hardened,
        "Candidate records",
        lambda payload: _filter_candidate_payload(query, payload) if isinstance(payload, Mapping) else payload,
    )
    return _RELEVANCE_GUARD + "\n" + hardened


def _stream_snapshot(stream: Any) -> Any:
    """The Anthropic stream's message so far, or None before its first event."""
    try:
        return stream.current_message_snapshot
    except Exception:  # broad on purpose: the SDK raises when no message has started; telemetry must not fail a cancel
        return None


class LiveAskProvider:
    """Reuse the configured interpretation provider/client for Ask synthesis."""

    def __init__(self, provider: Any):
        self.provider = provider
        self.name = getattr(provider, "name", "unknown")
        self.model_identifier = getattr(provider, "model_identifier", "unknown")

    def _anthropic_client(self):
        """Use interactive Ask-specific retry/timeout settings without changing Evidence."""
        return self.provider.client.with_options(
            timeout=ASK_TIMEOUT_SECONDS,
            max_retries=ASK_MAX_RETRIES,
        )

    def _capture_call_metrics(self, started: float, usage: Any = None, *, cancelled: bool = False) -> None:
        """Capture metadata only. Never retain prompts, answers, or grounded context."""
        input_tokens = getattr(usage, "input_tokens", None)
        output_tokens = getattr(usage, "output_tokens", None)
        if input_tokens is None:
            input_tokens = getattr(usage, "prompt_tokens", None)
        if output_tokens is None:
            output_tokens = getattr(usage, "completion_tokens", None)
        rows = list(_ASK_CALL_METRICS.get() or [])
        rows.append({
            "provider": self.name,
            "model_identifier": self.model_identifier,
            "duration_ms": int(round((time.perf_counter() - started) * 1000)),
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            **({"cancelled": True} if cancelled else {}),
        })
        _ASK_CALL_METRICS.set(rows)

    def drain_call_metrics(self) -> list[dict[str, Any]]:
        rows = list(_ASK_CALL_METRICS.get() or [])
        _ASK_CALL_METRICS.set([])
        return rows

    def run(self, prompt: str) -> Mapping[str, Any]:
        """Select relevant context and synthesize in one provider round-trip."""
        return self._call(_harden_prompt_for_relevance(prompt), ONE_CALL_ASK_JSON_SCHEMA, max_tokens=ASK_ONE_CALL_MAX_TOKENS)

    def stream(self, prompt: str) -> Iterator[str]:
        """Stream the one-call Ask JSON text as the model generates it."""
        prompt = _harden_prompt_for_relevance(prompt)
        if self.name == "anthropic":
            started = time.perf_counter()
            with self._anthropic_client().messages.stream(
                model=self.model_identifier,
                **request_options(self.model_identifier, ASK_ONE_CALL_MAX_TOKENS, {"format": {"type": "json_schema", "schema": ONE_CALL_ASK_JSON_SCHEMA}}),
                messages=[{"role": "user", "content": prompt}],
            ) as stream:
                try:
                    for text in stream.text_stream:
                        if text:
                            yield text
                except GeneratorExit:
                    # Paige, Nov 14 (#654 follow-up): a cancelled call still costs, so record what is known when it
                    # stops: the input tokens from the message start and the output counted so far (the API reports
                    # output fully only at the end, so this undercounts it).
                    self._capture_call_metrics(started, getattr(_stream_snapshot(stream), "usage", None), cancelled=True)
                    raise
                final_message = stream.get_final_message() if hasattr(stream, "get_final_message") else None
                self._capture_call_metrics(started, getattr(final_message, "usage", None))
            return
        if self.name == "openai":
            started = time.perf_counter()
            response = self.provider.client.chat.completions.create(
                model=self.model_identifier,
                max_tokens=ASK_ONE_CALL_MAX_TOKENS,
                messages=[{"role": "user", "content": prompt + "\nReturn JSON only."}],
                stream=True,
            )
            usage = None
            try:
                for chunk in response:
                    if getattr(chunk, "usage", None) is not None:
                        usage = chunk.usage
                    text = getattr(chunk.choices[0].delta, "content", None) if getattr(chunk, "choices", None) else None
                    if text:
                        yield text
            except GeneratorExit:
                self._capture_call_metrics(started, usage, cancelled=True)     # usage arrives only at the end: None
                raise
            finally:
                close = getattr(response, "close", None)    # #654: a cancelled Ask closes the HTTP stream
                if close is not None:
                    close()
            self._capture_call_metrics(started, usage)
            return
        raise RuntimeError(f"Configured provider {self.name!r} does not support streaming Ask")

    def select(self, prompt: str) -> Mapping[str, Any]:
        return self._call(_harden_prompt_for_relevance(prompt), SELECTOR_JSON_SCHEMA, max_tokens=900)

    def synthesize(self, prompt: str) -> Mapping[str, Any]:
        return self._call(_harden_prompt_for_relevance(prompt), ANSWER_JSON_SCHEMA, max_tokens=1800)

    def _call(self, prompt: str, schema: Mapping[str, Any], *, max_tokens: int) -> Mapping[str, Any]:
        if self.name == "anthropic":
            started = time.perf_counter()
            message = self._anthropic_client().messages.create(
                model=self.model_identifier,
                **request_options(self.model_identifier, max_tokens, {"format": {"type": "json_schema", "schema": schema}}),
                messages=[{"role": "user", "content": prompt}],
            )
            self._capture_call_metrics(started, getattr(message, "usage", None))
            text = next((getattr(block, "text", None) for block in message.content if getattr(block, "text", None)), None)
            if not text:
                raise RuntimeError("Anthropic returned no Ask content")
            return _parse_json(text)
        if self.name == "openai":
            started = time.perf_counter()
            response = self.provider.client.chat.completions.create(
                model=self.model_identifier,
                max_tokens=max_tokens,
                messages=[{"role": "user", "content": prompt + "\nReturn JSON only."}],
            )
            self._capture_call_metrics(started, getattr(response, "usage", None))
            text = response.choices[0].message.content
            if not text:
                raise RuntimeError("OpenAI returned no Ask content")
            return _parse_json(text)
        if hasattr(self.provider, "ask_select") and hasattr(self.provider, "ask_synthesize"):
            raise RuntimeError("Use the test provider directly rather than LiveAskProvider")
        raise RuntimeError(f"Configured provider {self.name!r} does not support Ask")
