"""Database initialization for the migration-backed State schema."""

from __future__ import annotations

from pathlib import Path

from db import Connection, connect_sqlite
from project_area_scope_migration import scope_project_area_keys
from review_question_migration import extend_review_constraints

MIGRATIONS_DIR = Path(__file__).resolve().parent / "migrations"
_EXPECTED_MIGRATIONS = ("001_initial.sql", "002_add_operation_and_effective_date.sql", "003_questions.sql", "004_link_reviews_questions.sql", "005_draft_notes.sql", "006_slack_phase1.sql", "007_slack_phase2.sql", "008_slack_oauth.sql", "009_question_review_proposals.sql", "010_review_questions_evidence_source.sql", "011_review_proposal_adjustments.sql", "012_project_areas.sql", "013_projects.sql", "014_proposed_area.sql", "015_baseline_setup.sql", "016_product_analytics.sql", "017_unify_quality_eval_storage.sql", "018_model_call_metrics.sql", "019_eval_failure_details.sql", "020_project_scoped_areas.sql", "021_project_health_decisions.sql", "022_eval_scoring_version.sql", "023_project_health_claims.sql", "024_ask_withheld_units.sql", "025_project_health_investigations.sql", "026_state_confirmations.sql", "027_evidence_idempotency_key.sql")

# Migrations that rebuild a table on SQLite, so foreign-key checks are off during them and
# `PRAGMA foreign_key_check` must be clean before they commit.
_SQLITE_REBUILD_MIGRATIONS = {"009_question_review_proposals", "020_project_scoped_areas"}


def _get_migration_files() -> list[Path]:
    migrations = sorted(MIGRATIONS_DIR.glob("*.sql"))
    if tuple(path.name for path in migrations) != _EXPECTED_MIGRATIONS:
        raise RuntimeError(
            f"Migration files missing or out of order: {[p.name for p in migrations]} "
            f"vs {list(_EXPECTED_MIGRATIONS)}"
        )
    return migrations


def _remove_sql_comments(sql: str) -> str:
    """Remove comments from these simple migration files before splitting."""
    lines: list[str] = []
    in_block_comment = False
    for line in sql.splitlines():
        if in_block_comment:
            if "*/" in line:
                in_block_comment = False
                line = line.split("*/", 1)[1]
            else:
                continue
        while "/*" in line:
            before, after = line.split("/*", 1)
            if "*/" in after:
                after = after.split("*/", 1)[1]
                line = before + after
            else:
                line = before
                in_block_comment = True
                break
        if "--" in line:
            line = line.split("--", 1)[0]
        if line.strip():
            lines.append(line.rstrip())
    return "\n".join(lines)


def _migration_statements(path: Path) -> list[str]:
    sql = _remove_sql_comments(path.read_text(encoding="utf-8"))
    return [statement.strip() for statement in sql.split(";") if statement.strip()]


def _normalize_review_text(value: str) -> str:
    return " ".join((value or "").split()).casefold()


