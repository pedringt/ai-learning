"""Human-authorized review resolution and read models for the State API."""

from __future__ import annotations

import sqlite3
from typing import Literal

from db import Connection, project_id_of
from extension_points import ExtensionPoint
from interpretation_pipeline_integrated import new_id
from state_confirmations import annotate_state_items, confirm_items, confirms_on_decision, review_confirmation_targets
from question_review_service import (
    QuestionReviewConflictError, create_or_find_question, matching_open_question,
    normalized_question_text, question_proposal_read_model, resolve_question_proposal,
)


class ReviewNotFoundError(KeyError):
    pass


class ReviewConflictError(RuntimeError):
    """A Review decision that is refused and changes nothing. ``kind`` names the fail-closed rule for the refusal
    count (#522) where there is one, so that count never depends on the wording shown to the person."""

    def __init__(self, message: str, *, kind: str | None = None) -> None:
        super().__init__(message)
        self.kind = kind


MISSING_SOURCE_MESSAGE = "This Review has no recorded source Evidence, so it cannot change Current State. You can leave it unchanged."

# A proposal is written against one version of a Current State item. Once that item has changed or been removed, the
# proposal can never be applied (QA.md invariant 5: stale proposals fail closed). Dec 21 QA, E-04: the refusal used to
# read "State item state_dc54b7c2045e changed after interpretation; refresh and review again": an internal id, and an
# instruction that could not work. These say what happened and name the one decision that still closes the Review.
STALE_PROPOSAL_KINDS = ("state_not_active", "stale_state_version")
STALE_PROPOSAL_MESSAGES = {
    "stale_state_version": "Current State changed after this change was proposed, so the proposal can no longer be applied. "
                           "You can keep Current State as is.",
    "state_not_active": "The item this would change has since been removed from Current State, so the proposal can no "
                        "longer be applied. You can keep Current State as is.",
}


def _proposal_conflict(current, proposal) -> str | None:
    """Why an update or retire proposal cannot be applied to its item as it is now (``current`` is the item's row,
    or None). The one rule, shared by the accept path and the Review read model."""
    if current is None or current["status"] != "active":
        return "state_not_active"
    if current["version"] != proposal["expected_state_version"]:
        return "stale_state_version"
    return None


def stale_reason(connection: Connection, proposals) -> str | None:
    """The first reason an accept of these proposals would be refused as stale, in the order accept applies them;
    None when none would be. Read-only: it lets the card say so before the person tries (E-04)."""
    for proposal in proposals:
        if proposal["status"] != "pending" or (proposal["operation"] or "update") == "create":
            continue
        current = connection.execute(
            "SELECT version, status FROM current_state_items WHERE id=?", (proposal["state_item_id"],)
        ).fetchone()
        kind = _proposal_conflict(current, proposal)
        if kind:
            return kind
    return None


Decision = Literal["accept", "keep", "reject"]


def _normalized_statement(value: str | None) -> str:
    """Stable identity normalization for comparing proposed/adjusted wording.

    Matches the whitespace/casefold convention already used for exact-match
    comparisons elsewhere (interpretation_pipeline_integrated.py's
    _normalize_review_text, question_review_service.py's
    normalized_question_text) so "no real change" is judged the same way
    everywhere in the codebase.
    """
    return " ".join((value or "").split()).casefold()


def list_draft_notes(connection: Connection) -> list[dict]:
    connection.row_factory = sqlite3.Row
    rows = connection.execute(
        "SELECT id, title, content, created_at, updated_at FROM draft_notes WHERE project_id=? ORDER BY updated_at DESC, id DESC",
        (project_id_of(connection),),
    ).fetchall()
    return [dict(row) for row in rows]


def create_draft_note(connection: Connection, draft_id: str, title: str, content: str) -> dict:
    clean_title = (title or "Untitled note").strip() or "Untitled note"
    clean_content = content.strip()
    connection.execute(
        "INSERT INTO draft_notes(id, title, content, project_id) VALUES (?, ?, ?, ?)",
        (draft_id, clean_title, clean_content, project_id_of(connection)),
    )
    connection.commit()
    return dict(connection.execute(
        "SELECT id, title, content, created_at, updated_at FROM draft_notes WHERE id=?", (draft_id,)
    ).fetchone())


def update_draft_note(connection: Connection, draft_id: str, title: str, content: str) -> dict:
    existing = connection.execute(
        "SELECT id FROM draft_notes WHERE id=? AND project_id=?", (draft_id, project_id_of(connection))
    ).fetchone()
    if existing is None:
        raise ReviewNotFoundError(draft_id)
    clean_title = (title or "Untitled note").strip() or "Untitled note"
    clean_content = content.strip()
    connection.execute(
        "UPDATE draft_notes SET title=?, content=?, updated_at=CURRENT_TIMESTAMP WHERE id=?",
        (clean_title, clean_content, draft_id),
    )
    connection.commit()
    return dict(connection.execute(
        "SELECT id, title, content, created_at, updated_at FROM draft_notes WHERE id=?", (draft_id,)
    ).fetchone())


def delete_draft_note(connection: Connection, draft_id: str) -> None:
    existing = connection.execute(
        "SELECT id FROM draft_notes WHERE id=? AND project_id=?", (draft_id, project_id_of(connection))
    ).fetchone()
    if existing is None:
        raise ReviewNotFoundError(draft_id)
    connection.execute("DELETE FROM draft_notes WHERE id=?", (draft_id,))
    connection.commit()


