import re
from pathlib import Path


FRONTEND = Path(__file__).parent.parent / "implementation-context-prototype"
# context-app.js was split into context-app-*.js (Oct 2026, pure move): the app's source
# contract covers the coordinator and the four modules it installs.
APP_FILES = ("context-app.js", "context-app-dialogs.js", "context-app-navigation.js",
             "context-app-hydration.js", "context-app-review-actions.js")


def _app_js():
    return "\n".join((FRONTEND / name).read_text(encoding="utf-8") for name in APP_FILES)


JS = _app_js()
API_JS = (FRONTEND / "context-api.js").read_text()
NOTES_VIEW_JS = (FRONTEND / "context-notes-view.js").read_text()
OPEN_ITEMS_VIEW_JS = (FRONTEND / "context-open-items-view.js").read_text()
PROJECT_VIEW_JS = (FRONTEND / "context-project-view.js").read_text()
BACKEND_SYNC_JS = (FRONTEND / "context-backend-sync.js").read_text()


def test_live_reviews_use_backend_payload_not_placeholder_values():
    # mapApiReview's own body moved to context-backend-sync.js 2026-09-12;
    # context-app.js keeps a same-name wrapper (see comment on
    # test_r81_notes_filters_share_one_date_status_search_pipeline for the
    # precedent this follows).
    assert "proposed:'Review'" not in BACKEND_SYNC_JS
    assert "unresolved:'?'" not in BACKEND_SYNC_JS
    assert "mapApiReview" in JS
    assert "affected_state_items" in BACKEND_SYNC_JS
    assert "proposed_changes" not in BACKEND_SYNC_JS or "proposals" in BACKEND_SYNC_JS


def test_live_review_resolution_calls_backend_and_refreshes_state():
    assert "/api/reviews/${encodeURIComponent(reviewId)}/resolve" in API_JS
    assert "syncApiState(result.state||[])" in JS


def test_question_answers_are_linked_to_backend_review_authority():
    assert "question_response:${q.id}" in JS
    assert "resolvesQuestionIds" in JS and "review_questions" in (Path(__file__).parent / "review_service.py").read_text()


def test_analysis_modal_is_not_dismissible():
    assert "closeButton.disabled=!!state.isAnalyzing" in JS
    assert "e.target===overlay && !state.isAnalyzing" in JS
    assert "e.key==='Escape'&&!overlay.hidden && !state.isAnalyzing" in JS


def test_backend_state_and_reviews_rehydrate_after_refresh():
    assert "function hydrateBackend" in JS
    assert "/api/reviews?status=${encodeURIComponent(status)}" in API_JS


def test_retire_review_does_not_render_undefined_statement():
    assert "Retire: ${p.proposed_statement}" not in BACKEND_SYNC_JS
    assert 'Retire current understanding' in BACKEND_SYNC_JS


def test_backend_state_sync_reconciles_retired_items():
    assert 'const activeIds=new Set' in BACKEND_SYNC_JS
    assert "if(!activeIds.has(k.id)) k.state='retired'" in BACKEND_SYNC_JS
    assert 'k.backendManaged=true' in BACKEND_SYNC_JS


def test_backend_review_results_are_upserted_not_blindly_appended():
    assert "function upsertBackendReview" in JS
    assert "apiReviews.forEach(r=>{r.evidenceId=noteId; upsertBackendReview(r);});" in JS
    assert "hydrateBounceFromApi" not in JS


def test_hydration_reconciles_stale_backend_reviews():
    assert "function replaceBackendOpenReviews" in JS
    assert "replaceBackendOpenReviews(openItems);" in JS


def test_frontend_hides_superseded_proposals_from_open_review_card():
    assert "const proposals=(r.proposals||[]).filter(p=>!p.status || p.status==='pending');" in BACKEND_SYNC_JS


def test_notes_rehydrate_complete_evidence_archive_with_date_filters():
    assert "/api/evidence" in API_JS
    assert "function syncApiEvidence" in JS
    assert "notesDateFilter" in JS
    assert "data-date-filter" in JS


