(() => {
  const prior = window.STATE_API;
  if (!prior) return;

  // Ongoing Evidence/reanalysis can still take time. Baseline Setup now has a
  // dedicated fast-acknowledge path that stores Evidence first and analyzes it
  // in the background, so the two-minute window is retained only as a fallback
  // for the existing synchronous routes.
  const LONG_EVIDENCE_TIMEOUT_MS = 120000;
  const BASELINE_ACK_TIMEOUT_MS = 30000;
  const BASELINE_POLL_INTERVAL_MS = 1500;
  const BASELINE_POLL_MAX_MS = 300000;
  let baselinePollGeneration = 0;

  // #731 / DEC-036: the plain message every provider failure already uses. A 503 without an evidence_id never
  // shows its raw detail (it could be configuration text from an older backend).
  const ANALYSIS_FAILED_MESSAGE = 'The analysis service could not complete this request. Please try again.';

  // #731 / DEC-036: duplicate-safe resubmission. Each distinct submission (project, source type, and the note's
  // text or the file's name/size/date) gets one idempotency key, kept until that submission succeeds. Resubmitting
  // the same note after a timeout or "Couldn't analyze" sends the same key, so the API returns the Evidence it
  // already saved instead of adding a second row. Keys are kept in sessionStorage (a hash of the submission,
  // never its text) so they survive the refresh the timeout message asks for; storage errors fall back to memory.
  const IDEMPOTENCY_STORE = 'state.evidenceIdempotency.v1';
  const IDEMPOTENCY_MAX_ENTRIES = 50;
  const IDEMPOTENCY_MAX_AGE_MS = 24 * 60 * 60 * 1000;
  let memoryKeys = {};

  function hashText(text) {
    // cyrb53: a fast, stable 53-bit string hash; this only needs to tell submissions apart, not secure them.
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const ch = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36) + ':' + text.length.toString(36);
  }

  function newIdempotencyKey() {
    try { if (window.crypto?.randomUUID) return window.crypto.randomUUID(); } catch (_) { /* fall through */ }
    return `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
  }

  function readKeys() {
    try {
      const raw = window.sessionStorage?.getItem(IDEMPOTENCY_STORE);
      if (raw) return JSON.parse(raw) || {};
    } catch (_) { /* storage unavailable: memory only */ }
    return {...memoryKeys};
  }

  function writeKeys(keys) {
    const now = Date.now();
    const kept = Object.entries(keys)
      .filter(([, entry]) => entry && now - (entry.at || 0) < IDEMPOTENCY_MAX_AGE_MS)
      .sort((a, b) => (b[1].at || 0) - (a[1].at || 0))
      .slice(0, IDEMPOTENCY_MAX_ENTRIES);
    memoryKeys = Object.fromEntries(kept);
    try { window.sessionStorage?.setItem(IDEMPOTENCY_STORE, JSON.stringify(memoryKeys)); } catch (_) { /* memory only */ }
  }

  function submissionIdentity(parts) {
    return hashText([currentProjectId(), ...parts].map(part => String(part ?? '')).join('\u0000'));
  }

  function idempotencyKeyFor(identity) {
    const keys = readKeys();
    const existing = keys[identity];
    if (existing?.key) return existing.key;
    const key = newIdempotencyKey();
    keys[identity] = {key, at: Date.now()};
    writeKeys(keys);
    return key;
  }

  function settleIdempotencyKey(identity) {
    const keys = readKeys();
    if (!(identity in keys)) return;
    delete keys[identity];
    writeKeys(keys);
  }

  // An older backend refuses the unknown field with a 422 validation list; resend once without it (as Ask does
  // for client_date), so a frontend deployed first keeps working.
  function rejectedIdempotencyField(error) {
    const detail = error?.payload?.detail;
    return error?.status === 422 && Array.isArray(detail)
      && detail.some(item => Array.isArray(item?.loc) && item.loc.includes('idempotency_key'));
  }

  // Runs one submission with its key; the key is dropped only after the submission succeeds, so any failure
  // (timeout, network error, "Saved, but not analyzed") leaves it in place for a resubmit.
  async function withIdempotencyKey(identity, send) {
    const key = idempotencyKeyFor(identity);
    const payload = await send(key);
    settleIdempotencyKey(identity);
    return payload;
  }

  function currentProjectId() {
    return document.getElementById('projectSwitcher')?.dataset?.projectId || '';
  }

  function projectHeaders(extra = {}) {
    const projectId = currentProjectId();
    return projectId ? {...extra, 'X-State-Project-Id': projectId} : extra;
  }

  function baselineIsActive() {
    return document.body.classList.contains('state-baseline-active');
  }

  async function request(path, options = {}, timeoutMs = LONG_EVIDENCE_TIMEOUT_MS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      prior.guardProjectWrite?.(options.method, path);  // #709
      response = await fetch(`${prior.base}${path}`, {
        ...options,
        headers: projectHeaders(options.headers),
        signal: controller.signal,
      });
    } catch (error) {
      if (error?.name === 'AbortError') {
        const timeoutError = new Error('This source is taking longer than expected to analyze. It may still finish on the server; refresh before submitting it again.');
        timeoutError.isTimeout = true;
        throw timeoutError;
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (prior.noteProjectUnavailable?.(payload)) throw prior.projectUnavailableError(payload.detail.project_id);
      const detail = payload?.detail;
      let message = detail?.error_details?.error_message || detail?.code || (typeof detail === 'string' ? detail : null) || `API error ${response.status}`;
      if (response.status === 503 && !detail?.evidence_id && !detail?.error_details?.error_message) message = ANALYSIS_FAILED_MESSAGE;
      const error = new Error(message);
      error.status = response.status;
      error.payload = payload;
      error.evidenceId = detail?.evidence_id || null;
      throw error;
    }
    return payload;
  }

  function isBaselineRouteMismatch(error) {
    return error?.status === 409 && error?.payload?.detail?.code === 'baseline_not_active';
  }

  function notifyBaselineSettled() {
    window.STATE_ASK_TEST_API?.hydrateBackend?.();
    document.dispatchEvent(new Event('state-project-record-changed'));
  }

  function pollBaselineUntilSettled(projectId) {
    const generation = ++baselinePollGeneration;
    const startedAt = Date.now();

    const tick = async () => {
      if (generation !== baselinePollGeneration) return;
      if (!projectId || currentProjectId() !== projectId || !baselineIsActive()) return;
      if (Date.now() - startedAt > BASELINE_POLL_MAX_MS) return;

      try {
        const summary = await request('/api/baseline/draft', {}, BASELINE_ACK_TIMEOUT_MS);
        if (generation !== baselinePollGeneration || currentProjectId() !== projectId) return;
        const processing = summary?.counts?.processing_evidence || 0;
        if (processing > 0) {
          setTimeout(tick, BASELINE_POLL_INTERVAL_MS);
          return;
        }
        notifyBaselineSettled();
      } catch (error) {
        // Polling is only a presentation convenience. Evidence is already
        // durable, so a transient read failure must never cause a second write.
        if (generation !== baselinePollGeneration || currentProjectId() !== projectId) return;
        setTimeout(tick, BASELINE_POLL_INTERVAL_MS);
      }
    };

    setTimeout(tick, BASELINE_POLL_INTERVAL_MS);
  }

  function afterBaselineAck(payload) {
    const projectId = currentProjectId();
    document.dispatchEvent(new CustomEvent('state-baseline-analysis-started', {
      detail: {evidenceId: payload?.evidence_id || null},
    }));
    // context-app temporarily assumes a zero-Review response means analysis is
    // finished. Rehydrate immediately so the authoritative pending Evidence
    // status replaces that optimistic local label while background work runs.
    setTimeout(() => window.STATE_ASK_TEST_API?.hydrateBackend?.(), 0);
    pollBaselineUntilSettled(projectId);
    return payload;
  }

  async function postJsonEvidence(path, content, sourceType, key, timeoutMs) {
    const send = withKey => request(path, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({content, source_type: sourceType, ...(withKey ? {idempotency_key: key} : {})}),
    }, timeoutMs);
    try {
      return await send(true);
    } catch (error) {
      if (!rejectedIdempotencyField(error)) throw error;
      return send(false);
    }
  }

  async function submitEvidence(content, sourceType = 'manual_note') {
    return withIdempotencyKey(submissionIdentity(['text', sourceType, content]), async key => {
      if (baselineIsActive()) {
        try {
          const payload = await postJsonEvidence('/api/baseline/evidence', content, sourceType, key, BASELINE_ACK_TIMEOUT_MS);
          return afterBaselineAck(payload);
        } catch (error) {
          if (!isBaselineRouteMismatch(error)) throw error;
        }
      }
      return postJsonEvidence('/api/evidence', content, sourceType, key);
    });
  }

  async function uploadEvidence(file) {
    // Form fields the backend doesn't declare are ignored, so an older backend needs no fallback here.
    const identity = submissionIdentity(['file', file?.name, file?.size, file?.lastModified]);
    return withIdempotencyKey(identity, async key => {
      if (baselineIsActive()) {
        const baselineBody = new FormData();
        baselineBody.append('file', file);
        baselineBody.append('idempotency_key', key);
        try {
          const payload = await request('/api/baseline/evidence/upload', {
            method: 'POST',
            body: baselineBody,
          }, BASELINE_ACK_TIMEOUT_MS);
          return afterBaselineAck(payload);
        } catch (error) {
          if (!isBaselineRouteMismatch(error)) throw error;
        }
      }
      const body = new FormData();
      body.append('file', file);
      body.append('idempotency_key', key);
      return request('/api/evidence/upload', {method: 'POST', body});
    });
  }

  function retryEvidenceAnalysis(evidenceId) {
    return request(`/api/evidence/${encodeURIComponent(evidenceId)}/reanalyze`, {method: 'POST'});
  }

  window.STATE_API = Object.freeze({
    ...prior,
    submitEvidence,
    uploadEvidence,
    retryEvidenceAnalysis,
  });

  window.STATE_EVIDENCE_RESILIENCE_TEST_API = Object.freeze({
    LONG_EVIDENCE_TIMEOUT_MS,
    BASELINE_ACK_TIMEOUT_MS,
    BASELINE_POLL_INTERVAL_MS,
    BASELINE_POLL_MAX_MS,
    baselineIsActive,
    ANALYSIS_FAILED_MESSAGE,
    submissionIdentity,
  });
})();