_QUESTION_COLUMNS = "id, text, status, blocking, blocks, origin, created_at, resolved_at, resolution, source_evidence_id"


def list_questions(connection: Connection, status: str = "open", *, limit: int | None = None, offset: int = 0) -> list[dict]:
    """Questions of one status in this project. Without `limit` the order is unchanged (blocking first, then oldest).
    With `limit` (#640 Answered Questions, Nov 8) it is newest-resolved first with the id as a tie-breaker, so pages
    never repeat or skip Questions that share a date; a Question with no recorded date comes last."""
    connection.row_factory = sqlite3.Row
    if limit is None:
        rows = connection.execute(
            f"SELECT {_QUESTION_COLUMNS} FROM questions WHERE status=? AND project_id=? ORDER BY blocking DESC, created_at, id",
            (status, project_id_of(connection)),
        ).fetchall()
    else:
        rows = connection.execute(
            f"SELECT {_QUESTION_COLUMNS} FROM questions WHERE status=? AND project_id=? "
            "ORDER BY resolved_at IS NULL, resolved_at DESC, id ASC LIMIT ? OFFSET ?",
            (status, project_id_of(connection), int(limit), max(0, int(offset))),
        ).fetchall()
    return [dict(row) for row in rows]


def get_question(connection: Connection, question_id: str) -> dict | None:
    """One Question in this project, by id, whatever its status; None when it is not in this project."""
    connection.row_factory = sqlite3.Row
    row = connection.execute(
        f"SELECT {_QUESTION_COLUMNS} FROM questions WHERE id=? AND project_id=?", (question_id, project_id_of(connection))
    ).fetchone()
    return dict(row) if row else None


def question_source_evidence(connection: Connection, question: dict) -> dict | None:
    """The Evidence a resolved Question points to (questions.source_evidence_id). It is the Evidence the resolution used,
    not a dedicated answer: State stores no separate answer text."""
    evidence_id = question.get("source_evidence_id")
    if not evidence_id:
        return None
    row = connection.execute(
        "SELECT id, content, source_type, source_name, submitted_at FROM evidence WHERE id=? AND project_id=?",
        (evidence_id, project_id_of(connection)),
    ).fetchone()
    return dict(row) if row else None


# The only write path that resolves a Question (resolve_review, below): accepting a Review linked to it through
# review_questions, as outcome 'updated' or 'confirmed_current', with no material adjustment (a materially adjusted
# Review leaves its linked Questions open, #106; recorded as history_transitions.accepted_as_adjusted).
_RESOLVING_OUTCOMES = ("updated", "confirmed_current")


def resolving_review(connection: Connection, question_id: str) -> dict | None:
    """The Review that resolved this Question, when the records establish it (#640, Paige, Nov 8): exactly one Review is
    explicitly linked to the Question, could have resolved it under the write path above, and its link records the same
    Evidence the Question records as its resolution (the write path copies review_questions.evidence_id into
    questions.source_evidence_id). Timestamps are not used. A legacy link with no evidence_id cannot establish it.
    None otherwise (the view then says "Resolving Review not recorded")."""
    rows = connection.execute(
        "SELECT r.id, r.decision_question, r.resolution, r.resolution_note, r.resolved_at FROM review_questions rq "
        "JOIN review_issues r ON r.id=rq.review_id JOIN questions q ON q.id=rq.question_id "
        "WHERE rq.question_id=? AND r.project_id=? AND r.status='resolved' AND r.resolution IN (?, ?) "
        "AND rq.evidence_id IS NOT NULL AND rq.evidence_id=q.source_evidence_id "
        "AND NOT EXISTS (SELECT 1 FROM proposed_state_changes p JOIN history_transitions h ON h.proposed_change_id=p.id "
        "                WHERE p.review_id=r.id AND h.accepted_as_adjusted=1)",
        (question_id, project_id_of(connection), *_RESOLVING_OUTCOMES),
    ).fetchall()
    return dict(rows[0]) if len(rows) == 1 else None


def question_details(connection: Connection, question: dict) -> dict:
    """What the Question view may show, each part only when the records support it (#640, Nov 8)."""
    details: dict = {"evidence": None, "resolving_review": None, "state_updates": []}
    if question.get("status") != "resolved":
        return details
    details["evidence"] = question_source_evidence(connection, question)
    review = resolving_review(connection, question["id"])
    if review:
        details["resolving_review"] = review
        details["state_updates"] = [dict(row) for row in connection.execute(
            "SELECT h.state_item_id, h.new_statement, h.changed_at FROM history_transitions h "
            "JOIN proposed_state_changes p ON p.id=h.proposed_change_id WHERE p.review_id=? ORDER BY h.changed_at, h.id",
            (review["id"],),
        ).fetchall()]
    return details