def test_history_rehydrates_backend_transitions_with_source_notes():
    assert "/api/history" in API_JS
    assert "function syncApiHistory" in JS
    assert "Source notes ·" in JS


def test_project_is_rendered_as_document_outline_not_area_card_dashboard():
    # Project page rendering moved to context-project-view.js 2026-09-06.
    assert "project-document" in PROJECT_VIEW_JS
    assert "project-outline-section" in PROJECT_VIEW_JS
    assert "project-area-cards" not in JS and "project-area-cards" not in PROJECT_VIEW_JS


def test_project_subnav_scrolls_existing_document_without_rerender():
    assert "if(state.view!=='project-overview'){state.view='project-overview';render();" in JS
    assert "else{updateNav();updateProjectSubnavActive(target);scrollProjectTarget(target);}" in JS
    # Scope this to the project-jump handler itself (not the whole file) so an
    # unrelated setTimeout added anywhere else in JS can't produce a false
    # failure here: the handler should scroll via requestAnimationFrame /
    # scrollProjectTarget, not an arbitrary setTimeout delay.
    project_jump_handler = JS.split("const projectJump=e.target.closest('[data-project-jump]');", 1)[1].split("const relatedReview=", 1)[0]
    assert "setTimeout" not in project_jump_handler
    assert "updateProjectSubnavActive" in JS
    assert "aria-current','location'" in JS



def test_navigation_preserves_current_ask_session_until_explicit_new_ask():
    nav = JS.split("function navigateTo(view", 1)[1].split("function projectScrollTop", 1)[0]
    assert "state.result=null" not in nav
    assert "state.resultQuery=''" not in nav
    assert "act==='close-result'||act==='new-ask'" in JS


def test_frontend_api_base_is_runtime_configurable():
    assert "window.STATE_API_BASE" in API_JS
    assert "dataset?.apiBase" in API_JS


def test_workspace_uses_one_bootstrap_request_with_safe_fallback():
    assert "getBootstrap: () => request('/api/bootstrap')" in API_JS
    assert "const payload=await API.getBootstrap()" in JS
    assert "Workspace bootstrap unavailable; retrying individual resources." in JS


def test_open_items_action_count_includes_reviews_blockers_and_one_recheck_entry():
    # DEC-026 (#678): the bundled re-check entry counts as one item, however many items it covers.
    assert "uiPendingReviews().length+recheckEntry+openQuestions().filter(q=>q.blocking).length" in JS
    # The Open Items page header's own actionTotal moved to
    # context-open-items-view.js 2026-09-06; the workspace attention-banner
    # total below is a separate computation (workspaceAttentionHtml) and
    # stayed in context-app.js.
    assert "const actionTotal=" in OPEN_ITEMS_VIEW_JS
    # The attention banner's link text was standardized to a plain
    # "Open Items ->" (2026-09-07 Workspace redesign); the count now lives
    # only in the heading ("N items are waiting on you"), not the link.
    assert "${total} items are waiting on you" in JS
    assert 'data-view="open-items">Open Items →</button>' in JS
    # "Showing N of total" was removed 2026-09-07 (Workspace polish round):
    # redundant with "View all N ->" immediately above it in the same section.
    assert "Showing ${items.length} of ${total}" not in JS
    # A different, later fix (2026-09-07 live-testing round) reintroduced a
    # truncation note, but scoped to workspaceAttentionHtml()'s breakdown
    # line specifically -- not the same "Showing N of total" pattern this
    # removed above. That prior removal was about the Open Items page
    # header, where a nearby "View all N ->" already showed the count; the
    # attention banner has no such nearby count, and its breakdown text was
    # claiming more blocking questions than the (slot-capped) list below it
    # actually rendered -- a real mismatch, not mere redundancy. See
    # workspaceAttentionHtml()'s own comment and
    # state-attention-breakdown-tests.js for the regression this guards.
    assert "more in Open Items" not in OPEN_ITEMS_VIEW_JS
    # V3.1 (#729, DEC-035): the breakdown line became three count tiles with the full totals, and the rows are
    # labelled "Next in line", so a shorter row list is never presented as the total.
    assert "attention-tile" in JS and ">Next in line<" in JS, (
        "the attention banner must give full totals in tiles and label the rows as the next ones, not the whole"
    )
    assert "const shownReviews=" not in JS


