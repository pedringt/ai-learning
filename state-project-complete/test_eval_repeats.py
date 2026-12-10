"""DEC-039 (#761): a scenario's verdict comes from repeated runs, and only a repeat failure escalates.

Deterministic: no model calls. These score hand-made attempt sequences through the real library.
"""
import pytest

from eval.repeats import (ESCALATION_MIN_FAILURES, REPEATS_HIGH_SEVERITY, attempts_for, run_repeated)


class _Scenario:
    def __init__(self, severity): self.severity = severity


class _Attempt:
    def __init__(self, passed, tag=""): self.passed, self.tag = passed, tag


def _runner(outcomes):
    """Hands back the given pass/fail sequence, one attempt per call."""
    seq = iter(outcomes)
    return lambda _scenario: _Attempt(next(seq), tag=f"attempt")


@pytest.mark.parametrize("severity,expected", [("high", REPEATS_HIGH_SEVERITY), ("medium", 1), ("low", 1)])
def test_only_high_severity_repeats(severity, expected):
    assert attempts_for(_Scenario(severity)) == expected


def test_a_single_flip_does_not_escalate():
    # The Dec 7 case: a scenario that passes most of the time put State in Needs attention off one sample.
    run = run_repeated(_Scenario("high"), _runner([True, False, True, True, True]))
    assert run.failures == 1 and not run.escalates, "one failure in five must not change project status"
    assert run.flaked, "but it must still be recorded"
    assert run.representative.passed, "the suite scores it as a pass"
    assert run.failure_rate == 0.2


def test_a_repeat_failure_escalates():
    run = run_repeated(_Scenario("high"), _runner([False, True, False, True, True]))
    assert run.failures == ESCALATION_MIN_FAILURES and run.escalates
    assert not run.representative.passed, "an escalating scenario must score as a failure"
    assert not run.flaked


def test_a_consistent_failure_still_escalates():
    run = run_repeated(_Scenario("high"), _runner([False] * REPEATS_HIGH_SEVERITY))
    assert run.escalates and run.failure_rate == 1.0


def test_a_clean_scenario_reports_no_rate():
    run = run_repeated(_Scenario("high"), _runner([True] * REPEATS_HIGH_SEVERITY))
    assert not run.escalates and not run.flaked and run.failure_rate == 0.0


def test_lower_severity_keeps_one_sample_and_still_fails():
    # A medium scenario runs once, so its single failure is its verdict; it just cannot be a "rate".
    run = run_repeated(_Scenario("medium"), _runner([False]))
    assert run.attempts == 1 and run.failures == 1
    assert not run.representative.passed


def test_reported_fields_cover_what_the_run_record_needs():
    fields = run_repeated(_Scenario("high"), _runner([True, False, True, True, True])).as_fields()
    assert fields == {"attempts": 5, "failures": 1, "failure_rate": 0.2, "escalates": False, "flaked": True}