def with_linked_evidence(connection: Connection, questions: list[dict]) -> list[dict]:
    """#481: each Question's linked Evidence, for the Question card.

    A reviewer's "Keep tracking" or "Link existing Question" attaches Evidence to a Question
    (review_questions from a resolved Review; proposed_questions.resulting_question_id from an
    accepted Question proposal), but nothing showed it. Pending Reviews are left out: they are
    not a decision yet. Display-only: Ask reads Questions through its own field list."""
    ids = [q["id"] for q in questions]
    if not ids:
        return questions
    marks = ",".join("?" for _ in ids)
    rows = connection.execute(
        # A link the pipeline made when it created the Review has no evidence_id; fall back to the
        # Review's own Evidence. A dismissed Review keeps its link row but attached nothing.
        f"SELECT rq.question_id AS question_id, e.id AS evidence_id, e.content AS content, e.submitted_at AS submitted_at, "
        f"r.resolution AS resolution FROM review_questions rq JOIN review_issues r ON r.id=rq.review_id "
        f"LEFT JOIN review_evidence re ON re.review_id=rq.review_id "
        f"JOIN evidence e ON e.id=COALESCE(rq.evidence_id, re.evidence_id) "
        f"WHERE rq.question_id IN ({marks}) AND r.status='resolved' AND r.resolution IN ('question_linked','question_created') "
        f"UNION SELECT pq.resulting_question_id, e.id, e.content, e.submitted_at, 'question_linked' "
        f"FROM proposed_questions pq JOIN evidence e ON e.id=pq.evidence_id "
        f"WHERE pq.resulting_question_id IN ({marks}) AND pq.status='accepted'",
        (*ids, *ids),
    ).fetchall()
    linked: dict[str, dict[str, dict]] = {}
    for row in rows:
        item = linked.setdefault(row["question_id"], {})
        if row["evidence_id"] in item:
            continue
        excerpt = " ".join(str(row["content"] or "").split())
        item[row["evidence_id"]] = {
            "evidence_id": row["evidence_id"],
            "excerpt": excerpt if len(excerpt) <= 140 else excerpt[:137].rstrip() + "...",
            "submitted_at": row["submitted_at"],
            "how": "kept" if row["resolution"] == "question_created" else "linked",
        }
    for question in questions:
        question["linked_evidence"] = sorted(linked.get(question["id"], {}).values(), key=lambda x: str(x["submitted_at"]))
    return questions


def _normalized_question_text(value: str) -> str:
    return normalized_question_text(value)


def create_question(connection: Connection, question_id: str, text: str, *, origin: str = "Added from Workspace", blocking: bool = False, blocks: str | None = None) -> dict:
    connection.execute("BEGIN IMMEDIATE")
    try:
        item, _ = create_or_find_question(connection, question_id, text, origin=origin, blocking=blocking, blocks=blocks)
        connection.execute("COMMIT")
        return item
    except Exception:  # broad on purpose: rollback then re-raise
        connection.execute("ROLLBACK")
        raise


def update_question_blocking(connection: Connection, question_id: str, blocking: bool, blocks: str | None = None) -> dict:
    existing = connection.execute(
        "SELECT id FROM questions WHERE id=? AND status='open' AND project_id=?", (question_id, project_id_of(connection))
    ).fetchone()
    if existing is None:
        raise ReviewNotFoundError(question_id)
    if blocking and not (blocks or "").strip():
        raise ValueError("Blocking questions require a concrete dependency")
    connection.execute(
        "UPDATE questions SET blocking=?, blocks=? WHERE id=? AND status='open'",
        (1 if blocking else 0, (blocks or "").strip() or None, question_id),
    )
    connection.commit()
    return dict(connection.execute("SELECT * FROM questions WHERE id=?", (question_id,)).fetchone())


def stop_question(connection: Connection, question_id: str) -> None:
    existing = connection.execute(
        "SELECT id FROM questions WHERE id=? AND status='open' AND project_id=?", (question_id, project_id_of(connection))
    ).fetchone()
    if existing is None:
        raise ReviewNotFoundError(question_id)
    connection.execute(
        "UPDATE questions SET status='stopped', resolved_at=CURRENT_TIMESTAMP, resolution='Stopped tracking' "
        "WHERE id=? AND status='open'", (question_id,)
    )
    connection.commit()