def _consolidate_duplicate_open_reviews(connection: Connection) -> None:
    """Merge exact duplicate open Reviews and all of their linked records.

    Older production builds could create a new Review for the same pending
    decision when repeated Evidence arrived. This startup repair is deliberately
    conservative: only exact normalized decision-question + review-type matches
    **within the same project** are merged (#238: a Review belongs to one project,
    so identical wording in two projects is two decisions, never one).
    """
    rows = connection.execute(
        "SELECT id, project_id, review_type, decision_question, created_at FROM review_issues "
        "WHERE status='open' ORDER BY created_at, id"
    ).fetchall()
    keepers: dict[tuple[str, str, str], str] = {}
    duplicate_to_keeper: dict[str, str] = {}
    for row in rows:
        key = (row["project_id"], row["review_type"], _normalize_review_text(row["decision_question"]))
        keeper = keepers.get(key)
        if keeper is None:
            keepers[key] = row["id"]
        else:
            duplicate_to_keeper[row["id"]] = keeper

    for duplicate_id, keeper_id in duplicate_to_keeper.items():
        for evidence in connection.execute(
            "SELECT evidence_id FROM review_evidence WHERE review_id=?", (duplicate_id,)
        ).fetchall():
            connection.execute(
                "INSERT OR IGNORE INTO review_evidence(review_id, evidence_id) VALUES (?, ?)",
                (keeper_id, evidence["evidence_id"]),
            )
        for state in connection.execute(
            "SELECT state_item_id FROM review_state_items WHERE review_id=?", (duplicate_id,)
        ).fetchall():
            connection.execute(
                "INSERT OR IGNORE INTO review_state_items(review_id, state_item_id) VALUES (?, ?)",
                (keeper_id, state["state_item_id"]),
            )

        connection.execute(
            "UPDATE proposed_state_changes SET review_id=? WHERE review_id=?",
            (keeper_id, duplicate_id),
        )
        connection.execute(
            "UPDATE interpretation_records SET review_id=? WHERE review_id=?",
            (keeper_id, duplicate_id),
        )
        connection.execute(
            "UPDATE review_issues SET prior_review_id=? WHERE prior_review_id=?",
            (keeper_id, duplicate_id),
        )
        question_proposals = connection.execute(
            "SELECT id FROM proposed_questions WHERE review_id=? AND status='pending'", (duplicate_id,)
        ).fetchall()
        if question_proposals:
            connection.execute(
                "UPDATE proposed_questions SET status='superseded', decided_at=CURRENT_TIMESTAMP "
                "WHERE review_id=? AND status='pending'", (keeper_id,)
            )
        connection.execute("UPDATE proposed_questions SET review_id=? WHERE review_id=?", (keeper_id, duplicate_id))
        connection.execute("DELETE FROM review_issues WHERE id=?", (duplicate_id,))

    # Once duplicate Reviews are merged, collapse duplicate pending proposals
    # that would otherwise apply the same change twice on acceptance.
    for keeper_id in set(duplicate_to_keeper.values()):
        pending = connection.execute(
            "SELECT id, operation, state_item_id, proposed_statement, created_at "
            "FROM proposed_state_changes WHERE review_id=? AND status='pending' "
            "ORDER BY created_at DESC, id DESC",
            (keeper_id,),
        ).fetchall()
        seen: set[tuple[str, str, str]] = set()
        for proposal in pending:
            if proposal["state_item_id"] is not None:
                key = (proposal["operation"], proposal["state_item_id"], "")
            else:
                key = (
                    proposal["operation"],
                    "",
                    _normalize_review_text(proposal["proposed_statement"]),
                )
            if key in seen:
                connection.execute(
                    "UPDATE proposed_state_changes SET status='superseded', decided_at=CURRENT_TIMESTAMP "
                    "WHERE id=?",
                    (proposal["id"],),
                )
            else:
                seen.add(key)


def _install_open_review_uniqueness(connection: Connection) -> None:
    """Database backstop: one exact normalized open decision per review type, per project.

    The first version of this index (`uq_open_review_identity`) had no project_id, so an open
    Review in one project made another project's Evidence fail with a 500 when it raised the same
    Review (#238), although the application-level check (`_matching_open_review_id`) is project
    scoped. Existing databases still carry the old index, so it is dropped here; the drop and the
    create are idempotent and run on every startup.
    """
    connection.execute("DROP INDEX IF EXISTS uq_open_review_identity")
    connection.execute(
        "CREATE UNIQUE INDEX IF NOT EXISTS uq_open_review_identity_by_project "
        "ON review_issues(project_id, review_type, lower(trim(decision_question))) WHERE status='open'"
    )


def _install_evidence_immutability(connection: Connection) -> None:
    """Protect immutable Evidence fields while allowing processing_status updates."""
    if connection.is_postgres:
        connection.execute(
            """
            CREATE OR REPLACE FUNCTION state_protect_evidence_core() RETURNS trigger AS $$
            BEGIN
                IF NEW.id IS DISTINCT FROM OLD.id
                   OR NEW.content IS DISTINCT FROM OLD.content
                   OR NEW.source_type IS DISTINCT FROM OLD.source_type
                   OR NEW.supersedes_evidence_id IS DISTINCT FROM OLD.supersedes_evidence_id
                   OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at THEN
                    RAISE EXCEPTION 'Evidence core fields are immutable';
                END IF;
                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql
            """
        )
        connection.execute("DROP TRIGGER IF EXISTS evidence_core_immutable ON evidence")
        connection.execute(
            "CREATE TRIGGER evidence_core_immutable BEFORE UPDATE ON evidence "
            "FOR EACH ROW EXECUTE FUNCTION state_protect_evidence_core()"
        )
    else:
        connection.execute("DROP TRIGGER IF EXISTS evidence_core_immutable")
        connection.execute(
            """
            CREATE TRIGGER evidence_core_immutable
            BEFORE UPDATE ON evidence
            FOR EACH ROW
            WHEN NEW.id IS NOT OLD.id
              OR NEW.content IS NOT OLD.content
              OR NEW.source_type IS NOT OLD.source_type
              OR NEW.supersedes_evidence_id IS NOT OLD.supersedes_evidence_id
              OR NEW.submitted_at IS NOT OLD.submitted_at
            BEGIN
              SELECT RAISE(ABORT, 'Evidence core fields are immutable');
            END
            """
        )


