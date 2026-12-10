"""DEC-039 (Paige, Dec 9, #761): a scenario's result comes from repeated runs, not one model call.

Why this exists: on Dec 7 Project Health reported State as needing attention because of a scenario that
passes about 90% of the time, while a real scorer defect (#759) and a real behaviour gap (#712) sat
unreported in the same suite because they happened not to fire that night. Four scenarios were measured
flipping on unchanged code in one day. One sample was deciding a project-level status it could not support.

The rule: high-severity scenarios run `REPEATS_HIGH_SEVERITY` times, and a scenario only counts as failing
-- which is what moves State to "Needs attention" -- when it fails `ESCALATION_MIN_FAILURES` or more of them.
A single flip is still recorded and visible as a rate; it just no longer changes the project's status.

`DEC-008` already measured baseline decomposition as rates over repeated runs for the same reason.
RELEASE.md's unsafe-direction gate is untouched by this.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

REPEATS_HIGH_SEVERITY = 5
ESCALATION_MIN_FAILURES = 2


def attempts_for(scenario: Any) -> int:
    """How many times to run this scenario. Lower severities keep a single sample: repeating them costs
    calls without changing a status they cannot move on their own."""
    return REPEATS_HIGH_SEVERITY if getattr(scenario, "severity", "medium") == "high" else 1


@dataclass(frozen=True)
class RepeatedRun:
    """One scenario's repeated attempts, reduced to what the rest of the pipeline needs."""
    representative: Any          # the attempt the suite metrics score (see `run_repeated`)
    attempts: int
    failures: int

    @property
    def failure_rate(self) -> float:
        return round(self.failures / self.attempts, 3) if self.attempts else 0.0

    @property
    def escalates(self) -> bool:
        """Whether this scenario should move the project's status (DEC-039)."""
        return self.failures >= ESCALATION_MIN_FAILURES

    @property
    def flaked(self) -> bool:
        """Failed, but not often enough to escalate: recorded and shown, not a status change."""
        return 0 < self.failures < ESCALATION_MIN_FAILURES

    def as_fields(self) -> dict:
        return {"attempts": self.attempts, "failures": self.failures,
                "failure_rate": self.failure_rate, "escalates": self.escalates, "flaked": self.flaked}


def run_repeated(scenario: Any, run_one: Callable[[Any], Any]) -> RepeatedRun:
    """Run `scenario` the right number of times and pick the attempt the suite metrics should score.

    The representative attempt is chosen so that the existing metrics keep working unchanged while their
    meaning becomes rate-based: a failing attempt when the scenario escalates, otherwise a passing one. So a
    scenario that failed once in five is scored as a pass by the suite, and its `failures: 1` is still
    recorded in the report. An errored attempt is kept only if nothing better exists, so a transient provider
    error does not hide a real result.
    """
    results = [run_one(scenario) for _ in range(attempts_for(scenario))]
    failed = [r for r in results if not r.passed]
    run = RepeatedRun(representative=results[0], attempts=len(results), failures=len(failed))
    if run.escalates:
        return RepeatedRun(failed[0], run.attempts, run.failures)
    passing = [r for r in results if r.passed]
    return RepeatedRun(passing[0] if passing else results[0], run.attempts, run.failures)