def resolve_review(connection: Connection, review_id: str, decision: Decision, note: str | None = None, *, expected_question_proposal_id: str | None = None, expected_existing_question_id: str | None = None, adjustments: dict[str, str] | None = None) -> dict | None:
    """Resolve one review atomically; only ``accept`` may mutate Current State.

    ``adjustments`` (state.md #106) maps a pending proposal's id to a human-
    revised statement to apply instead of the AI's own ``proposed_statement``
    -- the original AI text is never overwritten, only accompanied. Only
    meaningful when ``decision == "accept"``; ignored (but validated, so a
    stale/mistargeted adjustment still fails loudly) otherwise.
    """
    connection.row_factory = sqlite3.Row
    connection.execute("BEGIN IMMEDIATE")
    try:
        review_sql = "SELECT id, status, review_type, decision_question FROM review_issues WHERE id=? AND project_id=?"
        if getattr(connection, "is_postgres", False):
            review_sql += " FOR UPDATE"
        review = connection.execute(review_sql, (review_id, project_id_of(connection))).fetchone()
        if review is None:
            raise ReviewNotFoundError(review_id)
        if review["status"] != "open":
            raise ReviewConflictError("Review is already resolved")

        if decision not in {"accept", "keep", "reject"}:
            raise ReviewConflictError("Invalid Review decision")
        if review["review_type"] == "open_question":
            if adjustments:
                raise ReviewConflictError("A Question suggestion has no wording to adjust")
            try:
                outcome = resolve_question_proposal(connection, review_id, decision, expected_question_proposal_id, expected_existing_question_id)
            except QuestionReviewConflictError as exc:
                raise ReviewConflictError(str(exc)) from exc
            connection.execute(
                "UPDATE review_issues SET status='resolved', resolution=?, resolution_note=?, "
                "resolved_at=CURRENT_TIMESTAMP WHERE id=?", (outcome["resolution"], note, review_id)
            )
            connection.execute("COMMIT")
            return outcome
        if review["review_type"] == "state_at_risk" and decision == "keep":
            # "Keep tracking" on a state_at_risk Review (#111) must persist the
            # uncertainty as a real Question rather than just resolving the
            # Review -- otherwise the UI promises a kept concern the data model
            # never actually produces. "accept"/"reject" are unaffected by this
            # branch and fall through to the ordinary path below unchanged:
            # "accept" is also used (via a linked review_questions row, not the
            # checkOnly UI) to resolve an existing Question from reviewed
            # evidence with no state change, and "reject" already has the
            # correct no-op-beyond-resolving-the-Review behavior there.
            #
            # The interpretation pipeline may have already linked this risk to
            # an existing open Question it judged equivalent (resolves_question_ids
            # at Review-creation time, e.g. seed_demo.py's retention example).
            # Preserving that link is what "not duplicating an equivalent
            # existing Question" means here -- no new Question needed.
            linked = connection.execute(
                "SELECT question_id FROM review_questions WHERE review_id=? ORDER BY question_id",
                (review_id,),
            ).fetchall()
            if linked:
                question = dict(connection.execute(
                    "SELECT * FROM questions WHERE id=?", (linked[0]["question_id"],)
                ).fetchone())
                created = False
            else:
                question_text = (review["decision_question"] or "").strip()
                if not question_text:
                    raise ReviewConflictError("This Review has no uncertainty to track")
                if getattr(connection, "is_postgres", False):
                    connection.execute("LOCK TABLE questions IN SHARE ROW EXCLUSIVE MODE")
                if expected_existing_question_id:
                    existing = matching_open_question(connection, question_text)
                    if not existing or existing["id"] != expected_existing_question_id:
                        raise ReviewConflictError("The existing Question changed. Refresh and review it again.")
                evidence_row = connection.execute(
                    "SELECT e.id FROM evidence e JOIN review_evidence re ON re.evidence_id=e.id "
                    "WHERE re.review_id=? ORDER BY e.submitted_at DESC, e.id DESC LIMIT 1",
                    (review_id,),
                ).fetchone()
                question, created = create_or_find_question(
                    connection, new_id("question"), question_text,
                    origin="Kept from a flagged uncertainty Review",
                    source_evidence_id=evidence_row["id"] if evidence_row else None,
                )
                connection.execute(
                    "INSERT OR IGNORE INTO review_questions(review_id, question_id, evidence_id) VALUES (?, ?, ?)",
                    (review_id, question["id"], evidence_row["id"] if evidence_row else None),
                )
            resolution = "question_created" if created else "question_linked"
            connection.execute(
                "UPDATE review_issues SET status='resolved', resolution=?, resolution_note=?, "
                "resolved_at=CURRENT_TIMESTAMP WHERE id=?",
                (resolution, note, review_id),
            )
            connection.execute("COMMIT")
            return {"resolution": resolution, "question": question, "question_created": created}
        if expected_question_proposal_id is not None:
            raise ReviewConflictError("The Review outcome changed. Refresh and review it again.")

        proposals = connection.execute(
            "SELECT * FROM proposed_state_changes WHERE review_id=? AND status='pending' ORDER BY created_at, id",
            (review_id,),
        ).fetchall()

        adjustments = adjustments or {}
        if adjustments:
            pending_by_id = {p["id"]: p for p in proposals}
            for proposal_id, adjusted_statement in adjustments.items():
                proposal = pending_by_id.get(proposal_id)
                if proposal is None:
                    raise ReviewConflictError("The Review outcome changed. Refresh and review it again.")
                if proposal["operation"] == "retire":
                    raise ReviewConflictError("A retirement has no proposed wording to adjust")
                if not (adjusted_statement or "").strip():
                    raise ReviewConflictError("An adjusted statement cannot be blank")

        # A materially adjusted proposal means the human changed what State
        # would say beyond the AI's own interpretation. State's authority
        # model requires a real decision behind a Question resolution --
        # accepting a revised statement doesn't establish that the *original*
        # resolves_question_ids linkage still holds, so this Review's linked
        # Questions are left open rather than silently auto-resolved (#106).
        # An adjustment that normalizes identical to the AI's own proposed
        # text is not material and doesn't trigger this.
        any_material_adjustment = any(
            _normalized_statement(adjustments.get(p["id"])) != _normalized_statement(p["proposed_statement"])
            for p in proposals
            if p["id"] in adjustments
        )

        if decision == "accept" and proposals:
            # A Review that would create, change or retire a fact must still
            # have the Evidence it was built from (Nov 2, Paige): a damaged or
            # incomplete record stays readable and can be left unchanged, but
            # it cannot write Current State. Accept with no proposals changes
            # no fact, so it is unaffected.
            has_source = connection.execute(
                "SELECT 1 FROM review_evidence re JOIN evidence e ON e.id=re.evidence_id "
                "WHERE re.review_id=? LIMIT 1",
                (review_id,),
            ).fetchone()
            if has_source is None:
                raise ReviewConflictError(MISSING_SOURCE_MESSAGE)

        if decision == "accept":
            for proposal in proposals:
                _apply_proposal(connection, proposal, adjusted_statement=adjustments.get(proposal["id"]))
            proposal_status = "accepted"
            resolution = "updated" if proposals else "confirmed_current"
        else:
            proposal_status = "not_applied"
            resolution = "confirmed_current" if decision == "keep" else "not_applied"

        connection.execute(
            "UPDATE proposed_state_changes SET status=?, decided_at=CURRENT_TIMESTAMP "
            "WHERE review_id=? AND status='pending'",
            (proposal_status, review_id),
        )
        # #678 / DEC-026: a person's accept, Leave unchanged or Dismiss concern confirms the items this Review is
        # about (Keep tracking returned above and confirms nothing).
        if confirms_on_decision(review["review_type"], decision):
            confirm_items(connection, review_confirmation_targets(connection, review_id))
        connection.execute(
            "UPDATE review_issues SET status='resolved', resolution=?, resolution_note=?, "
            "resolved_at=CURRENT_TIMESTAMP WHERE id=?",
            (resolution, note, review_id),
        )
        if decision == "accept" and not any_material_adjustment:
            evidence_rows = connection.execute(
                "SELECT e.id, e.source_type FROM evidence e JOIN review_evidence re ON re.evidence_id=e.id "
                "WHERE re.review_id=? ORDER BY e.submitted_at DESC, e.id DESC",
                (review_id,),
            ).fetchall()
            latest_evidence_id = evidence_rows[0]["id"] if evidence_rows else None
            linked_questions = connection.execute(
                "SELECT question_id, evidence_id FROM review_questions WHERE review_id=?", (review_id,)
            ).fetchall()
            # Each row's own evidence_id (migration 010) is the Evidence whose
            # interpretation actually inserted this specific Review-Question
            # link -- more precise than latest_evidence_id, which is just
            # whichever Evidence has the latest submitted_at across every
            # review_evidence row for this Review, including ones with no
            # bearing on this Question (e.g. a manually-linked adversarial
            # relationship, same pattern as seed_demo.py's demo-review-retention/
            # ask-evidence-vendor-retention link). Rows from before that
            # migration have no evidence_id recorded, so fall back to the
            # previous review-wide approximation for those only.
            for linked in linked_questions:
                source_evidence_id = linked["evidence_id"] or latest_evidence_id
                connection.execute(
                    "UPDATE questions SET status='resolved', resolved_at=CURRENT_TIMESTAMP, "
                    "resolution='Resolved by reviewed evidence', source_evidence_id=? WHERE id=? AND status='open'",
                    (source_evidence_id, linked["question_id"]),
                )
            # REMOVED: Unsafe backward-compatibility fallback that resolved Questions based solely
            # on source_type.startswith("question_response:"). Question resolution now comes only
            # from the explicit review_questions relationship created by validated resolves_question_ids.
            # This prevents unrelated Evidence submitted from the Question UI from incorrectly closing Questions.
        connection.execute("COMMIT")
    except Exception:  # broad on purpose: rollback then re-raise
        connection.execute("ROLLBACK")
        raise