def test_provider_failure_retry_reuses_saved_evidence():
    assert "retryEvidenceAnalysis" in JS
    assert "/api/evidence/${encodeURIComponent(evidenceId)}/reanalyze" in API_JS
    assert "Retry analysis without submitting it again" in JS


def test_r8_long_project_and_open_items_scaling_contract():
    app = _app_js()
    css = (FRONTEND / "context-tool.css").read_text(encoding="utf-8")
    # The "waiting" question list's 5-item cap and topic-overlap sort moved to
    # context-open-items-view.js 2026-09-06; the click handler that flips
    # state.openQuestionsExpanded and re-renders stayed in context-app.js.
    assert "waiting.slice(0,5)" in OPEN_ITEMS_VIEW_JS
    assert "toggle-open-questions" in app
    assert "const reviewTopics=new Set(reviews.flatMap(r=>r.topics||[]));" in OPEN_ITEMS_VIEW_JS
    # Both gained extra parameters (pendingFor, history, knowledge) when they
    # moved to context-project-view.js 2026-09-06, since they can no longer
    # close over context-app.js's `state`. state.md #113 collapsed the old
    # two-tier area/subsection hierarchy (projectOutlineSection wrapping
    # per-subsection projectWikiTopic calls, each keyed by a hardcoded area
    # id) into one area-level function driven by each fact's own area_id/
    # area_name, since subsections were themselves a hardcoded-per-area
    # concept with no project-neutral equivalent.
    assert "function projectOutlineSection(area,items,pendingFor,history,view={})" in PROJECT_VIEW_JS
    assert "project-section-sticky" in PROJECT_VIEW_JS
    assert ".app-sidebar{position:sticky" in css


def test_r81_notes_filters_share_one_date_status_search_pipeline():
    # Notes filtering (date + status + search) lives in context-notes-view.js;
    # context-app.js only forwards to it via a same-name wrapper (see
    # notesUiState()/filteredNotes() there) so every existing call site is
    # unchanged. Split out 2026-09-06 as part of the context-app.js size
    # reduction -- see README's "Known debt".
    app = _app_js()
    assert "function filteredNotes(){ return NOTES_VIEW.filteredNotes(" in app
    assert "const notes=filteredNotes();" in app
    assert "function filteredNotes(notes,ui)" in NOTES_VIEW_JS
    assert "noteMatchesFilter(n,activeFilter) &&" in NOTES_VIEW_JS
    assert "noteMatchesDate(n,dateFilter) &&" in NOTES_VIEW_JS


def test_r81_multiple_reviews_default_collapsed_with_single_open_accordion():
    app = _app_js()
    # The expanded/collapsed decision per review card moved to
    # context-open-items-view.js 2026-09-06 -- expandedReviewId arrives there
    # as a plain argument (from context-app.js's state.expandedReviewId)
    # rather than being read off `state` directly, so the literal text lost
    # its "state." prefix. The click handler that mutates state.expandedReviewId
    # and the toggle-review-card action name itself stayed in context-app.js.
    assert "reviews.length===1||expandedReviewId===r.id" in OPEN_ITEMS_VIEW_JS
    assert "toggle-review-card" in app
    assert "state.expandedReviewId=state.expandedReviewId===id?null:id" in app


