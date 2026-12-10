(() => {
  const API = window.STATE_API;
  const ASK = window.STATE_ASK;
  const DATA = window.PROJECT_CONTEXT_DATA || {};
  const APP = () => window.STATE_ASK_TEST_API;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const asList = (payload, keys = []) => {
    if (Array.isArray(payload)) return payload;
    for (const key of keys) if (Array.isArray(payload?.[key])) return payload[key];
    return [];
  };
  const truncate = (value, max = 190) => {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    return text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : text;
  };

  // QA follow-up (2026-09-14): these used to be one fixed list for every
  // project. Two problems: "Prep me for my next meeting" implied a calendar
  // State has no access to (renamed below to be honest about what it
  // actually returns), and "Why did we keep human review?" is Northstar-only
  // vocabulary that's nonsensical on Juniper -- confirmed live. Rather than
  // go fully dynamic/generated (a real cost and a real risk of suggesting
  // something structurally odd for a thin project record), starters stay
  // static wording but are now chosen per project, decided explicitly rather
  // than inferred. The three GENERIC starters cover project-agnostic
  // capability shapes (prioritized briefing, recent change, open unknowns);
  // PROJECT_STARTERS supplies the "why" and "blockers" shapes with wording
  // grounded in each project's own real content; an unrecognized project id
  // (a future third project, or this module loading before hydration)
  // falls back to GENERIC_FALLBACK_EXTRA -- worded to assume nothing about
  // the project's domain, per the same guardrail #114 was built around.
  const GENERIC_STARTERS = [
    ['What should I know?', 'Give me the most consequential project briefing for right now. Prioritize what matters most, then keep accepted Current State, pending Reviews, and unresolved Questions clearly separate.'],
    ['What changed recently?', 'What changed most recently in the project record? Use History and keep it distinct from anything still pending or unresolved.'],
    ['What are we still unsure about?', 'What is still unresolved? Keep open Questions and pending Evidence separate from accepted Current State.'],
  ];
  const PROJECT_STARTERS = {
    northstar: [
      ['Why did we keep human review?', 'Why did we keep human review for the pilot? Use Current State and History, and keep unresolved assumptions separate.'],
      ["What's blocking implementation?", 'What is blocking implementation planning right now? Distinguish confirmed blocking Questions from other unresolved items and pending Reviews.'],
    ],
    juniper: [
      ['Why is the move budgeted at $85,000?', 'Why is the move budgeted at $85,000? Use Current State and History, and keep unresolved assumptions separate.'],
      ["What's blocking the move?", 'What is blocking the office move right now? Distinguish confirmed blocking Questions from other unresolved items and pending Reviews.'],
    ],
  };
  const GENERIC_FALLBACK_EXTRA = [
    ['Why was that decided?', "Pick the project's most consequential settled decision and explain why it was decided, grounded in Current State and History. Keep unresolved assumptions separate."],
    ["What's blocking us?", 'What is blocking progress on this project right now? Distinguish confirmed blocking Questions from other unresolved items and pending Reviews.'],
  ];
  function startersFor(projectId) {
    return [...GENERIC_STARTERS, ...(PROJECT_STARTERS[projectId] || GENERIC_FALLBACK_EXTRA)];
  }
  function liveProjectId() {
    return document.getElementById('projectSwitcher')?.dataset?.projectId || DATA.project?.id || 'northstar';
  }
  function publishStarters(projectId) {
    const list = startersFor(projectId);
    window.STATE_ASK_STARTERS = list.map(([label, prompt]) => ({label, prompt}));
    return list;
  }
  let starters = publishStarters(liveProjectId());

  const ui = {
    drawerOpen: false,
    query: '',
    skipRouting: false,
    payload: null,
    resolvedContext: [],
    answerStateSignature: null,
    stale: false,
    running: false,
    inflightQuery: '',
    requestId: 0,
    askTiming: null,
    copyContextData: null,
  };


  function overlayParts() {
    return {overlay: document.getElementById('overlay'), body: document.getElementById('dialogBody')};
  }
  function openOverlay(html) {
    const {overlay, body} = overlayParts();
    if (!overlay || !body) return;
    body.innerHTML = html;
    overlay.hidden = false;
    overlay.scrollTop = 0;
    document.body.classList.add('modal-open');
    requestAnimationFrame(() => overlay.querySelector('.dialog')?.focus({preventScroll:true}));
  }
  function closeOverlay() {
    const {overlay, body} = overlayParts();
    if (!overlay || !body) return;
    overlay.hidden = true;
    body.innerHTML = '';
    document.body.classList.remove('modal-open');
  }
  function showToast(message) {
    document.querySelector('.state-toast')?.remove();
    const toast = document.createElement('div');
    toast.className = 'state-toast';
    toast.setAttribute('role','status');
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2600);
  }

  function stateTitle(item){return item.title || item.topic || item.name || 'Current State';}
  function stateStatement(item){return item.statement || item.current_statement || item.text || item.value || '';}
  function reviewText(item){return item.decision_question || item.title || item.summary || item.why_consequential || item.proposed || 'Review pending';}
  function questionText(item){return item.text || item.question || item.title || 'Open question';}
  // Nov 14: no fallback. Copy Context once fell back to the static Northstar fixture (context-data.js) when the
  // API failed, and copied those placeholder facts as "accepted project understanding" for any project.
  async function loadCopyContext(){
    if(!API) return null;
    try{
      const [stateRaw,reviewsRaw,questionsRaw] = await Promise.all([API.getState(),API.getReviews('open'),API.getQuestions('open')]);
      return {
        state:asList(stateRaw,['state','items','results']),
        reviews:asList(reviewsRaw,['reviews','items','results']),
        questions:asList(questionsRaw,['questions','items','results'])
      };
    }catch(_){return null;}
  }
  function buildContextText(mode,task){
    const data=ui.copyContextData;
    // QA follow-up (2026-09-14): DATA is window.PROJECT_CONTEXT_DATA, the
    // static pre-hydration fixture (context-data.js) -- its project.name
    // was always literally "Northstar" and, being truthy, always won over
    // the '||' fallbacks below it, so Copy Context labeled every project
    // "Northstar" even on Juniper (confirmed live). #projectSwitcher's own
    // dataset.name is kept in sync with the real active project by
    // syncProjectMenu() and is present on every view, so it's tried first now.
    const project=document.getElementById('projectSwitcher')?.dataset?.name || document.querySelector('.project-title-line h1, .project-title-line h2')?.textContent?.trim() || 'Project';
    const lines=['PROJECT CONTEXT FROM STATE',`Project: ${project}`];
    if(task) lines.push(`Task: ${task}`);
    lines.push('', 'Use this as maintained project context. CURRENT STATE is accepted project understanding. PENDING REVIEWS and OPEN QUESTIONS are not accepted facts. If another source conflicts with this context, call out the conflict instead of smoothing it over.', '', 'CURRENT STATE');
    const current=(data.state||[]).filter(item=>item.state===undefined || item.state==='current');
    if(current.length) current.forEach(item=>{const statement=stateStatement(item);if(statement) lines.push(`- ${stateTitle(item)}: ${statement}`);});
    else lines.push('- No accepted Current State items were available.');
    if(mode==='working'){
      lines.push('', 'PENDING REVIEWS');
      if(data.reviews?.length) data.reviews.forEach(item=>lines.push(`- [Needs review] ${reviewText(item)}`)); else lines.push('- None currently open.');
      lines.push('', 'OPEN QUESTIONS');
      if(data.questions?.length) data.questions.forEach(item=>lines.push(`- [${item.blocking?'Blocking':'Open question'}] ${questionText(item)}`)); else lines.push('- None currently open.');
    }
    return lines.join('\n').trim();
  }
  async function writeClipboard(text){
    if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);return;}
    const area=document.createElement('textarea');area.value=text;area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();document.execCommand('copy');area.remove();
  }
  function openCopyContextDialog(){
    openOverlay('<span class="eyebrow">Copy context</span><h2 id="dialogTitle">Take Current State with you.</h2><p class="copy-context-intro">Copy a clean context package to Claude, ChatGPT, another AI tool, or wherever you continue the work.</p><div class="copy-context-options"><label class="copy-context-option"><input type="radio" name="copyContextMode" value="working" checked><span><strong>Working context</strong><span>Current State plus pending Reviews and open Questions. Recommended when another tool needs both settled and unresolved context.</span></span></label><label class="copy-context-option"><input type="radio" name="copyContextMode" value="state"><span><strong>Current State only</strong><span>Only the project understanding the team currently treats as accepted.</span></span></label></div><div class="copy-context-task"><label for="copyContextTask">What are you working on? <span class="quiet-meta">Optional</span></label><input id="copyContextTask" autocomplete="off" placeholder="e.g. Prepare the next planning update"></div><p class="copy-context-status" id="copyContextStatus" role="status"></p><div class="dialog-actions"><button class="btn secondary" data-action="close-dialog">Cancel</button><button class="btn primary" data-review-batch-action="copy-context-confirm" disabled>Loading context…</button></div>');
    ui.copyContextData=null;
    loadCopyContext().then(data=>{
      ui.copyContextData=data;
      const button=document.querySelector('[data-review-batch-action="copy-context-confirm"]');
      if(!data){
        if(button)button.textContent='Unavailable';
        const status=document.getElementById('copyContextStatus');
        if(status)status.textContent='Current State could not be loaded, so there is nothing to copy. Close this and try again.';
        return;
      }
      if(button){button.disabled=false;button.textContent='Copy to clipboard';}
    });
  }
  async function confirmCopyContext(){
    const body=document.getElementById('dialogBody'); if(!body || !ui.copyContextData) return;
    const mode=body.querySelector('input[name="copyContextMode"]:checked')?.value || 'working';
    const task=body.querySelector('#copyContextTask')?.value.trim() || '';
    const button=body.querySelector('[data-review-batch-action="copy-context-confirm"]');
    const status=body.querySelector('#copyContextStatus');
    try{await writeClipboard(buildContextText(mode,task));if(button)button.textContent='Copied';if(status)status.textContent='Context copied.';window.StateAnalytics?.track('copy_context_used',{mode,hasTask:!!task});}
    catch(_){if(status)status.textContent='Copy failed. Your browser may be blocking clipboard access.';}
  }

  // Starter buttons with their icons (#450, from context-feedback-pass-2.js): the first four get
  // sparkle / calendar / check-doc / question; any further starter has no icon.
  const STARTER_ICONS=[
    '<svg viewBox="0 0 24 24"><path d="M12 2l1.7 5.3L19 9l-5.3 1.7L12 16l-1.7-5.3L5 9l5.3-1.7L12 2z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z"/></svg>',
    '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M6 3h9l3 3v15H6z"/><path d="m9 14 2 2 4-5"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-8 8H7l-4 2 1.4-4.2A8 8 0 1 1 21 12z"/><path d="M9.8 9a2.4 2.4 0 1 1 3.7 2c-.9.5-1.5 1-1.5 2M12 16h.01"/></svg>'
  ];
  function starterButtonsHtml(list){
    return list.map(([label,prompt],n)=>`<button type="button" data-review-batch-prompt="${esc(prompt)}">${n<STARTER_ICONS.length?`<span class="ask-polish-icon">${STARTER_ICONS[n]}</span>`:''}${esc(label)}</button>`).join('');
  }

  function ensureAskShell(){
    if(!document.getElementById('askStateLauncher')){
      const launcher=document.createElement('button');launcher.id='askStateLauncher';launcher.className='ask-state-launcher';launcher.type='button';launcher.dataset.reviewBatchAction='open-ask';launcher.textContent='✦ Ask State';document.body.appendChild(launcher);
    }
    if(!document.getElementById('askStateDrawer')){
      const drawer=document.createElement('div');drawer.id='askStateDrawer';drawer.setAttribute('role','complementary');drawer.className='ask-state-drawer';drawer.hidden=true;drawer.setAttribute('aria-label','Ask State');drawer.innerHTML=`<div class="ask-state-drawer-head"><div><h2>Ask State</h2><p>Read-only. Asking never changes the project record.</p></div><button class="ask-state-drawer-close" type="button" aria-label="Close Ask State" data-review-batch-action="close-ask">×</button></div><div class="ask-state-drawer-body"><div class="ask-state-drawer-controls"><form class="ask-state-drawer-form" data-review-batch-form="ask"><input id="askStateDrawerInput" autocomplete="off" aria-label="Ask State" placeholder="What do you want to know?"><button class="btn primary" type="submit">Ask</button></form><p class="ask-state-drawer-help">Edit the question and run it again to refine the answer. State does not carry a hidden conversation forward. Questions asked here may be recorded to help improve State.</p><div class="ask-state-starters">${starterButtonsHtml(starters)}</div></div><div class="ask-state-drawer-result" id="askStateDrawerResult" aria-live="polite"></div></div>`;document.body.appendChild(drawer);announceDrawer();
    }
    syncAskInputs();
  }
  function syncAskInputs(){
    const drawer=document.getElementById('askStateDrawerInput');if(drawer && drawer.value!==ui.query && document.activeElement!==drawer)drawer.value=ui.query;
  }
  // The page behind the open drawer must not scroll (iOS scrolls it through the drawer otherwise). Moved here from a
  // page-wide MutationObserver in state-shell.js that checked the drawer on every DOM change (Nov 5 cleanup, step 4).
  let backgroundScrollY=0,backgroundLocked=false;
  function lockBackground(){
    if(backgroundLocked)return;backgroundScrollY=window.scrollY||window.pageYOffset||0;
    Object.assign(document.body.style,{position:'fixed',top:`-${backgroundScrollY}px`,left:'0',right:'0',width:'100%',overflow:'hidden'});backgroundLocked=true;
  }
  function unlockBackground(){
    if(!backgroundLocked)return;
    Object.assign(document.body.style,{position:'',top:'',left:'',right:'',width:'',overflow:''});backgroundLocked=false;window.scrollTo(0,backgroundScrollY);
  }
  // #613 (Paige, Nov 4, Option A): on phones, where the drawer covers the page, it is a real modal dialog: focus moves
  // in, the page behind is inert and Tab stays inside. On desktop it stays a non-modal side panel. Either way focus
  // goes in on open and back to whatever opened it on close. Safari does not focus a clicked button, so the last
  // clicked control stands in for the opener.
  const PHONE_DIALOG=window.matchMedia?.('(max-width:760px)');
  let askOpener=null,lastClicked=null,inertedForAsk=[];
  document.addEventListener('click',event=>{lastClicked=event.target?.closest?.('button,a,[tabindex]')||null;},true);
  function focusableIn(root){return [...root.querySelectorAll('button,a[href],input,textarea,select,[tabindex]:not([tabindex="-1"])')].filter(el=>!el.disabled&&!el.hidden&&el.getClientRects().length);}
  function setAskModal(drawer,on){
    inertedForAsk.forEach(el=>el.removeAttribute?.('inert'));inertedForAsk=[];
    if(on){
      drawer.setAttribute?.('role','dialog');drawer.setAttribute?.('aria-modal','true');
      // #overlay (Review and other dialogs) can open over the drawer and must stay usable; it is hidden when closed.
      for(const el of document.body?.children||[])if(el!==drawer&&el.id!=='overlay'&&el.hasAttribute&&!el.hasAttribute('inert')&&!['SCRIPT','STYLE','LINK'].includes(el.tagName)){el.setAttribute('inert','');inertedForAsk.push(el);}
    }else{drawer.setAttribute?.('role','complementary');drawer.removeAttribute?.('aria-modal');}  // #729: a named region on desktop, a modal dialog on phones
  }
  document.addEventListener('keydown',event=>{
    if(event.key!=='Tab'||!ui.drawerOpen||!PHONE_DIALOG?.matches||!document.getElementById('overlay')?.hidden)return;
    const drawer=document.getElementById('askStateDrawer');if(!drawer)return;
    const items=focusableIn(drawer);if(!items.length)return;
    const first=items[0],last=items[items.length-1],active=document.activeElement;
    if(event.shiftKey&&(active===first||!drawer.contains(active))){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&(active===last||!drawer.contains(active))){event.preventDefault();first.focus();}
  });
  function openAskDrawer({focus=true}={}){
    const wasOpen=ui.drawerOpen;
    ensureAskShell();ui.drawerOpen=true;const drawer=document.getElementById('askStateDrawer');if(drawer)drawer.hidden=false;document.body.classList.add('ask-state-drawer-open');lockBackground();announceDrawer();syncAskInputs();syncLauncherVisibility();
    if(drawer&&!wasOpen){
      const active=document.activeElement;
      const inside=el=>!!drawer.contains?.(el);
      askOpener=active&&active!==document.body&&!inside(active)?active:lastClicked&&!inside(lastClicked)?lastClicked:null;
      setAskModal(drawer,!!PHONE_DIALOG?.matches);
      if(drawer.getAttribute?.('tabindex')==null)drawer.setAttribute?.('tabindex','-1');
      const input=document.getElementById('askStateDrawerInput');
      if(focus)input?.focus?.();else drawer.focus?.({preventScroll:true});
    }else if(focus)requestAnimationFrame(()=>document.getElementById('askStateDrawerInput')?.focus());
    checkAnswerFreshness();
  }
  function closeAskDrawer(){
    // QA follow-up (2026-09-14): closing while an answer was still loading
    // used to just hide the drawer -- the request (and its live-model
    // cost) kept running server-side regardless, and its result was still
    // live to land the moment the drawer reopened even though the user had
    // already dismissed it. abortController.abort() now actually cancels
    // the underlying fetch/stream (threaded through context-ask.js into
    // context-api.js); bumping requestId is the same guard every callback
    // in runAsk()'s streaming/submit path already checks (the mechanism
    // resetForProjectSwitch() also uses), belt-and-suspenders in case the
    // abort's rejection arrives after something else already changed
    // requestId. running is cleared immediately either way, so a new
    // question can be asked right away instead of waiting out the old one.
    // Nov 18 QA: also clear the half-drawn answer, so a reopened drawer isn't stuck on "Finding the answer…".
    if(ui.running){ui.askTiming?.cancelled?.();ui.askTiming=null;ui.abortController?.abort();ui.requestId++;ui.running=false;ui.stream=null;renderDrawerResult('');}
    const wasOpen=ui.drawerOpen,drawer=document.getElementById('askStateDrawer');
    ui.drawerOpen=false;drawer?.setAttribute('hidden','');document.body.classList.remove('ask-state-drawer-open');unlockBackground();syncLauncherVisibility();announceDrawer();
    if(drawer)setAskModal(drawer,false);
    if(wasOpen){
      const back=askOpener?.isConnected&&askOpener.getClientRects?.().length?askOpener:document.getElementById('askStateLauncher');
      askOpener=null;back?.focus?.({preventScroll:true});
    }
  }
  // state.md QA follow-up: Ask's drawer state (the last-rendered answer,
  // in-flight query, resolved-context signature) used to survive a project
  // switch untouched -- one project's answer stayed fully visible under the
  // other project's banner, since nothing here was wired into the switch.
  // Called from the project switcher so a switch always leaves Ask closed
  // and empty rather than showing a stale, now-mislabeled answer.
  function resetForProjectSwitch(projectId){
    // closeAskDrawer() first, while ui.running still reflects reality: it
    // guards its own abort on ui.running, so clearing that flag here
    // before calling it (the previous order) meant a project switch mid-
    // answer never actually cancelled the in-flight request -- only
    // closing the drawer directly did.
    closeAskDrawer();
    ui.query='';ui.skipRouting=false;ui.payload=null;ui.resolvedContext=[];
    ui.answerStateSignature=null;ui.stale=false;ui.running=false;ui.stream=null;ui.requestId++;
    renderDrawerResult('');
    syncAskInputs();
    starters=publishStarters(projectId||liveProjectId());
    const holder=document.querySelector('.ask-state-starters');
    if(holder)holder.innerHTML=starterButtonsHtml(starters);
  }
  window.STATE_ASK_UI={resetForProjectSwitch,closeAskDrawer,relatedResolvedDecisions};
  // Dec 9 (QA): the launcher is pinned to the window's bottom-right corner (DEC-035 amendment), so it sits over
  // whatever text is in that corner. It now steps out of the way while you scroll and comes back when you stop.
  // It stays put while it has keyboard focus, so tabbing to it never makes it disappear.
  let scrolling=false,scrollTimer=0;
  function noteScroll(){
    const launcher=document.getElementById('askStateLauncher');
    if(launcher&&document.activeElement===launcher)return;
    if(!scrolling){scrolling=true;syncLauncherVisibility();}
    clearTimeout(scrollTimer);
    scrollTimer=setTimeout(()=>{scrolling=false;syncLauncherVisibility();},600);
  }
  function syncLauncherVisibility(){
    const launcher=document.getElementById('askStateLauncher');if(!launcher)return;
    const hide=ui.drawerOpen||scrolling;
    launcher.classList.toggle('is-hidden',hide);
    repositionLauncher(launcher);
  }
  function repositionLauncher(launcher){
    // V3.1 (DEC-035 amendment, Paige Nov 29): every page shares one column width, and the launcher is pinned to the
    // window's bottom-right corner by CSS (state-app.css / state-v3.css), so it no longer follows each page's right
    // edge. This clears any offset left from the old anchoring (Nov 5 cleanup step 6a).
    launcher.style.removeProperty('right');
  }

  async function currentStateSignature(){
    if(!API?.getState) return null;
    try{
      const [raw,reviews,questions]=await Promise.all([API.getState(),API.getReviews('open'),API.getQuestions('open')]);
      const sorted=items=>items.sort((a,b)=>String(a.id).localeCompare(String(b.id)));
      return JSON.stringify({
        state:sorted(asList(raw,['state','items','results']).map(x=>({id:x.id||'',version:x.version||0,statement:x.statement||x.text||''}))),
        reviews:sorted(asList(reviews,['reviews','items']).map(x=>({id:x.id,type:x.review_type,text:x.decision_question,questionProposal:x.question_to_create?.id||null}))),
        questions:sorted(asList(questions,['questions','items']).map(x=>({id:x.id,text:x.text,blocking:!!x.blocking,blocks:x.blocks||null})))
      });
    }catch(_){return null;}
  }
  // #688 (Nov 16): "Relevant prior decisions" attached the same Security-discovery decision to unrelated answers. It
  // matched any one query word as a substring of the Review's question, reason or whole Evidence text ("need" in
  // "needed", "launch" in a passing mention in the Evidence). Now: whole words (light stemming), the Review's own
  // question and reason only, and at least two shared words, unless the question asks about past decisions.
  const PRIOR_STOP=new Set(['what','when','where','which','would','could','should','about','this','that','with','from','have','been','were','they','them','their','there','these','those','does','into','than','then','also','just','only','still','more','most','very','what','your','will','project','state','review','reviewed','decision','decided','evidence','current','item','items','need','needs','needed','mean','means','make','give','tell','show','know','right','owns','final','prepare','brief','check','decide','against','already','anything','previous','past','reject','rejected','considered','unchanged','leave','left','why']);
  const priorStem=w=>{w=String(w).replace(/'s$/,'');if(w.length>5&&w.endsWith('ing'))return w.slice(0,-3);if(w.length>4&&w.endsWith('ed'))return w.slice(0,-2);if(w.length>3&&w.endsWith('s')&&!w.endsWith('ss'))return w.slice(0,-1);return w;};
  const priorWords=text=>new Set((String(text||'').toLowerCase().match(/[a-z0-9']+/g)||[]).filter(w=>!PRIOR_STOP.has(w)).map(priorStem).filter(w=>w.length>3&&!PRIOR_STOP.has(w)));
  function relatedResolvedDecisions(reviews,query){
    const terms=priorWords(query);
    const asksPast=/\b(reject|rejected|considered|reviewed|leave unchanged|left unchanged|decided against|why (?:did|do|is|was).*not|did we already|previous decision|past decision)\b/i.test(query);
    const needed=asksPast?(terms.size?1:0):2;
    return (reviews||[]).filter(r=>['confirmed_current','not_applied'].includes(r.resolution))
      .map((r,index)=>{const body=priorWords(`${r.decision_question||''} ${r.why_consequential||''}`);let score=0;for(const t of terms)if(body.has(t))score++;return {r,score,index};})
      .filter(x=>x.score>=needed).sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,3).map(x=>x.r);
  }
  async function relevantResolvedDecisions(query){
    if(!API?.getReviews) return [];
    try{
      const raw=await API.getReviews('resolved');
      return relatedResolvedDecisions(asList(raw,['reviews','items','results']),query);
    }catch(_){return [];}
  }
  function resolvedDecisionMarkup(items){
    if(!items.length)return'';
    return `<section class="ask-resolved-decisions"><span>Human review history</span><h3>Relevant prior decisions</h3><ul>${items.map(r=>{const label=r.resolution==='not_applied'?'Evidence was not applied':'Current State was left unchanged';const source=truncate((r.evidence_items||[])[0]?.content||'',120);return `<li><strong>${esc(label)}:</strong> ${esc(r.decision_question||'A prior Review was resolved.')} ${source?`<small>Evidence: ${esc(source)}</small>`:''}</li>`;}).join('')}</ul></section>`;
  }
  // #567: Copy uses the same text as the answer on screen (context-ask.js portableText: the same chips, the withheld
  // line and the scope note), so a copied claim keeps its authority label. Prior human decisions follow it.
  function portableAskText(payload,resolved=[]){
    const text=ASK.portableText?.(payload,null)||'';
    if(!text||!resolved.length)return text;
    return [text,'','RELEVANT PRIOR HUMAN REVIEW DECISIONS',...resolved.map(r=>`- [${r.resolution==='not_applied'?'Evidence not applied':'Current State left unchanged'}] ${r.decision_question||'Prior review decision'}`)].join('\n');
  }
  function sanitizeAskHtml(html){
    const holder=document.createElement('div');holder.innerHTML=html;
    holder.querySelectorAll('.ask-new-session,.ask-meeting-notes,.ask-refinement-chips,.ask-copy-answer').forEach(x=>x.remove());
    const actions=holder.querySelector('.ask-answer-actions');
    if(actions){actions.innerHTML='<button class="btn secondary" type="button" data-review-batch-action="copy-ask-answer">Copy</button>';}
    return holder.innerHTML;
  }
  // The only writer of the Ask result. It announces each render so context-ask-question-handoff.js can add its card
  // without a MutationObserver on the result (Nov 5 cleanup, step 6a).
  // context-ask-controls.js keeps its drawer controls (status line, reset button, launcher on phones) in step with
  // these announcements instead of a MutationObserver over the whole document (Nov 5 cleanup, step 6b).
  function announceDrawer(){if(typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('state:ask-drawer-changed'));}
  function renderDrawerResult(html){
    const target=document.getElementById('askStateDrawerResult');if(!target)return;target.innerHTML=html;
    if(typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('state:ask-result-rendered'));
  }
  function renderFinalAsk(){
    if(!ui.payload){renderDrawerResult('<div class="ask-live-error"><h2>Ask is temporarily unavailable.</h2><p>State did not receive a grounded answer.</p></div>');return;}
    let html=sanitizeAskHtml(ASK?.render?.(ui.payload) || '<div class="ask-live-error"><h2>Ask is temporarily unavailable.</h2></div>');
    if(ui.stale)html=`<div class="ask-state-stale"><span>The project record has changed since this answer was generated.</span><button class="text-button" type="button" data-review-batch-action="refresh-ask">Refresh answer →</button></div>${html}`;
    html+=resolvedDecisionMarkup(ui.resolvedContext);
    renderDrawerResult(html);
  }
  document.addEventListener('state-project-record-changed',()=>{if(ui.payload){ui.stale=true;renderFinalAsk();}});
  async function checkAnswerFreshness(){
    if(!ui.payload||!ui.answerStateSignature||ui.running)return;
    const answer=ui.payload,signature=ui.answerStateSignature,requestId=ui.requestId;
    const current=await currentStateSignature();
    // Opening the drawer can launch this check just before Refresh starts a
    // new request. A late check for the old answer cannot mark the new one stale.
    if(current===null||ui.running||ui.payload!==answer||ui.requestId!==requestId||ui.answerStateSignature!==signature)return;
    const next=current!==signature;if(next!==ui.stale){ui.stale=next;renderFinalAsk();}
  }
  function explicitMutationIntent(query){
    const api=APP();
    if(api?.looksLikeQuestion?.(query))return false;
    if(api?.hasExplicitUpdateIntent)return api.hasExplicitUpdateIntent(query);
    return /\b(add (this|that|it)|please add|update (the )?(current )?state|record (this|that)|please record|note that|for the record|log (this|that))\b/i.test(query);
  }
  async function runAsk(query,{skipRouting=false}={}){
    const clean=String(query||'').trim();if(!clean)return;
    // Nov 18 QA: a second Enter (or a double submit) while this same question is still being answered sent a second
    // request, and the first kept running unaborted; both could reach the model before either filled the cache.
    // #723: compare with the question being answered, not ui.query (the input listener copies every keystroke there),
    // so a different question typed while one is running still reaches the replace path below.
    if(ui.running&&clean===ui.inflightQuery)return;
    // Persisted alongside the query (not just used inline below) so a later
    // refresh-ask on this same query -- which doesn't get a fresh
    // {skipRouting} from its caller -- knows whether this text is trusted
    // starter wording rather than running it back through the classifier.
    // A long starter instruction like "...keep accepted Current State,
    // pending Reviews, and unresolved Questions clearly separate." trips
    // the same generic-inventory classifier a bare "What needs review?"
    // would, silently swapping the real answer for a static Open Items
    // count card on refresh even though the initial ask (which does pass
    // skipRouting) got a real one.
    ui.query=clean;ui.skipRouting=skipRouting;syncAskInputs();openAskDrawer({focus:false});
    if(explicitMutationIntent(clean)){
      ui.payload=null;ui.resolvedContext=[];ui.answerStateSignature=null;ui.stale=false;
      renderDrawerResult('<div class="ask-readonly-message"><h3>Ask State is read-only.</h3><p>Typing here never changes the project record. Use Add Evidence when you have new project information State should evaluate.</p><button class="btn primary" type="button" data-review-batch-action="open-add-evidence">Add Evidence</button></div>');return;
    }
    // A generic inventory question ("What needs review?", "List every open
    // review") is a navigation request, not something that needs a live
    // backend answer -- Open Items is already the authoritative, live view
    // for these counts. Route there directly and skip the Ask backend call
    // entirely so this never risks drifting out of sync with it.
    const routingHtml=skipRouting?null:window.STATE_ASK_ROUTING?.askRoutingCardHtml?.(clean);
    if(routingHtml){
      ui.payload=null;ui.resolvedContext=[];ui.answerStateSignature=null;ui.stale=false;
      renderDrawerResult(routingHtml);return;
    }
    if(!ASK?.submit){renderDrawerResult('<div class="ask-live-error"><h2>Ask is temporarily unavailable.</h2><p>The Ask module did not load.</p></div>');return;}
    // A different question while one is still running replaces it: cancel the old request rather than orphaning it.
    if(ui.running){ui.askTiming?.cancelled?.();ui.askTiming=null;ui.abortController?.abort();}
    const requestId=++ui.requestId;ui.running=true;ui.inflightQuery=clean;ui.stale=false;ui.payload=null;ui.resolvedContext=[];
    // QA follow-up (2026-09-14): closing Ask mid-answer used to only stop
    // the drawer from *showing* whatever arrived later -- the request kept
    // running (and costing) server-side. This controller's signal threads
    // through to the real fetch/stream in context-api.js, so
    // closeAskDrawer() can now actually cancel the in-flight call.
    ui.abortController=new AbortController();
    const liveStream=!!ASK.canStream?.(clean);
    const askTiming=liveStream?window.StateAnalytics?.startAskTiming?.('live_stream'):null;
    ui.askTiming=askTiming||null;
    const statePromise=currentStateSignature();const resolvedPromise=relevantResolvedDecisions(clean);
    renderDrawerResult('<div class="ask-live-loading"><span class="ask-loading-mark" aria-hidden="true"></span><div><strong>Checking the project record…</strong><p>Keeping accepted, pending, and unresolved information separate.</p></div></div>');
    const paintCheckedStream=()=>{const html=ASK.renderStream?.(ui.stream,ui.stream?.preview||null);if(html){renderDrawerResult(html);if(html.includes('ask-live-answer'))askTiming?.firstResponse?.();}};
    try{
      let payload;
      if(liveStream){
        payload=await ASK.submitStream(clean,null,{
          preview:preview=>{if(requestId!==ui.requestId)return;ui.stream={claims:[],sections:[],preview};const html=ASK.renderStream?.(ui.stream,preview);if(html)renderDrawerResult(html);},
          // #567: the server sends each claim and section only after checking it; nothing raw is drawn.
          claim:event=>{if(requestId!==ui.requestId)return;ui.stream=ui.stream||{claims:[],sections:[]};ui.stream.claims.push(event);paintCheckedStream();},
          section:event=>{if(requestId!==ui.requestId)return;ui.stream=ui.stream||{claims:[],sections:[]};ui.stream.sections.push(event);paintCheckedStream();}
        },ui.abortController.signal);
      }else payload=await ASK.submit(clean,null,ui.abortController.signal);
      if(requestId!==ui.requestId)return;
      ui.payload=payload;ui.answerStateSignature=await statePromise;
      // Nov 16: a software-written answer (ask_software_answers.py) stands alone: no prior decisions matched to its words.
      ui.resolvedContext=String(payload?.timing?.pipeline||'').startsWith('software_')?[]:await resolvedPromise;ui.running=false;ui.stream=null;renderFinalAsk();askTiming?.completed?.();if(ui.askTiming===askTiming)ui.askTiming=null;
    }catch(error){
      askTiming?.failed?.();if(ui.askTiming===askTiming)ui.askTiming=null;
      if(requestId!==ui.requestId)return;ui.running=false;ui.stream=null;
      // QA follow-up (2026-09-14): the backend's own 503 fallback text is
      // literally "Ask is temporarily unavailable. Please try again." --
      // identical to this card's hardcoded headline, so that specific
      // failure rendered the same sentence twice in a row. A distinct
      // headline can't collide with whatever the error message says.
      // Oct 20 (Paige): when the AI budget is used up the backend says so in plain words; show it as a
      // calm pause, not a failure.
      const budgetPaused=/^AI features are paused/.test(String(error?.message||''));
      renderDrawerResult(`<div class="ask-live-error${budgetPaused?' ask-budget-paused':''}"><h2>${budgetPaused?'AI answers are paused':'Ask couldn&#39;t answer that.'}</h2><p>${esc(error?.message||'Please try again.')}</p></div>`);
    }
  }

  // The "How this works" modal, the Review confirm/receipt flow, the
  // Settings section order, the Evidence dialog copy, the Notes copy, and
  // the Workspace attention intro text were all originally patched here at
  // runtime. They're now fixed natively in their owning functions/templates
  // (context-app.js's showDemoHelp()/decideReview()/showAddDialog(),
  // context-settings.js's render(), context-notes-view.js, and
  // context-app.js's workspaceAttentionHtml()) as part of the 2026-09-07 UX
  // review batch, so the DOM-patches that used to live here were removed
  // rather than layered on top of the native fix.

  function enhanceAll(){
    ensureAskShell();syncLauncherVisibility();
  }

  document.addEventListener('submit',event=>{
    const form=event.target.closest('[data-review-batch-form="ask"]');if(!form)return;event.preventDefault();event.stopPropagation();
    const input=form.querySelector('input');const value=input?.value||ui.query;
    // Submitting the drawer's own input (Enter, or tapping Ask again) is
    // indistinguishable here from a typed question -- except when the value
    // is untouched from a starter click, which already set ui.skipRouting.
    // Trust that only when the text still matches exactly; any edit means
    // this is a real typed question and must go through the classifier like
    // one, same as before.
    runAsk(value,{skipRouting:value===ui.query&&ui.skipRouting});
  },true);

  document.addEventListener('input',event=>{
    if(event.target?.id==='askStateDrawerInput'||event.target?.id==='askStateInlineInput'){ui.query=event.target.value;const other=event.target.id==='askStateDrawerInput'?document.getElementById('askStateInlineInput'):document.getElementById('askStateDrawerInput');if(other&&document.activeElement!==other)other.value=ui.query;}
  });

  document.addEventListener('click',event=>{
    const prompt=event.target.closest?.('[data-review-batch-prompt]');if(prompt){event.preventDefault();event.stopPropagation();runAsk(prompt.dataset.reviewBatchPrompt,{skipRouting:true});return;}
    const copyContext=event.target.closest?.('[data-action="open-copy-context"]');if(copyContext){event.preventDefault();event.stopPropagation();openCopyContextDialog();return;}
    const confirmCopy=event.target.closest?.('[data-review-batch-action="copy-context-confirm"]');if(confirmCopy){event.preventDefault();event.stopPropagation();confirmCopyContext();return;}
    const action=event.target.closest?.('[data-review-batch-action]');if(!action)return;
    event.preventDefault();event.stopPropagation();const type=action.dataset.reviewBatchAction;
    if(type==='open-ask')openAskDrawer();
    else if(type==='close-ask')closeAskDrawer();
    else if(type==='copy-ask-answer'&&ui.payload)writeClipboard(portableAskText(ui.payload,ui.resolvedContext)).then(()=>showToast('Ask answer copied with State labels.'));
    else if(type==='refresh-ask')runAsk(ui.query,{skipRouting:ui.skipRouting});
    else if(type==='open-add-evidence'){closeAskDrawer();document.querySelector('[data-action="add-info"]')?.click();}
  },true);

  document.addEventListener('click',event=>{
    if(event.target.closest?.('#askStateDrawer [data-view],#askStateDrawer [data-action="open-related-review"],#askStateDrawer [data-action="go-open-question"]'))setTimeout(closeAskDrawer,0);
  });
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&ui.drawerOpen&&document.getElementById('overlay')?.hidden)closeAskDrawer();});
  window.addEventListener('scroll',noteScroll,{passive:true});window.addEventListener('resize',syncLauncherVisibility,{passive:true});

  // Build the launcher and drawer once; nothing removes them. The launcher is anchored to the drawn view's right edge,
  // so reposition it per drawn view (and on scroll/resize above). This replaced a MutationObserver over the whole
  // document, including text changes (Nov 5 cleanup, step 6a).
  let queued=false;const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;enhanceAll();});};
  document.addEventListener('state:view-rendered',()=>requestAnimationFrame(syncLauncherVisibility));
  // #732 (Paige, Nov 30): at 1024px and below the floating Ask button covers content while you scroll, so it slides
  // away while scrolling down and comes back on scroll up, near the end of the page, or when it gets keyboard focus.
  // Above 1024px it sits in its own gutter and never hides.
  const NARROW_ASK=window.matchMedia?.('(max-width:1024px)');
  let lastScrollY=window.scrollY||0;
  function setLauncherScrollHidden(hidden){
    const launcher=document.getElementById('askStateLauncher'); if(!launcher)return;
    launcher.classList.toggle('is-scroll-hidden',!!hidden&&!!NARROW_ASK?.matches&&!launcher.contains(document.activeElement));
  }
  window.addEventListener('scroll',()=>{
    const y=window.scrollY||0, delta=y-lastScrollY;
    if(Math.abs(delta)<6)return;
    lastScrollY=y;
    const nearEnd=y+window.innerHeight>=document.documentElement.scrollHeight-120;
    setLauncherScrollHidden(delta>0&&y>80&&!nearEnd);
  },{passive:true});
  document.addEventListener('focusin',e=>{if(e.target?.id==='askStateLauncher')setLauncherScrollHidden(false);});
  NARROW_ASK?.addEventListener?.('change',()=>setLauncherScrollHidden(false));
  document.addEventListener('state:view-rendered',()=>{lastScrollY=window.scrollY||0;setLauncherScrollHidden(false);});
  setInterval(()=>{if(ui.drawerOpen&&ui.payload)checkAnswerFreshness();},7000);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',schedule,{once:true});else schedule();
})();