def accept_review(connection: Connection, review_id: str, note: str | None = None) -> None:
    """Backward-compatible helper for older tests/integrations."""
    resolve_review(connection, review_id, "accept", note)


def _validated_area_id(connection: Connection, area_id: str | None) -> str | None:
    """Confirm a proposed area actually belongs to the active project.

    A missing, unrecognized, or cross-project area_id is ignored rather than
    raising -- the caller falls back to the existing 'general' bucket
    (state.md #113's guaranteed fallback), the same behavior as before this
    field existed, so an untrusted or stale value can never break a Review
    accept.
    """
    if not area_id:
        return None
    row = connection.execute(
        "SELECT id FROM project_areas WHERE id=? AND project_id=?",
        (area_id, project_id_of(connection)),
    ).fetchone()
    return area_id if row else None

def _apply_proposal(connection: Connection, proposal: dict, *, adjusted_statement: str | None = None) -> None:
    """Apply one accepted proposal, using a human adjustment if supplied.

    state.md #106: ``proposal["proposed_statement"]`` -- the original AI
    text -- is never overwritten. When ``adjusted_statement`` is given, it is
    persisted alongside the original (never replacing it) and is what
    actually becomes Current State; ``proposed_statement`` remains the
    auditable record of what the AI proposed.
    """
    operation = proposal["operation"] or "update"
    has_adjustment = adjusted_statement is not None
    final_statement = adjusted_statement if has_adjustment else proposal["proposed_statement"]
    accepted_as_adjusted = has_adjustment and _normalized_statement(adjusted_statement) != _normalized_statement(proposal["proposed_statement"])

    if has_adjustment:
        connection.execute(
            "UPDATE proposed_state_changes SET adjusted_statement=? WHERE id=?",
            (adjusted_statement, proposal["id"]),
        )

    if operation == "create":
        wanted = _normalized_statement(final_statement)
        existing_rows = connection.execute(
            "SELECT id, statement FROM current_state_items WHERE status='active' AND project_id=?",
            (project_id_of(connection),),
        ).fetchall()
        if any(_normalized_statement(row["statement"]) == wanted for row in existing_rows):
            # Defense in depth: even a stale/manual Review (or a human
            # adjustment that happens to restate an already-active fact)
            # cannot create an exact duplicate of understanding State
            # already maintains.
            return
        state_id = new_id("state")
        area_id = _validated_area_id(connection, proposal["proposed_area_id"] if "proposed_area_id" in proposal.keys() else None)
        connection.execute(
            "INSERT INTO current_state_items(id, topic, statement, version, effective_date, project_id, area_id) VALUES (?, ?, ?, 1, ?, ?, ?)",
            (state_id, "uncategorized", final_statement, proposal["effective_date"], project_id_of(connection), area_id),
        )
        old_statement, old_effective_date, from_version, to_version = None, None, None, 1
        new_effective_date = proposal["effective_date"]
        transition_type = "created"
    else:
        state_id = proposal["state_item_id"]
        current_sql = (
            "SELECT statement, version, effective_date, status FROM current_state_items WHERE id=?"
        )
        if getattr(connection, "is_postgres", False):
            current_sql += " FOR UPDATE"
        current = connection.execute(current_sql, (state_id,)).fetchone()
        conflict = _proposal_conflict(current, proposal)
        if conflict:
            raise ReviewConflictError(STALE_PROPOSAL_MESSAGES[conflict], kind=conflict)
        if (
            operation != "retire"
            and has_adjustment
            and _normalized_statement(final_statement) == _normalized_statement(current["statement"])
        ):
            # #106: a human adjustment that ends up restating exactly what is
            # already Current State is not a change. Do not manufacture a
            # version bump or a History row that would misleadingly suggest
            # something was updated.
            return
        old_statement = current["statement"]
        old_effective_date = current["effective_date"]
        from_version = current["version"]
        to_version = from_version + 1
        transition_type = "retired" if operation == "retire" else "updated"
        new_statement = final_statement
        new_effective_date = proposal["effective_date"] or old_effective_date
        if operation == "retire":
            connection.execute(
                "UPDATE current_state_items SET status='retired', version=?, updated_at=CURRENT_TIMESTAMP WHERE id=?",
                (to_version, state_id),
            )
        else:
            connection.execute(
                "UPDATE current_state_items SET statement=?, version=?, effective_date=?, updated_at=CURRENT_TIMESTAMP WHERE id=?",
                (new_statement, to_version, new_effective_date, state_id),
            )

    connection.execute(
        "INSERT INTO history_transitions(id, state_item_id, proposed_change_id, transition_type, "
        "old_statement, new_statement, old_effective_date, new_effective_date, from_version, to_version, "
        "accepted_as_adjusted) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            new_id("history"), state_id, proposal["id"], transition_type,
            old_statement, final_statement, old_effective_date,
            new_effective_date, from_version, to_version, 1 if accepted_as_adjusted else 0,
        ),
    )