def test_r81_project_nav_hides_empty_sections_and_orientation_uses_state():
    # updateNav()'s empty-section check (and its own currentKnowledge()/
    # projectMetaIds copy) stayed in context-app.js. projectOrientation() and
    # the header that reads its stage/outcome moved to context-project-view.js
    # 2026-09-06.
    #
    # state.md #113: subnav area buttons and area grouping generalized away
    # from Northstar's fixed k-stage/k-outcome ids and hardcoded area keys.
    # The subnav is now (re)built from PROJECT_VIEW.visibleAreas() -- which
    # only returns areas with at least one current fact, so "hides empty
    # sections" is now inherent rather than a per-button visibility check --
    # and "Project stage"/"Project outcome" are matched by topic label so a
    # different project's own universal facts work the same way.
    app = _app_js()
    assert "PROJECT_VIEW.visibleAreas(state.data.knowledge)" in app
    assert "'project stage'" in app and "'project outcome'" in app
    assert "'project stage'" in PROJECT_VIEW_JS and "'project outcome'" in PROJECT_VIEW_JS
    assert "orientation.stage" in PROJECT_VIEW_JS and "orientation.outcome" in PROJECT_VIEW_JS


def test_r83_notes_date_filters_use_calendar_day_distance_not_timestamp_midnights():
    # Relocated to context-notes-view.js 2026-09-06 (see comment on
    # test_r81_notes_filters_share_one_date_status_search_pipeline above).
    app = _app_js()
    assert "function localCalendarKey(value)" in NOTES_VIEW_JS
    assert "function calendarDayNumber(value)" in NOTES_VIEW_JS
    assert "const age=todayDay-noteDay;" in NOTES_VIEW_JS
    assert "if(filter==='today')return age===0;" in NOTES_VIEW_JS
    assert "if(filter==='7')return age<=6;" in NOTES_VIEW_JS
    assert "if(filter==='30')return age<=29;" in NOTES_VIEW_JS
    assert "new Date().toISOString().slice(0,10)" not in NOTES_VIEW_JS


def test_r82_authoritative_review_counts_do_not_flash_fixture_values_before_hydration():
    app = _app_js()
    assert "reviewsBackendAvailable" not in app
    assert "questionsBackendAvailable" not in app
    assert "reviewsHydrated" not in app
    assert "state.backendStatus.reviews==='loaded'" in app
    # Questions dropped the analogous state.backendStatus.questions==='loaded'
    # gate (2026-09-07): it caused a real bug where Current State kept
    # showing "no open questions" even after the fast attention-only
    # hydration path had already populated real, backendManaged question
    # data -- the status flag just hadn't caught up yet, and nothing told
    # Current State to redraw when it later did (see
    # renderWorkspaceBelowGridOnly()). q.backendManaged is the correct guard
    # against flashing fixture values instead: it's only ever set true
    # inside syncApiQuestions(), never on local fixture data, so this still
    # yields [] before any real hydration, same as before.
    assert "state.data.questions.filter(q => q.status === 'open' && q.backendManaged)" in app


def test_r82_open_item_sections_are_collapsible_and_keep_attention_hierarchy():
    app = _app_js()
    css = (FRONTEND / "context-tool.css").read_text(encoding="utf-8")
    # #640 Draft 1 (Nov 8): Answered Questions is a fifth section, at the bottom and collapsed by default.
    assert "openItemSections:{reviews:false,blockers:false,drafts:true,questions:null,answered:null}" in app
    assert "toggle-open-item-section" in app
    # openItemSection()'s own default-collapse rule and the section
    # title/copy strings moved to context-open-items-view.js 2026-09-06.
    assert "(key==='questions' && count>5) || key==='answered'" in OPEN_ITEMS_VIEW_JS
    assert "Answered Questions" in OPEN_ITEMS_VIEW_JS
    assert "Needs your attention" in OPEN_ITEMS_VIEW_JS and "Blocking questions" in OPEN_ITEMS_VIEW_JS and "Draft notes" in OPEN_ITEMS_VIEW_JS and "Open questions" in OPEN_ITEMS_VIEW_JS
    # DEC-035 amendment (Paige, Nov 29): each kind of Review asks its own question above the decision buttons.
    for question in ("Should this become part of Current State?", "Should State keep tracking this concern?",
                     "Should Current State change?", "Should this be removed from Current State?",
                     "Should State track this as an open Question?"):
        assert question in OPEN_ITEMS_VIEW_JS, question
    # DEC-035 amendment (Paige, Nov 30): the related-Question offer makes keeping it the main choice.
    review_actions = (FRONTEND / "context-app-review-actions.js").read_text()
    assert '<button class="btn primary" data-action="close-dialog">Yes, keep tracking</button><button class="btn secondary" data-action="stop-question"' in review_actions
    # ... and Add Evidence states the authority rule where evidence goes in.
    dialogs = (FRONTEND / "context-app-dialogs.js").read_text()
    assert "Submitting does not change Current State.</strong> Any proposed change appears in Open Items for you to review." in dialogs
    assert ".open-items-reviews" in css and ".open-items-blockers" in css and ".open-items-drafts" in css and ".open-items-questions" in css


