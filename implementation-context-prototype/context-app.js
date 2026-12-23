(() => {
  const D = window.PROJECT_CONTEXT_DATA;
  const API = window.STATE_API;
  const ASK = window.STATE_ASK;
  const NOTES_VIEW = window.STATE_NOTES_VIEW;
  const OPEN_ITEMS_VIEW = window.STATE_OPEN_ITEMS_VIEW;
  const PROJECT_VIEW = window.STATE_PROJECT_VIEW;
  const BACKEND_SYNC = window.STATE_BACKEND_SYNC;
  const clone = x => JSON.parse(JSON.stringify(x));
  const initial = clone(D);
  const state = {
    data: clone(D), view:'overview', result:null, resultQuery:'', askInputDraft:'', projectMenuOpen:false, refinements:[], lastScenario:null,
    addedSample:false, pendingCreated:false, reviewBannerDismissed:false, dialogReturnFocus:null, expandedNotes:new Set(), noteComposerOpen:false, editingNoteId:null, dismissedNudges:new Set(), historyTopic:null, historyEvidenceId:null, historySearch:'', notesFilter:'all', notesDateFilter:'all', notesSearch:'', isAnalyzing:false, openQuestionsExpanded:false, openQuestionIds:new Set(), expandedReviewId:null, openItemSections:{reviews:false,blockers:false,drafts:true,questions:null,answered:null}, answered:{status:'idle',items:[],nextOffset:0,generation:-1}, projectRules:[], workspaceAttentionStatus:'loading', backendStatus:{state:'loading',evidence:'loading',reviews:'loading',history:'loading',questions:'loading',rules:'loading',drafts:'loading'}, projectConfirmed:false, hydrationGeneration:0
  };

  const root = document.getElementById('viewRoot');
  // Every write of a whole view goes through here, so modules that decorate a view after it is drawn listen for
  // one event instead of watching #viewRoot with MutationObservers (Nov 5 cleanup, step 3).
  function paintView(html){
    root.innerHTML=html;
    announceView(state.view);
  }
  // Also used by the Node test harnesses, which load this file without a browser event system.
  function announceView(view){
    if(typeof CustomEvent==='function'&&document.dispatchEvent)document.dispatchEvent(new CustomEvent('state:view-rendered',{detail:{view}}));
  }
  const overlay = document.getElementById('overlay');
  const dialogBody = document.getElementById('dialogBody');
  // Modal must always start closed, independent of stale DOM/CSS state.
  overlay.hidden = true;
  dialogBody.innerHTML = '';
  document.body.classList.remove('modal-open');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = s => String(s).toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
  // No backendStatus.questions==='loaded' gate: the fast attention-only
  // hydration path (see hydrateBackend()) can populate real, backendManaged
  // question data well before the slower full bootstrap flips that status
  // flag. Gating on it made this return [] during that window even though
  // workspaceAttentionHtml() (which filters the same backendManaged data
  // directly) already showed the real count -- a real "Current State says
  // no open questions, Attention says 3 blocking" contradiction users could
  // actually see. backendManaged itself is the correct guard: it's false
  // until synced from a real API response, so pre-hydration this still
  // yields [] exactly as before.
  const openQuestions = () => API
    ? state.data.questions.filter(q => q.status === 'open' && q.backendManaged)
    : state.data.questions.filter(q => q.status === 'open');
  const pendingReviews = () => API
    ? (state.backendStatus.reviews==='loaded' ? state.data.reviews.filter(r => r.status === 'pending' && r.backendReviewId) : [])
    : state.data.reviews.filter(r => r.status === 'pending');
  const uiPendingReviews = () => pendingReviews();
  const securityUpdated = () => state.data.reviews.find(r => r.id==='r-security')?.status === 'update';
  const todayISO = () => { const d=new Date(); const pad=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
  const todayLabel = () => new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric'}).format(new Date());
  const isoValue = item => item?.dateISO || item?.createdISO || '';
  const sortDateAsc = (a,b) => isoValue(a).localeCompare(isoValue(b));
  const sortDateDesc = (a,b) => isoValue(b).localeCompare(isoValue(a));

  // Pure-move split (Oct 2026): dialogs, routing/navigation, data loading (hydration) and
  // Review decisions live in context-app-*.js, loaded just before this file. Each install()
  // receives the closure values its functions read and returns the functions this file and
  // the later modules call, under their original names. Order matters: each module only
  // receives functions from modules installed above it.
  const {showToast,showDemoHelp,showDialog,closeDialog,showProjectSettings,addDialogHtml,showAddDialog,reopenAddDialog,analyzingDialog,startAnalysisClock,stopAnalysisClock}=window.STATE_APP_DIALOGS.install({baselineSetupActive,dialogBody,esc,overlay,state});
  // #709: this tab's project no longer exists (deleted in another tab, or demo data reset). The server refused the
  // request and saved nothing; ask for a project instead of quietly opening another one. Writes stay blocked in
  // context-api.js until one is chosen.
  async function showProjectUnavailable(projectId){
    const name=(state.data.projects||[]).find(p=>p.id===projectId)?.name||state.data.project?.name||'This project';
    state.isAnalyzing=false;
    let projects=[];
    try{projects=(await API.getProjects()).items||[];state.data.projects=projects;}catch(err){console.warn('Project list unavailable.',err);}
    state.projectMenuOpen=false;updateNav();
    const choices=projects.filter(p=>p.id!==projectId).map(p=>`<button class="btn secondary" data-action="switch-project" data-project-id="${esc(p.id)}">${esc(p.name)}</button>`).join('');
    showDialog(`<span class="eyebrow">Project unavailable</span><h2 id="dialogTitle">${esc(name)} is no longer available.</h2><p>It may have been deleted, or the demo data may have been reset. Nothing was saved to another project. State won't save anything until you choose a project.</p>${choices?`<div class="dialog-actions project-unavailable-choices">${choices}</div>`:'<p>Reload the page to choose a project.</p>'}`);
  }
  document.addEventListener('state:project-unavailable',event=>{showProjectUnavailable(event.detail?.projectId);});
  const {updateNav,updateProjectSubnavActive,render,navigateTo,scrollProjectTarget}=window.STATE_APP_NAVIGATION.install({ASK,PROJECT_VIEW,announceView,esc,openQuestions,renderHistory,renderNotes,renderOpenItems,renderOverview,renderProjectOverview,root,state,uiPendingReviews});
  const {upsertBackendReview,replaceBackendOpenReviews,mapApiReview,refreshOpenReviews,formatBackendDate,sourceLabel,historyType,syncApiHistory,syncApiState,syncApiQuestions,createBackendQuestion,submitEvidence,retryEvidenceAnalysis,activateProject,hydrateBackend}=window.STATE_APP_HYDRATION.install({announceView,API,BACKEND_SYNC,renderWorkspaceAttentionOnly,renderWorkspaceBelowGridOnly,root,state,workspaceAttentionHtml,closeDialog,updateNav,render});
  const {decideReview,openAdjustDialog,executeReviewDecision,confirmReviewAdjust,bulkLeaveUnchanged}=window.STATE_APP_REVIEW_ACTIONS.install({API,OPEN_ITEMS_VIEW,clone,esc,norm,questionDialogHtml,state,todayISO,todayLabel,truncateText,showToast,showDialog,closeDialog,updateNav,render,replaceBackendOpenReviews,syncApiState,syncApiQuestions,hydrateBackend});

  // #113: "Project stage"/"Project outcome" are matched by topic label, not
  // a fixed id, so a different project's own universal facts are excluded
  // from area grouping the same way -- mirrors context-project-view.js's
  // isUniversalMeta (duplicated rather than shared: a two-line pure
  // predicate, same reasoning as this file's other small duplications of
  // that module's helpers).
  const projectUniversalTopics=new Set(['project stage','project outcome']);
  function isProjectUniversalMeta(k){ return projectUniversalTopics.has(norm(k.title||'')); }
  function currentKnowledge(area){ return state.data.knowledge.filter(k=>k.state==='current' && (!area || (!isProjectUniversalMeta(k)&&(k.projectArea||'general')===area))); }

  /* ----------------------------------------------------------------------
     Project view

     Grouping, wiki paragraphs, outline sections, and the page itself live in
     context-project-view.js (see the comment above the Notes wrappers for
     why); decorateProjectProvenance() below stays here since it patches the
     live DOM after render() rather than returning a string.
     ------------------------------------------------------------------- */

  // Reuses context-provenance.js's exposed trace-building and markup
  // functions rather than a second provenance system -- History already
  // shows "Why State treats this as current" for a focused fact, but an
  // unfamiliar user has no reason to know that's where it lives. Adds the
  // same disclosure directly on each maintained fact in Project instead.
  //
  // hasAcceptedProvenance() needs the same async bootstrap data
  // buildTrace() does, so this can't be decided synchronously inside
  // context-project-view.js's projectFact() at render time without delaying
  // the whole Project view
  // on a fetch just for this. Painting the outline immediately and
  // patching in a toggle per fact once that data resolves matches the
  // same paint-then-patch pattern already used elsewhere (e.g. Settings'
  // rules list) -- and a fact with no accepted provenance (e.g. seeded
  // baseline facts like stage/outcome) just never gets a toggle, per the
  // "skip silently, no empty state" requirement.
  let projectProvenanceDecorating=false;
  async function decorateProjectProvenance(){
    const PROV=window.STATE_PROVENANCE;
    if(!PROV?.loadProvenance||projectProvenanceDecorating||state.view!=='project-overview') return;
    projectProvenanceDecorating=true;
    try{
      const data=await PROV.loadProvenance();
      if(state.view!=='project-overview') return;
      root.querySelectorAll('.project-maintained-fact[data-state-id]').forEach(li=>{
        if(!li.isConnected||li.querySelector('.project-fact-provenance')) return;
        const trace=PROV.buildTrace(li.dataset.stateId,data);
        if(!PROV.hasAcceptedProvenance(trace)) return;
        const markup=PROV.traceMarkup(trace);
        if(!markup) return;
        const holder=document.createElement('div');
        holder.className='project-fact-provenance';
        holder.innerHTML=`<button type="button" class="text-button project-provenance-toggle" data-action="toggle-provenance" aria-expanded="false">Why this is current →</button><div class="project-provenance-body" hidden>${markup}</div>`;
        li.appendChild(holder);
        const summary=li.closest('.project-maintained-facts')?.querySelector(':scope > summary');
        if(summary&&!summary.textContent.endsWith(' · sources & history')) summary.textContent+=' · sources & history';
      });
    }catch(error){console.warn('Could not load project provenance.',error);}
    finally{projectProvenanceDecorating=false;}
  }

  function renderProjectOverview(){
    paintView(PROJECT_VIEW.render({backendState:state.backendStatus.state,projectName:state.data.project.name,knowledge:state.data.knowledge,history:state.data.history,pendingFor,recheckDays:state.data.recheckDays??null,showDates:!!state.showDates,recheckOnly:!!state.recheckOnly}));
    decorateProjectProvenance();
    requestAnimationFrame(()=>updateProjectSubnavActive());
  }
  let askStreamPaintQueued=false;
  let askStreamLastPaint=0;
  function paintStreamingAsk(){
    if(askStreamPaintQueued) return;
    askStreamPaintQueued=true;
    const paint=timestamp=>{
      if(timestamp-askStreamLastPaint<64){ requestAnimationFrame(paint); return; }
      askStreamPaintQueued=false;
      askStreamLastPaint=timestamp;
      if(!state.result?.liveAskStreaming) return;
      const target=root.querySelector('.answer-content');
      if(target && ASK?.renderStream) target.innerHTML=ASK.renderStream(state.result.liveAskStreamRaw||'',state.result.liveAskPreview||null);
      else renderOverview();
    };
    requestAnimationFrame(paint);
  }

  function liveAskLoadingHtml(){
    const preview=state.result?.liveAskPreview;
    const message=preview?.message || 'Finding relevant project context · checking Reviews and unresolved questions · shaping the useful parts.';
    const label=preview?.grounded ? 'Grounded context ready' : 'Building your briefing…';
    return `<div class="ask-live-loading${preview?.grounded?' has-grounded-preview':''}"><span class="ask-loading-mark" aria-hidden="true"></span><div><strong>${esc(label)}</strong><p>${esc(message)}</p><p class="ask-loading-note">Suggested prompts above answer instantly from what's already known -- this one runs a live check against the full project record.</p></div></div>`;
  }
  function workspaceAttentionHtml(){
    if(API && state.workspaceAttentionStatus==='loading'){
      return `<section class="workspace-attention is-loading" aria-busy="true"><div class="workspace-attention-head"><div><span class="attention-head-icon mock-icon">${workspaceIcon('loading')}</span><span class="eyebrow">Needs your attention</span><h3>Opening action items…</h3></div></div></section>`;
    }
    if(API && state.workspaceAttentionStatus==='error'){
      return `<section class="workspace-attention is-clear"><div class="workspace-attention-head"><div><span class="attention-head-icon mock-icon">${workspaceIcon('alert')}</span><span class="eyebrow">Needs your attention</span><h3>Attention items could not be loaded</h3><p>Ask still works; try Open Items again in a moment.</p></div><button class="text-button" data-action="retry-hydration">Try again →</button></div></section>`;
    }
    // #685: count exactly what the Open Items badge counts (updateNav in context-app-navigation.js):
    // pending Reviews, the bundled DEC-026 re-check entry as one item, and blocking Questions.
    const reviews=uiPendingReviews();
    const blockers=openQuestions().filter(q=>q.blocking);
    const recheckItems=PROJECT_VIEW.recheckCount(state.data.knowledge||[]);
    const items=[];
    // V3.1 (#729, DEC-035): "Next in line" shows up to 3 rows, and one row is kept for a blocking Question when
    // there is one (2 Reviews + 1 Blocking on Northstar). Other slots follow the Open Items order: Reviews, the
    // re-check entry, then blocking Questions.
    const ROWS=3, keepForBlocker=blockers.length?1:0;
    reviews.slice(0,ROWS-keepForBlocker).forEach(r=>items.push({kind:'review',id:r.id,label:'Review',title:r.summary||r.title,detail:r.whyConsequential||r.proposed||'New evidence may change Current State.'}));
    if(items.length<ROWS-keepForBlocker&&recheckItems) items.push({kind:'recheck',label:'Re-check',title:`${recheckItems} Current State ${recheckItems===1?'item needs':'items need'} a re-check`,detail:'Review in Current State.'});
    blockers.slice(0,ROWS-items.length).forEach(q=>items.push({kind:'blocker',id:q.id,label:'Blocking question',title:q.text,detail:q.blocks?`Blocks ${q.blocks}`:'A concrete dependency is waiting on this answer.'}));
    const total=reviews.length+(recheckItems?1:0)+blockers.length;
    if(!items.length){
      return `<section class="workspace-attention is-clear"><div class="workspace-attention-head"><div><span class="attention-head-icon mock-icon">${workspaceIcon('alert')}</span><span class="eyebrow">Needs your attention</span><h3>You're caught up</h3><p>Nothing currently needs a decision and no questions are blocking progress.</p></div><button class="text-button" data-view="open-items">Open Items →</button></div></section>`;
    }
    // V3.1 (#729, DEC-035): three count tiles give the full totals (the same numbers as the Open Items badge), and
    // the rows below are labelled "Next in line", so a row list shorter than the totals is never read as the whole.
    // The 2026-09-07 bug this replaces: a breakdown line that claimed totals the rows did not show.
    const tile=(kind,label,count,line)=>`<li class="attention-tile ${kind}${count?'':' is-zero'}"><span class="attention-tile-label">${label}</span><strong class="attention-tile-count">${count}</strong><span class="attention-tile-line">${line}</span></li>`;
    const tiles=`<ul class="attention-tiles" aria-label="Items that need attention, by kind">${
      tile('review','Awaiting review',reviews.length,'Evidence State has interpreted, waiting on a decision.')
    }${tile('recheck','Re-check',recheckItems?1:0,recheckItems?`1 entry · ${recheckItems} ${recheckItems===1?'item':'items'} to re-check`:'Current State items past their re-check interval appear here as one entry.')
    }${tile('blocker','Blocking questions',blockers.length,'Questions that block downstream work until answered.')}</ul>`;
    const legend='<p class="v3-legend" aria-hidden="true"><span class="v3-legend-item is-true">Treated as true</span><span class="v3-legend-item is-attention">Needs attention</span></p>';
    const rowAction=item=>item.kind==='review'?`data-action="open-specific-review" data-review-id="${esc(item.id)}"`:item.kind==='recheck'?'data-action="open-recheck-items"':`data-action="go-open-question" data-question-id="${esc(item.id)}"`;
    const rows=items.map(item=>`<button class="attention-item ${item.kind}" ${rowAction(item)}><span class="attention-item-copy"><span class="attention-row-icon ${item.kind==='blocker'?'blocker':'review'} mock-icon">${workspaceIcon(item.kind==='blocker'?'question':'review')}</span><span class="attention-kind">${esc(item.label)}</span><strong>${esc(item.title)}</strong><span>${esc(item.detail)}</span></span><span class="attention-arrow" aria-hidden="true">→</span><span class="attention-kind">${esc(item.label)}</span></button>`).join('');
    return `<section class="workspace-attention"><div class="workspace-attention-head"><div><span class="attention-head-icon mock-icon">${workspaceIcon('alert')}</span><span class="eyebrow">Needs your attention</span><h3>${total===1?'1 item is waiting on you':`${total} items are waiting on you`}</h3></div><button class="text-button" data-view="open-items">Open Items →</button></div>${tiles}${legend}<h4 class="attention-next-head">Next in line</h4><div class="attention-list">${rows}</div></section>`;
  }
  // Answers "What actually changed?" -- up to 3 meaningful recent decisions,
  // led by the substance of the change (history's `after` text), not a
  // generic "X was updated" label. Not a second History feed: no
  // filtering/search here, just a link out. Rows have no trailing arrow --
  // the whole row is already the click target.
  // Workspace card icons (#450, from context-quickwins.js decorateWorkspace). A function, not a
  // const, so it is hoisted: renderers can run before later declarations in this file execute.
  function workspaceIcon(name){
    return ({
      loading:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/></svg>',
      alert:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v6M12 17h.01"/></svg>',
      review:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h8l3 3V20H7z"/><path d="M15 3.5V7h3M10 11h5M10 14h5M10 17h3"/></svg>',
      question:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5h14v10H10l-4 3v-3H5z"/><path d="M10 9a2.2 2.2 0 1 1 3.8 1.5c-.9.8-1.8 1.1-1.8 2M12 15h.01"/></svg>',
      changed:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16 5-5 3 3 7-8"/><path d="M15 6h4v4"/></svg>',
      current:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h10a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2z"/><path d="M8 4v16M11 8h4M11 12h4M11 16h3"/></svg>',
    })[name];
  }
  function whatChangedHtml(){
    if(state.backendStatus.history!=='loaded'){
      return `<section class="workspace-recent"><div class="workspace-recent-head"><span class="eyebrow">What changed</span><button class="text-button" data-view="history">History →</button></div><p class="workspace-section-hint" role="status">${state.backendStatus.history==='error'?'Recent changes are unavailable.':'Loading recent changes…'}</p></section>`;
    }
    // 3, not matched 1:1 with Current State's 4-item cap: each entry here
    // carries an extra metadata line (topic · date) a fact-preview bullet
    // doesn't, so equal *count* isn't equal *height* -- confirmed against
    // real content, 3 rows here reads closest to 4 fact bullets (QA
    // follow-up, 2026-09-14, round 3).
    const entries=(state.data.history||[]).slice().sort(sortDateDesc).slice(0,3);
    // QA follow-up (2026-09-14): returning '' here for a project with no
    // History yet (e.g. Juniper, freshly seeded) made the whole "What
    // Changed" card vanish, leaving "Current State" alone stretched across
    // the row -- confirmed live, read as broken rather than "nothing here
    // yet." An explicit empty state keeps the two-card layout intact.
    if(!entries.length) return `<section class="workspace-recent"><div class="workspace-recent-head"><span class="section-icon changed mock-icon">${workspaceIcon('changed')}</span><span class="workspace-recent-copy"><span class="workspace-recent-title">What Changed</span><p class="workspace-section-hint">No changes recorded yet.</p></span><span class="eyebrow">What changed</span><button class="text-button" data-view="history">History →</button></div></section>`;
    const rows=entries.map(h=>{
      const date=h.date||formatBackendDate(h.changed_at);
      const topic=state.backendStatus.state==='loaded'&&h.knowledgeId?state.data.knowledge.find(k=>k.id===h.knowledgeId):null;
      const kicker=topic?`${topic.title} · ${date}`:date;
      const summary=h.after||h.type||historyType(h);
      const linkAttrs=h.knowledgeId?`data-action="view-topic-history" data-knowledge-id="${esc(h.knowledgeId)}"`:'data-view="history"';
      return `<button class="recent-update-row" ${linkAttrs}><strong>${esc(truncateText(summary,120))}</strong><span>${esc(kicker)}</span></button>`;
    }).join('');
    return `<section class="workspace-recent"><div class="workspace-recent-head"><span class="section-icon changed mock-icon">${workspaceIcon('changed')}</span><span class="workspace-recent-copy"><span class="workspace-recent-title">What Changed</span><p class="workspace-section-hint">Recent decisions and updates to the project.</p></span><span class="eyebrow">What changed</span><button class="text-button" data-view="history">History →</button></div><div class="recent-update-list">${rows}</div></section>`;
  }
  // Answers "Where does the project stand?" -- a Current State pulse across
  // three real dimensions: what's fresh (last change), how much is
  // established (decision count), and what's blocking (open questions).
  // Three genuine rows, not padding added to match What Changed's height.
  function currentStateHtml(){
    const stateLoaded=state.backendStatus.state==='loaded';
    const questionsLoaded=state.backendStatus.questions==='loaded';
    const historyLoaded=state.backendStatus.history==='loaded';
    if(state.backendStatus.state==='loading'||state.backendStatus.questions==='loading'||state.backendStatus.history==='loading'){
      return `<section class="workspace-status-card" aria-busy="true"><span class="eyebrow">Current State</span><div class="workspace-status-body"><div class="workspace-status-item"><strong class="workspace-status-value" role="status">Loading Current State…</strong><div class="workspace-status-row"><span>Opening the latest project understanding.</span></div></div></div></section>`;
    }
    const last=historyLoaded?(state.data.history||[]).slice().sort(sortDateDesc)[0]:null;
    const lastUpdated=last?(last.date||formatBackendDate(last.changed_at)):null;
    const lastTopic=stateLoaded&&last?.knowledgeId?state.data.knowledge.find(k=>k.id===last.knowledgeId):null;
    const lastLabel=lastTopic?.title||last?.type||'';
    // Current State holds facts, constraints, scope, and outcomes -- not
    // just "decisions" -- and an open Question is not necessarily blocking
    // or undecided, so this card's copy must not conflate the two. See
    // openQuestions()'s own note above and the Open Items badge (which
    // already separates blocking questions from every open one).
    const establishedCount=(state.data.knowledge||[]).filter(k=>k.state==='current').length;
    const openCount=openQuestions().length;
    const blockingCount=openQuestions().filter(q=>q.blocking).length;
    const openHeadline=!questionsLoaded?(state.backendStatus.questions==='error'?'Questions unavailable':'…'):openCount===0?'✓ No open questions':`${openCount} open question${openCount===1?'':'s'}`;
    const openSupportText=!questionsLoaded
      ? (state.backendStatus.questions==='error'?'Open questions could not be loaded.':'Loading open questions…')
      : openCount===0
      ? 'Nothing to track right now.'
      : blockingCount===0
        ? 'None are currently blocking progress.'
        : `${blockingCount} ${blockingCount===1?'is':'are'} currently blocking progress.`;
    // QA follow-up (2026-09-14): the previous bullet-list preview here
    // (checkmarked real facts, not just a count) was removed for showing
    // hardcoded Northstar text on every project -- its DOM-scraping data
    // source could never work. The card design itself was preferred over
    // the plain count that replaced it; this rebuilds it against
    // state.data.knowledge directly (already correctly project-scoped
    // everywhere else in this file), never falling back to fixed text.
    // isProjectUniversalMeta excludes "Project stage"/"Project outcome" --
    // headline framing, not itself an example of a specific fact.
    // QA follow-up (2026-09-14), round 2: the first rebuild created a bare
    // <ul class="state-fact-preview"> and left the original three status
    // rows visible, producing a tall stack of both layouts at once. Two
    // things were missed: (1) context-attention-alignment.js has its own
    // separate decorator (search "workspace-status-card" there) that only
    // activates when .state-fact-preview contains the exact structure the
    // original factPreview() built -- a <p> subtitle and a .text-button
    // Browse link inside it, which it relocates into the header (icon +
    // title + "Browse ->") -- a bare <ul> made it a no-op. (2) a CSS rule
    // (deleted along with the broken feature, restored in context-tool.css)
    // is what hides the three status-item rows once the preview exists, so
    // only the focused card -- header, subtitle, bullets -- shows.
    const previewFacts=stateLoaded?(state.data.knowledge||[]).filter(k=>k.state==='current'&&!isProjectUniversalMeta(k)).slice(0,4):[];
    // Truncated: this is a glance/preview (Browse -> reaches the full
    // text), not a place for a full-paragraph fact -- an untruncated real
    // statement can run several lines, growing this card unevenly against
    // its paired "What Changed" card (QA follow-up, 2026-09-14).
    // With facts to preview, the card's header carries the title, the support line and the
    // Browse link (#450, from context-attention-alignment.js / context-feedback-pass-3.js).
    // The bare "Current State" text is invisible (font-size:0) but is a grid item in the header's
    // grid, so it still shapes the layout; removing it changes the card's height.
    const factPreviewHtml=previewFacts.length?`<div class="state-fact-preview"><ul>${previewFacts.map(k=>`<li>${esc(truncateText(k.statement||k.title,120))}</li>`).join('')}</ul></div>`:'';
    const statusEyebrow=previewFacts.length
      ?`<span class="eyebrow"><span class="section-icon current mock-icon">${workspaceIcon('current')}</span><span class="current-state-copy"><span class="current-state-title">Current State</span><p class="current-state-support">What's treated as true.</p></span>Current State<button class="text-button current-state-browse" data-view="project-overview">Browse →</button></span>`
      :`<span class="eyebrow"><span class="section-icon current mock-icon">${workspaceIcon('current')}</span>Current State</span>`;
    return `<section class="workspace-status-card">${statusEyebrow}<div class="workspace-status-body">
      <div class="workspace-status-item"><strong class="workspace-status-value">${!historyLoaded?(state.backendStatus.history==='error'?'Recent change unavailable':'…'):lastUpdated?`Updated ${esc(lastUpdated)}`:'Not yet established'}</strong><div class="workspace-status-row"><span>${!historyLoaded&&state.backendStatus.history!=='error'?'Loading most recent change…':lastLabel?esc(lastLabel):'Most recent change.'}</span></div></div>
      <div class="workspace-status-item"><strong class="workspace-status-value">${stateLoaded?`${establishedCount} established fact${establishedCount===1?'':'s'}`:state.backendStatus.state==='error'?'Established facts unavailable':'… established facts'}</strong><div class="workspace-status-row"><span>What the project currently treats as true.</span><button class="text-button" data-view="project-overview">Browse Current State →</button></div></div>
      <div class="workspace-status-item"><strong class="workspace-status-value${questionsLoaded&&openCount===0?' is-clear':''}">${esc(openHeadline)}</strong><div class="workspace-status-row"><span>${openSupportText}</span><button class="text-button" data-view="open-items">Open Items →</button></div></div>
      ${factPreviewHtml}
    </div></section>`;
  }
  function renderWorkspaceAttentionOnly(){
    if(state.view!=='overview' || state.result) return false;
    const current=root.querySelector('.workspace-attention');
    if(!current) return false;
    const holder=document.createElement('div');
    holder.innerHTML=workspaceAttentionHtml();
    const next=holder.firstElementChild;
    if(!next) return false;
    current.replaceWith(next);
    announceView(state.view);
    return true;
  }
  // Sibling to renderWorkspaceAttentionOnly(): the fast attention-only
  // hydration path populates real question/review data that What Changed
  // and Current State also read (openQuestions(), decision counts), so it
  // needs to redraw them too -- otherwise Current State keeps showing
  // whatever it computed at initial mount (often "no open questions")
  // until the slower full bootstrap eventually finishes.
  function renderWorkspaceBelowGridOnly(){
    if(state.view!=='overview' || state.result) return false;
    const current=root.querySelector('.workspace-below-grid');
    if(!current) return false;
    current.innerHTML=whatChangedHtml()+currentStateHtml();
    announceView(state.view);
    return true;
  }
  function liveRecordStatus(){
    // Reuses the same backend-confirmed filters as everywhere else
    // (pendingReviews/openQuestions), not a raw status lookup on
    // state.data.reviews/questions directly: once a review or question is
    // resolved, replaceBackendOpenReviews/syncApiQuestions-style hydration
    // prunes it from local state rather than flipping its status, so a
    // find-by-id lookup for a just-resolved record returns nothing. An "is
    // it still in the live open set" check handles that correctly either
    // way, where a status lookup with a "not found -> still pending"
    // fallback would get it backwards.
    const openReviewIds = new Set(pendingReviews().map(r=>r.id));
    const openQuestionIds = new Set(openQuestions().map(q=>q.id));
    return {
      isReviewOpen: id => openReviewIds.has(id),
      isQuestionOpen: id => openQuestionIds.has(id),
      openReviewIds: () => Array.from(openReviewIds),
      openQuestionIds: () => Array.from(openQuestionIds),
    };
  }
  function renderOverview(){
    // Needs your attention is the whole top of Workspace because it's the
    // only thing here that requires action; Recently Updated and Project
    // Status are catch-up/orientation, one step down in the hierarchy.
    // Ask no longer has an inline instance in Workspace -- it's a global
    // read-only utility reached from the floating Ask State control
    // (context-product-polish.js), not a Workspace feature.
    paintView(`<section class="overview pristine">
      <section class="overview-heading"><div class="overview-heading-row"><div><h1>Workspace</h1><p class="workspace-record-orientation">See what needs attention, what changed, and what the team currently treats as true.</p></div><button class="btn secondary overview-add" data-action="add-info">+ Add Evidence</button></div></section>
      ${workspaceAttentionHtml()}
      <div class="workspace-below-grid">
        ${whatChangedHtml()}
        ${currentStateHtml()}
      </div>
    </section>`);
    // Keep Workspace decorations in the same render task as their container.
    // Their observers remain as a fallback for other DOM changes, but should
    // not insert the banner or source strip in a later frame after navigation.
    ASK?.syncWorkspaceDecorations?.();
    // The Ask loading and refinement nodes are emitted here, and renderOverview
    // is called directly on the Ask paths rather than always through render(),
    // so activate the rotating wait states at the point they are created.
    ASK?.activateWaitStates?.(root);
  }

  // state.md #115: this used to be a much larger legacy Ask layer (a
  // no-backend fallback pipeline predating the live Ask State drawer) full
  // of Northstar-specific canned answers, a vendor contact, percentages,
  // and Tier-1/support/security narrative templates -- none of it reachable
  // from any live UI (the drawer's runAsk(), in context-product-polish.js,
  // is the only Ask surface a user actually reaches, and it never falls
  // back into this module). Deleted rather than isolated: it was dead code,
  // not a real fallback path, so the smallest safe fix was removal.
  //
  // What's left is a genuinely live, project-neutral bridge: STATE_ASK_ROUTING
  // (below) lets runAsk() check whether a query is a generic inventory
  // request ("what needs review?", "what's blocking?", "what's still open?")
  // before calling the backend, and show a compact count-and-link card
  // instead of spending a live Ask call on a question Open Items already
  // answers authoritatively. detectAskIntent() only classifies the three
  // kinds that card actually uses; everything else falls through to null,
  // which means "let the real backend Ask answer this."
  function detectAskIntent(raw){
    const q=norm(raw); if(!q)return null;
    const has=(re)=>re.test(q);

    // Route only straightforward inventory/navigation asks to Open Items.
    // Broader synthesis questions can contain words like "unresolved",
    // "open questions", "blockers", or "needs review" without actually
    // asking for a raw inventory. Those should stay on the real Ask path.
    const synthesisIntent=has(/\b(current status|status update|decisions? (?:have|has|already)|risks?|meeting|bring into|before (?:the |a )?(?:next )?meeting|what should i know|summari[sz]e|explain|compare|careful not to assume|what does state know|based on the project record)\b/);
    if(synthesisIntent)return null;
    // #479: a two-part question ("What is still unresolved about vendor data retention, and is
    // anything blocked by it?") needs an answer, not an inventory card, even though its second
    // half says "blocked". A single topic-qualified inventory ask still routes (see the #115 test).
    if(has(/,?\s+and\s+(?:is|are|was|were|what|which|who|how|does|do|did|can|could|should|will|would|has|have)\b/))return null;

    // A question with several sentences routes to an inventory card only when every sentence
    // is itself an inventory ask: "Who has authority to pause the pilot? Separate accepted facts
    // from unresolved concerns." needs an answer, not the Open questions card (the live staging
    // walkthrough failed on exactly this from Sept 30 to Oct 10).
    const sentences=String(raw).split(/(?<=[?.!])\s+/).map(norm).filter(Boolean);
    if(sentences.length>1&&sentences.some(sentence=>!inventoryKind(sentence)))return null;
    return inventoryKind(q);
  }
  function inventoryKind(q){
    const has=(re)=>re.test(q);
      if(has(/\b(blocker|blockers|blocking|blocked|holding us up|hold us up|in the way|stop us|stopping us|prevent us|waiting on|needs attention|need attention|requires attention|needs my attention|require my attention)\b/)) return {kind:'blockers'};
      if(has(/\b(needs review|need review|pending review|awaiting review|review first|evidence.*incorporated|new evidence|open review|open reviews|pending reviews|should i approve|need to approve|needs? to be approved|what to approve|what should i approve|what do i need to approve)\b/)) return {kind:'pending'};
      if(has(/\b(open questions?|still open|unresolved|unknowns|dont know|do not know|havent figured|have not figured|what havent we figured out|still need to figure|assumptions.*validated|what isnt decided|what is not decided|needs answering|need answering|still needs answering|not been answered|hasnt been answered|has not been answered|remains unanswered|not yet answered)\b/)) return {kind:'open'};
    return null;
  }

  // A generic inventory question ("what needs review?", "list every open
  // review") is really a navigation request. Answering it with a synthesized
  // list risks Ask quietly drifting out of sync with Open Items, the
  // authoritative view for these counts. Route there instead: a count plus a
  // link, nothing Ask has to keep consistent on its own.
  // #750 (Paige, Nov 30): the Blockers card names the blocking Questions, up to 3, each opening its Question; a
  // "Blocks:" line appears only when one is recorded. More than 3 ends with "+ N more in Open Items". No Ask call.
  const ROUTING_LIST_LIMIT=3;
  function routingQuestionListHtml(questions){
    if(!questions?.length)return '';
    const shown=questions.slice(0,ROUTING_LIST_LIMIT), more=questions.length-shown.length;
    return `<ul class="ask-routing-list">${shown.map(q=>`<li><button type="button" class="text-button ask-routing-item" data-action="open-question" data-question-id="${esc(q.id)}">${esc(q.text)}</button>${q.blocks?`<span class="ask-routing-blocks">Blocks: ${esc(q.blocks)}</span>`:''}</li>`).join('')}</ul>${more?`<p class="ask-routing-more">+ ${more} more in Open Items</p>`:''}`;
  }
  function routingCardHtml({category,sentence,detail,count,view,anchor,questions}){
    return `<div class="result-label">Open Items</div><div class="ask-routing-card"><div class="ask-routing-card-head"><span class="ask-routing-category">${esc(category)}</span>${count==null?'':`<span class="ask-routing-count">${count}</span>`}</div><p class="ask-routing-sentence">${esc(sentence)}</p>${detail?`<p class="ask-routing-detail">${esc(detail)}</p>`:''}${routingQuestionListHtml(questions)}<button class="btn primary" data-view="${esc(view)}" data-anchor="${esc(anchor)}">Open Items →</button></div>`;
  }
  function intentAskHtml(i){
    if(i.kind==='blockers'){ const blockers=openQuestions().filter(q=>q.blocking), n=blockers.length; return routingCardHtml({questions:blockers,category:'Blockers',sentence:n===1?'1 question is blocking progress.':`${n} questions are blocking progress.`,detail:'Resolve these to keep the project moving.',count:n,view:'open-items',anchor:'open-items-blockers'}); }
    if(i.kind==='pending'){ const n=pendingReviews().length; return routingCardHtml({category:'Reviews',sentence:n===1?'1 review is waiting on a decision.':`${n} reviews are waiting on a decision.`,detail:'Waiting on a decision from you.',count:n,view:'open-items',anchor:'open-items-reviews'}); }
    // #710 / DEC-031 (Paige, Nov 17): "What's still open?" / "What's unresolved?" are answered here, with no Ask call.
    // The card shows both totals in DEC-031's line, from this tab's own project (the same open Questions and pending
    // Reviews the server counts, loaded with the tab's project id), so it never reads "0 questions" while Reviews wait.
    // Until this project's Reviews and Questions have loaded, a zero would be a guess: let Ask answer instead.
    if(i.kind==='open'&&API&&(state.backendStatus?.reviews!=='loaded'||state.backendStatus?.questions!=='loaded'))return null;
    if(i.kind==='open'){ const q=openQuestions().length, r=pendingReviews().length; const work={questions:q,reviews:r}; return routingCardHtml({category:'Open work',sentence:ASK?.openWorkLine?.({open_work:work})||`${q} open Questions · ${r} Reviews awaiting a decision`,detail:null,count:null,view:'open-items',anchor:!q&&r?'open-items-reviews':'open-items-questions'}); }
    return null;
  }

  function pendingFor(topics){
    return pendingReviews().filter(r => r.topics.some(t=>topics.includes(t)));
  }

  // Also live (via STATE_ASK_TEST_API -> context-product-polish.js's APP()):
  // runAsk() calls these two through explicitMutationIntent() to decide
  // whether typed Ask input should open the read-only "use Add Evidence"
  // message instead of asking. They look like leftovers from the deleted
  // legacy submitAsk() pipeline -- they used to live right next to it -- but
  // they are a real, separate live dependency; do not delete them assuming
  // they died with it.
  //
  // A question mark, or a leading interrogative word, is enough to treat
  // input as a question. Anything that looks like a question must never be
  // redirected into the update flow, no matter what other words it contains.
  function looksLikeQuestion(text){
    const q=text.trim();
    if(/\?\s*$/.test(q))return true;
    return /^(who|what|when|where|why|how|which|did|does|do|is|are|was|were|can|could|should|would|will|has|have|had)\b/i.test(q);
  }
  // Only explicit update intent should route input into "Add a project
  // update" -- Ask is the default for everything else, including plain
  // statements with no imperative marker. The old heuristic (any past-tense
  // "approved"/"confirmed"/etc. plus a topic word) fired on ordinary
  // questions like "Did Security confirm retention terms?" and opened the
  // update dialog instead of answering.
  function hasExplicitUpdateIntent(text){
    return /\b(add (this|that|it)|please add|update (the )?(current )?state|record (this|that)|please record|note that|for the record|log (this|that))\b/i.test(text);
  }



  /* ----------------------------------------------------------------------
     Notes

     Rendering (filtering, the note/draft row markup, and the composer) lives
     in context-notes-view.js -- these are thin wrappers that gather the
     relevant slice of `state` and hand it to that module's frozen API, so
     every existing call site below (renderNotes(), simpleNote(n), etc.) is
     unchanged.
     ------------------------------------------------------------------- */
  function notesUiState(){
    return {noteComposerOpen:state.noteComposerOpen,notesFilter:state.notesFilter,notesDateFilter:state.notesDateFilter,notesSearch:state.notesSearch,expandedNotes:state.expandedNotes,editingNoteId:state.editingNoteId,evidenceStatus:state.backendStatus.evidence,draftsStatus:state.backendStatus.drafts};
  }
  function filteredNotes(){ return NOTES_VIEW.filteredNotes(state.data.notes,notesUiState()); }
  function notesFilterSummary(notes){ return NOTES_VIEW.notesFilterSummary(notes,state.data.notes.length,notesUiState()); }
  // #481: the note side of a Question link -- one note can inform several Questions.
  function withLinkedQuestions(notes){
    const byEvidence=new Map();
    for(const q of openQuestions()) for(const x of q.linkedEvidence||[]){ if(!byEvidence.has(x.evidenceId))byEvidence.set(x.evidenceId,[]); byEvidence.get(x.evidenceId).push({id:q.id,text:q.text}); }
    return (notes||[]).map(n=>n.evidenceId&&byEvidence.has(n.evidenceId)?{...n,linkedQuestions:byEvidence.get(n.evidenceId)}:n);
  }
  function simpleNote(n){ return NOTES_VIEW.simpleNote(withLinkedQuestions([n])[0],state.expandedNotes,state.editingNoteId); }
  function draftNoteRow(n){ return NOTES_VIEW.draftNoteRow(n); }
  function renderNotes(){ paintView(NOTES_VIEW.render(withLinkedQuestions(state.data.notes),notesUiState())); }
  // Nov 3: a Review's "Read full note" opens the quoted Evidence record (matched by id) expanded in
  // Notes, the app's existing full-text view for one Evidence item. It only changes what is shown:
  // filters are cleared only if they would hide that note, and nothing is written. If Notes has no
  // row for it (Evidence list unavailable), the text the Review already holds is shown in a dialog.
  function openReviewSource(evidenceId,reviewId){
    if(!evidenceId)return;
    const note=state.data.notes.find(n=>n.evidenceId===evidenceId);
    if(!note){
      const review=state.data.reviews.find(r=>r.id===reviewId);
      const item=(review?.evidenceItems||[]).find(x=>x.id===evidenceId);
      if(item) showDialog(`<span class="eyebrow">Source note</span><h2 id="dialogTitle">${esc(item.label||'Source')}</h2><p class="note-full-text review-source-dialog-text">${esc(item.content)}</p><div class="dialog-actions"><button class="btn secondary" data-action="close-dialog">Close</button></div>`);
      return;
    }
    if(!overlay.hidden)closeDialog();
    if(!filteredNotes().some(n=>n.id===note.id)){state.notesFilter='all';state.notesDateFilter='all';state.notesSearch='';}
    state.expandedNotes.add(note.id);
    if(state.editingNoteId===note.id)state.editingNoteId=null;
    navigateTo('notes');
    const row=root.querySelector?.(`.note-index-row[data-note-id="${CSS.escape(note.id)}"]`);
    if(row){row.scrollIntoView({block:'center'});row.focus({preventScroll:true});}
  }

  function historySearchText(h){
    const evidence=(h.evidenceItems||h.evidence_items||[]).map(e=>e.content||'').join(' ');
    return `${h.type||''} ${h.before??h.old_statement??''} ${h.after??h.new_statement??''} ${h.reason||''} ${h.decision_question||''} ${h.proposal_rationale||''} ${h.why_consequential||''} ${evidence}`;
  }
  // #678 / DEC-026: a "Still true" confirmation is a History entry beside the accepted changes. It changed nothing,
  // so it never counts as a change, and it has no Evidence to filter by.
  function confirmationEntries(){
    return (state.data.confirmations||[]).map(c=>({kind:'confirmation',knowledgeId:c.state_item_id,statement:c.statement||'',note:c.note||'',dateISO:String(c.confirmed_at||'').replace(' ','T'),date:formatBackendDate(c.confirmed_at)}));
  }
  function historyEntries(){
    const topic=state.historyTopic;
    const evidenceId=state.historyEvidenceId;
    const all=state.data.history.concat(evidenceId?[]:confirmationEntries()).sort(sortDateDesc);
    let scoped=topic?all.filter(h=>h.knowledgeId===topic):all;
    if(evidenceId) scoped=scoped.filter(h=>(h.evidenceItems||h.evidence_items||[]).some(e=>e.id===evidenceId));
    const q=norm(state.historySearch);
    return q?scoped.filter(h=>norm(h.kind==='confirmation'?`${h.statement} ${h.note} confirmed still true`:historySearchText(h)).includes(q)):scoped;
  }
  const changeCount=entries=>entries.filter(h=>h.kind!=='confirmation').length;
  function historyHighlight(value){
    const raw=String(value??'');
    const query=state.historySearch.trim();
    if(!query)return esc(raw);
    const escaped=esc(raw);
    const safeQuery=query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    if(!safeQuery)return escaped;
    return escaped.replace(new RegExp(`(${safeQuery})`,'ig'),'<mark>$1</mark>');
  }
  function evidenceDisplayTimestamp(e){ return BACKEND_SYNC.evidenceDisplayTimestamp(e); }

  function historySources(h){
    const items=h.evidenceItems||h.evidence_items||[];
    if(!items.length)return '';
    return `<details class="history-sources"><summary>Source notes · ${items.length}</summary><div class="history-source-list">${items.map(e=>`<article><span>${esc(formatBackendDate(evidenceDisplayTimestamp(e)))} · ${esc(sourceLabel(e.source_type))}</span><p>${historyHighlight(e.content)}</p></article>`).join('')}</div></details>`;
  }
  function historyEntry(h, topicMode=false){
    if(h.kind==='confirmation') return `<article class="history-entry history-confirmation"><div class="history-entry-date">${esc(h.date)}</div><div class="history-entry-body"><h3>Confirmed still true${h.note?` · “${historyHighlight(h.note)}”`:''}</h3><p>${historyHighlight(h.statement)}</p></div></article>`;
    // QA follow-up (2026-09-14): a whole History-list card used to be
    // clickable (styled as a button, with a "View this topic ->" footer)
    // to filter the list down to just that topic. On review, that added no
    // real information -- the card already shows everything about itself
    // inline -- so per the user's call it's removed here. The two other,
    // clearly-labeled entry points into the same topic-scoped History view
    // (project-view's "History ->" link, and the review-confirmation
    // dialog's "View History" button) are untouched.
    const before=h.before??h.old_statement??'Not previously established';
    const after=h.after??h.new_statement??'';
    const reason=h.reason||h.decision_question||h.proposal_rationale||'Reviewed project evidence';
    const decision=h.decision||(h.accepted_as_adjusted?'Human adjusted and accepted this change':'Human accepted this change');
    // state.md #106/#109: the only distinction from an ordinary transition --
    // no diff viewer, just the two wordings side by side. new_statement
    // (rendered as "Now" above and "Human approved" here) stays the only
    // authoritative current value in both blocks.
    const adjustedProvenance=h.accepted_as_adjusted&&h.aiProposed
      ? `<div class="history-change history-adjusted-provenance"><p><span>State proposed</span>${historyHighlight(h.aiProposed)}</p><p><span>Human approved</span>${historyHighlight(after)}</p></div>`
      : '';
    return `<article class="history-entry"><div class="history-entry-date">${esc(h.date||formatBackendDate(h.changed_at))}</div><div class="history-entry-body"><h3>${historyHighlight(h.type||historyType(h))}</h3><div class="history-change"><p><span>Before</span>${historyHighlight(before)}</p><p><span>Now</span>${historyHighlight(after)}</p></div>${adjustedProvenance}<p class="decision-line">${historyHighlight(decision)}</p>${historySources(h)}</div></article>`;
  }
  function updateHistoryResults(){
    const list=document.getElementById('historyList');
    const entries=historyEntries();
    const topicKnowledge=state.historyTopic?state.data.knowledge.find(k=>k.id===state.historyTopic):null;
    if(list){ list.innerHTML=entries.length?entries.map(h=>historyEntry(h,!!topicKnowledge)).join(''):(state.historySearch?'<div class="empty-state"><h3>No matching changes.</h3><p>Try a broader History search.</p></div>':'<div class="empty-state"><h3>No Current State changes yet.</h3><p>When reviewed Notes change the Project, that transition will appear here.</p></div>'); announceView(state.view); }
    const count=document.getElementById('historyResultCount');
    const total=(state.historyEvidenceId?state.data.history.filter(h=>(h.evidenceItems||h.evidence_items||[]).some(e=>e.id===state.historyEvidenceId)):state.historyTopic?state.data.history.filter(h=>h.knowledgeId===state.historyTopic):state.data.history).length;
    if(count) count.textContent=`${changeCount(entries)} of ${total} changes`;
    const clear=document.getElementById('clearHistorySearch'); if(clear) clear.hidden=!state.historySearch.trim();
  }

  function renderHistory(){
    if(state.backendStatus.history==='error'){
      paintView(`<section class="page collection-page history-page"><div class="empty-state unavailable-state"><h1>History is temporarily unavailable.</h1><p>Accepted project changes cannot be loaded right now.</p><button class="btn secondary" data-action="retry-hydration">Try again</button></div></section>`);
      return;
    }
    if(state.backendStatus.history!=='loaded'){
      paintView(`<section class="page collection-page history-page"><div class="page-head"><div><h1>History</h1><p role="status">Loading History…</p></div></div></section>`);
      return;
    }
    const entries=historyEntries();
    const topic=state.historyTopic;
    const topicKnowledge=topic?state.data.knowledge.find(k=>k.id===topic):null;
    const evidenceNote=state.historyEvidenceId?state.data.notes.find(n=>n.evidenceId===state.historyEvidenceId):null;
    const total=(state.historyEvidenceId?state.data.history.filter(h=>(h.evidenceItems||h.evidence_items||[]).some(e=>e.id===state.historyEvidenceId)):topic?state.data.history.filter(h=>h.knowledgeId===topic):state.data.history).length;
    paintView(`<section class="page collection-page history-page"><div class="page-head"><div><span class="eyebrow">Changes to Current State</span><h1>History</h1><p>${topicKnowledge?`How project evidence changed the maintained understanding of ${esc(topicKnowledge.title)}.`:'Every accepted change to Current State, whether it came from Notes, Starting State setup, or a direct edit. This is the bridge between what came in and what the Project says now.'}</p></div></div>${evidenceNote?`<div class="history-context"><strong>From note: ${esc(evidenceNote.title)}</strong><span>${total} accepted change${total===1?'':'s'}</span><button class="text-button" data-action="clear-history-evidence">View all history →</button></div>`:topicKnowledge?`<div class="history-context"><strong>${esc(topicKnowledge.title)}</strong><span>${total} recorded change${total===1?'':'s'}</span><button class="text-button" data-action="clear-history-topic">View all history →</button></div>`:''}<div class="history-toolbar"><input class="history-search" id="historySearch" type="search" placeholder="Search history" aria-label="Search accepted project changes" value="${esc(state.historySearch)}"><span class="history-result-count" id="historyResultCount" aria-live="polite">${changeCount(entries)} of ${total} changes</span><button class="text-button" id="clearHistorySearch" data-action="clear-history-search"${state.historySearch?'':' hidden'}>Clear search</button></div><div class="history-list" id="historyList">${entries.length?entries.map(h=>historyEntry(h,!!topicKnowledge)).join(''):(state.historySearch?'<div class="empty-state"><h3>No matching changes.</h3><p>Try a broader History search.</p></div>':'<div class="empty-state"><h3>No Current State changes yet.</h3><p>When reviewed Notes change the Project, that transition will appear here.</p></div>')}</div></section>`);
  }

  /* ----------------------------------------------------------------------
     Open Items and Reviews

     Rendering (review/question cards, section collapsing, the page itself)
     lives in context-open-items-view.js -- see the comment above the Notes
     wrappers for why. decideReview() below is where a human decision
     becomes a State change; it stays here since it mutates `state` and
     talks to the backend, which the view module deliberately never does.
     ------------------------------------------------------------------- */
  // #640 Draft 1: Answered Questions load when the section is first opened, one page at a time, and are dropped
  // whenever the app re-hydrates (a project switch included), so another project's Questions never show.
  const ANSWERED_PAGE=10;
  function answeredState(){
    if(state.answered.generation!==state.hydrationGeneration)state.answered={status:'idle',items:[],nextOffset:0,generation:state.hydrationGeneration};
    return state.answered;
  }
  async function loadAnswered(offset){
    const a=answeredState(); const generation=a.generation;
    a.status='loading'; renderOpenItems();
    try{
      const page=await API.getQuestionPage('resolved',ANSWERED_PAGE,offset);
      if(state.answered.generation!==generation)return;
      state.answered.items=offset?state.answered.items.concat(page.items||[]):(page.items||[]);
      state.answered.nextOffset=page.next_offset??null;
      state.answered.status='loaded';
    }catch(_){ if(state.answered.generation===generation)state.answered.status='error'; }
    if(state.view==='open-items')renderOpenItems();
  }
  // Opens any Question by id from the server, whatever its status, so old Ask cards, Questions resolved since the page
  // loaded and later pages all work (#640, Nov 8).
  // #650 review (Nov 8): a reply is shown only while it still belongs to the dialog that asked for it. Closing the
  // dialog, opening any other dialog (another Question included) or switching projects makes a pending reply stale,
  // and a stale reply, success or error, is dropped.
  let questionRequestSeq=0;
  async function openQuestionById(id){
    if(!id)return;
    const token=String(++questionRequestSeq), generation=state.hydrationGeneration, projectId=state.data.project?.id;
    showDialog(`<span class="eyebrow" data-question-request="${token}">Question</span><h2 id="dialogTitle">Loading…</h2>`);
    const current=()=>generation===state.hydrationGeneration&&projectId===state.data.project?.id
      &&!overlay.hidden&&!!dialogBody.querySelector(`[data-question-request="${token}"]`);
    try{
      const {item,details}=await API.getQuestion(id);
      if(!current())return;
      if(item.status==='resolved'){
        showDialog(OPEN_ITEMS_VIEW.answeredQuestionDialogHtml(item,details,{sourceLabel,hasNoteFor:eid=>state.data.notes.some(n=>n.evidenceId===eid)}));
      }else if(item.status==='open'){
        showDialog(questionDialogHtml({id:item.id,text:item.text,blocking:!!item.blocking,blocks:item.blocks,linkedEvidence:(item.linked_evidence||[]).map(x=>({evidenceId:x.evidence_id,excerpt:x.excerpt||'',date:formatBackendDate(x.submitted_at),how:x.how}))}));
      }else{
        showDialog(`<span class="eyebrow">No longer tracked</span><h2 id="dialogTitle">${esc(item.text)}</h2><p>This Question was stopped without an answer.</p><div class="dialog-actions"><button class="btn secondary" data-action="close-dialog">Close</button></div>`);
      }
    }catch(_){
      if(!current())return;
      showDialog('<span class="eyebrow">Question</span><h2 id="dialogTitle">This Question could not be loaded.</h2><p>It may belong to another project, or the connection failed.</p><div class="dialog-actions"><button class="btn secondary" data-action="close-dialog">Close</button></div>');
    }
  }
  function openItemsProps(){
    return {
      reviewsStatus:state.backendStatus.reviews,questionsStatus:state.backendStatus.questions,draftsStatus:state.backendStatus.drafts,
      reviews:uiPendingReviews(),questions:openQuestions(),
      recheckCount:PROJECT_VIEW.recheckCount(state.data.knowledge||[]),selectedReviewIds:state.selectedReviewIds||new Set(),
      // #482: a project still in setup has no Current State to be "up to date".
      hasCurrentState:!baselineSetupActive()&&(state.data.knowledge||[]).some(k=>k.state!=='retired'),
      draftNotes:state.data.notes.filter(n=>n.status==='working'||n.status==='draft'||!!n.backendDraft),
      notes:state.data.notes,
      openQuestionsExpanded:state.openQuestionsExpanded,openQuestionIds:state.openQuestionIds,expandedReviewId:state.expandedReviewId,openItemSections:state.openItemSections,
      answered:answeredState(),
      renderDraftNote:n=>NOTES_VIEW.draftNoteRow(n)
    };
  }
  // An Ask routing card ("What needs review?") can ask to land directly on
  // one Open Items section instead of the top of the page, via
  // window.__stateScrollAnchor (same mechanism the Settings Slack banner
  // uses) -- cleared once consumed so it only fires for the navigation that
  // requested it.
  function renderOpenItems(){
    const anchor=window.__stateScrollAnchor;
    const section=anchor&&anchor.startsWith('open-items-')?anchor.slice('open-items-'.length):null;
    // Force-expand unconditionally, not just when already truthy -- the
    // stored value starts out `null` (meaning "use the default collapse
    // rule"), and Open Questions defaults to collapsed once there are more
    // than 5, so a `null` check alone left the target section collapsed.
    if(section) state.openItemSections[section]=false;
    paintView(OPEN_ITEMS_VIEW.render(openItemsProps()));
    if(section){
      delete window.__stateScrollAnchor;
      setTimeout(()=>document.querySelector(`.open-items-${section}`)?.scrollIntoView({block:'start'}),60);
    }
  }
  function renderReview(){ return renderOpenItems(); }
  function reviewCard(r,expanded=true,accordion=false){ return OPEN_ITEMS_VIEW.reviewCard(r,expanded,accordion,state.data.notes.find(n=>n.id===r.evidenceId)); }
  function linkedReviewFor(questionId){
    return state.data.reviews.find(r=>r.status==='pending' && (r.resolvesQuestionIds?.includes(questionId) || r.resolvesQuestionId===questionId));
  }
  function questionDialogHtml(q){ return OPEN_ITEMS_VIEW.questionDialogHtml(q,linkedReviewFor(q.id)); }

  function truncateText(value,max=190){
    const text=String(value||'').replace(/\s+/g,' ').trim();
    return text.length>max?`${text.slice(0,max-1).replace(/\s+\S*$/,'')}…`:text;
  }
  // #482: the confirmation for a Starting State confirm that reloaded the page (context-baseline.js).
  setTimeout(()=>{
    try{
      if(sessionStorage.getItem('state-starting-state-confirmed')!=='1')return;
      sessionStorage.removeItem('state-starting-state-confirmed');
      showToast('Starting State confirmed. It is now this project\'s Current State.');
    }catch(err){ /* storage unavailable: nothing to show */ }
  },400);

  // After Evidence is added, reload the project record so counts, Questions and the Workspace
  // attention section come from one fresh hydration (the failure path below already does this).
  // Replaces two patch layers (context-feedback-pass.js, context-feedback-pass-4.js) that each
  // refetched /attention and rewrote the counts and the attention text themselves, which
  // replaced the capped "2 reviews · +8 more in Open Items" line with uncapped totals (#450).
  // While Baseline Setup is active (context-baseline.js), Evidence feeds the Starting State
  // draft, so the copy says so; otherwise it never mentions a Starting State (#456: a patch
  // layer used to rewrite this message for every project, including established ones).
  const STILL_ANALYZING_COPY='This note is already saved and still being analyzed. Check Notes or Open Items in a moment.';
  function baselineSetupActive(){ return !!document.body?.classList?.contains?.('state-baseline-active'); }
  function evidenceNoReviewCopy(){
    return baselineSetupActive()
      ? 'Added as Evidence. State is using it to update your Starting State. Questions and conflicts stay in Review.'
      : 'Added as Evidence. Current State did not need a Review.';
  }
  function refreshAfterEvidence(){
    hydrateBackend().catch(error=>console.warn('Evidence saved; refresh needed.',error));
  }
  // #731: a 503 without an evidence_id never shows its raw detail (it could be configuration text).
  function analysisFailureMessage(error){
    return error?.status===503&&!error?.payload?.detail?.error_details?.error_message
      ? 'The analysis service could not complete this request. Please try again.'
      : (error?.message||'Analysis failed.');
  }
  // Dec 21 QA, D-01 / E-02: what the reopened dialog says after a typed submit failed with nothing saved. A request
  // that got no answer (offline, a dropped connection) or only a bare error page (the 502s during a backend deploy, a
  // 500) says so in plain words instead of "Failed to fetch" / "API error 502". It does not claim the note was or was
  // not saved: a connection can drop after the server stored it, and resubmitting the same text is duplicate-safe
  // (DEC-036). Any other failure keeps the message it already had.
  const SUBMIT_DID_NOT_GO_THROUGH='This didn’t go through. Your text is still here, so you can try again in a moment.';
  function submitFailureNote(error){
    const raw=String(error?.message||'').trim();
    const noAnswer=!error?.status&&!error?.isTimeout;
    const bareServerError=error?.status>=500&&/^API error \d+$/.test(raw);
    if(noAnswer||bareServerError||!raw) return SUBMIT_DID_NOT_GO_THROUGH;
    return `${analysisFailureMessage(error).replace(/[.\s]+$/,'')}. Your text is still here.`;
  }
  // `retry(note)` reopens the dialog the person typed in, with their text and `note`. Callers that have typed text to
  // lose pass it; without it (a file, a saved draft) the plain failure dialog is shown as before.
  async function showAnalysisFailure(error,{draftMessage='This update needs another try.',safeContext='Your note',retry=null}={}){
    state.isAnalyzing=false; stopAnalysisClock();
    if(error?.evidenceId){
      await hydrateBackend();
      showDialog(`<span class="eyebrow">Saved, but not analyzed</span><h2 id="dialogTitle">${esc(safeContext)} is safe.</h2><p>The Evidence was saved, but analysis did not finish. Retry analysis without submitting it again.</p><div class="dialog-actions"><button class="btn primary" data-action="retry-analysis" data-evidence-id="${esc(error.evidenceId)}">Retry analysis</button><button class="btn secondary" data-action="close-dialog">Close</button></div>`);
      return;
    }
    // #709: a project that no longer exists has its own dialog; there is nowhere to resubmit to.
    if(retry&&!error?.projectUnavailable){ retry(submitFailureNote(error)); return; }
    const message=analysisFailureMessage(error);
    showDialog(`<span class="eyebrow">Couldn’t analyze</span><h2 id="dialogTitle">${esc(draftMessage)}</h2><p>${esc(message)}</p><div class="dialog-actions"><button class="btn primary" data-action="close-dialog">Close</button></div>`);
  }

  // The "Add what you learned" dialog on a Question. `prefill` and `error` reopen it after a submit that did not go
  // through (D-01 / E-02), like Add Evidence.
  function answerQuestionDialogHtml(q,prefill='',error=''){
    return `<span class="eyebrow">Answer question</span><h2 id="dialogTitle">${esc(q.text)}</h2>${error?`<p class="dialog-field-error" role="alert">${esc(error)}</p>`:''}<p>Add what you learned. It will go to Review before it can change current understanding.</p><textarea id="questionAnswer" rows="5" aria-label="Question answer" placeholder="What did you learn?">${esc(prefill)}</textarea><div class="dialog-actions"><button class="btn primary" data-action="submit-question-answer" data-question-id="${esc(q.id)}">Submit for review</button><button class="btn secondary" data-action="close-dialog">Cancel</button></div>`;
  }

  async function saveInformation(){
    const text=document.getElementById('addInfoText')?.value.trim();
    if(!text)return;
    state.isAnalyzing=true;
    showDialog(analyzingDialog());
    startAnalysisClock();
    try{
      const result=await submitEvidence(text,'manual_note');
      // #731 (Paige, Nov 30): a resubmit can find its first copy still being analyzed. Nothing was added and nothing
      // is decided yet, so say that rather than the "Evidence added" copy.
      if(result?.idempotent_replay&&result.processing_status==='pending'){
        state.isAnalyzing=false; stopAnalysisClock();
        refreshAfterEvidence();
        showDialog(`<span class="eyebrow">Evidence</span><h2 id="dialogTitle">Still being analyzed</h2><p>${STILL_ANALYZING_COPY}</p><div class="dialog-actions"><button class="btn secondary" data-action="close-dialog">Close</button></div>`);
        return;
      }
      const stamp=Date.now(), noteId='n-'+stamp;
      const apiReviews=(result.reviews||[]).map(r=>mapApiReview(r,text));
      state.data.notes.unshift({id:noteId,title:'Project update',text,source:'Update',date:todayLabel(),dateISO:todayISO(),topics:[],status:apiReviews.length?'pending':'no_review_needed',reviewId:apiReviews[0]?.id||null,reviewIds:apiReviews.map(r=>r.id),evidenceId:result.evidence_id});
      apiReviews.forEach(r=>{r.evidenceId=noteId; upsertBackendReview(r);});
      state.reviewBannerDismissed=false;
      state.isAnalyzing=false; stopAnalysisClock();
      updateNav();
      refreshAfterEvidence();
      if(apiReviews.length){
        showDialog(`<span class="eyebrow">Evidence added</span><h2 id="dialogTitle">Evidence added</h2><p>${apiReviews.length===1?'1 Review needs your decision.':`${apiReviews.length} Reviews need your decisions.`}</p><div class="dialog-actions"><button class="btn primary" data-action="go-review">View Review</button></div>`);
      }else{
        showDialog(`<span class="eyebrow">Evidence added</span><h2 id="dialogTitle">Evidence added</h2><p>${evidenceNoReviewCopy()}</p>`);
      }
    }catch(e){ await showAnalysisFailure(e,{retry:note=>reopenAddDialog(text,note)}); }
  }

  // Issue #140: same Evidence -> interpretation -> Review flow as
  // saveInformation() above, just sourced from an uploaded file instead of
  // the textarea. The backend does the actual reading/decoding/validation;
  // this only needs to surface its errors the same way saveInformation does.
  async function uploadInformation(file){
    if(!file)return;
    state.isAnalyzing=true;
    showDialog(analyzingDialog());
    startAnalysisClock();
    try{
      const result=await API.uploadEvidence(file);
      const stamp=Date.now(), noteId='n-'+stamp;
      let preview=`Uploaded: ${file.name}`;
      try{ const text=(await file.text()).trim(); if(text) preview=text; }catch(readErr){ console.warn('Could not read file content for local preview; the backend already parsed it.',readErr); }
      const apiReviews=(result.reviews||[]).map(r=>mapApiReview(r,preview));
      state.data.notes.unshift({id:noteId,title:file.name,text:preview,source:'Uploaded file',date:todayLabel(),dateISO:todayISO(),topics:[],status:apiReviews.length?'pending':'no_review_needed',reviewId:apiReviews[0]?.id||null,reviewIds:apiReviews.map(r=>r.id),evidenceId:result.evidence_id});
      apiReviews.forEach(r=>{r.evidenceId=noteId; upsertBackendReview(r);});
      state.reviewBannerDismissed=false;
      state.isAnalyzing=false; stopAnalysisClock();
      updateNav();
      refreshAfterEvidence();
      if(apiReviews.length){
        showDialog(`<span class="eyebrow">Evidence added</span><h2 id="dialogTitle">Evidence added</h2><p>${apiReviews.length===1?'1 Review needs your decision.':`${apiReviews.length} Reviews need your decisions.`}</p><div class="dialog-actions"><button class="btn primary" data-action="go-review">View Review</button></div>`);
      }else{
        showDialog(`<span class="eyebrow">Evidence added</span><h2 id="dialogTitle">Evidence added</h2><p>${evidenceNoReviewCopy()}</p>`);
      }
    }catch(e){ await showAnalysisFailure(e); }
  }


  /* ----------------------------------------------------------------------
     Actions and events

     The click/keyboard surface. Every user action funnels through here.
     ------------------------------------------------------------------- */
  async function saveWorkingNote(title,text){
    const clean=(text||'').trim(); if(!clean)return null;
    const cleanTitle=(title||'Untitled note').trim()||'Untitled note';
    const draft=await API.createDraft(cleanTitle,clean);
    const note={id:`draft-${draft.id}`,draftId:draft.id,title:draft.title,text:draft.content,source:'Working note',date:formatBackendDate(draft.updated_at||draft.created_at),dateISO:draft.updated_at||draft.created_at,topics:[],status:'working',backendDraft:true};
    state.data.notes=state.data.notes.filter(n=>n.draftId!==draft.id);
    state.data.notes.unshift(note);
    return note.id;
  }


  async function sendNoteToReview(id){
    const n=state.data.notes.find(x=>x.id===id); if(!n||n.status==='pending')return;
    state.isAnalyzing=true; showDialog(analyzingDialog()); startAnalysisClock();
    try{
      const result=await submitEvidence(n.text,'working_note');
      const apiReviews=(result.reviews||[]).map(r=>mapApiReview(r,n.text));
      if(n.draftId){try{await API.deleteDraft(n.draftId);}catch(err){console.warn('Evidence saved but draft cleanup failed:',err);}}
      n.backendDraft=false; n.draftId=null; n.backendManaged=true; n.status=apiReviews.length?'pending':'no_review_needed'; n.reviewId=apiReviews[0]?.id||null; n.reviewIds=apiReviews.map(r=>r.id); n.evidenceId=result.evidence_id;
      apiReviews.forEach(r=>{r.evidenceId=n.id; upsertBackendReview(r);});
      state.reviewBannerDismissed=false; state.isAnalyzing=false; stopAnalysisClock(); updateNav(); refreshAfterEvidence();
      if(apiReviews.length) showDialog(`<span class="eyebrow">Evidence added</span><h2 id="dialogTitle">Evidence added</h2><p>${apiReviews.length===1?'1 Review needs your decision.':`${apiReviews.length} Reviews need your decisions.`}</p><div class="dialog-actions"><button class="btn primary" data-action="go-review">View Review</button><button class="btn secondary" data-action="go-notes">Back to Notes</button></div>`);
      else showDialog(`<span class="eyebrow">Evidence added</span><h2 id="dialogTitle">Evidence added</h2><p>${evidenceNoReviewCopy()}</p><div class="dialog-actions"><button class="btn primary" data-action="go-notes">Back to Notes</button></div>`);
    }catch(e){
      if(e?.evidenceId){
        n.evidenceId=e.evidenceId; n.status='failed';
        if(n.draftId){try{await API.deleteDraft(n.draftId);}catch(err){console.warn('Evidence saved but draft cleanup failed:',err);}
          n.draftId=null;n.backendDraft=false;n.backendManaged=true;
        }
      }
      await showAnalysisFailure(e,{draftMessage:e?.evidenceId?'The evidence is saved and can be retried.':'The note is still a draft.',safeContext:'Your note'});
    }
  }

  async function addQuestion(text){
    const clean=(text||'').trim(); if(!clean)return;
    if(state.data.questions.some(q=>q.status==='open'&&norm(q.text)===norm(clean)))return;
    try{
      const q=await createBackendQuestion(clean);
      state.data.questions.push({id:q.id,text:q.text,topics:[],status:q.status,blocking:!!q.blocking,blocks:q.blocks||null,origin:q.origin,created:formatBackendDate(q.created_at),createdISO:q.created_at,backendManaged:true});
      updateNav();
      showDialog(`<span class="eyebrow">Open question</span><h2 id="dialogTitle">Tracked without becoming a fact.</h2><p>${esc(clean)}</p><div class="dialog-actions"><button class="btn primary" data-action="go-questions">View Questions</button><button class="btn secondary" data-action="close-dialog">Continue</button></div>`);
    }catch(e){
      showDialog(`<span class="eyebrow">Couldn’t save question</span><h2 id="dialogTitle">Nothing was added.</h2><p>${esc(e.message)}</p><div class="dialog-actions"><button class="btn primary" data-action="close-dialog">Close</button></div>`);
    }
  }

  // #482: Enter in the new-project name field submits, like the button.
  document.addEventListener('keydown',e=>{
    if(e.key!=='Enter'||e.target?.id!=='newProjectName'||e.isComposing)return;
    e.preventDefault();
    document.querySelector('[data-action="save-new-project"]')?.click();
  });
  document.addEventListener('click',async e=>{
    if(e.target.closest('[data-action="dismiss-review-banner"]')){ state.reviewBannerDismissed=true; renderOverview(); return; }
    if(e.target.closest('[data-action="dismiss-nudge"]')){ const btn=e.target.closest('[data-action="dismiss-nudge"]'); state.dismissedNudges.add(btn.dataset.nudge); renderReview(); return; }
    const projectJump=e.target.closest('[data-project-jump]'); if(projectJump){const target=projectJump.dataset.projectJump;if(state.view!=='project-overview'){state.view='project-overview';render();requestAnimationFrame(()=>scrollProjectTarget(target));}else{updateNav();updateProjectSubnavActive(target);scrollProjectTarget(target);}return;}
    const relatedReview=e.target.closest('[data-action="open-related-review"]');
    if(relatedReview){
      const reviewId=relatedReview.dataset.reviewId;
      const existing=state.data.reviews.find(x=>x.id===reviewId);
      if(existing){ showDialog(`<span class="eyebrow">Pending Review</span><h2 id="dialogTitle">Related evidence may affect this Current State</h2>${reviewCard(existing,true,false)}`); return; }
      await refreshOpenReviews();
      const found=state.data.reviews.find(x=>x.id===reviewId);
      if(found) showDialog(`<span class="eyebrow">Pending Review</span><h2 id="dialogTitle">Related evidence may affect this Current State</h2>${reviewCard(found,true,false)}`);
      else showDialog(`<span class="eyebrow">Review unavailable</span><h2 id="dialogTitle">This review is no longer open</h2><p>It may have just been accepted, rejected, or changed since this answer was generated. Open Items now reflects the latest reviews.</p><div class="dialog-actions"><button class="btn primary" data-action="dismiss-and-open-items">Open Items →</button></div>`);
      return;
    }
        const topicHistory=e.target.closest('[data-action="view-topic-history"]'); if(topicHistory){if(!overlay.hidden)closeDialog();state.historyTopic=topicHistory.dataset.knowledgeId;navigateTo('history',{preserveHistoryTopic:true});window.STATE_HISTORY_NAV?.pushHistoryTopic?.(state.historyTopic);return;}
    const clearHistory=e.target.closest('[data-action="clear-history-topic"]'); if(clearHistory){state.historyTopic=null;renderHistory();window.STATE_HISTORY_NAV?.pushHistoryTopic?.(null);return;}
    const clearHistoryEvidence=e.target.closest('[data-action="clear-history-evidence"]'); if(clearHistoryEvidence){state.historyEvidenceId=null;renderHistory();window.STATE_HISTORY_NAV?.pushHistoryTopic?.(null);return;}
    const noteReviews=e.target.closest('[data-action="open-note-reviews"]'); if(noteReviews){
      const n=state.data.notes.find(x=>x.id===noteReviews.dataset.noteId); const ids=n?.reviewIds||[];
      if(ids.length===1){
        state.expandedReviewId=ids[0];state.openItemSections.reviews=false;navigateTo('open-items');
        root.querySelector(`[data-review-card="${CSS.escape(ids[0])}"]`)?.scrollIntoView({block:'center'});
      }
      else if(ids.length>1){const rows=ids.map(id=>state.data.reviews.find(r=>r.id===id)).filter(Boolean).map(r=>`<button class="related-review-choice" data-action="open-specific-review" data-review-id="${r.id}"><strong>${esc(r.summary||r.title)}</strong><span>${esc(r.whyConsequential||'Needs your decision')}</span></button>`).join('');showDialog(`<span class="eyebrow">In review</span><h2 id="dialogTitle">This note is connected to ${ids.length} Reviews.</h2><div class="related-review-list">${rows}</div><div class="dialog-actions"><button class="btn secondary" data-action="close-dialog">Close</button></div>`);}
      return;
    }
    const reviewSource=e.target.closest('[data-action="open-review-source"]'); if(reviewSource){openReviewSource(reviewSource.dataset.evidenceId,reviewSource.dataset.reviewId);return;}
    const noteHistory=e.target.closest('[data-action="open-note-history"]'); if(noteHistory){const n=state.data.notes.find(x=>x.id===noteHistory.dataset.noteId);if(n?.evidenceId){state.historyEvidenceId=n.evidenceId;state.historyTopic=null;state.historySearch='';navigateTo('history',{preserveHistoryEvidence:true});window.STATE_HISTORY_NAV?.pushHistoryTopic?.(null);}return;}
    // A plain URL hash won't survive this: context-history.js's own click
    // listener rewrites location.hash back to the bare view route (e.g.
    // #settings) on every navigation, shortly after this handler returns.
    const v=e.target.closest('[data-view]'); if(v){ if(v.dataset.anchor) window.__stateScrollAnchor=v.dataset.anchor; navigateTo(v.dataset.view); return; }
    const dateFilter=e.target.closest('.notes-date-filters [data-date-filter]'); if(dateFilter){ state.notesDateFilter=dateFilter.dataset.dateFilter; renderNotes(); return; }
    const noteFilter=e.target.closest('.notes-filters [data-filter]'); if(noteFilter){ state.notesFilter=noteFilter.dataset.filter; renderNotes(); return; }
    const reviewFilter=e.target.closest('.review-filters [data-review-filter]'); if(reviewFilter){ state.reviewFilter=reviewFilter.dataset.reviewFilter; renderReview(); return; }
    const sectionToggle=e.target.closest('[data-action="toggle-open-item-section"]'); if(sectionToggle){ const key=sectionToggle.dataset.section; const reviews=uiPendingReviews(), questions=openQuestions(); const count=key==='reviews'?reviews.length:key==='blockers'?questions.filter(q=>q.blocking).length:questions.filter(q=>!q.blocking).length; const current=state.openItemSections[key]===null?((key==='questions'&&count>5)||key==='answered'):!!state.openItemSections[key]; state.openItemSections[key]=!current; if(key==='answered'&&current&&answeredState().status==='idle'){loadAnswered(0);return;} renderOpenItems(); return; }
    const reviewToggle=e.target.closest('[data-action="toggle-review-card"]'); if(reviewToggle){ const id=reviewToggle.dataset.reviewId; const wasOpen=state.expandedReviewId===id; state.expandedReviewId=state.expandedReviewId===id?null:id; if(!wasOpen) window.StateAnalytics?.track('review_opened',{reviewId:id}); renderOpenItems(); document.querySelector(`[data-action="toggle-review-card"][data-review-id="${CSS.escape(id)}"]`)?.focus({preventScroll:true}); return; }
    const provenanceToggle=e.target.closest('[data-action="toggle-provenance"]'); if(provenanceToggle){ const body=provenanceToggle.parentElement?.querySelector('.project-provenance-body'); if(body){ const expanded=!body.hidden; body.hidden=expanded; provenanceToggle.setAttribute('aria-expanded',String(!expanded)); provenanceToggle.textContent=expanded?'Why this is current →':'Hide why this is current'; if(!expanded) window.StateAnalytics?.track('provenance_opened'); } return; }
    const a=e.target.closest('[data-action]'); if(!a)return;
    const act=a.dataset.action;
    if(act==='open-specific-review'){
      closeDialog();
      const reviewId=a.dataset.reviewId;
      state.expandedReviewId=reviewId;
      state.openItemSections.reviews=false;
      navigateTo('open-items');
      // QA follow-up (2026-09-14): navigateTo() always scrolls to top, so
      // the review opened here (often well down the list) rendered
      // expanded but off-screen -- the user landed at the top of Open
      // Items with no visible sign that their click did anything.
      root.querySelector(`[data-review-card="${CSS.escape(reviewId)}"]`)?.scrollIntoView({block:'center'});
    }
    else if(act==='toggle-open-questions'){state.openQuestionsExpanded=!state.openQuestionsExpanded;renderOpenItems();}
    else if(act==='show-demo-help'){showDemoHelp();}
    else if(act==='demo-start-ask'){
      closeDialog();navigateTo('overview');
      // Ask no longer has an inline Workspace instance -- routes into the
      // Ask State drawer (context-product-polish.js) the same way its own
      // starter chips do, via a synthetic click on its data-review-batch-prompt
      // delegated listener.
      const proxy=document.createElement('button');proxy.type='button';proxy.dataset.reviewBatchPrompt='What should I know about this project?';document.body.appendChild(proxy);proxy.click();proxy.remove();
    }
    else if(act==='demo-start-note'){closeDialog();showAddDialog(state.data.sampleInformationOptions?.plan||state.data.sampleInformation||'');}
    else if(act==='demo-start-project'){closeDialog();navigateTo('project-overview');}
    else if(act==='project-settings')showProjectSettings();
    else if(act==='save-project-rule'){const text=document.getElementById('projectRuleText')?.value.trim();const category=document.getElementById('projectRuleCategory')?.value||'Interpretation';if(text){try{const rule=await API.createRule(text,category);if(!state.projectRules.some(x=>x.id===rule.id))state.projectRules.push(rule);showProjectSettings();}catch(err){showDialog(`<span class="eyebrow">Couldn’t save rule</span><h2 id="dialogTitle">Rule was not added.</h2><p>${esc(err.message)}</p>`);}}}
    else if(act==='delete-project-rule'){try{await API.deleteRule(a.dataset.ruleId);state.projectRules=state.projectRules.filter(x=>x.id!==a.dataset.ruleId);showProjectSettings();}catch(err){showDialog(`<span class="eyebrow">Couldn’t remove rule</span><h2 id="dialogTitle">Rule is still active.</h2><p>${esc(err.message)}</p>`);}}
    else if(act==='copy-result'){const text=state.result?.liveAsk&&ASK?.portableText?ASK.portableText(state.result.liveAsk,liveRecordStatus()):(document.querySelector('.answer-content')?.innerText||'');const label='Copy';navigator.clipboard?.writeText(text);a.textContent='Copied';setTimeout(()=>a.textContent=label,1200);}
    else if(act==='toggle-projects'){state.projectMenuOpen=!state.projectMenuOpen;updateNav();}
    else if(act==='switch-project'){
      const projectId=a.dataset.projectId;
      if(!projectId||projectId===state.data.project?.id){state.projectMenuOpen=false;render();return;}
      state.projectMenuOpen=false;
      state.isAnalyzing=true;
      showDialog(`<span class="eyebrow">Switching projects</span><h2 id="dialogTitle">Opening ${esc(a.textContent.replace('Current','').trim())}…</h2><p>Loading Current State, Reviews, Questions, History, and Rules for this project.</p>`);
      try{
        await activateProject(projectId);
        window.StateAnalytics?.track('project_switched',{projectId});
      }catch(err){
        state.isAnalyzing=false;
        showDialog(`<span class="eyebrow">Couldn't switch projects</span><h2 id="dialogTitle">The project was not changed.</h2><p>${esc(err.message)}</p><div class="dialog-actions"><button class="btn primary" data-action="close-dialog">Close</button></div>`);
      }
    }
    else if(act==='new-project'){
      state.projectMenuOpen=false;
      showDialog(`<span class="eyebrow">New project</span><h2 id="dialogTitle">Start a blank project</h2><p>Creates an empty project with no seeded Current State, Reviews, or Rules — a fresh place to build understanding from scratch.</p><p class="settings-note shared-project-note" id="sharedProjectNote"><strong>Projects here are shared.</strong> Other visitors can see, edit, and delete any project created here, so don’t add anything private.</p><label for="newProjectName" class="new-project-label">Project name</label><input id="newProjectName" class="dialog-input" type="text" maxlength="200" placeholder="e.g. AI Notes" autofocus required aria-describedby="sharedProjectNote newProjectNameError" /><p id="newProjectNameError" class="dialog-field-error" role="alert" hidden>Enter a project name.</p><div class="dialog-actions"><button class="btn primary" data-action="save-new-project">Create project</button><button class="btn secondary" data-action="close-dialog">Cancel</button></div>`);
    }
    else if(act==='save-new-project'){
      const name=document.getElementById('newProjectName')?.value.trim();
      // #482: an empty name used to do nothing at all.
      if(!name){const error=document.getElementById('newProjectNameError');if(error)error.hidden=false;document.getElementById('newProjectName')?.focus();return;}
      state.isAnalyzing=true;
      showDialog(`<span class="eyebrow">Creating project</span><h2 id="dialogTitle">Setting up ${esc(name)}…</h2>`);
      try{
        const project=await API.createProject(name);
        state.data.projects=[...(state.data.projects||[]),project];
        await activateProject(project.id);
        window.StateAnalytics?.track('project_created',{projectId:project.id});
      }catch(err){
        state.isAnalyzing=false;
        showDialog(`<span class="eyebrow">Couldn't create project</span><h2 id="dialogTitle">The project was not created.</h2><p>${esc(err.message)}</p><div class="dialog-actions"><button class="btn primary" data-action="close-dialog">Close</button></div>`);
      }
    }
    else if(act==='retry-hydration'){await hydrateBackend();}
    else if(act==='clear-note-filters'){state.notesDateFilter='all';state.notesFilter='all';state.notesSearch='';renderNotes();}
    else if(act==='clear-history-search'){state.historySearch='';renderHistory();}
    else if(act==='new-note'){state.noteComposerOpen=true;state.editingNoteId=null;renderNotes();}
    else if(act==='cancel-new-note'){state.noteComposerOpen=false;renderNotes();}
    else if(act==='save-new-note'){
      const title=document.getElementById('newNoteTitle')?.value||'Untitled note';
      const text=document.getElementById('newNoteText')?.value||'';
      try{if(await saveWorkingNote(title,text)){state.noteComposerOpen=false;renderNotes();}}catch(err){showDialog(`<span class="eyebrow">Couldn’t save draft</span><h2 id="dialogTitle">Your draft was not saved.</h2><p>${esc(err.message)}</p>`);}
    }
    else if(act==='toggle-note'){
      if(e.target.closest('button,input,textarea'))return;
      // The whole card is one clickable toggle target, so dragging to select
      // note text ends with a mouseup on that same target -- which still
      // fires a click. Without this guard, that click re-renders the list
      // (renderNotes() below) immediately after, which tears down the DOM
      // text nodes the selection was anchored to and wipes it out, making it
      // look like note text can never be selected at all.
      if(window.getSelection && String(window.getSelection()).length>0)return;
      const id=a.dataset.noteId;
      if(state.expandedNotes.has(id)){state.expandedNotes.delete(id);if(state.editingNoteId===id)state.editingNoteId=null;}
      else state.expandedNotes.add(id);
      renderNotes();
    }
    else if(act==='edit-note'){const n=state.data.notes.find(x=>x.id===a.dataset.noteId);if(n&&!n.backendManaged){state.expandedNotes.add(n.id);state.editingNoteId=n.id;renderNotes();}}
    else if(act==='cancel-note-edit'){state.editingNoteId=null;renderNotes();}
    else if(act==='save-note-edit'){
      const n=state.data.notes.find(x=>x.id===a.dataset.noteId);
      if(n&&!n.backendManaged){
        const title=(document.getElementById(`editNoteTitle-${n.id}`)?.value||n.title).trim()||'Untitled note';
        const content=(document.getElementById(`editNoteText-${n.id}`)?.value||n.text).trim();
        try{
          if(n.draftId){const updated=await API.updateDraft(n.draftId,title,content);n.title=updated.title;n.text=updated.content;n.date=formatBackendDate(updated.updated_at);n.dateISO=updated.updated_at;}
          else{n.title=title;n.text=content;}
          state.editingNoteId=null;renderNotes();
        }catch(err){showDialog(`<span class="eyebrow">Couldn’t save draft</span><h2 id="dialogTitle">Your changes were not saved.</h2><p>${esc(err.message)}</p>`);}
      }
    }
    else if(act==='send-note-review'){sendNoteToReview(a.dataset.noteId);}
    else if(act==='go-notes'){closeDialog();navigateTo('notes');}
    else if(act==='open-question'){ const q=state.data.questions.find(x=>x.id===a.dataset.questionId); if(q) showDialog(questionDialogHtml(q)); else openQuestionById(a.dataset.questionId); }
    else if(act==='open-answered-question'){ openQuestionById(a.dataset.questionId); }
    else if(act==='show-more-answered'){ const s=answeredState(); if(s.status!=='loading'&&s.nextOffset!=null) loadAnswered(s.nextOffset); }
    else if(act==='retry-answered-questions'){ loadAnswered(0); }
    else if(act==='view-answer-evidence'){ const n=state.data.notes.find(x=>x.evidenceId===a.dataset.evidenceId); if(n){ closeDialog(); state.expandedNotes.add(n.id); navigateTo('notes'); setTimeout(()=>root.querySelector(`[data-note-id="${CSS.escape(n.id)}"]`)?.scrollIntoView({block:'center'}),60); } }
    else if(act==='view-answer-history'){ closeDialog(); state.historyEvidenceId=a.dataset.evidenceId; state.historyTopic=null; state.historySearch=''; navigateTo('history',{preserveHistoryEvidence:true}); window.STATE_HISTORY_NAV?.pushHistoryTopic?.(null); }
    else if(act==='mark-blocking'){const q=state.data.questions.find(x=>x.id===a.dataset.questionId);if(q)showDialog(`<span class="eyebrow">Blocking question</span><h2 id="dialogTitle">What does this block?</h2><p>A question is blocking only when a concrete project dependency cannot move without the answer.</p><p><strong>${esc(q.text)}</strong></p><input id="questionBlocks" class="dialog-input" aria-label="Blocked dependency" placeholder="Example: Security approval for pilot data flow"><div class="dialog-actions"><button class="btn primary" data-action="save-blocking" data-question-id="${q.id}">Mark blocking</button><button class="btn secondary" data-action="close-dialog">Cancel</button></div>`);}
    else if(act==='save-blocking'){const q=state.data.questions.find(x=>x.id===a.dataset.questionId);const blocks=document.getElementById('questionBlocks')?.value.trim();if(q&&blocks){try{const updated=await API.setQuestionBlocking(q.id,true,blocks);q.blocking=!!updated.blocking;q.blocks=updated.blocks||blocks;closeDialog();renderOpenItems();}catch(err){showDialog(`<span class="eyebrow">Couldn’t update question</span><h2 id="dialogTitle">Question is still open.</h2><p>${esc(err.message)}</p>`);}}}
    else if(act==='unmark-blocking'){const q=state.data.questions.find(x=>x.id===a.dataset.questionId);if(q){try{const updated=await API.setQuestionBlocking(q.id,false,null);q.blocking=!!updated.blocking;q.blocks=updated.blocks||null;closeDialog();renderOpenItems();}catch(err){showDialog(`<span class="eyebrow">Couldn’t update question</span><h2 id="dialogTitle">Blocking status was not changed.</h2><p>${esc(err.message)}</p>`);}}}
    else if(act==='answer-question'){ const q=state.data.questions.find(x=>x.id===a.dataset.questionId); if(q) showDialog(answerQuestionDialogHtml(q)); }
    else if(act==='submit-question-answer'){
      const text=document.getElementById('questionAnswer')?.value.trim();
      const q=state.data.questions.find(x=>x.id===a.dataset.questionId);
      if(text&&q){
        state.isAnalyzing=true; showDialog(analyzingDialog()); startAnalysisClock();
        try{
          const result=await submitEvidence(text,`question_response:${q.id}`);
          const stamp=Date.now(), noteId='n-q-'+stamp;
          const apiReviews=(result.reviews||[]).map(r=>mapApiReview(r,text));
          state.data.notes.unshift({id:noteId,title:'Answer to: '+q.text,text,source:'Question response',date:todayLabel(),dateISO:todayISO(),topics:q.topics,status:apiReviews.length?'pending':'no_review_needed',reviewId:apiReviews[0]?.id||null,reviewIds:apiReviews.map(r=>r.id),evidenceId:result.evidence_id});
          apiReviews.forEach(r=>{r.evidenceId=noteId; upsertBackendReview(r);});
          state.reviewBannerDismissed=false; state.isAnalyzing=false; stopAnalysisClock(); updateNav();
          if(apiReviews.length) showDialog(`<span class="eyebrow">Added</span><h2 id="dialogTitle">Answer sent to Review.</h2><p>The question stays unresolved until you accept reviewed evidence that establishes an answer.</p><div class="dialog-actions"><button class="btn primary" data-action="go-review">Go to Review</button></div>`);
          else showDialog(`<span class="eyebrow">Reviewed</span><h2 id="dialogTitle">The question stays open.</h2><p>The evidence did not produce a State change, so it was not enough to resolve this question.</p>`);
        }catch(e){ await showAnalysisFailure(e,{draftMessage:'The question stays open.',safeContext:'Your question response',retry:note=>showDialog(answerQuestionDialogHtml(q,text,note))}); }
      }
    }
    else if(act==='close-result'||act==='new-ask'){const oldAskInput=document.getElementById('askInput');if(oldAskInput)oldAskInput.value='';state.result=null;state.resultQuery='';state.askInputDraft='';state.refinements=[];renderOverview();requestAnimationFrame(()=>document.getElementById('askInput')?.focus());}
    else if(act==='go-open-question'){const q=state.data.questions.find(x=>x.id===a.dataset.questionId);if(q)showDialog(questionDialogHtml(q));else openQuestionById(a.dataset.questionId);}
    else if(act==='add-info'||act==='suggest-update')showAddDialog();
    else if(act==='something-changed')showAddDialog('',{description:'What changed or what is incorrect? Add what you learned — State will compare it with Current State.'});
    else if(act==='confirm-demo-reset'){const projectName=state.data.project?.name||'this project';showDialog(`<span class="eyebrow">Reset to starting scenario</span><h2 id="dialogTitle">Restore the ${esc(projectName)} starting scenario?</h2><p>This removes everything created during testing and restores the same curated starting State, open Reviews, blockers, Questions, Notes, Rules, and History.</p><div class="dialog-actions"><button class="btn primary" data-action="reset-demo">Reset ${esc(projectName)}</button><button class="btn secondary" data-action="project-settings">Cancel</button></div>`);}
    else if(act==='reset-demo'){const projectName=state.data.project?.name||'this project';state.isAnalyzing=true;showDialog(`<span class="eyebrow">Resetting ${esc(projectName)}</span><h2 id="dialogTitle">Restoring ${esc(projectName)}…</h2><p>Rebuilding the curated starting scenario.</p>`);try{await API.resetDemo();await hydrateBackend();state.result=null;state.resultQuery='';state.askInputDraft='';state.isAnalyzing=false;closeDialog();navigateTo('overview');}catch(err){state.isAnalyzing=false;showDialog(`<span class="eyebrow">Reset failed</span><h2 id="dialogTitle">${esc(projectName)} was not reset.</h2><p>${esc(err.message)}</p><div class="dialog-actions">${err?.isTimeout?'<button class="btn primary" data-action="reload-page">Refresh page</button>':''}<button class="btn secondary" data-action="close-dialog">Close</button></div>`);}}
    else if(act==='confirm-delete-project'){const projectName=state.data.project?.name||'this project';showDialog(`<span class="eyebrow">Delete project</span><h2 id="dialogTitle">Permanently delete ${esc(projectName)}?</h2><p>This removes all of its Notes, Evidence, Reviews, Questions, Current State, and History. This cannot be undone.</p><div class="dialog-actions"><button class="btn primary" data-action="delete-project">Delete ${esc(projectName)}</button><button class="btn secondary" data-action="project-settings">Cancel</button></div>`);}
    else if(act==='delete-project'){
      const projectId=state.data.project?.id, projectName=state.data.project?.name||'this project';
      if(!projectId)return;
      state.isAnalyzing=true;
      showDialog(`<span class="eyebrow">Deleting</span><h2 id="dialogTitle">Deleting ${esc(projectName)}…</h2>`);
      try{
        const result=await API.deleteProject(projectId);
        state.data.projects=(state.data.projects||[]).filter(p=>p.id!==projectId);
        await activateProject(result.active.id);
        window.StateAnalytics?.track('project_deleted',{projectId});
      }catch(err){
        state.isAnalyzing=false;
        showDialog(`<span class="eyebrow">Couldn't delete project</span><h2 id="dialogTitle">${esc(projectName)} was not deleted.</h2><p>${esc(err.message)}</p><div class="dialog-actions"><button class="btn primary" data-action="close-dialog">Close</button></div>`);
      }
    }
    else if(act==='reload-page'){window.location.reload();}
    else if(act==='review-receipt-project'){const area=a.dataset.projectArea||'general';closeDialog();navigateTo('project-overview');requestAnimationFrame(()=>scrollProjectTarget(`project-${area}`));}
    else if(act==='close-dialog'){if(!state.isAnalyzing)closeDialog();}
    else if(act==='dismiss-and-open-items'){closeDialog();navigateTo('open-items');}
    else if(act==='retry-analysis'){ const evidenceId=a.dataset.evidenceId; state.isAnalyzing=true; showDialog(analyzingDialog()); startAnalysisClock(); try{await retryEvidenceAnalysis(evidenceId); state.isAnalyzing=false; stopAnalysisClock(); await hydrateBackend(); showDialog(`<span class="eyebrow">Done</span><h2 id="dialogTitle">Analysis complete.</h2><p>Open Items now reflects anything that needs your decision.</p><div class="dialog-actions"><button class="btn primary" data-action="go-review">View Open Items</button></div>`);}catch(err){state.isAnalyzing=false;stopAnalysisClock();showDialog(`<span class="eyebrow">Still unavailable</span><h2 id="dialogTitle">Your note is still safe.</h2><p>${esc(err.message)}</p><div class="dialog-actions"><button class="btn primary" data-action="close-dialog">Close</button></div>`);} }
    else if(act==='promote-evidence'){
      const evidenceId=a.dataset.evidenceId;
      state.isAnalyzing=true;
      showDialog(`<span class="eyebrow">Reconsidering</span><h2 id="dialogTitle">Asking State to reconsider this note…</h2><p>State will look again and decide what, if anything, belongs in Current State.</p>`);
      try{
        const result=await API.promoteEvidence(evidenceId);
        state.isAnalyzing=false;
        await hydrateBackend();
        if((result.reviews||[]).length){
          showDialog(`<span class="eyebrow">Review created</span><h2 id="dialogTitle">State found something to review.</h2><p>${result.reviews.length===1?'1 Review needs your decision.':`${result.reviews.length} Reviews need your decisions.`}</p><div class="dialog-actions"><button class="btn primary" data-action="go-review">View Review</button></div>`);
        }else{
          showDialog(`<span class="eyebrow">Still no review</span><h2 id="dialogTitle">State still didn't find anything to propose.</h2><p>The note is preserved as Evidence either way. You can edit it to add more detail and try again, or leave it as reference material.</p>`);
        }
      }catch(err){
        state.isAnalyzing=false;
        showDialog(`<span class="eyebrow">Couldn't reconsider</span><h2 id="dialogTitle">This note is still safe.</h2><p>${esc(err.message)}</p><div class="dialog-actions"><button class="btn primary" data-action="close-dialog">Close</button></div>`);
      }
    }
    else if(act==='sample-info'){ const t=document.getElementById('addInfoText'); const samples=state.data.sampleInformationOptions||{}; const value=samples[a.dataset.sample]||state.data.sampleInformation; if(t){t.value=value;t.focus();t.setSelectionRange(t.value.length,t.value.length);syncEvidenceSubmit();} }
    else if(act==='save-info')saveInformation();
    else if(act==='go-review'){closeDialog();navigateTo('open-items');}
    else if(act==='review-now'){ const r=state.data.reviews.find(x=>x.id===a.dataset.review); if(r) showDialog(`<span class="eyebrow">Review, without leaving your answer</span><h2 id="dialogTitle">Review this change</h2>${reviewCard(r,true,false)}`); }
    else if(act==='track-question')addQuestion(a.dataset.question||state.resultQuery);
    else if(act==='go-questions'){closeDialog();navigateTo('open-items');}
    else if(act==='review-update'||act==='review-keep')decideReview(a.dataset.review,act==='review-update'?'update':'keep-current');
    else if(act==='confirm-review-update')executeReviewDecision(a.dataset.review,'update',false);
    else if(act==='review-acknowledge-risk'||act==='review-dismiss-risk')decideReview(a.dataset.review,act==='review-acknowledge-risk'?'acknowledge-risk':'dismiss-risk');
    else if(act==='open-adjust-review')openAdjustDialog(a.dataset.review);
    else if(act==='confirm-review-adjust')confirmReviewAdjust(a.dataset.review);
    // #678 / DEC-026: re-check actions on Current State. "Still true" takes an optional note saved to History;
    // a re-check Question goes through the ordinary Add question dialog, prefilled for the person to edit.
    // #679 / DEC-027: close the selected proposals without applying them, after a confirm naming them.
    else if(act==='bulk-leave-unchanged'){const ids=[...(state.selectedReviewIds||[])];const picked=uiPendingReviews().filter(r=>ids.includes(r.id)&&OPEN_ITEMS_VIEW.bulkEligible(r));if(picked.length)showDialog(`<span class="eyebrow">Keep Current State as is</span><h2 id="dialogTitle">Close ${picked.length} proposed ${picked.length===1?'change':'changes'} without applying ${picked.length===1?'it':'them'}?</h2><p>${esc(OPEN_ITEMS_VIEW.bulkKeepConfirmText(picked))}</p><ul class="bulk-review-list">${picked.map(r=>`<li>${esc(r.summary)}</li>`).join('')}</ul><div class="dialog-actions"><button class="btn primary" data-action="confirm-bulk-leave-unchanged">Keep Current State as is</button><button class="btn secondary" data-action="close-dialog">Cancel</button></div>`);}
    else if(act==='confirm-bulk-leave-unchanged'){const ids=[...(state.selectedReviewIds||[])];closeDialog();await bulkLeaveUnchanged(ids);state.selectedReviewIds=new Set();updateNav();render();}
    else if(act==='toggle-show-dates'){state.showDates=!state.showDates;renderProjectOverview();}
    else if(act==='clear-recheck-filter'){state.recheckOnly=false;renderProjectOverview();}
    else if(act==='open-recheck-items'){state.recheckOnly=true;state.showDates=false;navigateTo('project-overview');}
    else if(act==='open-recheck-settings'){navigateTo('settings');setTimeout(()=>document.getElementById('settings-recheck')?.scrollIntoView({block:'start'}),60);}
    else if(act==='state-still-true'){const k=state.data.knowledge.find(x=>x.id===a.dataset.stateId);if(k)showDialog(`<span class="eyebrow">Current State</span><h2 id="dialogTitle">Still true?</h2><p>“${esc(k.statement)}”</p><input id="stillTrueNote" class="dialog-input" maxlength="500" aria-label="Note" placeholder="Add a note (optional)"/><div class="dialog-actions"><button class="btn primary" data-action="confirm-still-true" data-state-id="${esc(k.id)}">Confirm</button><button class="btn secondary" data-action="close-dialog">Cancel</button></div>`);}
    else if(act==='confirm-still-true'){const note=document.getElementById('stillTrueNote')?.value||'';a.disabled=true;try{const result=await API.confirmStateItem(a.dataset.stateId,note.trim());syncApiState(result.state||[]);if(result.confirmation)state.data.confirmations=[{...result.confirmation,confirmed_at:new Date().toISOString().slice(0,19).replace('T',' '),statement:state.data.knowledge.find(x=>x.id===a.dataset.stateId)?.statement||''},...(state.data.confirmations||[])];closeDialog();render();showToast('Confirmed still true. Current State was not changed.');}catch(error){a.disabled=false;showToast('Could not confirm this item. Try again.');}}
    else if(act==='suggest-recheck-question'){const k=state.data.knowledge.find(x=>x.id===a.dataset.stateId);if(k){showDialog(`<span class="eyebrow">Known unknown</span><h2 id="dialogTitle">Add a question</h2><input id="manualQuestion" class="dialog-input" aria-label="New project question" placeholder="What does the project still need to establish?"/><div class="dialog-actions"><button class="btn primary" data-action="save-question">Track question</button><button class="btn secondary" data-action="close-dialog">Cancel</button></div>`);const input=document.getElementById('manualQuestion');if(input)input.value=`Is this still true: “${k.statement}”?`;}}
    else if(act==='add-question')showDialog(`<span class="eyebrow">Known unknown</span><h2 id="dialogTitle">Add a question</h2><input id="manualQuestion" class="dialog-input" aria-label="New project question" placeholder="What does the project still need to establish?"/><div class="dialog-actions"><button class="btn primary" data-action="save-question">Track question</button><button class="btn secondary" data-action="close-dialog">Cancel</button></div>`);
    else if(act==='save-question'){const t=document.getElementById('manualQuestion')?.value;closeDialog();addQuestion(t);}
    else if(act==='confirm-stop-question'){const q=state.data.questions.find(q=>q.id===a.dataset.questionId);if(q)showDialog(`<span class="eyebrow">Open question</span><h2 id="dialogTitle">Stop tracking this question?</h2><p>It will be removed from the open questions list. This does not change any reviewed project understanding.</p><div class="dialog-actions"><button class="btn primary" data-action="stop-question" data-question-id="${q.id}">Stop tracking</button><button class="btn secondary" data-action="close-dialog">Cancel</button></div>`);}
    else if(act==='stop-question'){const q=state.data.questions.find(q=>q.id===a.dataset.questionId);if(q?.backendManaged){try{await API.stopQuestion(q.id);q.status='stopped';}catch(err){showDialog(`<span class="eyebrow">Couldn’t stop tracking</span><h2 id="dialogTitle">Question is still open.</h2><p>${esc(err.message)}</p><div class="dialog-actions"><button class="btn primary" data-action="close-dialog">Close</button></div>`);return;}}else if(q)q.status='stopped';closeDialog();navigateTo('open-items');}
    else if(act==='copy-note'){const n=state.data.notes.find(x=>x.id===a.dataset.noteId);if(n){navigator.clipboard?.writeText(n.text);a.textContent='Copied';}}
  });

  // #679: selecting Reviews for bulk "Keep Current State as is".
  document.addEventListener('change',e=>{
    const box=e.target.closest?.('[data-review-select]');if(!box)return;
    state.selectedReviewIds=state.selectedReviewIds||new Set();
    if(box.checked)state.selectedReviewIds.add(box.dataset.reviewSelect);else state.selectedReviewIds.delete(box.dataset.reviewSelect);
    renderOpenItems();
  });
  window.STATE_RECHECK_LOOKUP=id=>{const k=state.data.knowledge.find(x=>x.id===id&&x.state==='current');return k?{needsRecheck:!!k.needsRecheck,lastConfirmed:k.lastConfirmed}:null;};
  // #678: Settings changed the project's reminders or cleared an item's interval.
  document.addEventListener('state:recheck-changed',e=>{if(e.detail?.state)syncApiState(e.detail.state);if(e.detail&&'recheckDays' in e.detail&&e.detail.recheckDays!==undefined)state.data.recheckDays=e.detail.recheckDays;});
  // #678: an item's own re-check interval, from the "Show dates" view.
  document.addEventListener('change',async e=>{
    const select=e.target.closest?.('[data-action="set-item-recheck"]');if(!select)return;
    const days=select.value?Number(select.value):null;select.disabled=true;
    try{const result=await API.setItemRecheckDays(select.dataset.stateId,days);syncApiState(result.state||[]);renderProjectOverview();}
    catch(error){select.disabled=false;showToast('Could not change the re-check interval. Try again.');}
  });
  document.addEventListener('change',e=>{ if(e.target.id==='notesStatusFilter'){state.notesFilter=e.target.value;renderNotes();} else if(e.target.id==='uploadInfoFile'){const file=e.target.files&&e.target.files[0]; e.target.value=''; if(file)uploadInformation(file);} });

  // #751 (Paige, Nov 30): Add Evidence's submit stays disabled until there is a note to send. A file needs no
  // submit (choosing or dropping one uploads it straight away), so the note is the only thing this button sends.
  function syncEvidenceSubmit(){
    const text=document.getElementById('addInfoText'), button=document.querySelector('.dialog [data-action="save-info"]');
    if(text&&button) button.disabled=!text.value.trim();
  }
  document.addEventListener('input',e=>{
    if(e.target.id==='addInfoText') syncEvidenceSubmit();
    if(e.target.id==='notesSearch'){
      state.notesSearch=e.target.value;
      const list=document.getElementById('notesList'); const notes=filteredNotes();
      if(list) list.innerHTML=notes.map(simpleNote).join('') || '<div class="empty-state"><h3>Nothing here.</h3><p>No notes match these filters.</p></div>';
      const summary=document.getElementById('notesFilterSummary'); if(summary) summary.outerHTML=notesFilterSummary(notes);
    }
    if(e.target.id==='historySearch'){state.historySearch=e.target.value;updateHistoryResults();}
    if(e.target.id==='askInput'){state.askInputDraft=e.target.value;}
  });
  let projectScrollScheduled=false;
  window.addEventListener?.('scroll',()=>{
    if(state.view!=='project-overview'||projectScrollScheduled)return;
    projectScrollScheduled=true;
    requestAnimationFrame(()=>{projectScrollScheduled=false;updateProjectSubnavActive();});
  },{passive:true});

  document.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target.matches('.note-index-row[data-action="toggle-note"]')){e.preventDefault();const id=e.target.dataset.noteId;if(state.expandedNotes.has(id))state.expandedNotes.delete(id);else state.expandedNotes.add(id);renderNotes();}
    if(e.key==='Escape'&&state.projectMenuOpen){state.projectMenuOpen=false;updateNav();document.getElementById('projectSwitcher')?.focus();return;}
    if(e.key==='Escape'&&!overlay.hidden && !state.isAnalyzing){closeDialog();return;}
    if(e.key==='Tab'&&!overlay.hidden){
      const dialog=document.querySelector('.dialog');
      const focusables=[...dialog.querySelectorAll('button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')];
      if(!focusables.length){e.preventDefault();dialog.focus();return;}
      const first=focusables[0],last=focusables[focusables.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  // #projectMenu is reparented to document.body (see updateNav()) to escape
  // the sidebar's stacking context, so an outside-click check scoped only to
  // .sidebar-project would treat every click inside the now-detached menu
  // itself as "outside" and close it before a switch-project click could land.
  document.addEventListener('click',e=>{ if(state.projectMenuOpen && !e.target.closest('.sidebar-project') && !e.target.closest('#projectMenu') && !e.target.closest('[data-action="toggle-projects"]')){state.projectMenuOpen=false;updateNav();} });
  overlay.addEventListener('click',e=>{if(e.target===overlay && !state.isAnalyzing) closeDialog();});
  // Question rows are native <details>; remember which are open so a re-render
  // (a late load, a retry) doesn't collapse the one someone is reading (#487).
  // `toggle` doesn't bubble, hence the capture listener.
  document.addEventListener('toggle',e=>{
    const row=e.target; if(!row.matches?.('details.open-question-item')) return;
    const id=row.dataset.questionId; if(!id) return;
    if(row.open) state.openQuestionIds.add(id); else state.openQuestionIds.delete(id);
  },true);
  // Drag-and-drop onto the Add Evidence dialog, reusing the exact same
  // uploadInformation() path as the file-picker link -- no new backend or
  // upload logic, just another way to hand it a File. Scoped to whenever
  // #addInfoText is present (i.e. the Add Evidence dialog is open) rather
  // than a dedicated listener target, since dialogBody's contents are
  // fully replaced on every showDialog() call. dragenter/dragleave use a
  // counter (not a boolean) because both fire once per descendant element
  // as the pointer crosses it, not just once for the dialog as a whole --
  // a boolean would drop the highlight while still dragging over a child.
  let dragDepth=0;
  const dialogEl=()=>document.querySelector('.dialog');
  overlay.addEventListener('dragenter',e=>{
    if(!document.getElementById('addInfoText'))return;
    e.preventDefault();
    dragDepth++;
    dialogEl()?.classList.add('dialog-drag-over');
  });
  overlay.addEventListener('dragover',e=>{
    if(!document.getElementById('addInfoText'))return;
    e.preventDefault();
  });
  overlay.addEventListener('dragleave',e=>{
    if(!document.getElementById('addInfoText'))return;
    dragDepth=Math.max(0,dragDepth-1);
    if(dragDepth===0)dialogEl()?.classList.remove('dialog-drag-over');
  });
  overlay.addEventListener('drop',e=>{
    if(!document.getElementById('addInfoText'))return;
    e.preventDefault();
    dragDepth=0;
    dialogEl()?.classList.remove('dialog-drag-over');
    const files=e.dataTransfer?.files;
    if(!files||!files.length)return;
    if(files.length>1){
      showDialog(`<span class="eyebrow">One file at a time</span><h2 id="dialogTitle">Drop a single file.</h2><p>State can take one file per upload right now. Try dragging just one, or use the file picker to choose one at a time.</p><div class="dialog-actions"><button class="btn primary" data-action="close-dialog">Close</button></div>`);
      return;
    }
    uploadInformation(files[0]);
  });
  // The Slack "Connect Slack" OAuth round trip ends with the backend
  // redirecting the browser back here with ?slack_connect=success|error.
  // Land directly on Settings' Slack section with that result instead of
  // leaving the user on Workspace with an unexplained query string. Safe
  // to call navigateTo() directly now that render()'s views map has an
  // explicit no-op for 'settings' -- previously this raced with
  // hydrateBackend()'s async completion (in flight on every fresh page
  // load) falling back to Workspace content the moment it resolved, which
  // is the real bug that was fixed above, not anything specific to this
  // boot step.
  const bootParams=new URLSearchParams(location.search);
  const slackConnectResult=bootParams.get('slack_connect');
  if(slackConnectResult){
    window.__stateSlackConnectResult=slackConnectResult;
    window.__stateScrollAnchor='settings-slack';
    bootParams.delete('slack_connect');
    const cleanedSearch=bootParams.toString();
    history.replaceState(history.state,'',location.pathname+(cleanedSearch?`?${cleanedSearch}`:'')+'#settings');
    navigateTo('settings');
  }
  window.STATE_ASK_TEST_API={state,openReviewSource,detectAskIntent,intentAskHtml,looksLikeQuestion,hasExplicitUpdateIntent,upsertBackendReview,replaceBackendOpenReviews,mapApiReview,linkedReviewFor,questionDialogHtml,renderOverview,renderOpenItems,refreshOpenReviews,historyType,syncApiHistory,addDialogHtml,historyEntry,hydrateBackend,showProjectSettings,openQuestionById,showDialog,closeDialog,activateProject,updateNav};
  // state.md #115: the live Ask State drawer (context-product-polish.js's
  // runAsk) is the only Ask surface a user actually reaches. Generic
  // inventory questions ("What needs review?") still need to route to a
  // compact Open Items card instead of spending a live backend Ask call, so
  // expose the detection+render step here (where detectAskIntent/
  // intentAskHtml/the real backend-hydrated review and question counts
  // already live) for the drawer to call before it ever calls the Ask
  // backend. detectAskIntent/intentAskHtml only handle those three routing
  // kinds now -- the much larger Northstar-specific legacy fallback layer
  // that used to live in this module (canned scenario answers, a vendor
  // contact, percentages, Tier-1/support/security narrative templates) was
  // dead code, unreachable from any live UI, and has been deleted rather
  // than generalized.
  // #693 (Nov 16): a question that names another project ("What open Reviews does the Northstar project have?" asked
  // in Juniper) must not get this project's counts. Leave it to the backend, which says which project Ask answers
  // from and declines (ask_software_answers.py). Names by full name, or by id when the id is a plain word.
  function namesOtherProject(raw){
    const words=s=>String(s||'').toLowerCase().replace(/[’']s\b/g,' ').replace(/[^a-z0-9]+/g,' ').trim();
    const q=` ${words(raw)} `;const active=state.data.project?.id;
    return (state.data.projects||[]).some(p=>p&&p.id!==active&&[p.name,/^[a-z]{4,}$/.test(String(p.id||''))?p.id:''].some(n=>{const w=words(n);return w&&q.includes(` ${w} `);}));
  }
  window.STATE_ASK_ROUTING=Object.freeze({
    askRoutingCardHtml(raw){
      if(namesOtherProject(raw))return null;
      const kind=detectAskIntent(raw)?.kind;
      if(kind!=='pending'&&kind!=='open'&&kind!=='blockers')return null;
      return intentAskHtml({kind});
    }
  });
  // Called by context-history.js's popstate handler after it re-activates the
  // History tab, so a Back press that lands on a topic-detail browser-history
  // entry actually restores that topic filter instead of always landing on
  // the plain list. See context-history.js for the paired pushHistoryTopic().
  window.STATE_HISTORY_RESTORE=(topic)=>{ if(state.view!=='history')return; state.historyTopic=topic||null; renderHistory(); };
  render();
  hydrateBackend();
})();