def list_state(connection: Connection) -> list[dict]:
    """Current State facts for the connection's active project (#114), each
    carrying its own area assignment (#113).

    area_id/area_name/area_description/area_sort_order are always populated:
    an item with no area_id (never assigned, or an area since deleted) falls
    back to a literal "General" (#114: simplified away from a stored
    per-project row -- it's a universal, non-project-specific concept, not
    project data) rather than a domain-specific default -- software enforces
    the fallback, not the view layer, so every consumer (Project page,
    the project switcher) sees the same answer.
    """
    connection.row_factory = sqlite3.Row
    pid = project_id_of(connection)
    # #678: re-check fields exist from migration 026; a database stopped before it (the migration tests' snapshots)
    # is read without them. Checked, not caught: a failed query would abort a Postgres transaction.
    confirmations = connection.execute(
        "SELECT 1 FROM schema_migrations WHERE version='026_state_confirmations'"
    ).fetchone() is not None
    items = [dict(row) for row in connection.execute(
        "SELECT s.id, s.topic, s.statement, s.status, s.version, s.effective_date, s.created_at, s.updated_at, "
        + ("s.last_confirmed_at, s.recheck_days, " if confirmations else "") +
        "COALESCE(s.area_id, 'general') AS area_id, COALESCE(a.name, 'General') AS area_name, "
        "COALESCE(a.description, 'Reviewed facts that do not yet belong to a more specific part of the project.') AS area_description, "
        "COALESCE(a.sort_order, 999) AS area_sort_order "
        "FROM current_state_items s "
        "LEFT JOIN project_areas a ON a.id = s.area_id AND a.project_id = s.project_id "
        "WHERE s.status='active' AND s.project_id=? ORDER BY s.topic, s.created_at, s.id",
        (pid,),
    )]
    return annotate_state_items(connection, items) if confirmations else items


def list_project_areas(connection: Connection) -> list[dict]:
    connection.row_factory = sqlite3.Row
    return [dict(row) for row in connection.execute(
        "SELECT id, name, description, sort_order FROM project_areas WHERE project_id=? ORDER BY sort_order, name",
        (project_id_of(connection),),
    )]