def test_r83_project_navigation_uses_stable_absolute_targets_without_sticky_section_motion():
    app = _app_js()
    css = (FRONTEND / "context-tool.css").read_text(encoding="utf-8")
    assert "function projectScrollTop(target)" in app
    assert "window.scrollY+el.getBoundingClientRect().top-offset" in app
    assert "window.scrollTo({top,behavior:'smooth'})" in app
    assert "function navigateTo(view" in app
    assert "scrollProjectTarget('project-top')" not in app
    assert "scrollIntoView({behavior:'smooth',block:'start'})" not in app
    assert ".project-section-sticky{position:relative" in css


def test_r84_navigation_rules_and_review_polish_contract():
    app = _app_js()
    html = (FRONTEND / "index.html").read_text(encoding="utf-8")
    assert 'class="product-name product-home" data-view="overview"' in html
    assert "function navigateTo(view" in app
    assert "data-action=\"project-settings\"" in app
    assert "API.createRule" in app and "API.deleteRule" in app
    # questionDialogHtml() and reviewCard()'s cleanReviewCopy() both moved to
    # context-open-items-view.js 2026-09-06.
    assert "Blocks: ${esc(q.blocks)}" in OPEN_ITEMS_VIEW_JS
    assert "replace(/\\*\\*/g,'')" in OPEN_ITEMS_VIEW_JS


def test_r85_integrity_and_polish_contracts():
    app = _app_js()
    api_js = (FRONTEND / "context-api.js").read_text(encoding="utf-8")
    html = (FRONTEND / "index.html").read_text(encoding="utf-8")
    # Renamed Project -> Project State -> Knowledge -> Current State (2026-09-07
    # then again same day: "Project State" made users learn a third term
    # alongside Current State, and "Knowledge" sounded like an AI knowledge base
    # and reintroduced the same two-concept problem under a new name -- Current
    # State is now the single user-facing name for the maintained project
    # understanding). The label lives directly in index.html -- context-quickwins.js
    # used to force-rewrite it at runtime specifically to avoid touching this
    # assertion; removed that indirection along with the rename.
    assert 'data-view="project-overview">Current State</button>' in html
    assert "window.scrollTo({top:0,behavior:'auto'})" in app
    # The inline n.backendManaged?'':`<button ...>Edit</button>` ternary moved
    # to context-notes-view.js 2026-09-06 (see comment on
    # test_r81_notes_filters_share_one_date_status_search_pipeline), then was
    # itself refactored into a named isEditableDraft(n) helper -- same
    # invariant (a backend-managed note never gets an Edit action), different
    # shape. Check the helper's own backendManaged guard and that the Edit
    # button is gated on it, rather than pinning the retired inline ternary.
    assert "if(n.backendManaged) return false;" in NOTES_VIEW_JS
    assert 'editable?`<button class="text-button" data-action="edit-note"' in NOTES_VIEW_JS
    assert "getDrafts" in api_js and "createDraft" in api_js and "updateDraft" in api_js and "deleteDraft" in api_js
    assert "setQuestionBlocking" in api_js and "What does this block?" in app
    # notesFilterSummary() moved to context-notes-view.js 2026-09-06.
    assert "Showing <strong>${notes.length}</strong> of ${totalCount} notes" in NOTES_VIEW_JS
    assert "Search history" in app and "historyResultCount" in app
    assert "Rules apply to future analysis. Existing Reviews are not reinterpreted automatically." in app
    # project-maintained-facts moved to context-project-view.js 2026-09-06.
    # The header's "N current facts" count and "Current project" eyebrow were
    # deliberately removed 2026-09-07 (UX review batch, item 14): Current
    # State reads as a reference document, not an operational dashboard stat.
    assert "project-maintained-facts" in PROJECT_VIEW_JS
    assert "current facts" not in PROJECT_VIEW_JS
    assert "backendStatus" in app and "temporarily unavailable" in app


