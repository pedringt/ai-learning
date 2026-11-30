(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const root = () => document.getElementById('viewRoot');
  const api = () => window.STATE_API;

  // Reuses the app's shared dialog overlay (context-app.js owns showDialog/
  // closeDialog as private closures, so this talks to the same #overlay/
  // #dialogBody elements directly instead). data-action="close-dialog" on a
  // button inside still works to dismiss it -- that's handled by
  // context-app.js's existing global click listener, not duplicated here.
  function showSettingsDialog(html){
    const overlay=document.getElementById('overlay');
    const dialogBody=document.getElementById('dialogBody');
    if(!overlay||!dialogBody) return;
    dialogBody.innerHTML=html;
    overlay.hidden=false;
    document.body.classList.add('modal-open');
  }

  function sourceIcon(type){
    const common='class="source-icon" aria-hidden="true" viewBox="0 0 24 24"';
    if(type==='slack') return `<svg ${common}><rect x="9.2" y="2" width="3.2" height="8" rx="1.6" fill="#36C5F0"/><rect x="13.8" y="9.2" width="8" height="3.2" rx="1.6" fill="#2EB67D"/><rect x="11.6" y="13.8" width="3.2" height="8" rx="1.6" fill="#ECB22E"/><rect x="2" y="11.6" width="8" height="3.2" rx="1.6" fill="#E01E5A"/><circle cx="7" cy="7" r="1.6" fill="#E01E5A"/><circle cx="17" cy="7" r="1.6" fill="#36C5F0"/><circle cx="17" cy="17" r="1.6" fill="#2EB67D"/><circle cx="7" cy="17" r="1.6" fill="#ECB22E"/></svg>`;
    if(type==='docs') return `<svg ${common}><path d="M6 2.5h8.5L19 7v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1z" fill="#fff" stroke="#4285F4" stroke-width="1.4"/><path d="M14.5 2.5V7H19z" fill="#A9C4FA"/><rect x="7.3" y="10" width="8" height="1.4" rx="0.7" fill="#4285F4"/><rect x="7.3" y="13" width="8" height="1.4" rx="0.7" fill="#4285F4"/><rect x="7.3" y="16" width="5.5" height="1.4" rx="0.7" fill="#4285F4"/></svg>`;
    if(type==='notion') return `<svg ${common}><rect x="3" y="3" width="18" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M7.2 17V8.1l7.4 8.9V8.4h-1.8V7h4.1v1.4h-1.1V17h-1.7L8.9 10.8V17z" fill="currentColor"/></svg>`;
    return '';
  }
  function sourceTitle(type,label){return `<span class="source-title">${sourceIcon(type)}<span>${esc(label)}</span></span>`;}


  // Distinguishes "the fetch failed" from "there are genuinely zero rules"
  // -- State's whole thesis is not collapsing unknown into a false zero, so
  // this list can't do that to its own settings.
  async function rules(){try{const payload=await api()?.getRules?.();return {items:payload?.items||payload||[],failed:false};}catch(error){console.warn('Settings could not load project rules.',error);return {items:[],failed:true};}}

  // QA follow-up (2026-09-14): this placeholder was a fixed string
  // ("Example: Security approvals must be explicit.") and stayed
  // Northstar-flavored on every project, Juniper included. Static-but-
  // project-scoped, matching the same decision already made for Ask's
  // starter prompts: known projects get a grounded example; an
  // unrecognized project (or this module loading before the switcher's
  // dataset is synced) gets fully generic wording rather than assuming a
  // domain.
  const RULE_EXAMPLES={
    northstar: 'Example: Security approvals must be explicit.',
    juniper: 'Example: Vendor contracts must be signed before work begins.',
  };
  function rulePlaceholder(){
    const projectId=document.getElementById('projectSwitcher')?.dataset?.projectId;
    return RULE_EXAMPLES[projectId] || 'Example: a constraint this project must always follow when interpreting new information.';
  }

  // Blank-project bug report (2026-09-15): this page used to hardcode
  // "Northstar" everywhere (page description, project name field, the
  // reset copy) regardless of which project was actually active, and
  // offered Reset unconditionally -- which silently wiped a user-created
  // project's data and restored nothing (see seed_demo.py's
  // reset_demo_data(), which now refuses a non-seeded project_id outright).
  // Project identity/seeded status isn't in this module's own state; it
  // reads the same #projectSwitcher dataset context-app.js already
  // maintains as the shared source of truth (same pattern rulePlaceholder()
  // above already uses for projectId).
  function activeProjectInfo(){
    const el=document.getElementById('projectSwitcher');
    return {
      name: el?.dataset?.name || 'this project',
      projectId: el?.dataset?.projectId || '',
      seeded: el?.dataset?.seeded !== 'false',
    };
  }
  function rulesCountMarkup(rulesState){
    if(rulesState.loading) return '…';
    if(rulesState.failed) return 'unavailable';
    return `${rulesState.items.length} ${rulesState.items.length===1?'rule':'rules'}`;
  }
  function rulesListMarkup(rulesState){
    if(rulesState.loading) return '<li><span>Loading project rules…</span></li>';
    if(rulesState.failed) return '<li><span>Project rules could not be loaded. This may not be the full list.</span><button class="text-button" type="button" data-settings-action="retry-rules">Try again</button></li>';
    if(!rulesState.items.length) return '<li><span>No project-specific rules yet.</span></li>';
    return rulesState.items.map(rule=>`<li data-rule-id="${esc(rule.id)}"><div class="settings-rule-copy"><strong>${esc(rule.category||'Interpretation')}</strong><span>${esc(rule.text||rule.rule||'')}</span></div><button class="text-button" type="button" data-settings-action="delete-rule" data-rule-id="${esc(rule.id)}">Remove</button></li>`).join('');
  }

  // Health and channels are two independent endpoints; a hiccup in one
  // must not erase a perfectly good result from the other. Promise.all
  // used to fail both together on either rejecting, which could turn "the
  // channel list endpoint had a blip" into "State claims Slack is
  // disconnected" -- exactly the false-negative State's own thesis (don't
  // collapse unknown/unrelated-failure into a confident wrong answer) is
  // supposed to guard against.
  async function slackStatus(){
    const [channelsResult,healthResult]=await Promise.allSettled([api()?.getSlackChannels?.(),api()?.getSlackHealth?.()]);
    if(channelsResult.status==='rejected') console.warn('Settings could not load Slack channels.',channelsResult.reason);
    if(healthResult.status==='rejected') console.warn('Settings could not load Slack health.',healthResult.reason);
    return {
      loading:false,
      channelsFailed:channelsResult.status==='rejected',
      healthFailed:healthResult.status==='rejected',
      channels:channelsResult.status==='fulfilled'?(channelsResult.value?.items||[]):[],
      health:healthResult.status==='fulfilled'?(healthResult.value||null):null,
    };
  }

  function slackStatusClass(slackState){
    if(slackState.loading) return '';
    if(slackState.healthFailed) return 'error';
    return slackState.health?.connected ? 'connected' : '';
  }
  function slackStatusLine(slackState){
    if(slackState.loading) return 'Checking connection…';
    if(slackState.healthFailed) return 'Connection status unavailable.';
    const health=slackState.health;
    if(!health?.connected) return 'Not connected yet.';
    const parts=[`Connected${health.workspace_name?` · ${esc(health.workspace_name)}`:''}`];
    if(health.pending_checkpoints) parts.push(`${health.pending_checkpoints} conversation${health.pending_checkpoints===1?'':'s'} awaiting review`);
    if(slackState.channelsFailed) parts.push('channels unavailable');
    return parts.join(' · ');
  }

  // No channel-discovery/OAuth flow exists yet, so a channel only ever
  // appears here once Slack has actually sent State an event from it. Until
  // then, describe the planned behavior instead of showing an empty list.
  // #746 (Paige, Nov 30): approved channels and their Disable buttons show only while Slack is connected. If the
  // connection check itself failed, State can't tell, so the list stays (with its own error/retry rows).
  function slackChannelsVisible(slackState){
    return !slackState.loading&&(slackState.healthFailed||!!slackState.health?.connected);
  }
  function slackChannelsMarkup(slackState){
    if(slackState.loading) return '<div class="slack-preview-row"><span>Loading channels…</span></div>';
    if(slackState.channelsFailed) return '<div class="slack-preview-row"><span>Channels could not be loaded.</span><button class="text-button" type="button" data-settings-action="retry-slack">Try again</button></div>';
    if(!slackState.channels.length) return '<div class="slack-preview-row"><span>No channels approved yet.</span></div>';
    // #746: channels only render while Slack is connected (or its status is unknown), so #672's "Inactive" label is gone.
    return slackState.channels.map(channel=>`<div class="slack-preview-row"><div><strong>#${esc(channel.channel_name||channel.channel_id)}</strong><br><span>${channel.last_event_at?`Last activity ${esc(channel.last_event_at)}`:'No activity yet'}</span></div><button class="btn secondary" type="button" data-settings-action="toggle-channel" data-channel-row-id="${esc(channel.id)}" data-enabled="${channel.enabled?'1':'0'}" aria-label="${channel.enabled?'Disable':'Enable'} #${esc(channel.channel_name||channel.channel_id)}">${channel.enabled?'Disable channel':'Enable channel'}</button></div>`).join('');
  }

  // Settings owns its own data fetch instead of going through the shared,
  // already-loaded state.data that every other view reads synchronously.
  // The page shell (and the sections below that don't depend on rules) must
  // still paint the instant the nav is clicked -- so this renders immediately
  // with a loading placeholder and patches in the real rules once the fetch
  // resolves, rather than leaving #viewRoot showing the previous view for as
  // long as the request takes (seconds, or tens of seconds against a cold
  // staging backend).
  // Only the error case gets a banner: the persistent status line right
  // below already says "Connected · workspace" in green on success, so a
  // second "Slack connected." box on top of it just duplicates the same
  // information. On failure, though, that status line reads "Not connected
  // yet." in neutral gray -- indistinguishable from having simply never
  // tried -- so it can't carry "your last attempt just failed" on its own.
  function slackConnectNoticeMarkup(connectNotice){
    if(connectNotice==='error') return '<p class="settings-slack-notice error">Could not connect Slack. Please try again.</p>';
    return '';
  }

  // #678 / DEC-026: re-check reminders, off unless the project turns them on, and the items with their own interval.
  // Loaded with GET /api/state; a change is announced so the app's Current State picks it up.
  let recheckState={loading:true,failed:false,days:null,overrides:[]};
  const RECHECK_CHOICES=[30,60,90,180];
  function recheckFromState(payload){
    const items=payload?.items||[];
    return {loading:false,failed:false,days:payload?.recheck_days??null,overrides:items.filter(item=>item.recheck_days).map(item=>({id:item.id,statement:item.statement,days:item.recheck_days}))};
  }
  async function loadRecheck(){try{return recheckFromState(await api()?.getState?.());}catch(error){console.warn('Settings could not load re-check reminders.',error);return {loading:false,failed:true,days:null,overrides:[]};}}
  function recheckSectionMarkup(r=recheckState){
    if(r.loading) return '<section class="settings-section" id="settings-recheck"><div class="settings-section-head"><div><h3>Re-check reminders</h3><p>Loading…</p></div></div></section>';
    if(r.failed) return '<section class="settings-section" id="settings-recheck"><div class="settings-section-head"><div><h3>Re-check reminders</h3><p>Re-check reminders could not be loaded.</p></div></div></section>';
    const on=!!r.days, days=r.days||60;
    const select=`<select id="settingsRecheckDays" aria-label="Re-check interval"${on?'':' disabled'}>${RECHECK_CHOICES.map(d=>`<option value="${d}"${d===days?' selected':''}>${d}</option>`).join('')}</select>`;
    const overrides=r.overrides.length?`<ul class="settings-recheck-overrides">${r.overrides.map(o=>`<li><span>“${esc(o.statement)}” · every ${esc(o.days)} days</span><button class="text-button" type="button" data-settings-action="clear-item-recheck" data-state-id="${esc(o.id)}">Use project default</button></li>`).join('')}</ul>`:'';
    return `<section class="settings-section" id="settings-recheck"><div class="settings-section-head"><div><h3>Re-check reminders</h3><p>Flag Current State items nobody has confirmed in ${select} days.</p></div><label class="settings-switch"><input type="checkbox" class="settings-switch-input" id="settingsRecheckEnabled" role="switch" aria-label="Re-check reminders"${on?' checked':''}><span class="settings-switch-track" aria-hidden="true"></span><span class="settings-switch-state">${on?'On':'Off'}</span></label></div>${overrides}</section>`;
  }
  function announceRecheck(result){if(typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('state:recheck-changed',{detail:{state:result?.state||[],recheckDays:result?.recheck_days}}));}

  function render(rulesState,slackState,connectNotice){
    const settingsNav=document.querySelector('.sidebar-nav [data-view="settings"]');if(!settingsNav?.classList.contains('active')) return;
    const target=root();if(!target) return;
    const state=rulesState||{loading:true,failed:false,items:[]};
    const slack=slackState||{loading:true,channelsFailed:false,healthFailed:false,channels:[],health:null};
    const project=activeProjectInfo();
    target.innerHTML=`<article class="page settings-page">
      <div class="page-head"><h1>Settings</h1><p>Configure ${esc(project.name)}, its Evidence sources, and the safeguards around Current State.</p></div>
      <section class="settings-section settings-quiet"><div class="settings-section-head"><div><h3>How State works</h3><p>Safeguards that protect the human authorization model.</p></div></div><ul class="settings-behavior-list"><li>Evidence cannot change Current State automatically.</li><li>Questions require Review before resolution.</li><li>Ignored Evidence is excluded from active reasoning.</li><li>Evidence history stays available so accepted changes remain explainable.</li></ul></section>
      <section class="settings-section"><div class="settings-section-head"><div><h3>Project</h3><p>Basic information State uses for this project.</p></div></div><div class="settings-project-name"><label for="settings-project-name">Project name</label><input id="settings-project-name" value="${esc(project.name)}" readonly aria-readonly="true"><p>Project renaming isn't available yet.</p></div>
        <details class="settings-rules"><summary><span>Project rules <span class="settings-rules-count">${rulesCountMarkup(state)}</span></span></summary><div class="settings-rules-body"><p>Rules tell State how to interpret information for this project.</p><form class="settings-rule-form" data-settings-action="add-rule"><label>Add a project rule<input name="rule" autocomplete="off" placeholder="${esc(rulePlaceholder())}"></label><label>Category<select name="category"><option>Authority</option><option>Review</option><option>Sources</option><option selected>Interpretation</option></select></label><button class="btn secondary" type="submit">Add rule</button></form><ul class="settings-rule-list">${rulesListMarkup(state)}</ul></div></details>
      </section>
      ${recheckSectionMarkup()}
      <section class="settings-section settings-slack" id="settings-slack"><div class="settings-section-head"><div class="settings-slack-intro"><h3 class="settings-slack-heading">${sourceIcon('slack')}<span>Slack</span></h3><p>Bring useful project conversations into State as Evidence. Slack never changes Current State directly.</p></div><div class="settings-actions"><a class="btn secondary" href="${esc((api()?.base||'')+'/api/integrations/slack/oauth/start')}">${slack.health?.connected?'Reconnect Slack':'Connect Slack'}</a>${slack.health?.connected?'<button class="text-button" type="button" data-settings-action="confirm-disconnect-slack">Disconnect</button>':''}</div></div>${slackConnectNoticeMarkup(connectNotice)}<p class="settings-slack-status ${slackStatusClass(slack)}">${slackStatusLine(slack)}</p>${slackChannelsVisible(slack)?`<div class="settings-channel-heading"><strong>Approved channels</strong><span>Choose which channel conversations State can use as Evidence.</span></div><div class="slack-preview" aria-label="Slack channel activity">${slackChannelsMarkup(slack)}</div>`:''}</section>
      <section class="settings-section"><div class="settings-section-head"><div><h3>Other Sources</h3><p>Places State can gather project information from planning, discovery, documentation, and collaboration.</p></div></div><div class="source-list settings-source-grid" aria-label="Planned sources">
        <div class="source-row"><div>${sourceTitle('docs','Google Docs')}<span class="source-description">Specs, plans, research, and meeting notes.</span></div><span class="settings-status">Coming soon</span></div>
        <div class="source-row"><div>${sourceTitle('notion','Notion')}<span class="source-description">Maintained team and project knowledge.</span></div><span class="settings-status">Coming soon</span></div></div></section>
      ${project.seeded
        ?`<section class="settings-section settings-danger"><div class="settings-section-head"><div><h3>Example data</h3><p>Restore ${esc(project.name)} to its seeded starting scenario.</p></div><div class="settings-actions"><button class="btn secondary" type="button" data-settings-action="confirm-reset-demo">Reset example data</button></div></div></section>`
        :`<section class="settings-section settings-danger"><div class="settings-section-head"><div><h3>Delete project</h3><p>Permanently remove ${esc(project.name)} and everything in it: Notes, Evidence, Reviews, Questions, Current State, and History. This cannot be undone.</p></div><div class="settings-actions"><button class="btn secondary" type="button" data-settings-action="confirm-delete-project">Delete project</button></div></div></section>`}
    </article>`;
    if(typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('state:view-rendered',{detail:{view:'settings'}}));
    // A caller (the Workspace Sources banner's "Connect your apps" button)
    // can request landing directly on this section instead of the top of
    // Settings via window.__stateScrollAnchor, cleared once consumed so it
    // only fires for the navigation that requested it.
    if(window.__stateScrollAnchor==='settings-slack'){
      delete window.__stateScrollAnchor;
      // navigateTo() queues its own requestAnimationFrame(() => scrollTo top
      // 0) on every navigation; a plain rAF here can lose that race
      // depending on how fast rules() above resolved. A short timeout
      // reliably runs after it instead.
      setTimeout(()=>document.getElementById('settings-slack')?.scrollIntoView({block:'start'}),60);
    }
  }

  // Paints the shell immediately (loading placeholders for rules and Slack
  // status), then patches each in independently as its own fetch resolves --
  // rules and Slack status are unrelated requests, and one running slow
  // (e.g. against a cold staging backend) shouldn't hold up the other. See
  // the comment on render() above for why this can't just be one
  // await-then-paint step.
  async function load(){
    // A one-shot notice set by context-app.js right after the OAuth
    // redirect lands back on the app. Read once per Settings visit (not
    // once per render() call within it) so it survives the loading ->
    // patched re-render but still clears itself for the next visit.
    let connectNotice=null;
    if(window.__stateSlackConnectResult!==undefined){connectNotice=window.__stateSlackConnectResult;delete window.__stateSlackConnectResult;}
    const current={rules:{loading:true,failed:false,items:[]},slack:{loading:true,channelsFailed:false,healthFailed:false,channels:[],health:null}};
    recheckState={loading:true,failed:false,days:null,overrides:[]};
    render(current.rules,current.slack,connectNotice);
    await Promise.all([
      loadRecheck().then(result=>{recheckState=result;render(current.rules,current.slack,connectNotice);}),
      rules().then(result=>{current.rules=result;render(current.rules,current.slack,connectNotice);}),
      slackStatus().then(result=>{current.slack=result;render(current.rules,current.slack,connectNotice);}),
    ]);
  }

  async function saveProjectRecheck(days){
    try{const result=await api().setProjectRecheckDays(days);recheckState={...recheckFromState({items:result.state,recheck_days:result.recheck_days})};announceRecheck(result);}
    catch(error){console.warn('Could not save re-check reminders.',error);}
    const settingsNav=document.querySelector('.sidebar-nav [data-view="settings"]');if(settingsNav?.classList.contains('active'))load();
  }
  document.addEventListener('change',event=>{
    if(event.target.id==='settingsRecheckEnabled')saveProjectRecheck(event.target.checked?Number(document.getElementById('settingsRecheckDays')?.value||60):null);
    else if(event.target.id==='settingsRecheckDays'&&document.getElementById('settingsRecheckEnabled')?.checked)saveProjectRecheck(Number(event.target.value));
  });
  document.addEventListener('click',async event=>{
    const control=event.target.closest('[data-settings-action="clear-item-recheck"]');if(!control)return;
    try{const result=await api().setItemRecheckDays(control.dataset.stateId,null);announceRecheck(result);}catch(error){console.warn('Could not clear the item interval.',error);}
    load();
  });
  document.addEventListener('submit',async event=>{const form=event.target.closest('form[data-settings-action="add-rule"]');if(!form)return;event.preventDefault();const input=form.elements.rule;const text=String(input?.value||'').trim();if(!text)return;const category=form.elements.category?.value||'Interpretation';const button=form.querySelector('button[type="submit"]');if(button)button.disabled=true;try{await api()?.createRule?.(text,category);if(input)input.value='';await load();}catch(error){console.error('Could not add project rule.',error);if(button)button.disabled=false;window.alert(`Could not save the rule: ${error.message}`);}});
  document.addEventListener('click',async event=>{const control=event.target.closest('[data-settings-action]');if(!control)return;const action=control.dataset.settingsAction;if(action==='retry-rules'||action==='retry-slack'){await load();}if(action==='delete-rule'){control.disabled=true;try{await api()?.deleteRule?.(control.dataset.ruleId);await load();}catch(error){console.error('Could not remove project rule.',error);control.disabled=false;window.alert(`Could not remove the rule: ${error.message}`);}}if(action==='toggle-channel'){control.disabled=true;const nowEnabled=control.dataset.enabled!=='1';try{await api()?.updateSlackChannel?.(control.dataset.channelRowId,{enabled:nowEnabled});await load();}catch(error){console.error('Could not update Slack channel.',error);control.disabled=false;window.alert(`Could not update the channel: ${error.message}`);}}if(action==='confirm-disconnect-slack'){showSettingsDialog(`<span class="eyebrow">Disconnect from State</span><h2 id="dialogTitle">Disconnect this Slack workspace from State?</h2><p>State forgets this connection and its saved access token. This does not remove or reinstall the State app in Slack itself -- do that from Slack's own App Directory if that's what you're after. Channel approvals stay as they are; reconnecting will not re-approve anything on its own.</p><div class="dialog-actions"><button class="btn primary" type="button" data-settings-action="disconnect-slack">Disconnect</button><button class="btn secondary" type="button" data-action="close-dialog">Cancel</button></div>`);}if(action==='disconnect-slack'){control.disabled=true;try{await api()?.disconnectSlack?.();document.getElementById('overlay')?.setAttribute('hidden','');document.body.classList.remove('modal-open');await load();}catch(error){console.error('Could not disconnect Slack.',error);control.disabled=false;window.alert(`Could not disconnect: ${error.message}`);}}if(action==='confirm-reset-demo'){const name=activeProjectInfo().name;showSettingsDialog(`<span class="eyebrow">Reset to starting scenario</span><h2 id="dialogTitle">Restore the ${esc(name)} starting scenario?</h2><p>This removes everything created during testing and restores the same curated starting State, open Reviews, blockers, Questions, Notes, Rules, and History.</p><div class="dialog-actions"><button class="btn primary" type="button" data-settings-action="reset-demo">Reset ${esc(name)}</button><button class="btn secondary" type="button" data-action="close-dialog">Cancel</button></div>`);}if(action==='reset-demo'){control.disabled=true;const name=activeProjectInfo().name;showSettingsDialog(`<span class="eyebrow">Resetting ${esc(name)}</span><h2 id="dialogTitle">Restoring ${esc(name)}…</h2><p>Rebuilding the curated starting scenario. This page reloads once it's ready.</p>`);try{await api()?.resetDemo?.();window.location.reload();}catch(error){console.error('Could not reset demo.',error);control.disabled=false;showSettingsDialog(`<span class="eyebrow">Reset failed</span><h2 id="dialogTitle">${esc(name)} was not reset.</h2><p>${esc(error?.isTimeout?error.message:`${name} was not reset: ${error.message}`)}</p><div class="dialog-actions">${error?.isTimeout?'<button class="btn primary" type="button" data-action="reload-page">Refresh page</button>':''}<button class="btn secondary" type="button" data-action="close-dialog">Close</button></div>`);}}
    if(action==='confirm-delete-project'){const name=activeProjectInfo().name;showSettingsDialog(`<span class="eyebrow">Delete project</span><h2 id="dialogTitle">Permanently delete ${esc(name)}?</h2><p>This removes all of its Notes, Evidence, Reviews, Questions, Current State, and History. This cannot be undone.</p><div class="dialog-actions"><button class="btn primary" type="button" data-settings-action="delete-project">Delete ${esc(name)}</button><button class="btn secondary" type="button" data-action="close-dialog">Cancel</button></div>`);}
    if(action==='delete-project'){control.disabled=true;const {name,projectId}=activeProjectInfo();showSettingsDialog(`<span class="eyebrow">Deleting</span><h2 id="dialogTitle">Deleting ${esc(name)}…</h2><p>This page reloads once it's done.</p>`);try{await api()?.deleteProject?.(projectId);window.location.reload();}catch(error){console.error('Could not delete project.',error);control.disabled=false;showSettingsDialog(`<span class="eyebrow">Couldn't delete project</span><h2 id="dialogTitle">${esc(name)} was not deleted.</h2><p>${esc(error.message)}</p><div class="dialog-actions"><button class="btn secondary" type="button" data-action="close-dialog">Close</button></div>`);}}
  });

  window.STATE_SETTINGS_VIEW=Object.freeze({recheckSectionMarkup,slackChannelsVisible});

  const settingsNav=document.querySelector('.sidebar-nav [data-view="settings"]');let settingsWasActive=!!settingsNav?.classList.contains('active');if(settingsWasActive)load();
  // Load once on arriving at Settings; navigation's render() announces every view, including this one. Mark Settings
  // active before load(): load() draws Settings, which announces it again, and must not start another load.
  document.addEventListener('state:view-rendered',event=>{const active=event.detail?.view==='settings';const arriving=active&&!settingsWasActive;settingsWasActive=active;if(arriving)load();});
})();