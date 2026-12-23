"""E-03 (Dec 21 QA; Paige's decision Dec 23): a file with more text than one piece of Evidence holds is refused.

Both upload routes used to cut the text to 100,000 characters and answer "Evidence added": the model read the first
part of a long document and nobody was told. Pasted text over the same limit was already refused. Now an over-limit
file is refused with the limit in the message, and nothing is saved, on SQLite and Postgres alike.
"""
from __future__ import annotations

import pytest

from test_evidence_intake_731 import _client, _new_project, _rows, db_url  # noqa: F401  (db_url: sqlite and postgres)
from test_project_isolation import db  # noqa: F401  (fixture db_url depends on)
from upload_text import UPLOAD_MAX_CHARS, refuse_too_much_text


def _files(length: int):
    return {"file": ("long.txt", b"x" * length, "text/plain")}


def test_the_file_limit_is_the_pasted_text_limit():
    from pydantic import ValidationError
    from api_models import EvidenceInput
    EvidenceInput(content="x" * UPLOAD_MAX_CHARS)
    with pytest.raises(ValidationError):
        EvidenceInput(content="x" * (UPLOAD_MAX_CHARS + 1))
    assert UPLOAD_MAX_CHARS == 100_000


def test_text_at_the_limit_passes_and_one_character_more_is_refused():
    refuse_too_much_text("x" * UPLOAD_MAX_CHARS)
    with pytest.raises(Exception) as refused:
        refuse_too_much_text("x" * (UPLOAD_MAX_CHARS + 1))
    assert refused.value.status_code == 422 and refused.value.detail["code"] == "too_much_text"


@pytest.mark.parametrize("route", ["/api/evidence/upload", "/api/baseline/evidence/upload"])
def test_an_over_limit_file_is_refused_with_the_limit_and_nothing_is_saved(db_url, route):
    with _client(db_url) as client:
        project_id = _new_project(client) if "baseline" in route else "northstar"
        headers = {"X-State-Project-Id": project_id}
        before = len(_rows(db_url, project_id))
        response = client.post(route, files=_files(UPLOAD_MAX_CHARS + 1), headers=headers)
        assert response.status_code == 422
        detail = response.json()["detail"]
        assert detail["code"] == "too_much_text"
        message = detail["error_details"]["error_message"]
        assert "100,000 characters" in message and "100,001" in message
        assert len(_rows(db_url, project_id)) == before, "a refused file leaves no Evidence row"


def test_whitespace_around_the_text_does_not_count_toward_the_limit(db_url):
    # The routes strip the text before measuring it, as they always have.
    with _client(db_url) as client:
        response = client.post(
            "/api/evidence/upload",
            files={"file": ("padded.txt", b"\n\n" + b"x" * UPLOAD_MAX_CHARS + b"\n\n", "text/plain")},
        )
        assert response.status_code != 422 or response.json()["detail"].get("code") != "too_much_text"