def list_evidence(connection: Connection) -> list[dict]:
    """Return the complete Evidence archive newest-first, for the connection's active project."""
    connection.row_factory = sqlite3.Row
    return [dict(row) for row in connection.execute(
        "SELECT id, content, source_type, source_name, processing_status, supersedes_evidence_id, submitted_at "
        "FROM evidence WHERE project_id=? ORDER BY submitted_at DESC, id DESC",
        (project_id_of(connection),),
    )]


def _related_open_review_refs(
    connection: Connection, *, review_id: str, state_ids: list[str], question_ids: list[str]
) -> list[dict]:
    """Other open Reviews that share a linked State item or Question.

    Deliberately structural, not semantic: two Reviews of different types
    (e.g. a state_at_risk "is this trustworthy?" and a proposed_update
    "should Current State now say this?") can both be legitimate, separate
    human decisions about the same underlying topic -- software must not
    guess that they're actually the same decision and merge or supersede
    one automatically (see _matching_open_review_id, which only dedupes
    exact create-time duplicates for this same reason). This only surfaces
    the mechanical fact "these Reviews are linked to the same State item or
    Question" as a pointer for the human reviewer to judge, mirroring a real
    staging finding (2026-09-13): new evidence about vendor retention
    created a second, differently-typed open Review instead of linking to
    the existing one, and there was no way for a reviewer looking at either
    Review to see the other existed.
    """
    related_ids: set[str] = set()
    if state_ids:
        placeholders = ",".join("?" * len(state_ids))
        related_ids.update(
            r["review_id"] for r in connection.execute(
                f"SELECT DISTINCT review_id FROM review_state_items WHERE state_item_id IN ({placeholders})",
                state_ids,
            ).fetchall()
        )
    if question_ids:
        placeholders = ",".join("?" * len(question_ids))
        related_ids.update(
            r["review_id"] for r in connection.execute(
                f"SELECT DISTINCT review_id FROM review_questions WHERE question_id IN ({placeholders})",
                question_ids,
            ).fetchall()
        )
    related_ids.discard(review_id)
    if not related_ids:
        return []
    placeholders = ",".join("?" * len(related_ids))
    rows = connection.execute(
        f"SELECT id, review_type, decision_question FROM review_issues "
        f"WHERE status='open' AND project_id=? AND id IN ({placeholders}) ORDER BY created_at, id",
        [project_id_of(connection), *related_ids],
    ).fetchall()
    return [dict(row) for row in rows]


def list_reviews(connection: Connection, status: str = "open") -> list[dict]:
    """Return each Review exactly once, even when multiple Evidence items are linked.

    Ordering is the single shared consequentiality ranking every consumer
    (Workspace's attention list, Open Items, and Ask's deterministic starter
    answers) inherits by taking the first N reviews returned here -- none of
    them re-rank independently. Open Reviews follow DEC-027's impact order
    (_impact_key): blocking Question, then at risk, then changes to existing
    items, then the rest. At-risk Reviews were first from 2026-09-07, after
    live QA found one pushed out of a `.slice(0, N)` cut by older,
    lower-stakes Reviews; they still rank above every ordinary change.
    """
    connection.row_factory = sqlite3.Row
    rows = connection.execute(
        "SELECT r.* FROM review_issues r WHERE r.status=? AND r.project_id=? "
        "ORDER BY (r.review_type='state_at_risk') DESC, r.created_at, r.id",
        (status, project_id_of(connection)),
    ).fetchall()
    result = []
    for row in rows:
        item = dict(row)
        evidence_rows = connection.execute(
            "SELECT e.id, e.content, e.source_type, e.source_name, e.submitted_at "
            "FROM evidence e JOIN review_evidence re ON re.evidence_id=e.id "
            "WHERE re.review_id=? ORDER BY e.submitted_at DESC, e.id DESC",
            (row["id"],),
        ).fetchall()
        item["evidence_items"] = [dict(e) for e in evidence_rows]
        latest = evidence_rows[0] if evidence_rows else None
        # Backward-compatible singular fields used by the current frontend.
        item["evidence_id"] = latest["id"] if latest else None
        item["evidence_content"] = latest["content"] if latest else None
        item["evidence_source_type"] = latest["source_type"] if latest else None
        item["proposals"] = [dict(p) for p in connection.execute(
            "SELECT * FROM proposed_state_changes WHERE review_id=? ORDER BY created_at, id", (row["id"],)
        )]
        # E-04: set when accepting or adjusting this Review would be refused because its item changed or was removed.
        item["stale_reason"] = stale_reason(connection, item["proposals"])
        item["affected_state_items"] = [dict(s) for s in connection.execute(
            "SELECT s.id, s.topic, s.statement, s.version, s.status FROM current_state_items s "
            "JOIN review_state_items rs ON rs.state_item_id=s.id WHERE rs.review_id=? ORDER BY s.id",
            (row["id"],),
        )]
        item["resolves_question_ids"] = [q["question_id"] for q in connection.execute(
            "SELECT question_id FROM review_questions WHERE review_id=? ORDER BY question_id", (row["id"],)
        ).fetchall()]
        item["related_open_reviews"] = _related_open_review_refs(
            connection,
            review_id=row["id"],
            state_ids=[s["id"] for s in item["affected_state_items"]],
            question_ids=item["resolves_question_ids"],
        )
        if item["review_type"] == "open_question":
            item["question_to_create"] = question_proposal_read_model(connection, row["id"])
        result.append(item)
    if status == "open":
        result.sort(key=lambda item: _impact_key(connection, item))
    return result