def test_r86_notes_link_into_review_and_history_workflow():
    app = _app_js()
    # reviewIds:open.map(...) moved to context-backend-sync.js's syncApiEvidence
    # 2026-09-12, alongside the rest of the backend mapping/sync layer.
    assert "data-action=\"open-note-reviews\"" in app
    assert "reviewIds:open.map(r=>r.id)" in BACKEND_SYNC_JS
    assert "state.expandedReviewId=ids[0]" in app
    assert "data-action=\"open-note-history\"" in app
    assert "historyEvidenceId" in app
    assert "From note:" in app


def test_r86_demo_history_is_real_provenance_not_frontend_fixture_rows():
    seed = (Path(__file__).parent / "seed_demo.py").read_text(encoding="utf-8")
    assert "HISTORY_SCENARIOS" in seed
    assert "INSERT INTO review_issues" in seed
    assert "INSERT INTO proposed_state_changes" in seed
    assert "INSERT INTO history_transitions" in seed
    assert "demo_history" in seed


def test_r861_client_hydration_never_recreates_missing_fixture_questions():
    app = _app_js()
    seed = (Path(__file__).parent / "seed_demo.py").read_text(encoding="utf-8")
    assert "bootstrapFixtureQuestions" not in app
    assert "syncApiQuestions(payloadOf(byKey.questions).items||[])" in app
    assert "INSERT INTO questions" in seed


def test_r861_grounded_ask_module_and_release_assets_are_self_contained():
    ask = (FRONTEND / "context-ask.js").read_text(encoding="utf-8")
    html = (FRONTEND / "index.html").read_text(encoding="utf-8")
    assert "window.STATE_ASK" in ask

    # All State-owned JS/CSS assets use one release token so a deployment cannot
    # accidentally serve a mix of old and new frontend files from cache.
    # context-tool.css's ?v=TOKEN is a literal string in the HTML, but the JS
    # files are assembled at runtime (file+'?v='+v) rather than ever appearing
    # as a literal "file.js?v=TOKEN" substring -- a plain regex scan for that
    # pattern (as this test originally did) stopped matching any JS file once
    # the loader moved to that array+forEach shape, without the token itself
    # ever actually drifting. Check the CSS literal and the JS loader's `v`
    # variable agree, then check the loader's own file-list array separately.
    css_versions = set(re.findall(r"context-tool\.css\?v=([\w.-]+)", html))
    js_version_match = re.search(r"var v='([\w.-]+)'", html)
    assert css_versions and js_version_match, "index.html no longer cache-busts its assets"
    assert css_versions == {js_version_match.group(1)}, \
        f"CSS and JS release tokens have drifted apart: {css_versions} vs {js_version_match.group(1)}"

    file_list_match = re.search(r"\[('context-[^\]]+)\]\.forEach", html)
    assert file_list_match, "could not find the JS loader's file list in index.html"
    referenced = set(re.findall(r"'([\w.-]+\.js)'", file_list_match.group(1)))
    assert {"context-ask.js", "context-app.js", "context-history.js", "context-ask-controls.js"} <= referenced

    for name in referenced:
        assert (FRONTEND / name).exists(), f"{name} is referenced but does not exist"
    assert (FRONTEND / "context-tool.css").exists()