def _install_slack_checkpoint_immutability(connection: Connection) -> None:
    """Slack checkpoints are immutable once created: block every UPDATE."""
    if connection.is_postgres:
        connection.execute(
            """
            CREATE OR REPLACE FUNCTION state_protect_slack_checkpoint() RETURNS trigger AS $$
            BEGIN
                RAISE EXCEPTION 'Slack checkpoints are immutable';
            END;
            $$ LANGUAGE plpgsql
            """
        )
        connection.execute("DROP TRIGGER IF EXISTS slack_checkpoint_immutable ON slack_checkpoints")
        connection.execute(
            "CREATE TRIGGER slack_checkpoint_immutable BEFORE UPDATE ON slack_checkpoints "
            "FOR EACH ROW EXECUTE FUNCTION state_protect_slack_checkpoint()"
        )
    else:
        connection.execute("DROP TRIGGER IF EXISTS slack_checkpoint_immutable")
        connection.execute(
            """
            CREATE TRIGGER slack_checkpoint_immutable
            BEFORE UPDATE ON slack_checkpoints
            BEGIN
              SELECT RAISE(ABORT, 'Slack checkpoints are immutable');
            END
            """
        )


def initialize_db(connection: Connection) -> None:
    """Apply every migration atomically and install database invariants."""
    if not isinstance(connection, Connection):
        connection = Connection(connection)
        if not connection.is_postgres:
            connection.execute("PRAGMA foreign_keys = ON")

    connection.execute(
        "CREATE TABLE IF NOT EXISTS schema_migrations "
        "(version TEXT PRIMARY KEY, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)"
    )
    connection.commit()

    rows = connection.execute("SELECT version FROM schema_migrations").fetchall()
    applied = {row["version"] for row in rows}
    # A SELECT opens a transaction in psycopg2; close it before our explicit
    # migration transaction so BEGIN has identical semantics on both backends.
    connection.commit()

    for migration_file in _get_migration_files():
        version = migration_file.stem
        if version in applied:
            continue
        rebuild_sqlite = version in _SQLITE_REBUILD_MIGRATIONS and not connection.is_postgres
        if rebuild_sqlite:
            connection.execute("PRAGMA foreign_keys = OFF")
        connection.execute("BEGIN IMMEDIATE")
        try:
            if version == "009_question_review_proposals":
                extend_review_constraints(connection)
            for statement in _migration_statements(migration_file):
                connection.execute(statement)
            if version == "020_project_scoped_areas":
                scope_project_area_keys(connection)
            connection.execute("INSERT INTO schema_migrations (version) VALUES (?)", (version,))
            if rebuild_sqlite and connection.execute("PRAGMA foreign_key_check").fetchall():
                raise RuntimeError(f"Foreign key check failed during migration {version}")
            connection.execute("COMMIT")
        except Exception:  # broad on purpose: rollback then re-raise
            connection.execute("ROLLBACK")
            raise
        finally:
            if rebuild_sqlite:
                connection.execute("PRAGMA foreign_keys = ON")

    # Install/refresh invariants outside numbered migrations so existing
    # databases receive the protection on their next startup too.
    connection.execute("BEGIN IMMEDIATE")
    try:
        _consolidate_duplicate_open_reviews(connection)
        _install_open_review_uniqueness(connection)
        _install_evidence_immutability(connection)
        _install_slack_checkpoint_immutability(connection)
        connection.execute("COMMIT")
    except Exception:  # broad on purpose: rollback then re-raise
        connection.execute("ROLLBACK")
        raise


class TestDatabase:
    def __enter__(self) -> Connection:
        self.connection = connect_sqlite(":memory:")
        initialize_db(self.connection)
        return self.connection

    def __exit__(self, exc_type, exc_val, exc_tb):
        self.connection.close()


def get_test_db() -> TestDatabase:
    return TestDatabase()