def _impact_key(connection: Connection, item: dict) -> tuple:
    """#679 / DEC-027: answers or links a blocking Question, then at risk, then removes or changes an existing
    item, then the rest; within a tier, more Current State items first, then oldest. The SQL order above (created_at,
    id) breaks the remaining ties, since the sort is stable."""
    question_ids = list(item.get("resolves_question_ids") or [])
    linked = (item.get("question_to_create") or {}).get("existing_question_id")
    if linked:
        question_ids.append(linked)
    blocking = bool(question_ids) and connection.execute(
        f"SELECT 1 FROM questions WHERE blocking=1 AND status='open' AND id IN ({','.join('?' for _ in question_ids)}) LIMIT 1",
        tuple(question_ids),
    ).fetchone() is not None
    proposals = item.get("proposals") or []
    changes_existing = any((p.get("operation") or "update") in ("update", "retire") and p.get("state_item_id") for p in proposals)
    tier = 0 if blocking else 1 if item["review_type"] == "state_at_risk" else 2 if changes_existing else 3
    touched = {s["id"] for s in item.get("affected_state_items") or []} | {p["state_item_id"] for p in proposals if p.get("state_item_id")}
    return (tier, -len(touched))


# Extension point (#502): the Review list as presented to people -- API
# responses and Ask -- as opposed to the raw rows above, which draft assembly,
# confirmation and provenance keep using. baseline_composition adds
# baseline_review_visibility's layer, which hides routine Starting State creates
# while a project is in Baseline Setup. Read by api_core and ask_service, which
# both import it under their historical name ``list_reviews``.
list_presented_reviews = ExtensionPoint("review_service.list_presented_reviews", list_reviews)


def list_history(connection: Connection) -> list[dict]:
    """Return accepted State transitions with the Review/Evidence provenance needed by History UI.

    p.proposed_statement is aliased separately from h.new_statement: for an
    accepted_as_adjusted transition (#106), new_statement is the human's
    final approved wording, while ai_proposed_statement is the AI's original
    proposal -- provenance, not an alternate current value. They are equal
    for an ordinary (non-adjusted) transition.
    """
    connection.row_factory = sqlite3.Row
    rows = connection.execute(
        "SELECT h.*, p.review_id, p.rationale AS proposal_rationale, p.proposed_statement AS ai_proposed_statement, "
        "r.decision_question, r.why_consequential, r.resolution, r.resolution_note "
        "FROM history_transitions h "
        "JOIN proposed_state_changes p ON p.id=h.proposed_change_id "
        "JOIN review_issues r ON r.id=p.review_id "
        "WHERE r.project_id=? "
        "ORDER BY h.changed_at DESC, h.id DESC",
        (project_id_of(connection),),
    ).fetchall()
    result = []
    for row in rows:
        item = dict(row)
        evidence_rows = connection.execute(
            "SELECT e.id, e.content, e.source_type, e.source_name, e.submitted_at "
            "FROM evidence e JOIN review_evidence re ON re.evidence_id=e.id "
            "WHERE re.review_id=? ORDER BY e.submitted_at, e.id",
            (row["review_id"],),
        ).fetchall()
        item["evidence_items"] = [dict(e) for e in evidence_rows]
        result.append(item)
    return result


def list_project_rules(connection: Connection) -> list[dict]:
    connection.row_factory = sqlite3.Row
    rows = connection.execute(
        "SELECT id, statement AS text, COALESCE(rationale, 'Interpretation') AS category, created_at FROM project_rules WHERE status='active' AND project_id=? ORDER BY created_at, id",
        (project_id_of(connection),),
    ).fetchall()
    return [dict(row) for row in rows]


def create_project_rule(connection: Connection, rule_id: str, text: str, category: str = "Interpretation") -> dict:
    cleaned = text.strip()
    normalized = " ".join(cleaned.casefold().split())
    for existing in list_project_rules(connection):
        if " ".join(existing["text"].casefold().split()) == normalized:
            return existing
    connection.execute(
        "INSERT INTO project_rules(id, statement, rationale, status, project_id) VALUES (?, ?, ?, 'active', ?)",
        (rule_id, cleaned, category, project_id_of(connection)),
    )
    connection.commit()
    row = connection.execute("SELECT id, statement AS text, COALESCE(rationale, 'Interpretation') AS category, created_at FROM project_rules WHERE id=?", (rule_id,)).fetchone()
    return dict(row)


def delete_project_rule(connection: Connection, rule_id: str) -> None:
    existing = connection.execute(
        "SELECT id FROM project_rules WHERE id=? AND project_id=?", (rule_id, project_id_of(connection))
    ).fetchone()
    if existing is None:
        raise ReviewNotFoundError(rule_id)
    connection.execute("UPDATE project_rules SET status='retired', retired_at=CURRENT_TIMESTAMP WHERE id=?", (rule_id,))
    connection.commit()