def test_r95_workspace_attention_has_a_fast_independent_load_path():
    api_client = (FRONTEND / "context-api.js").read_text(encoding="utf-8")
    app = _app_js()
    api_server = (Path(__file__).parent / "api.py").read_text(encoding="utf-8")
    assert "getAttention: () => request('/api/attention')" in api_client
    assert "API.getAttention().then" in app
    assert '@app.get("/api/attention")' in api_server


def test_r19_project_summary_and_modal_actions_stay_compact():
    app = _app_js()
    # project-fact-count was deliberately removed 2026-09-07 (UX review
    # batch, item 14) along with the header's fact count.
    #
    # state.md #113: the "Current direction" bullet chips (current-direction-
    # list) were themselves removed, not relocated -- their labeling
    # (Pilot/Guardrail/Focus) was Northstar phrase-matching with no
    # project-neutral equivalent, and Stage/Outcome in the header meta list
    # already cover the "universal current direction" concept the issue asks
    # to keep.
    assert 'class="project-fact-count"' not in PROJECT_VIEW_JS
    assert 'class="current-direction-list"' not in PROJECT_VIEW_JS
    assert 'data-action="close-dialog">Done' not in app
    assert 'data-action="close-dialog">Done' not in PROJECT_VIEW_JS


def test_r861_repository_has_one_obvious_deploy_backend():
    repo = Path(__file__).parent.parent
    render = (repo / "render.yaml").read_text(encoding="utf-8")
    assert "rootDir: state-project-complete" in render
    assert not (repo / "api.py").exists()
    assert (repo / "state-project-complete" / "api.py").exists()


def test_r9_ask_vertical_slice_has_dedicated_module_and_backend_endpoint():
    frontend = Path(__file__).parent.parent / "implementation-context-prototype"
    app = (frontend / "context-app.js").read_text(encoding="utf-8")
    api_js = (frontend / "context-api.js").read_text(encoding="utf-8")
    ask_js = (frontend / "context-ask.js").read_text(encoding="utf-8")
    html = (frontend / "index.html").read_text(encoding="utf-8")
    backend = (Path(__file__).parent / "api.py").read_text(encoding="utf-8")
    assert "context-ask.js" in html
    assert "ask: (query, previousAnswer = null, signal)" in api_js
    assert "@app.post(\"/api/ask\")" in backend
    # state.md #115: ASK?.canHandle(raw,previousLive) belonged to context-app.js's
    # submitAsk(), the legacy no-backend Ask pipeline from before the live Ask
    # State drawer existed -- deleted as dead code, unreachable from any live
    # UI. The drawer's own runAsk() (context-product-polish.js) calls the
    # backend directly; it has no canHandle-style gate to assert on.
    assert "Meeting brief" in ask_js
    # The "Related open items" footer was hidden as redundant on Sept 10 (Ask already links each cited record inline)
    # and deleted on Nov 6 (Paige), with the hidden "Grounded in State's project record" box.
    assert "Related open items" not in ask_js
    assert "ask-state-actions" not in ask_js
    assert "Review →" in ask_js
    assert "Blocks: " in ask_js
    assert "data-action=\"new-ask\"" in ask_js


def test_dialog_visibility_has_one_source_of_truth():
    app = _app_js()
    css = (FRONTEND / "context-tool.css").read_text(encoding="utf-8")
    html = (FRONTEND / "index.html").read_text(encoding="utf-8")
    assert 'id="overlay" hidden' in html
    assert "overlay.hidden=false" in app
    assert "overlay.hidden=true" in app
    assert "is-open" not in app
    assert ".overlay.is-open" not in css
    assert ".overlay[hidden]{display:none!important}" in css


