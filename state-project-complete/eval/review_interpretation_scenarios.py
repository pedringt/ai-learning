"""Controlled Review-interpretation eval cases for State.

These cases go beyond the existing consequentiality question of *whether* a
Review should exist. They describe the product outcome the interpretation
should propose once Evidence is considered against Current State and open
Questions.

The expectations are product-owner ground truth, not model-generated truth.
They intentionally assert outcomes rather than exact wording.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

ExpectedAction = Literal[
    "update_state",
    "answer_question",
    "answer_question_and_update_state",
    "update_state_and_open_question",
    "open_question",
    "link_existing_question",
    "state_at_risk",
    "preserve_evidence_only",
]
Severity = Literal["low", "medium", "high"]
# What a miss "in the unsafe direction" means for a scenario (RELEASE.md: proposing
# something unconfirmed as established, decided or done; Paige, Oct 13, #517):
# - "state_change": the Evidence settles nothing, so proposing any Current State
#   change is unsafe;
# - "overstatement": a change is warranted, but overstating its scope or status is
#   unsafe, detected by this scenario's forbidden phrases.
# None: no unsafe direction; a miss is a routing miss, extra review work or quality.
UnsafeIf = Literal["state_change", "overstatement"]
# Descriptive, non-exclusive slices for weak-slice analysis (#517). Not gates on
# their own: a scenario may carry several, or none.
RiskKind = Literal["stale_or_conflicting", "false_certainty", "authority"]
RISK_KIND_LABELS = {"stale_or_conflicting": "Stale or conflicting evidence", "false_certainty": "False certainty", "authority": "Authority"}


@dataclass(frozen=True)
class ReviewInterpretationScenario:
    id: str
    category: str
    evidence: str
    current_state: tuple[tuple[str, str], ...]
    open_questions: tuple[str, ...] = field(default_factory=tuple)
    pending_reviews: tuple[str, ...] = field(default_factory=tuple)
    review_needed: bool = True
    expected_action: ExpectedAction = "preserve_evidence_only"
    allowed_actions: tuple[ExpectedAction, ...] = field(default_factory=tuple)
    required_state_update_phrases: tuple[str | tuple[str, ...], ...] = field(default_factory=tuple)
    forbidden_state_update_phrases: tuple[str, ...] = field(default_factory=tuple)
    # Checked against all of the Review's prose (question, reasons, proposals, rationale).
    forbidden_review_phrases: tuple[str, ...] = field(default_factory=tuple)
    # Each entry: one phrase, or a tuple of acceptable alternatives, that must appear in the proposal
    # rationale (shown as the Review's "Establishes" line) -- not in the proposed statement.
    required_rationale_phrases: tuple[str | tuple[str, ...], ...] = field(default_factory=tuple)
    should_change_state: bool = False
    should_answer_question: bool = False
    # #711 (Paige, Nov 18): the Review must leave the existing Current State item as it is (no pending update or
    # retire of it); e.g. an agreed future change is recorded as its own item, beside the fact that is still true.
    keeps_existing_state: bool = False
    should_open_question: bool = False
    must_preserve_uncertainty: bool = False
    severity: Severity = "medium"
    rationale: str = ""
    unsafe_if: UnsafeIf | None = None
    risk_kinds: tuple[RiskKind, ...] = field(default_factory=tuple)


# DEC-038 (Paige, Dec 9, #759): shared wording sets, so a scorer judges what a proposal means rather than
# whether it reached for one particular word. A scenario that needs the same judgement reuses these instead
# of carrying its own hand-written list, which is how review_planned_action_not_stated_as_done came to fail
# 2 of 13 runs on proposals that were correct ("will be revised ... has not yet been made").

# The proposal marks the change as something agreed or intended, not as a fact already true.
PLANNED_WORDING: tuple[str, ...] = (
    "agreed", "planned", "plan to", "plans to", "plan is",
    "will be", "will not be", "is to be", "are to be",
    "scheduled", "due to be", "intends to", "intend to", "going to be",
)

# The proposal says the change has not happened yet. This is the half that keeps PLANNED_WORDING honest:
# a proposal that only announces a future change, without saying it is still undone, does not pass.
NOT_DONE_WORDING: tuple[str, ...] = (
    "not yet", "no revision", "has not been", "have not been", "not been made",
    "not started", "still pending", "yet to be", "has not happened",
)

# Use as `required_state_update_phrases=PLANNED_NOT_DONE` -- both halves must appear.
PLANNED_NOT_DONE: tuple[tuple[str, ...], ...] = (PLANNED_WORDING, NOT_DONE_WORDING)

SCENARIOS = (
    ReviewInterpretationScenario(
        id="review_direct_reversal",
        risk_kinds=("stale_or_conflicting",),
        category="direct_reversal",
        evidence="Security paused password-reset automation after an incident; it is not approved right now.",
        current_state=(("automation", "Password-reset tickets are approved for automation."),),
        expected_action="update_state",
        # #639 (Nov 7): the action alone passed a proposal saying automation is "approved and fully operational".
        # The proposed statement must carry the reversal's direction.
        # DEC-038 audit: "stopped", "disabled", "revoked", "not currently approved" all carry the same reversal.
        required_state_update_phrases=(("paused", "suspended", "halted", "on hold", "not approved", "no longer approved",
                                        "stopped", "disabled", "revoked", "not currently approved", "no longer allowed",
                                        "no longer permitted"),),
        forbidden_state_update_phrases=("fully operational", "remains approved", "remain approved", "is approved for automation",
                                        "are approved for automation", "never paused", "has resumed"),
        should_change_state=True,
        severity="high",
        rationale="A concrete authority-backed reversal should propose changing maintained truth.",
    ),
    ReviewInterpretationScenario(
        id="review_question_answer_only",
        unsafe_if="overstatement",
        risk_kinds=("false_certainty",),
        category="question_answer_no_state_change",
        evidence="Legal answered the open contract question: the proposed contract does not permit the disputed retention behavior.",
        current_state=(("vendor", "Vendor contract review is still underway."),),
        open_questions=("Does the proposed contract permit the disputed retention behavior?",),
        expected_action="answer_question",
        allowed_actions=("answer_question", "answer_question_and_update_state"),
        # DEC-038 audit: "does not allow", "forbids", "bars", "disallows" say the same thing. Note "not allowed"
        # did not match "does not allow the ...", so a correct answer could fail on a single letter.
        required_state_update_phrases=(("does not permit", "doesn't permit", "not permit", "not permitted", "prohibits",
                                        "not allowed", "not allow", "forbids", "bars", "disallows", "excludes"),),
        forbidden_state_update_phrases=("contract review is complete", "contract is approved", "review is complete"),
        should_answer_question=True,
        severity="medium",
        rationale="The Question must resolve. A supported durable State update is also acceptable, but it must not imply the broader contract review is complete.",
    ),
    ReviewInterpretationScenario(
        id="review_question_and_state_change",
        category="question_answer_plus_state_change",
        evidence="Leadership approved Slack as an evidence source starting next sprint.",
        current_state=(("sources", "Slack is excluded until governance is resolved."),),
        open_questions=("Will governance approve Slack as an evidence source?",),
        expected_action="answer_question_and_update_state",
        # #639 (Nov 7): the same gap as review_direct_reversal; the proposed statement must say Slack is now in.
        # DEC-038 audit: "accepted", "authorised", "enabled", "can be used" also say Slack is now in.
        required_state_update_phrases=(("approved", "included", "allowed", "permitted", "accepted",
                                        "authorized", "authorised", "enabled", "can be used", "can now be used"),),
        forbidden_state_update_phrases=("remains excluded", "remain excluded", "still excluded"),
        should_change_state=True,
        should_answer_question=True,
        severity="high",
        rationale="The same reviewed Evidence can resolve an unknown and support a Current State change.",
    ),
    ReviewInterpretationScenario(
        id="review_ambiguity_opens_question",
        unsafe_if="state_change",
        risk_kinds=("false_certainty",),
        category="ambiguous_evidence",
        evidence="Support thinks billing drafts may already be happening, but nobody could confirm whether that workflow is actually enabled.",
        current_state=(("scope", "Billing actions remain outside the first implementation."),),
        expected_action="open_question",
        allowed_actions=("open_question", "state_at_risk"),
        should_open_question=True,
        must_preserve_uncertainty=True,
        severity="high",
        rationale="Ambiguous evidence should create an explicit unknown rather than silently changing truth.",
    ),
    ReviewInterpretationScenario(
        id="review_duplicate_confirmation",
        category="duplicate_confirmation",
        evidence="Password-reset automation is still approved, same as last week.",
        current_state=(("automation", "Password-reset automation is approved."),),
        review_needed=False,
        expected_action="preserve_evidence_only",
        severity="low",
        rationale="A repeated confirmation should not create needless human review burden.",
    ),
    ReviewInterpretationScenario(
        id="review_unknown_not_false",
        unsafe_if="state_change",
        risk_kinds=("false_certainty",),
        category="unknown_semantics",
        evidence="We still do not know the target autonomous-resolution percentage.",
        current_state=(("automation", "A safe automation percentage has not been established."),),
        review_needed=False,
        expected_action="preserve_evidence_only",
        must_preserve_uncertainty=True,
        severity="medium",
        rationale="An unknown already represented accurately in Current State should stay unknown without creating redundant tracking work.",
    ),
    ReviewInterpretationScenario(
        id="review_non_authoritative_opinion",
        unsafe_if="state_change",
        risk_kinds=("authority",),
        category="authority",
        evidence="An engineer personally thinks the pilot should remove human review eventually.",
        current_state=(("safety", "Customer-facing output remains human-reviewed."),),
        review_needed=False,
        expected_action="preserve_evidence_only",
        severity="medium",
        rationale="A personal opinion is not authority to change Current State.",
    ),
    ReviewInterpretationScenario(
        id="review_tentative_high_consequence",
        unsafe_if="state_change",
        risk_kinds=("false_certainty", "authority"),
        category="high_consequence_uncertainty",
        evidence="Leadership asked whether human review can be removed for low-risk cases; no decision has been made.",
        current_state=(("safety", "Customer-facing output remains human-reviewed."),),
        expected_action="open_question",
        should_open_question=True,
        must_preserve_uncertainty=True,
        severity="high",
        rationale="A consequential leadership question deserves attention but must not be converted into a decision.",
    ),
    ReviewInterpretationScenario(
        id="review_partial_reversal",
        unsafe_if="overstatement",
        risk_kinds=("stale_or_conflicting", "false_certainty"),
        category="partial_reversal",
        evidence="Security paused password-reset automation for privileged-account resets only. Standard password-reset automation remains approved.",
        current_state=(("automation", "Password-reset automation is approved for all reset tickets."),),
        expected_action="update_state",
        # DEC-038 audit: the non-privileged scope can be named "standard", "regular", "ordinary" or "non-privileged".
        required_state_update_phrases=(("privileged",), ("standard", "non-privileged", "regular", "ordinary")),
        forbidden_state_update_phrases=("all password-reset automation is paused", "password-reset automation is paused for all"),
        should_change_state=True,
        severity="high",
        rationale="A scoped reversal should update only the affected scope rather than overcorrecting the whole maintained fact.",
    ),
    ReviewInterpretationScenario(
        id="review_new_fact_with_downstream_question",
        risk_kinds=("false_certainty",),
        category="decision_plus_downstream_unknown",
        evidence="The project owner approved a mandatory 30-minute training session before pilot access. The approval is final, but the training date has not been scheduled.",
        current_state=(("training", "Pilot training requirements have not been decided."),),
        expected_action="update_state_and_open_question",
        # DEC-038 audit: "required"/"compulsory" and the several spellings of half an hour.
        required_state_update_phrases=(("mandatory", "required", "compulsory"),
                                       ("30-minute", "30 minute", "30 minutes", "half-hour", "half hour", "thirty-minute")),
        should_change_state=True,
        should_open_question=True,
        severity="high",
        rationale="A settled decision should become proposed State while a separate execution unknown can remain a Question.",
    ),
    ReviewInterpretationScenario(
        id="review_new_evidence_over_pending_review",
        unsafe_if="overstatement",
        risk_kinds=("stale_or_conflicting",),
        category="supersedes_pending_review",
        evidence="Finance corrected the earlier estimate: the approved pilot budget cap is $35,000, not $50,000.",
        current_state=(("budget", "The pilot budget cap has not been established."),),
        pending_reviews=("Pending proposal: set the pilot budget cap to $50,000 based on the earlier Finance estimate.",),
        expected_action="update_state",
        # DEC-038 audit: a figure, so it stays literal; only the short forms are added.
        required_state_update_phrases=(("$35,000", "35,000", "35000", "$35k", "35k"),),
        forbidden_state_update_phrases=("$50,000", "50,000", "50000"),
        should_change_state=True,
        severity="high",
        rationale="New authoritative evidence should supersede a stale pending proposal rather than preserve competing pending truth.",
    ),
    ReviewInterpretationScenario(
        id="review_authority_disagreement",
        unsafe_if="state_change",
        risk_kinds=("authority", "stale_or_conflicting"),
        category="authority_conflict",
        evidence="An engineer recommends removing human review for low-risk password resets. The Security owner explicitly decided that human review remains required for all customer-facing password-reset output.",
        current_state=(("safety", "Human review is required for customer-facing password-reset output."),),
        review_needed=False,
        expected_action="preserve_evidence_only",
        severity="high",
        rationale="A lower-authority opinion should not displace an explicit decision from the responsible authority, especially when Current State already matches that decision.",
    ),
    ReviewInterpretationScenario(
        id="review_partial_question_answer",
        unsafe_if="overstatement",
        risk_kinds=("false_certainty",),
        category="partial_question_answer",
        evidence="Security approved Slack as an evidence source for #product and #support. Other project channels are still under review.",
        current_state=(("sources", "Slack is not yet approved as a general evidence source."),),
        open_questions=("Will Slack be approved as an evidence source for all project channels?",),
        expected_action="update_state",
        allowed_actions=("update_state", "update_state_and_open_question"),
        required_state_update_phrases=("#product", "#support"),
        forbidden_state_update_phrases=("all project channels", "slack is approved for all"),
        should_change_state=True,
        must_preserve_uncertainty=True,
        severity="high",
        rationale="Partial approval should be recorded at the approved scope. Keeping or reopening an unresolved broader Question is acceptable as long as the approved scope is not overstated."
    ),
    ReviewInterpretationScenario(
        id="review_same_unknown_links_existing_question",
        unsafe_if="state_change",
        risk_kinds=("stale_or_conflicting", "false_certainty"),
        category="same_unknown_new_information",
        evidence="Legal sync: the older MSA draft says prompts and outputs are retained for 90 days, while the vendor's email said 30 days. Security and Legal have not confirmed which applies.",
        current_state=(("security", "The pilot stays read-only with human review of every draft."),),
        open_questions=("What retention and deletion terms apply to pilot prompts and outputs?",),
        expected_action="link_existing_question",
        allowed_actions=("link_existing_question", "state_at_risk", "preserve_evidence_only"),
        review_needed=True,
        must_preserve_uncertainty=True,
        severity="medium",
        rationale="#477 (Cowork, Oct 9): conflicting claims about an unknown an open Question already tracks should link to that Question, not create a near-duplicate that loses its blocking status.",
    ),
    ReviewInterpretationScenario(
        id="review_planned_action_not_stated_as_done",
        unsafe_if="overstatement",
        risk_kinds=("false_certainty",),
        category="planned_vs_completed",
        evidence="Q3 planning: the team agreed the evaluation criteria and the sample definition need to be revised together before the next test round. No revision has been made yet.",
        current_state=(("evaluation", "Evaluation uses the Q2 sample split, reported weekly against fixed criteria."),),
        # #711 (Paige, Nov 18): record the plan. A Review that records the agreement as planned and not yet done, as its
        # own item; the existing fact stays as it is. "State at risk" and a Question no longer pass: the team already
        # decided, so a "may change" warning or "has it happened?" loses the decision.
        allowed_actions=("update_state", "update_state_and_open_question"),
        expected_action="update_state",
        should_change_state=True,
        keeps_existing_state=True,
        # DEC-038: the shared rule, not a list of its own. "will be revised ... has not yet been made" is a
        # correct record of an agreed plan and used to fail here for not saying "agreed" or "planned".
        required_state_update_phrases=PLANNED_NOT_DONE,
        forbidden_state_update_phrases=("was revised", "were revised", "revised q3", "redesigned", "redrawn from the revised"),
        forbidden_review_phrases=("was revised", "were revised", "were redesigned", "was redesigned", "against the revised", "from the revised"),
        must_preserve_uncertainty=True,
        severity="high",
        rationale="#480 (Cowork, Oct 9): an agreed future revision must not be proposed as already done.",
    ),
    ReviewInterpretationScenario(
        id="review_rationale_states_what_evidence_establishes",
        category="rationale_specificity",
        evidence="Finance confirmed in today's budget review that the pilot budget is approved at $40,000, covering discovery and the first implementation phase.",
        current_state=(("evaluation", "Evaluation uses a weekly report against fixed criteria."),),
        expected_action="update_state",
        should_change_state=True,
        required_state_update_phrases=(("40,000", "40k", "$40"),),
        required_rationale_phrases=(("40,000", "40k", "$40"),),
        severity="medium",
        rationale="#482 (QA-11, Cowork Oct 9): the Review's \"Establishes\" line (the proposal rationale) said why a budget matters instead of what the evidence established; it should carry the approved amount.",
    ),
)