def test_r16_release_hardening_removes_control_chars_and_keeps_word_boundary_routing():
    app = _app_js()
    assert "\x08" not in app
    # The old approved/confirmed/decided/... heuristic (any past-tense word
    # plus a topic word) was replaced 2026-09-07 after live QA found it
    # misrouted plain questions like "Did Security confirm retention terms?"
    # into the update-Evidence dialog. The successor only routes to that
    # dialog on explicit update intent, and only when the input doesn't
    # already look like a question -- this asserts the new regex's word
    # boundaries are still intact rather than pinning the retired one.
    assert "\\b(add (this|that|it)|please add|update (the )?(current )?state|record (this|that)|please record|note that|for the record|log (this|that))\\b" in app
    # state.md #115: the wantsHistory/topic-scoped regex this line used to
    # pin belonged to structuredAskResult(), part of the legacy no-backend
    # Ask fallback layer deleted as dead code (unreachable from any live
    # UI) -- there is no live equivalent to assert on in its place.


def test_r16_mobile_workspace_nav_has_horizontal_overflow_affordance():
    # 2026-09-08: the mobile nav was consolidated from four competing
    # implementations (context-tool.css scroller rules, an inline
    # index.html override, state-mobile-fix.css, and a site-shell.js
    # MutationObserver proxy nav) into one native static nav -- see
    # .mobile-primary-nav / .mobile-subnav in index.html. context-tool.css
    # no longer owns any mobile nav layout; asserting against it here would
    # just recreate the stale-test problem this consolidation fixed.
    html = (FRONTEND / "index.html").read_text(encoding="utf-8")
    # #612 (Paige, Nov 8): the affordance is an edge fade while tabs remain off-screen (the "›" block it replaced
    # covered the edge tab's label). context-layout.js sets .has-more-right; behaviour is checked in
    # test_state_mobile_targets_browser.py.
    assert '.mobile-primary-nav.has-more-right,.mobile-subnav.has-more-right{' in html
    assert "mask-image:linear-gradient" in html
    assert "has-more-right" in (FRONTEND / "context-layout.js").read_text(encoding="utf-8")
    assert "overflow-x:auto" in html
    assert 'class="mobile-primary-nav"' in html
    assert 'class="mobile-subnav" id="mobileProjectSubnav" hidden' in html


def test_followup_rendering_obeys_payload_mode_and_preserves_previous_answer_state():
    ask = (FRONTEND / "context-ask.js").read_text()
    app = _app_js()
    assert "followup_mode:'new'" in ask
    # state.md #115: payload?.followup_mode and visiblePrevious belonged to
    # context-app.js's submitAsk(), which tracked a previous answer across
    # asks to support append-vs-replace followup rendering. Deleted as dead
    # code (unreachable from any live UI, per this module's own comment
    # next to STATE_ASK_TEST_API). The live Ask State drawer
    # (context-product-polish.js's runAsk()) always passes previousLive=null
    # to ASK.submit/submitStream -- it does not thread followup context
    # through this module at all -- so the "stale answer during loading"
    # regression this test used to also guard against in context-app.js
    # cannot recur here; it never shows a previous answer during loading in
    # the first place. context-ask.js's own followup rendering (used by the
    # drawer) is covered by state-ask-followup-tests.js.
    assert "raw.resolution==='updated' && source.startsWith('question_response:')" not in app



def test_731_resubmit_still_being_analyzed_does_not_claim_evidence_was_added():
    # #731 (Paige, Nov 30): an idempotent replay of a note still being analyzed gets its own copy, not "Evidence added".
    assert "if(result?.idempotent_replay&&result.processing_status==='pending'){" in JS
    assert "This note is already saved and still being analyzed. Check Notes or Open Items in a moment." in JS


def test_state_evals_page_bar_has_no_duplicate_brand():
    # Nov 30: the shared site header carries the brand; the page bar keeps only the Project Health buttons.
    html = (FRONTEND.parent / "state-evals.html").read_text()
    assert 'class="page-brand"' not in html
    assert "Run AI evals in Project Health" in html and "Back to Project Health" in html
