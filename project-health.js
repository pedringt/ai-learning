(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  if(root){root.PROJECT_HEALTH=api;if(root.document) api.init(root);}
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  // Data and pure analysis live in project-health-model.js (#452).
  const PROJECT_HEALTH_MODEL=(typeof module==='object'&&module.exports&&typeof require==='function')?require('./project-health-model.js'):globalThis.PROJECT_HEALTH_MODEL;
  const {cloudflareDeployLabel,evalRecordedText,stateEvalFreshnessUnknown,PROJECTS,githubConnected,esc,shortSha,commitTitle,repoUrl,githubCommitUrl,pullRequestNumber,githubPullRequestUrl,githubLink,changeUrl,vercelFromStatus,deliveryHealth,normalizeQuality,percent,failureReason,highSeverityFailureText,modelDisplayName,qualityAttention,deliveryAttention,deliveryAttentionForData,infrastructureAttention,externalQualityAttention,pendingSet,coreStatusKnown,activityStillLoading,productOpenItems,allAttentionSignals,overallAttention,projectStatus,healthySummary,actionNotes,RUN_COOLDOWN_MINUTES,runCooldownFor,cooldownStartFromRetryAfter,attentionItems,setupGaps,releaseReadiness,regressionSignal,recurringFailureSignal,operationalSignals,healthConsistencyIssues,releaseRiskChecklist,productionRuntime,operationalNextDecision,failureCheckCount,failureExplanation,qualityFailureClassSummary,activityTimelineItems,activityDayLabel,activityTimeRange,evalBehaviorBranch,mergePlatform,emptyProjectData,safeExternalQualitySnapshot,serializeProjectData,hydrateProjectData,investigationHistorySummary,investigationOutcomeLabel,investigationIsOpen,investigationRecordRow,investigationOutcomeText,makeRunner,fmtDate,relativeAge,stateEvalContractStale,stateEvalBehaviorStale,stateEvalResultsStale,stateEvalStaleReason,evalCoverageNote,freshnessMeta,meaningfulChanges,changedSinceVisit,trendText,activityReviewItems,row,metric,durationLabel,costLabel,attentionMarkup,neonConnectionDetail,infraCardLabel,analyticsConnectionValue,analyticsGapDetail,analyticsSignal,analyticsLabel,projectQualityLabel,paidRunSpendText,investigationSpendText,loadingCardMarkup,cardMarkup,evalScore,evalTrend,STATE_QUALITY_METRICS,metricScore,metricChange,scenarioPassRate,cardScore,stateMetricCards,stateEvalCard,stateScenarioCard,scenarioPassLabel,stateEvalHistory,mockSparkline,investigationResultHtml,evalRunComplete,externalQualityRunComplete,progressText,quickProjectCheck,qualityInvestigation,projectHandoff,failureStory,evalScenarioCountsNote,qualityProvenance,staleFailureContext,refreshStatus,signalRefreshFailure,sectionFreshness,retainedNotice}=PROJECT_HEALTH_MODEL;
  function pageEnvironment(root){
    const host=String(root?.location?.hostname||'');
    const params=new URLSearchParams(String(root?.location?.search||''));
    const explicit=String(params.get('env')||'').toLowerCase();
    if(explicit==='staging'||explicit==='production')return explicit;
    if(/(^|[-.])staging([-.]|$)/i.test(host))return 'staging';
    return 'production';
  }
  async function jsonFetch(url,options={}){
    const controller=new AbortController();const timeoutMs=Number(options.timeoutMs||10000);const timer=setTimeout(()=>controller.abort(),timeoutMs);
    const fetchOptions={...options};delete fetchOptions.timeoutMs;
    try{
      const response=await fetch(url,{...fetchOptions,signal:controller.signal,headers:{Accept:'application/json',...(fetchOptions.headers||{})}});
      const payload=await response.json().catch(()=>({}));
      if(!response.ok){const error=new Error(payload?.detail||payload?.message||('Request failed: '+response.status));error.status=response.status;error.payload=payload;throw error;}
      return payload;
    }finally{clearTimeout(timer);}
  }

  // GitHub reads go through /api/project-health-github (one edge-cached, token-authenticated response per
  // project) instead of ~23 unauthenticated browser calls to api.github.com per page load (QA, Oct 10).
  function githubSummary(project,root,data){
    if(data?.githubSummary)return data.githubSummary;
    const promise=jsonFetch('/api/project-health-github?project='+encodeURIComponent(project.id)+'&env='+pageEnvironment(root),{timeoutMs:15000});
    if(data)data.githubSummary=promise;
    // A failed bundle is retried by the next refresh, not reused.
    promise.catch(()=>{if(data&&data.githubSummary===promise)data.githubSummary=null;});
    return promise;
  }
  function githubPart(part,label){
    if(part?.ok)return part.value;
    const error=new Error(part?.detail||(label+' is unavailable'));
    error.status=part?.status||502;
    throw error;
  }
  async function loadGitHubProject(project,root,data,which='delivery'){
    if(!githubConnected(project))return null;
    const summary=await githubSummary(project,root,data);
    return githubPart(summary?.[which],which==='staging'?'Staging delivery':'Delivery');
  }
  async function loadStateQuality(root){
    const url='/api/project-health-state-quality?env='+pageEnvironment(root);
    let lastError=null;
    for(let attempt=0;attempt<2;attempt++){
      try{return normalizeQuality(await jsonFetch(url,{timeoutMs:12000}));}
      catch(error){
        lastError=error;
        if(attempt===0&&(error?.status===502||error?.status===503||error?.status===504||error?.name==='AbortError')){
          await new Promise(resolve=>setTimeout(resolve,650));
          continue;
        }
        throw error;
      }
    }
    throw lastError;
  }
  async function loadStateEvalBehavior(project,root,data){
    if(!(Array.isArray(project?.evalBehaviorPaths)&&project.evalBehaviorPaths.length))return null;
    const summary=await githubSummary(project,root,data);
    return githubPart(summary?.evalBehavior,'Quality behavior');
  }
  async function loadPlatformSignal(project,signal){return await jsonFetch('/api/project-health-platform?project='+encodeURIComponent(project.id)+'&signal='+encodeURIComponent(signal),{timeoutMs:6500});}
  async function loadRunInfo(project,root){if(project.noRunWorkflow)return null;try{return await jsonFetch('/api/project-health-run?project='+encodeURIComponent(project.id)+'&env='+pageEnvironment(root),{timeoutMs:5000});}catch(error){if(error.status===404)return null;throw error;}}
  // Authority Lab: one row per test suite; counts are null when the job log could not be read.
  // Below this many checks a percentage overstates the evidence; show the count instead (Oct 27 review).
  const SMALL_SAMPLE=5;
  function countDisplay(passed,total){
    const t=Number(total),p=Number(passed);
    return Number.isFinite(t)&&t>0&&t<SMALL_SAMPLE&&Number.isFinite(p)?p+' / '+t:null;
  }
  function detailCard(label,score,sub,display){
    const n=score==null||score===''||!Number.isFinite(Number(score))?null:Math.max(0,Math.min(100,Math.round(Number(score)*1000)/10));
    return '<div class="mock-quality-detail-card"><span>'+esc(label)+'</span><strong>'+esc(display||(n==null?'—':n+'%'))+'</strong><div class="mock-progress"><span style="width:'+(n||0)+'%"></span></div><small>'+esc(sub)+'</small></div>';
  }
  function suiteRows(externalQ){
    return (externalQ?.suites||[]).map(item=>{
      const total=Number(item.tests),passed=Number(item.passed);
      const score=Number.isFinite(total)&&total>0&&Number.isFinite(passed)?passed/total:null;
      const passedRun=externalQ?.ci?.conclusion==='success';
      const display=score!=null?countDisplay(passed,total):passedRun?'Passed':null;
      return {name:item.name,detail:item.detail,score:score??(passedRun?1:null),display,label:score!=null?(passed+' / '+total+' passing'):(passedRun?'Passed (count unavailable)':'Status unavailable')};
    });
  }
  // Each external project's quality rendering lives in one place (Oct 19). The three views used to be
  // "if State / else if Tastemake / else NARC" chains, which is how NARC's game metrics reached Authority Lab.
  // A project without an entry here gets the neutral fallback, never another project's cards.
  const QUALITY_VIEWS={
    'tastemake':{
      linkLabel:'Recommendation checks',
      summary(externalQ,{summaryCard}){
        let cards='',summaryCopy='Project-specific quality evidence.';
        const endpoint=externalQ.endpoint||{};
        const rp=Number(endpoint.rule_checks?.passed),rt=Number(endpoint.rule_checks?.total);
        const cp=Number(endpoint.validator_self_test?.caught),ct=Number(endpoint.validator_self_test?.total);
        const ruleScore=rt?rp/rt:null,catchScore=ct?cp/ct:null;
        cards=
          summaryCard('Recommendation rules',ruleScore,rt?(rp+' / '+rt+' passed'):'No recorded result',rt&&rp===rt?'good':'warn','')+
          summaryCard('Bad outputs caught',catchScore,ct?(cp+' / '+ct+' caught'):'No recorded result',ct&&cp===ct?'good':'warn','');
        summaryCopy='Recommendation grounding, rule compliance, and validator protection.';
        return {cards,summaryCopy};
      },
      detail(externalQ,{kpi,pct}){
        let kpis='',qualityCards='';
        const e=externalQ.endpoint||{},b=externalQ.baseline||{},ci=externalQ.ci||{};
        const vals=[
          ['Recommendation rules',Number(e.rule_checks?.total)?Number(e.rule_checks?.passed)/Number(e.rule_checks?.total):null,e.rule_checks?.passed,e.rule_checks?.total,false],
          ['Bad outputs caught',Number(e.validator_self_test?.total)?Number(e.validator_self_test?.caught)/Number(e.validator_self_test?.total):null,e.validator_self_test?.caught,e.validator_self_test?.total,false],
          ['Main automated checks',ci.conclusion==='success'?1:ci.conclusion?0:null,ci.conclusion==='success'?1:0,ci.conclusion?1:null,false],
          ['Baseline comparison',Number(b.valid_fixture_outputs?.total)?Number(b.valid_fixture_outputs?.passed)/Number(b.valid_fixture_outputs?.total):null,b.valid_fixture_outputs?.passed,b.valid_fixture_outputs?.total,true]
        ];
        kpis=vals.map(([label,score,passed,total,comparison])=>comparison
          ?kpi(label,score,{label:'—',cls:'flat'},'good','Historical comparison',total?passed+' / '+total+' baseline outputs kept':'Not measured',[],countDisplay(passed,total))
          :kpi(label,score,{label:'—',cls:'flat'},score===1?'good':score==null?'warn':'warn',score===1?'Healthy':score==null?'Not measured':'Needs a look',total?passed+' / '+total:'Not measured',[],countDisplay(passed,total))
        ).join('');
        qualityCards=vals.map(([label,score,passed,total,comparison])=>detailCard(label,score,comparison?(total?(passed+' / '+total+' historical baseline'):'Historical comparison'):(total?(passed+' / '+total+' passing'):'Not measured'),countDisplay(passed,total))).join('');
        return {kpis,qualityCards};
      },
      tab(externalQ){
        let qualityHtml='';
        const endpoint=externalQ.endpoint||{},base=externalQ.baseline||{},ci=externalQ.ci||{};
        const top=externalQualityAttention(externalQ);
        qualityHtml='<h3>Product quality · Recommendation checks</h3>'+
          '<div class="eval-overview"><div><strong>'+esc(top?.title||'Recommendation checks loaded')+'</strong><span>Latest recorded recommendation-quality evidence</span></div></div>'+
          '<div class="eval-grid">'+
          stateEvalCard('Recommendation rules passed',(endpoint.rule_checks?.passed??'—')+'/'+(endpoint.rule_checks?.total??'—'),'Checks that recommendations obey the product rules.','')+
          stateEvalCard('Bad outputs were caught',(endpoint.validator_self_test?.caught??'—')+'/'+(endpoint.validator_self_test?.total??'—'),'Deliberately bad recommendations should be rejected before a user sees them.','')+
          stateEvalCard('Main automated checks',ci.conclusion==='success'?'Passing':(ci.conclusion||'Unknown'),'Confirms the current code still passes its automated quality gates.','')+
          stateEvalCard('Baseline comparison',(base.valid_fixture_outputs?.passed??'—')+'/'+(base.valid_fixture_outputs?.total??'—'),'Historical comparison only. Baseline misses do not create a current Project Health warning.','')+
          '</div>'+
          '<div class="eval-history"><h4>What these checks cover</h4><div class="run-summary">'+
          (externalQ.check_groups||[]).map(g=>'<div class="run-callout"><strong>'+esc(g.name)+'</strong><p>'+esc(g.detail)+'</p></div>').join('')+
          '<p class="footnote">'+esc(externalQ.caveat||'')+'</p></div></div>';
        return qualityHtml;
      }
    },
    'authority-lab':{
      linkLabel:'Test runs',
      summary(externalQ,{summaryCard}){
        let cards='',summaryCopy='Project-specific quality evidence.';
        cards=suiteRows(externalQ).map(row=>summaryCard(row.name,row.score,row.label,row.score===1?'good':row.score==null?'unknown':'warn','')).join('');
        summaryCopy='The app and agent test suites on main (Node 22 and 24).';
        return {cards,summaryCopy};
      },
      detail(externalQ,{kpi,pct}){
        let kpis='',qualityCards='';
        const rows=suiteRows(externalQ);
        kpis=rows.map(row=>kpi(row.name,row.score,{label:'—',cls:'flat'},row.score===1?'good':'warn',row.score===1?'Healthy':row.score==null?'Unknown':'Needs a look',row.label,[],row.display)).join('');
        qualityCards=rows.map(row=>detailCard(row.name,row.score,row.label,row.display)).join('');
        return {kpis,qualityCards};
      },
      tab(externalQ){
        let qualityHtml='';
        const top=externalQualityAttention(externalQ),ci=externalQ.ci||{};
        qualityHtml='<h3>Product quality · Automated tests</h3>'+
          '<div class="eval-overview"><div><strong>'+esc(top?.title||'Test results loaded')+'</strong><span>Latest test run on main'+(ci.updated_at?' · '+esc(fmtDate(ci.updated_at)):'')+'</span></div></div>'+
          '<div class="eval-grid">'+suiteRows(externalQ).map(row=>stateEvalCard(row.name,row.label,row.detail,'')).join('')+'</div>'+
          '<p class="footnote">'+esc(externalQ.caveat||'')+(ci.html_url?' <a href="'+esc(ci.html_url)+'" target="_blank" rel="noopener noreferrer">Open the run ↗</a>':'')+'</p>';
        return qualityHtml;
      }
    },
    'narc':{
      linkLabel:'Game checks',
      detailWithoutData:true,
      summary(externalQ,{summaryCard}){
        let cards='',summaryCopy='Project-specific quality evidence.';
        const green=!!externalQ.recorded?.recorded_all_suites_green;
        const pendingPlaytest=!!externalQ.recorded?.full_playtest_pending;
        cards=
          summaryCard('Automated game checks',green?1:null,green?'3 / 3 suites passing':'Status unavailable',green?'good':'unknown','')+
          summaryCard('Human first-run playtest',pendingPlaytest?0:null,pendingPlaytest?'Still needed':'Recorded',pendingPlaytest?'warn':'good','');
        summaryCopy='Automated branch checks plus the human first-run playtest gate.';
        return {cards,summaryCopy};
      },
      detail(externalQ,{kpi,pct}){
        let kpis='',qualityCards='';
        const green=!!externalQ?.recorded?.recorded_all_suites_green;
        const playtestPending=!!externalQ?.recorded?.full_playtest_pending;
        const vals=[
          ['Automated game checks',green?1:null,green?'3 / 3 suites passing':'Status unavailable'],
          ['First-run playtest',playtestPending?0:null,playtestPending?'Still needed':'Recorded'],
          ['Branch consistency',green?1:null,green?'Passing':'Status unavailable'],
          ['Desktop behavior',green?1:null,green?'Passing':'Status unavailable']
        ];
        // These are pass/fail states, not rates, so they never show as 100% or 0%.
        const stateText=(label,score)=>score==null?'—':label==='First-run playtest'?(score===1?'Done':'Pending'):(score===1?'Passing':'Failing');
        kpis=vals.map(([label,score,sub])=>kpi(label,score,{label:'—',cls:'flat'},score===1?'good':score===0?'warn':'warn',score===1?'Healthy':score===0?'Needs review':'Unknown',sub,[],stateText(label,score))).join('');
        qualityCards=vals.map(([label,score,sub])=>detailCard(label,score,sub,stateText(label,score))).join('');
        return {kpis,qualityCards};
      },
      tab(externalQ){
        let qualityHtml='';
        qualityHtml='<h3>Product quality · Game checks</h3>'+
          '<div class="eval-overview"><div><strong>'+(externalQ.recorded?.recorded_all_suites_green?'Automated checks are passing':'Automated check status is unclear')+'</strong><span>'+(externalQ.recorded?.full_playtest_pending?'Human first-run playtest is still open.':'Latest playtest gate is recorded.')+'</span></div></div>'+
          '<div class="eval-grid">'+
          stateEvalCard('Automated game checks',externalQ.recorded?.recorded_all_suites_green?'3/3 passing':'Unknown','Checks branches, consequences, endings, time rules, and desktop behavior.','')+
          stateEvalCard('Human first-run playtest',externalQ.recorded?.full_playtest_pending?'Still needed':'Recorded','This is the check that tells us whether the experience actually makes sense to a player.','')+
          '</div>'+
          '<div class="eval-history"><h4>Automated check details</h4><div class="run-summary">'+
          (externalQ.suites||[]).map(item=>'<div class="run-callout"><strong>'+esc(item.name)+'</strong><p>'+esc(item.detail)+'</p></div>').join('')+
          '<p class="footnote">'+esc(externalQ.caveat||'')+'</p></div></div>';
        return qualityHtml;
      }
    }
  };
  async function loadExternalQuality(project){if(project.noQualitySource)return null;return await jsonFetch('/api/project-health-project-quality?project='+encodeURIComponent(project.id),{timeoutMs:7000});}
  async function loadActivity(project){const payload=await jsonFetch('/api/project-health-activity?project='+encodeURIComponent(project.id),{timeoutMs:14000});return payload?.activity||null;}
  // A failed GitHub fetch is a failed "Open work" refresh, not an empty list; otherwise a refresh where every source
  // failed reads as "Partly refreshed" (#597 follow-up, Nov 3).
  async function loadOpenPullRequests(project,root,data){
    if(!githubConnected(project))return [];
    const summary=await githubSummary(project,root,data);
    const pulls=summary?.openPullRequests?.ok?summary.openPullRequests.value:[];
    return Array.isArray(pulls)?pulls:[];
  }

  function snapshotKey(root){return 'project-health-snapshot:'+pageEnvironment(root);}
  function loadSnapshot(root){
    try{
      const raw=root.localStorage?.getItem(snapshotKey(root));if(!raw)return null;
      const parsed=JSON.parse(raw);
      if(!parsed?.savedAt||!Array.isArray(parsed.projects))return null;
      if(Date.now()-new Date(parsed.savedAt).getTime()>30*24*60*60*1000)return null;
      return parsed;
    }catch(_){return null;}
  }
  function saveSnapshot(root,state){
    try{
      root.localStorage?.setItem(snapshotKey(root),JSON.stringify({savedAt:new Date().toISOString(),projects:state.map(serializeProjectData)}));
    }catch(_){}
  }

  // The decision log lives in the State backend since Oct 27 (Paige: server storage, key-only writes); it used to be
  // per-browser localStorage. Anyone can read it; adding or removing an entry needs the decision log key.
  // Staging's State API sleeps when idle, so a first read can time out (Nov 3 staging review): retry once, like Quality.
  async function loadDecisionLog(projectId){
    const url='/api/project-health-decisions?project='+encodeURIComponent(projectId);
    for(let attempt=0;;attempt++){
      try{
        const payload=await jsonFetch(url,{timeoutMs:10000});
        return Array.isArray(payload?.entries)?payload.entries:[];
      }catch(error){
        if(attempt===0&&(error?.status===502||error?.status===503||error?.status===504||error?.name==='AbortError')){
          await new Promise(resolve=>setTimeout(resolve,650));
          continue;
        }
        throw error;
      }
    }
  }
  async function addDecisionEntry(projectId,type,text,key){
    return await jsonFetch('/api/project-health-decisions',{method:'POST',timeoutMs:12000,headers:{'Content-Type':'application/json','X-Project-Health-Decision-Key':key},body:JSON.stringify({project:projectId,type,text})});
  }
  async function removeDecisionEntry(id,key){
    return await jsonFetch('/api/project-health-decisions?id='+encodeURIComponent(id),{method:'DELETE',timeoutMs:12000,headers:{'X-Project-Health-Decision-Key':key}});
  }
  // DEC-025 (Nov 15): investigation records live in the State backend, shared by every visitor; they used to be
  // per-browser localStorage. The server writes every record's text. A browser can only ask for a State AI-eval record,
  // which the backend verifies against the latest recorded run; outcomes need the decision log key.
  async function loadInvestigationRecords(projectId){
    const payload=await jsonFetch('/api/project-health-investigations?project='+encodeURIComponent(projectId),{timeoutMs:10000});
    return (Array.isArray(payload?.records)?payload.records:[]).map(investigationRecordRow);
  }
  async function requestStateEvalRecord(scenarioId){
    return await jsonFetch('/api/project-health-investigations',{method:'POST',timeoutMs:12000,headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'state-eval',scenarioId:scenarioId||null})});
  }
  async function saveInvestigationOutcome(id,outcome,note,key){
    return await jsonFetch('/api/project-health-investigations',{method:'POST',timeoutMs:12000,headers:{'Content-Type':'application/json','X-Project-Health-Decision-Key':key},body:JSON.stringify({action:'outcome',id,outcome,note})});
  }

  async function loadProject(project,root,onUpdate,seed){
    const data=emptyProjectData(project,seed);
    const run=makeRunner(data,onUpdate);
    // A signal the project has no source for by design is never fetched, so it is not a refresh attempt either:
    // otherwise a refresh where every real source failed reads as "Partly refreshed" (Please Rewind, Nov 28).
    const notAttempted=label=>()=>{delete data.timings[label];};
    // Deployment activity is the slowest call (a Vercel deployment list plus a bounded log read). It
    // runs alongside the core signals but does not hold back the project's core status.
    const activityTask=run('Activity',loadActivity(project),value=>{data.activity=value;data.activityLoadedAt=new Date().toISOString();});
    const core=[
      run('Delivery',loadGitHubProject(project,root,data),value=>{data.delivery=value;data.deliveryLoadedAt=new Date().toISOString();}).then(githubConnected(project)?()=>{}:notAttempted('Delivery')),
      run('Run controls',loadRunInfo(project,root),value=>{data.runInfo=value;}).then(project.noRunWorkflow?notAttempted('Run controls'):()=>{})
    ];
    if(project.id==='state'){
      core.push(run('Production backend',loadPlatformSignal(project,'production-render'),value=>{data.platform=mergePlatform(data.platform,value);}));
      core.push(run('Quality behavior',loadStateEvalBehavior(project,root,data),value=>{data.qualityBehaviorUpdatedAt=value?.updatedAt||null;data.qualityContractUpdatedAt=value?.contractUpdatedAt||null;if(data.quality){data.quality.behaviorUpdatedAt=data.qualityBehaviorUpdatedAt;data.quality.contractUpdatedAt=data.qualityContractUpdatedAt;}}));
    }
    const qualityTask=project.quality==='state'
      ? run('Quality',loadStateQuality(root),value=>{data.quality=value;data.qualityCheckedAt=new Date().toISOString();if(data.qualityBehaviorUpdatedAt)data.quality.behaviorUpdatedAt=data.qualityBehaviorUpdatedAt;if(data.qualityContractUpdatedAt)data.quality.contractUpdatedAt=data.qualityContractUpdatedAt;})
      : run('Quality',loadExternalQuality(project),value=>{data.externalQuality=value;data.qualityCheckedAt=new Date().toISOString();}).then(project.noQualitySource?notAttempted('Quality'):()=>{});
    data.qualityPromise=qualityTask;
    await Promise.all([...core,qualityTask]);
    data.fresh=true;
    data.checkedAt=new Date().toISOString();
    if(typeof onUpdate==='function')onUpdate(data);
    await activityTask;
    if(typeof onUpdate==='function')onUpdate(data);
    return data;
  }

  async function loadProjectDetails(data,root,onUpdate){
    if(!data||data.detailLoaded||data.detailLoading)return data;
    data.detailLoading=true;
    const project=data.project,run=makeRunner(data,onUpdate);
    const notAttemptedDetail=label=>()=>{delete data.timings[label];};
    const tasks=[
      run('Analytics',loadPlatformSignal(project,'analytics'),value=>{data.platform=mergePlatform(data.platform,value);data.analyticsLoadedAt=new Date().toISOString();}),
      run('AI operations',loadPlatformSignal(project,'ai-telemetry'),value=>{data.platform=mergePlatform(data.platform,value);}),
      run('Neon',loadPlatformSignal(project,'neon'),value=>{data.platform=mergePlatform(data.platform,value);}),
      run('Open work',loadOpenPullRequests(project,root,data),value=>{data.openPullRequests=Array.isArray(value)?value:[];}).then(githubConnected(project)?()=>{}:notAttemptedDetail('Open work'))
    ];
    if(project.id==='state'){
      tasks.push(
        run('Staging delivery',loadGitHubProject(project,root,data,'staging'),value=>{data.staging=value;}),
        run('Staging backend',loadPlatformSignal(project,'staging-render'),value=>{data.platform=mergePlatform(data.platform,value);})
      );
    }
    await Promise.all(tasks);
    data.detailLoaded=true;
    data.detailLoading=false;
    data.detailCheckedAt=new Date().toISOString();
    if(typeof onUpdate==='function')onUpdate(data);
    return data;
  }

  // DEC-025: each shared record shows its outcome (or the Healthy hint) and a collapsed form to record one with the key.
  function investigationHistoryItemHtml(item,data,keyKnown){
    const options=['awaiting_evidence','investigating','accepted_limitation','resolved'].map(value=>'<option value="'+value+'"'+(item.outcome===value?' selected':'')+'>'+esc(investigationOutcomeLabel(value))+'</option>').join('');
    return '<div class="activity-item investigation-record" data-record-id="'+esc(item.id||'')+'"><strong>'+esc(item.trigger||'Investigation')+'</strong>'+
      '<span>'+esc(fmtDate(item.observedAt))+' · '+esc(item.summary||'Investigation completed')+'</span>'+
      '<span class="investigation-outcome'+(investigationIsOpen(item)?' open':'')+'">Outcome: '+esc(investigationOutcomeText(item,data))+(item.outcomeNote?' · '+esc(item.outcomeNote):'')+'</span>'+
      (item.id?'<details class="investigation-outcome-form"><summary>Record outcome</summary>'+
        '<label>Outcome <select data-outcome-select>'+options+'</select></label>'+
        '<label>Note (optional) <input type="text" maxlength="500" data-outcome-note value="'+esc(item.outcomeNote||'')+'"></label>'+
        (keyKnown?'':'<label>Decision log key <input type="password" autocomplete="off" data-outcome-key></label>')+
        '<button class="button small" type="button" data-save-outcome="'+esc(item.id)+'">Save outcome</button><span class="footnote" data-outcome-error role="status"></span>'+
      '</details>':'')+
    '</div>';
  }
  // #611 (Paige, Nov 4): "Open investigation" opens the drawer with what already exists for the selected project.
  // Before any investigation has run, that is the rules-based assessment the Overview shows. No request, no model call.
  function assessmentDrawerHtml(data){
    const p=data.project,current=overallAttention(data),failed=[],staleFailures=staleFailureContext(data);
    const liveFailure=activityReviewItems(data).find(item=>!item.resolved);
    if(liveFailure)failed.push(liveFailure.title);
    (p.quality==='state'?qualityFailureClassSummary(data.quality).details||[]:[]).slice(0,3)
      .forEach(item=>failed.push(item.title||item.scenario_id||'Quality scenario needs review'));
    return '<div class="investigation-result agent-result"><div class="agent-kicker">Assessment from current signals</div>'+
      '<strong>'+esc(current.title)+'</strong><p>'+esc(current.detail||'')+'</p>'+
      '<h4>'+esc(staleFailures&&failed.length&&!liveFailure?staleFailures.heading:'What failed')+'</h4>'+(failed.length?'<ul>'+failed.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul>'+(staleFailures&&!liveFailure?'<p class="footnote">'+esc(staleFailures.note)+'</p>':''):'<p>No specific current failure is recorded.</p>')+
      '<h4>Recommended next look</h4><p>'+esc(operationalNextDecision(data))+'</p>'+
      '<p class="footnote">Built by rules from the signals on this page. No AI model was called.</p></div>';
  }
  // Optional project context (Please Rewind, Nov 28): what is live, what is still in progress, and who did what.
  function projectContextMarkup(context){
    if(!context)return'';
    const list=items=>'<ul class="focus-list">'+(items||[]).map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul>';
    return '<div class="focus-grid focus-context">'+
      (context.live?.length?'<div class="focus-block"><strong>Live now</strong>'+list(context.live)+'</div>':'')+
      (context.inProgress?.length?'<div class="focus-block"><strong>In progress, not live</strong>'+list(context.inProgress)+'</div>':'')+
      (context.builtBy||context.evidenceGap?'<div class="focus-block">'+(context.builtBy?'<strong>Who did what</strong><p>'+esc(context.builtBy)+'</p>':'')+(context.evidenceGap?'<strong class="focus-subhead">Evidence gap</strong><p>'+esc(context.evidenceGap)+'</p>':'')+'</div>':'')+
      '</div>';
  }
  function renderDetail(data,doc){
    const p=data.project,d=data.delivery,s=data.staging,q=data.quality,externalQ=data.externalQuality,platform=data.platform,run=data.runInfo,activity=data.activity;
    const pending=pendingSet(data);
    doc.getElementById('detailTitle').textContent=p.name;
    doc.getElementById('detailCopy').textContent=(p.stageLabel?p.stageLabel+' · ':'')+p.description;
    const detailIcon=doc.getElementById('detailIcon');
    if(detailIcon)detailIcon.textContent=(p.name||'?').slice(0,1).toUpperCase();
    const detailHeaderStatus=doc.getElementById('detailHeaderStatus');
    if(detailHeaderStatus){
      const status=projectStatus(data);
      detailHeaderStatus.className='status-pill '+esc(status.key);
      detailHeaderStatus.textContent=status.label;
    }
    // "Live site" and "GitHub" links beside the title; a project without one of the URLs omits that link.
    // A private repo (repoPublic:false) gets no GitHub link: visitors could not open it.
    for(const [id,url] of [['detailLiveLink',p.links?.live||''],['detailRepoLink',p.repo&&p.repoPublic!==false?repoUrl(p.repo):'']]){
      const link=doc.getElementById(id);
      if(!link)continue;
      link.hidden=!url;
      if(url)link.href=url;else link.removeAttribute('href');
    }
    const qualityTab=doc.querySelector?.('[data-tab="ai-quality"]');
    if(qualityTab)qualityTab.textContent=p.qualityLabel||'Quality';
    const linksMenu=doc.getElementById('projectLinksMenu');
    if(linksMenu){
      // Live site and GitHub are beside the title now, so the menu keeps only the other destinations.
      const links=[
        ['Vercel',p.links?.vercel],
        ['Render · production',p.links?.renderProduction],
        ['Neon',p.links?.neon],
        [p.id==='state'?'Full AI eval details':(QUALITY_VIEWS[p.id]?.linkLabel||p.qualityLabel||'Quality checks'),p.links?.quality]
      ].filter(item=>item[1]);
      linksMenu.innerHTML='<button type="button" data-open-systems>Systems &amp; connections</button><button type="button" data-open-about>About Project Health</button>'+links.map(([label,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>').join('');
    }
    const projectCheckButton=doc.getElementById('projectCheckButton');
    const headerRunChecksButton=doc.getElementById('headerRunChecksButton');
    const currentQuality=p.quality==='state'?qualityAttention(q,data):externalQualityAttention(externalQ);
    const noRecordedStateRuns=p.id==='state'&&![q?.review,q?.ask].filter(Boolean).length;
    const shouldRunChecksFirst=!!(run?.configured&&(p.id!=='state'||noRecordedStateRuns||stateEvalResultsStale(q)));
    const shouldInvestigateFirst=currentQuality?.kind==='bad'||deliveryAttentionForData(data).kind==='bad'||activityReviewItems(data).some(item=>!item.resolved);
    if(projectCheckButton){
      projectCheckButton.disabled=!!data.investigation?.loading;
      projectCheckButton.setAttribute('aria-busy',data.investigation?.loading?'true':'false');
      projectCheckButton.textContent=data.investigation?.loading?'Investigating…':'Investigate';
      projectCheckButton.classList.add('primary');
    }
    const activeEvalRun=data.qualityRun;
    if(headerRunChecksButton){
      const canRun=!!run?.configured&&run?.can_run_here!==false;
      headerRunChecksButton.hidden=!canRun&&!activeEvalRun;
      const group=doc.getElementById('headerRunChecksGroup');
      if(group)group.hidden=headerRunChecksButton.hidden;
      if(!headerRunChecksButton.dataset.starting){
        headerRunChecksButton.disabled=!!activeEvalRun||!canRun;
        headerRunChecksButton.textContent=activeEvalRun?'Running…':(run?.button_label||'Run AI evals');
      }
      headerRunChecksButton.classList.remove('primary');
    }
    const notes=actionNotes(data);
    for(const [buttonId,noteId,note] of [['projectCheckButton','investigateNote',notes.investigate],['headerRunChecksButton','runChecksNote',notes.run]]){
      const button=doc.getElementById(buttonId),noteEl=doc.getElementById(noteId);
      if(!button||!noteEl)continue;
      noteEl.hidden=!note;
      // The short text breaks at " · " into one line per fact; the full sentence is what assistive tech reads.
      noteEl.innerHTML=note?'<span aria-hidden="true">'+note.short.split(' · ').map(line=>'<span class="action-note-line">'+esc(line)+'</span>').join('')+'</span><span class="visually-hidden">'+esc(note.full)+'</span>':'';
      if(note)button.setAttribute('aria-describedby',noteId);else button.removeAttribute('aria-describedby');
      button.title=buttonId==='headerRunChecksButton'&&activeEvalRun?'Quality checks are running. Open Quality for details.':(note?.full||'');
    }
    const evalRunBanner=doc.getElementById('evalRunBanner');
    if(evalRunBanner){
      evalRunBanner.hidden=!activeEvalRun;
      if(activeEvalRun){
        const stateLabel=p.id==='state'?'AI evals are running':'Quality checks are running';
        const delayed=activeEvalRun.state==='delayed';
        evalRunBanner.innerHTML='<div class="eval-global-status-copy"><div><strong>'+(delayed?'Still running · taking longer than usual':stateLabel)+'</strong><span>Started '+esc(fmtDate(activeEvalRun.startedAt))+' · Previous results remain visible until the new run finishes.</span></div></div><button class="button small" type="button" data-open-running-quality>'+(p.id==='state'?'View AI Evals':'View quality')+' →</button>';
      }else{
        evalRunBanner.innerHTML='';
      }
    }
    const investigationPanel=doc.getElementById('investigationPanel');
    const investigationDrawerTitle=doc.getElementById('investigationDrawerTitle');
    const investigationDrawerStatus=doc.getElementById('investigationDrawerStatus');
    const drawerCopyHandoffButton=doc.getElementById('drawerCopyHandoffButton');
    const investigationDrawerFooter=doc.getElementById('investigationDrawerFooter');
    const drawerRunAgainButton=doc.getElementById('drawerRunAgainButton');
    const historyRows=Array.isArray(data.investigationHistory)?data.investigationHistory:[];
    const historyHtml=historyRows.length
      ?'<div class="history-section"><h4>Previous investigations</h4><p class="footnote">Shared with everyone viewing Project Health. Only the owner records outcomes.</p>'+historyRows.slice(0,5).map(item=>investigationHistoryItemHtml(item,data,!!data.decisionKeyKnown)).join('')+'</div>'
      :'';
    if(investigationPanel) investigationPanel.innerHTML=(investigationResultHtml(data.investigation)||assessmentDrawerHtml(data))+historyHtml;
    if(investigationDrawerTitle) investigationDrawerTitle.textContent=p.name+' investigation';
    if(investigationDrawerStatus){
      investigationDrawerStatus.textContent=data.investigation?.loading?'Running…':data.investigation?'Latest result available':historyRows.length?'Previous results available':'';
    }
    if(drawerCopyHandoffButton){
      const busy=!!data.investigation?.loading;
      const copyable=!!(data.investigation?.report||data.investigation?.quickCheck||data.investigation?.handoff);
      drawerCopyHandoffButton.hidden=busy||!copyable;
    }
    if(drawerRunAgainButton){
      const busy=!!data.investigation?.loading;
      drawerRunAgainButton.hidden=!data.investigation||busy;
      if(investigationDrawerFooter) investigationDrawerFooter.hidden=drawerRunAgainButton.hidden;
    }

    const notices=attentionItems(data),readiness=releaseReadiness(data);
    const actionable=notices.filter(item=>item.kind!=='good');
    doc.getElementById('attentionPanel').innerHTML='<h3>What needs attention?</h3>'+
      (actionable.length
        ?'<div class="attention-list">'+actionable.map(item=>attentionMarkup(item)).join('')+'</div>'
        :(()=>{const ok=healthySummary(data);return '<div class="attention '+(ok.qualityNotMeasured?'unknown':'good')+'" style="margin-top:12px"><strong>'+esc(ok.rowTitle)+'</strong><p>'+esc(ok.qualityNotMeasured&&!ok.partialQuality?ok.headline:ok.rowDetail)+'</p></div>';})());

    const reviewIsDependency=/^(after|when|once)\b|next recorded/i.test(String(p.nextReview||''));
    const nextDecision=operationalNextDecision(data);
    doc.getElementById('productFocusPanel').innerHTML=
      '<h3>Product focus</h3><div class="focus-grid" style="margin-top:10px">'+
      '<div class="focus-block"><strong>Current goal</strong><p>'+esc(p.focus)+'</p></div>'+
      '<div class="focus-block"><strong>Watching</strong><div class="evidence-list">'+p.evidence.map(item=>'<span class="evidence-chip">'+esc(item)+'</span>').join('')+'</div></div>'+
      '<div class="focus-block decision-now"><strong>Next decision</strong><p>'+esc(nextDecision)+'</p></div>'+
      '</div><div class="focus-followup"><strong>'+(reviewIsDependency?'Waiting on':'Next review')+'</strong><span>'+esc(p.nextReview)+'</span></div>'+
      projectContextMarkup(p.context);

    const riskItems=releaseRiskChecklist(data);
    const regression=regressionSignal(data);
    const monitoringGaps=setupGaps(data);
    const operational=operationalSignals(data);
    const productNotes=Array.isArray(data.productNotes)?data.productNotes:[];
    const notesStatus=data.productNotesStatus||'ok';
    const canRemove=!!data.decisionKeyKnown;
    doc.getElementById('decisionSupportPanel').innerHTML=
      '<div class="panel-title-row"><div><h3>Decision support</h3><p class="panel-copy">Release risk, regressions, blind spots, and the human decisions behind changes.</p></div><button class="button small" type="button" data-add-product-note>Add decision / change</button></div>'+
      '<div class="decision-support-grid" style="margin-top:12px">'+
        '<div class="decision-support-block"><strong>Would I hesitate to ship?</strong><div class="risk-checklist">'+riskItems.map(item=>'<div class="risk-row"><span class="health-status '+esc(item.kind)+'">'+esc(item.status)+'</span><div><strong>'+esc(item.label)+'</strong><span>'+esc(item.detail)+'</span></div></div>').join('')+'</div></div>'+
        '<div class="decision-support-block"><strong>Recent regression</strong><div class="regression-card '+esc(regression.kind)+'"><span class="health-status '+esc(regression.kind)+'">'+esc(regression.kind==='warn'?'Watch':regression.kind==='good'?'Healthy':'Unknown')+'</span><strong>'+esc(regression.title)+'</strong><span>'+esc(regression.detail)+'</span></div>'+
          '<div class="monitoring-gaps"><strong>What we cannot confirm</strong>'+(monitoringGaps.length?'<div class="gap-list">'+monitoringGaps.map(gap=>'<span><b>'+esc(gap.label)+':</b> '+esc(gap.detail)+'</span>').join('')+'</div>':'<span class="healthy-note">No known monitoring gaps.</span>')+'</div>'+
          '<div class="monitoring-gaps"><strong>Operational signals</strong>'+(operational.length?'<div class="risk-checklist">'+operational.slice(0,5).map(item=>'<div class="risk-row"><span class="health-status '+esc(item.kind)+'">'+esc(item.status)+'</span><div><strong>'+esc(item.label)+'</strong><span>'+esc(item.detail)+'</span></div></div>').join('')+'</div>':'<span class="healthy-note">No additional operational signals for this project.</span>')+'</div></div>'+
      '</div>'+
      '<div class="decision-log"><div class="decision-log-head"><strong>Decision & change log</strong><span>Shared · only the owner can add entries</span></div>'+
        (productNotes.length?'<div class="decision-log-list">'+productNotes.slice(0,5).map(note=>'<div class="decision-log-item"><span class="activity-type">'+esc(note.type==='change'?'Change':note.type==='experiment'?'Experiment':'Decision')+'</span><strong>'+esc(note.text)+'</strong><span>'+esc(fmtDate(note.createdAt))+'</span>'+(canRemove?'<button class="text-button" type="button" data-remove-product-note="'+esc(note.id)+'">Remove</button>':'')+'</div>').join('')+'</div>'
          :'<div class="empty compact-empty">'+esc(notesStatus==='loading'?'Loading the decision log…':notesStatus==='error'?(/timed out|504|waking/i.test(String(data.productNotesError||''))?'The decision log’s server didn’t respond in time (it may be starting up), so its entries aren’t shown. Refresh to try again.':'The decision log could not be loaded, so its entries aren’t shown. Refresh to try again.'):'No product decisions or changes recorded yet.')+'</div>')+
      '</div>';

    const overviewQuality=p.quality==='state'?qualityAttention(q,data):externalQualityAttention(externalQ);
    const overviewDelivery=deliveryAttentionForData(data);
    const overviewInfra=infrastructureAttention(platform);
    const runtimeStatus=productionRuntime(data);
    const aSummary=platform?.analytics;
    const statusLabel=kind=>kind==='bad'?'Needs attention':kind==='warn'?'Watch':kind==='good'?'Healthy':kind==='available'?'Data available':'Unknown';
    const qualityTime=p.quality==='state'
      ?[q?.review?.created_at,q?.ask?.created_at].filter(Boolean).sort().pop()
      :(externalQ?.ci?.updated_at||externalQ?.recorded?.updated_at||null);
    // #597: a section whose fetch failed this refresh says it shows retained data; Quality shows when its results were
    // recorded, never the time the page fetched them.
    const retainedOr=(labels,hasData,fallback,loadedAt)=>signalRefreshFailure(data,labels)?sectionFreshness(data,labels,null,{hasData,loadedAt}):fallback;
    const qualityHas=p.quality==='state'?!!(q?.review||q?.ask):!!externalQ;
    const healthRows=[
      {label:p.qualityLabel||'Quality',kind:overviewQuality?.kind||'unknown',detail:overviewQuality?.title||(p.noQualitySource?'Not connected yet':'Quality status unavailable'),tab:'ai-quality',fresh:signalRefreshFailure(data,['Quality'])?{label:retainedNotice(data,['Quality'],{hasData:qualityHas,loadedAt:data.qualityCheckedAt}).text,stale:true,retained:qualityHas}:sectionFreshness(data,['Quality'],qualityTime,{hasData:qualityHas,staleHours:72,noun:'Recorded'})},
      {label:'Production',kind:runtimeStatus.kind,status:runtimeStatus.label,detail:runtimeStatus.detail,tab:'overview',section:'deliveryPanel',fresh:retainedOr(['Production backend','Delivery'],!!(platform||d),freshnessMeta(data.detailCheckedAt||d?.updatedAt||data.checkedAt,data.checkedAt,24),data.deliveryLoadedAt)},
      {label:'Release pipeline',kind:overviewDelivery?.kind||'unknown',status:overviewDelivery?.cloudflareDeploy?overviewDelivery.status:null,detail:overviewDelivery?.title||'Release status unavailable',tab:'overview',section:'deliveryPanel',fresh:retainedOr(['Delivery'],!!d,freshnessMeta(d?.updatedAt,data.checkedAt,24),data.deliveryLoadedAt)},
      ...(overviewInfra&&['bad','warn'].includes(overviewInfra.kind)?[{label:'Infrastructure',kind:overviewInfra.kind,detail:overviewInfra.title,tab:'overview',section:'systemsDetails',fresh:retainedOr(['Neon','AI operations'],!!platform,freshnessMeta(data.detailCheckedAt||data.checkedAt,data.checkedAt,6))}]:[]),
      {label:'Site analytics',kind:pending.has('Analytics')?'unknown':aSummary?.available?'available':'unknown',status:aSummary?.available?'Data available':null,detail:pending.has('Analytics')?'Checking site analytics…':aSummary?.available?(analyticsSignal(aSummary).status+'. '+analyticsSignal(aSummary).detail):(aSummary?.configured?'Connected, but comparison data is not available yet':'Site analytics are not connected'),tab:'overview',section:aSummary?.available?'analyticsPanel':'systemsDetails',fresh:retainedOr(['Analytics'],!!aSummary,freshnessMeta(data.detailCheckedAt||data.checkedAt,data.checkedAt,24),data.analyticsLoadedAt)}
    ];
    const changes=meaningfulChanges(data);
    const sinceLabel=data.lastVisit?.savedAt?fmtDate(data.lastVisit.savedAt):'your previous saved visit';
    const changesPanel=doc.getElementById('changesPanel');
    // Without this refresh's delivery, activity, quality or open-work data, "no changes" cannot be confirmed (#597 follow-up;
    // open work added Nov 3, since "Open work changed" is one of the changes compared).
    const changeSourcesFailed=['Delivery','Activity','Quality','Open work'].filter(label=>signalRefreshFailure(data,[label]));
    changesPanel.classList.toggle('compact-zero',!changes.length);
    changesPanel.innerHTML=changes.length
      ?'<div class="panel-title-row"><div><h3>Changed since last visit</h3><p class="panel-copy">Compared with '+esc(sinceLabel)+'. Only meaningful changes are shown.</p></div><span class="readiness-pill watch">'+esc(changes.length)+' change'+(changes.length===1?'':'s')+'</span></div><div class="change-list" style="margin-top:6px">'+changes.slice(0,8).map(item=>'<button class="change-item" type="button" data-tab-target="'+esc(item.tab||'activity')+'"'+(item.section?' data-section-target="'+esc(item.section)+'"':'')+'><span class="change-dot"></span><div><div class="change-item-head"><strong>'+esc(item.title)+'</strong><span class="change-time">'+esc(relativeAge(item.observedAt))+'</span></div><span class="change-detail">'+esc(item.detail)+'</span></div></button>').join('')+'</div>'
      :changeSourcesFailed.length
      ?(()=>{const names=changeSourcesFailed.map(label=>({Delivery:'release data',Activity:'deployment activity',Quality:'AI eval results','Open work':'open pull requests'})[label]);
        const list=names.length>1?names.slice(0,-1).join(', ')+' and '+names[names.length-1]:names[0];
        return '<div class="changes-zero changes-unconfirmed" role="status"><span aria-hidden="true">?</span><strong>Couldn’t confirm changes since your last visit.</strong><span class="changes-unconfirmed-detail">'+esc(list.charAt(0).toUpperCase()+list.slice(1))+' didn’t refresh.</span></div>';})()
      :'<div class="changes-zero" role="status"><span aria-hidden="true">✓</span><strong>No meaningful changes since your last visit</strong></div>';
    doc.getElementById('overviewHealthPanel').innerHTML='<div class="panel-title-row"><h3>System health</h3></div>'+
      '<div class="overview-health" style="margin-top:10px">'+healthRows.map(item=>{
        const showFreshness=item.fresh?.stale||['bad','warn','unknown'].includes(item.kind);
        return '<button class="overview-health-row health-card '+esc(item.kind||'unknown')+'" type="button" data-tab-target="'+esc(item.tab)+'"'+(item.section?' data-section-target="'+esc(item.section)+'"':'')+'>'+
          '<div class="health-card-head"><strong>'+esc(item.label)+'</strong><span class="health-status '+esc(item.kind)+'">'+esc(item.status||statusLabel(item.kind))+'</span></div>'+
          '<span class="health-detail">'+esc(item.detail)+'</span>'+
          (showFreshness?'<span class="signal-meta '+(item.fresh?.stale?'stale':'')+'">'+esc(item.fresh?.label||'Freshness unknown')+'</span>':'')+
        '</button>';
      }).join('')+'</div>';

    const overviewQualitySummaryPanel=doc.getElementById('overviewQualitySummaryPanel');
    if(overviewQualitySummaryPanel){
      const scorePct=value=>{
        const n=Number(value);
        return Number.isFinite(n)?Math.max(0,Math.min(100,Math.round(n*1000)/10)):null;
      };
      const summaryCard=(title,score,note,kind,trend)=>{
        const pct=scorePct(score);
        return '<div class="mock-quality-card">'+
          '<div class="mock-quality-card-head"><h4>'+esc(title)+'</h4><span class="status-pill '+esc(kind||'unknown')+'">'+
            esc(kind==='good'?'Healthy':kind==='bad'?'Needs attention':kind==='warn'?'Watch':'Unknown')+
          '</span></div>'+
          '<div class="mock-quality-score">'+(pct==null?'—':esc(pct+'%'))+'</div>'+
          '<div class="mock-quality-note">'+esc(note||'No recorded result yet')+'</div>'+
          '<div class="mock-quality-bar '+esc(kind||'unknown')+'"><span style="width:'+(pct==null?0:pct)+'%"></span></div>'+
          (trend?'<div class="mock-quality-trend">'+esc(trend)+'</div>':'')+
        '</div>';
      };
      let cards='',summaryCopy='Project-specific quality evidence.';
      if(p.quality==='state'){
        const review=q?.review,ask=q?.ask;
        // #689: whole-scenario passes, so the count matches the failed-scenario list; trends keep interpretation_accuracy.
        const reviewScore=scenarioPassRate(review)??review?.interpretation_accuracy??evalScore(review);
        const askScore=evalScore(ask); // the suite's overall pass rate, matching its overall trend
        const reviewKind=!review?'unknown':Number(review.high_severity_failures||0)>0?'bad':Number(reviewScore)<1?'warn':'good';
        const askKind=!ask?'unknown':Number(ask.high_severity_failures||0)>0?'bad':Number(askScore)<1?'warn':'good';
        const noRun=pending.has('Quality')?'Loading…':signalRefreshFailure(data,['Quality'])?'Couldn’t load':'No recorded run';
        cards=
          summaryCard('Update understanding',reviewScore,review?scenarioPassLabel(review,reviewScore):noRun,reviewKind,evalTrend(q?.recent,'review_interpretation',undefined,q?.contractUpdatedAt))+
          summaryCard('Answer quality',askScore,ask?scenarioPassLabel(ask,askScore):noRun,askKind,evalTrend(q?.recent,'ask_quality',undefined,q?.contractUpdatedAt));
        summaryCopy='Controlled evals for how State understands updates and answers from evidence.';
      }else if(QUALITY_VIEWS[p.id]&&externalQ){
        ({cards,summaryCopy}=QUALITY_VIEWS[p.id].summary(externalQ,{summaryCard}));
      }else if(p.noQualitySource){
        cards=summaryCard('Quality checks',null,'Not connected yet','unknown','');
        summaryCopy='This project has no automated checks the dashboard can read yet.';
      }else{
        cards=summaryCard(p.qualityLabel||'Product quality',null,'Quality summary is not available yet','unknown','');
      }
      overviewQualitySummaryPanel.innerHTML=
        '<div class="mock-quality-head"><div><h3>Quality & evaluation</h3><p>'+esc(summaryCopy)+'</p></div>'+
        '<button class="button small" type="button" data-tab-target="ai-quality">View full quality details</button></div>'+
        '<div class="mock-quality-grid">'+cards+'</div>';
    }

    const overviewInvestigationPanel=doc.getElementById('overviewInvestigationPanel');
    if(overviewInvestigationPanel){
      const current=overallAttention(data);
      const failureDetails=p.quality==='state'?qualityFailureClassSummary(q).details||[]:[];
      const liveFailure=activityReviewItems(data).find(item=>!item.resolved);
      const staleFailures=liveFailure?null:staleFailureContext(data);
      const failedItems=[];
      if(liveFailure)failedItems.push(liveFailure.title);
      failureDetails.slice(0,2).forEach(item=>failedItems.push(item.title||item.scenario_id||'Quality scenario needs review'));
      const nextLook=operationalNextDecision(data);
      const latestHistory=Array.isArray(data.investigationHistory)?data.investigationHistory[0]:null;
      overviewInvestigationPanel.innerHTML=
        '<div class="panel-title-row"><div><h3>Assessment from current signals</h3><p class="panel-copy">'+
          esc(latestHistory?('Last recorded '+relativeAge(latestHistory.observedAt)):'Current diagnostic view from loaded evidence')+
        '</p></div><button class="button small" type="button" data-open-investigation>Open investigation</button></div>'+
        '<div class="mock-investigation-grid">'+
          '<div class="mock-investigation-block"><strong>Current assessment</strong><p>'+esc(current.title)+'. '+esc(current.detail||'')+'</p></div>'+
          '<div class="mock-investigation-block"><strong>'+esc(staleFailures&&failedItems.length?staleFailures.heading:'What failed')+'</strong>'+
            (failedItems.length?'<ul>'+failedItems.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul>'+(staleFailures?'<p class="footnote">'+esc(staleFailures.note)+'</p>':''):'<p>No specific current failure is recorded.</p>')+
          '</div>'+
          '<div class="mock-investigation-block"><strong>Recommended next look</strong><p>'+esc(nextLook)+'</p></div>'+
        '</div>';
    }

    const mockDashboard=doc.getElementById('mockDashboardOverview');
    if(mockDashboard){
      const overall=overallAttention(data);
      const actionable=attentionItems(data).filter(item=>item.kind!=='good');
      const coverage=pending.has('Quality')?null:evalCoverageNote(data);
      const qDetails=p.quality==='state'?qualityFailureClassSummary(q):{details:[]};
      const latestHistory=Array.isArray(data.investigationHistory)?data.investigationHistory[0]:null;

      const pct=v=>{
        if(v==null||v==='')return null;
        const n=Number(v);
        return Number.isFinite(n)?Math.max(0,Math.min(100,Math.round(n*1000)/10)):null;
      };
      // display overrides the percentage for small samples and pass/fail checks (Oct 27 review: "100%" for 1 / 1).
      const kpi=(label,value,delta,kind,signal,sub,sparkValues,displayText)=>{
        const n=pct(value);
        const display=displayText||(n==null?'—':n+'%');
        return '<div class="mock-kpi">'+
          '<div class="mock-kpi-top"><div class="mock-kpi-value">'+esc(display)+'</div><span class="mock-kpi-delta '+esc(delta?.cls||'flat')+'"'+(delta?.title?' title="'+esc(delta.title)+'"':'')+'>'+esc(delta?.label||'—')+'</span></div>'+
          '<div class="mock-kpi-label">'+esc(label)+'</div>'+
          '<div class="mock-kpi-signal '+esc(kind||'good')+'">'+esc(signal||'No current failures')+'</div>'+
          (sub?'<div class="mock-kpi-sub">'+esc(sub)+'</div>':'')+
          mockSparkline(sparkValues)+
        '</div>';
      };

      let kpis='',qualityCards='';
      if(p.quality==='state'){
        // Unknown is not zero: until a suite's results have loaded, say so instead of "0 failures".
        const waiting=pendingSet(data).size>0;
        const unknownSignal=waiting?'Loading…':(Array.isArray(data.failures)&&data.failures.some(item=>item.label==='Quality'))?'Couldn\'t load':'Not measured';
        // One measurement per card, named as on the AI Evals tab (Oct 27 review).
        const metricCards=stateMetricCards(q,unknownSignal);
        // #597: lead with "15 of 16"; the percentage is secondary.
        kpis=metricCards.map(card=>kpi(card.label,card.score,card.delta,card.kind,card.signal,card.display?'passed · '+card.percent:card.sub,card.trend,card.display)).join('');
        qualityCards=metricCards.map(card=>detailCard(card.label,card.score,card.score==null?unknownSignal:card.sub,card.display)).join('');
      }else if(QUALITY_VIEWS[p.id]&&(externalQ||QUALITY_VIEWS[p.id].detailWithoutData)){
        ({kpis,qualityCards}=QUALITY_VIEWS[p.id].detail(externalQ,{kpi,pct}));
      }
      else{
        const label=p.noQualitySource?'Quality checks':(p.qualityLabel||'Product quality');
        const sub=p.noQualitySource?'No automated checks connected':'Status unavailable';
        kpis=kpi(label,null,{label:'—',cls:'flat'},'unknown',p.noQualitySource?'Not connected yet':'Unknown',sub,[]);
        qualityCards='<div class="mock-quality-detail-card"><span>'+esc(label)+'</span><strong>—</strong><div class="mock-progress"><span style="width:0%"></span></div><small>'+esc(sub)+'</small></div>';
      }

      const dKind=deliveryAttentionForData(data).kind||'unknown';
      // #597 follow-up: when Delivery failed this refresh, the card says its data was loaded before and that the status
      // is the previous assessment, or that no release data is available.
      const releaseNotice=retainedNotice(data,['Delivery'],{hasData:!!d,loadedAt:data.deliveryLoadedAt});
      const latestRelease=d?.message?commitTitle(d.message):releaseNotice?'Release data unavailable':'No recent release data';
      // Nov 15: this label reads delivery signals only (deploy status, failed checks, deploy failures), so it names a
      // successful deployment rather than claiming product stability.
      const currentReleaseStatus=deliveryAttentionForData(data).cloudflareDeploy?'Latest Cloudflare deploy succeeded':dKind==='good'?'Deployment succeeded':dKind==='bad'?'Needs attention':dKind==='warn'?'Watch':'Unknown';
      const releaseStatus=releaseNotice?.retained?'Previous assessment: '+currentReleaseStatus:releaseNotice?'Unknown':currentReleaseStatus;
      // PH-09 (Dec 21): both branches used the same class, so "Needs attention", "Watch" and "Unknown" were all green.
      const releaseTone=releaseNotice&&!releaseNotice.retained?'unknown':dKind==='good'?'good':dKind==='bad'?'bad':dKind==='warn'?'warn':'unknown';
      const releaseClass='mock-release-stable'+(releaseTone==='good'?'':' '+releaseTone);

      const a=platform?.analytics;
      // Cowork, Oct 11: the public card shows whether analytics is connected and receiving data, not raw counts.
      const aSignal=analyticsSignal(a);
      const analyticsNotice=retainedNotice(data,['Analytics'],{hasData:!!a?.available,loadedAt:data.analyticsLoadedAt});
      const analyticsUrl=p.links?.analytics||(p.links?.vercel?(p.links.vercel.replace(/\/$/,'')+'/analytics'):null);

      const failedItems=[];
      const liveFailure=activityReviewItems(data).find(item=>!item.resolved);
      const staleFailures=liveFailure?null:staleFailureContext(data);
      if(liveFailure)failedItems.push(liveFailure.title);
      (qDetails.details||[]).slice(0,3).forEach(item=>failedItems.push(item.title||item.scenario_id||'Quality scenario needs review'));
      const nextLook=operationalNextDecision(data);

      const testRows=(qDetails.details||[]).slice(0,2).map(item=>
        '<div class="mock-test-row"><strong>'+esc(item.story?.heading||item.title||item.scenario_id||'Quality scenario')+'</strong>'+(staleFailures?'<span class="status-pill unknown">'+esc(staleFailures.pill)+'</span>':'<span class="status-pill bad">Failed</span>')+'<span>'+esc(item.story?'Scenario: '+item.story.title:(item.expected||'Review scenario'))+'</span></div>'
      ).join('');

      // While the only open item is "Still checking", show a neutral loading state instead of an orange warning.
      const checking=actionable.length===1&&actionable[0].title==='Still checking';
      // A signal that failed to load is never "healthy": say what could not be checked and offer a retry.
      const incompleteOnly=!checking&&actionable.length>0&&actionable.every(item=>item.incomplete);
      // No quality source by design: delivery/runtime can be fine, but never the plain green "healthy" banner.
      const okSummary=healthySummary(data);
      const partialOk=!checking&&!actionable.length&&okSummary.qualityNotMeasured;
      const attentionHtml=checking
        ? '<div class="mock-skeleton" aria-hidden="true"><i></i><i></i></div>'
        : actionable.length
        // Every item the banner counts is listed, so "2 issues" never shows one row (#597 follow-up).
        ? actionable.map(item=>'<div class="mock-issue-row"><span class="mock-issue-dot"></span><div><strong>'+esc(item.title)+'</strong><p>'+esc(item.detail||'Review the current signal before changing product behavior.')+'</p></div><span class="mock-issue-meta">'+esc(item.owner||'Product')+'</span></div>').join('')
        : '<div class="mock-issue-row"><span class="mock-issue-dot"'+(okSummary.qualityNotMeasured?'':' style="background:#16a36f"')+'></span><div><strong>'+esc(okSummary.rowTitle)+'</strong><p>'+esc(okSummary.rowDetail)+'</p></div><span class="mock-issue-meta">'+esc(okSummary.meta)+'</span></div>';

      // #597: one provenance label for the quality numbers on Overview and AI Evals. Previous results stay visible during a
      // refresh or after a failed one, marked as previous with the time they were recorded.
      const provenance=qualityProvenance(data);
      // Stale State evals keep their scores on Overview, shown like previous results (Nov 15).
      const previousLook=provenance.previous||(p.quality==='state'&&stateEvalResultsStale(q));
      const provenanceLine=['refreshing','stale','unavailable','loading'].includes(provenance.status)
        ?'<p class="quality-provenance '+esc(provenance.status)+'" role="status">'+esc(provenance.detail)+'</p>':'';
      mockDashboard.innerHTML=
        '<section class="mock-dashboard-section mock-attention-banner '+(checking?'is-checking':incompleteOnly?'is-incomplete':actionable.length?'has-attention':partialOk?'is-partial':'is-healthy')+'"'+(checking||incompleteOnly||partialOk?' role="status"':'')+'>'+
          '<div class="mock-attention-icon">'+(checking?'<span class="mock-spinner"></span>':incompleteOnly?'?':actionable.length?'!':partialOk?'–':'✓')+'</div><div class="mock-attention-copy"><h3>'+(checking?'Checking project health…':incompleteOnly?'Couldn\'t check everything':actionable.length?'What needs attention':'Current status')+'</h3><p>'+esc(checking?'Loading the latest signals.':incompleteOnly?'Some signals did not load, so this is not a healthy result.':actionable.length?(actionable.length+' issue'+(actionable.length===1?' needs':'s need')+' your review.'):okSummary.headline)+'</p>'+attentionHtml+'</div>'+
          (checking?'':incompleteOnly?'<button class="button small" type="button" data-retry-health>Retry check</button>':actionable.length?'<button class="button small" type="button" data-tab-target="ai-quality">View all issues →</button>':'')+
        '</section>'+
        provenanceLine+
        '<div class="mock-kpi-grid'+(previousLook?' is-previous':'')+'">'+kpis+'</div>'+
        '<section class="mock-dashboard-section mock-release-card">'+
          '<div class="mock-card-title"><span class="mock-card-title-icon">◇</span><h3>Latest release</h3></div>'+
          '<div class="mock-release-version"><strong>'+esc(latestRelease)+'</strong><span class="'+releaseClass+'">'+esc(releaseStatus)+'</span></div>'+
          '<div class="mock-release-meta">'+(d?.updatedAt?esc(fmtDate(d.updatedAt)):'No release date')+'</div>'+
          (releaseNotice?'<p class="section-retained-note" role="status">'+esc(releaseNotice.text)+'</p>':'')+
          '<p class="mock-release-copy">'+(p.host==='cloudflare'?'Latest change':'Production release')+(d?.branch?' · '+esc(d.branch):'')+'</p>'+
          '<button class="button small" type="button" data-tab-target="releases">View release details →</button>'+
        '</section>'+
        '<section class="mock-dashboard-section mock-usage-card">'+
          '<div class="mock-card-title mock-analytics-title"><span class="mock-card-title-icon">▥</span><h3>Site analytics</h3>'+(analyticsUrl?'<a class="mock-analytics-link" href="'+esc(analyticsUrl)+'" target="_blank" rel="noopener noreferrer">Open analytics ↗</a>':'')+'</div>'+
          // Saved analytics after a failed refresh read as stale and neutral, not as a current green signal (Nov 3).
          (analyticsNotice?.retained
            ?'<div class="mock-analytics-signal"><span class="mock-analytics-dot" aria-hidden="true"></span><div><strong>Previous status: '+esc(aSignal.status)+'</strong><p>'+esc(aSignal.detail)+'</p></div></div><p class="section-retained-note" role="status">'+esc(analyticsNotice.text)+'</p>'
            :analyticsNotice
            ?'<div class="empty compact-empty">Site analytics unavailable.</div><p class="section-retained-note" role="status">'+esc(analyticsNotice.text)+'</p>'
            :a?.available
            ?'<div class="mock-analytics-signal"><span class="mock-analytics-dot '+esc(aSignal.kind)+'" aria-hidden="true"></span><div><strong>'+esc(aSignal.status)+'</strong><p>'+esc(aSignal.detail)+'</p></div></div>'
            :'<div class="empty compact-empty">'+esc(pending.has('Analytics')?'Checking site analytics…':a?.configured===false?(a.detail||'Site analytics are not connected for this environment.'):a?.configured?analyticsGapDetail(a):'Site analytics could not be checked. Refresh to try again.')+'</div>')+
        '</section>'+
        '<section class="mock-dashboard-section mock-quality-detail">'+
          '<div class="mock-quality-detail-head"><div><h3>Quality and evaluation details</h3><span class="mock-refreshing-evals'+(previousLook?' previous':'')+'">'+esc(previousLook?(provenance.previous?provenance.label:'Previous results · rerun needed')+' · '+(provenance.resultAt?'recorded '+fmtDate(provenance.resultAt):'recording time unknown'):provenance.label)+'</span></div><button class="button small" type="button" data-tab-target="ai-quality">'+(p.id==='state'?'View all evaluations':'View all checks')+' →</button></div>'+
          '<div class="mock-quality-detail-grid'+(previousLook?' is-previous':'')+'">'+qualityCards+'</div>'+
          (coverage?'<p class="mock-eval-coverage '+esc(coverage.kind)+'">'+esc(coverage.text)+'</p>':'')+
        '</section>'+
        '<section class="mock-dashboard-section mock-investigation-card">'+
          '<div class="mock-investigation-head"><div><h3>Assessment from current signals</h3><p class="mock-investigation-source">Built by rules from the signals on this page. No AI model was called.</p></div><button class="button small" type="button" data-open-investigation>Open investigation →</button></div>'+
          '<div class="mock-investigation-columns">'+
            '<div class="mock-investigation-column"><strong>Current assessment</strong><p>'+esc(overall.title)+'. '+esc(overall.detail||'')+'</p></div>'+
            '<div class="mock-investigation-column"><strong>'+esc(staleFailures&&failedItems.length?staleFailures.heading:'What failed')+'</strong>'+(failedItems.length?'<ul>'+failedItems.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul>'+(staleFailures?'<p class="footnote">'+esc(staleFailures.note)+'</p>':''):'<p>No specific current failure is recorded.</p>')+'</div>'+
            '<div class="mock-investigation-column"><strong>Recommended next look</strong><p>'+esc(nextLook)+'</p></div>'+
          '</div>'+
          (testRows?'<div class="mock-related-tests"><strong style="font-size:11px">'+(staleFailures?'Related test scenarios · previous run':'Related test scenarios')+'</strong>'+testRows+'</div>':'')+
        '</section>';
    }

    // Product quality / evals
    let qualityHtml='';
    if(p.quality==='state'){
      const review=q?.review,ask=q?.ask,runs=[review,ask].filter(Boolean);
      const provenance=qualityProvenance(data);
      if(!runs.length&&provenance.status==='loading'){
        qualityHtml='<h3>Product quality · AI evals</h3><div class="empty" role="status" style="margin-top:12px">Checking the latest recorded AI eval results…</div>';
      }else if(!runs.length&&provenance.status==='unavailable'){
        // A failed first load is not "no evals recorded": say what failed and show no numbers (#597).
        qualityHtml='<h3>Product quality · AI evals</h3><div class="eval-overview warn" role="status"><div><strong>Couldn’t load AI eval results</strong><span>'+esc(provenance.detail)+' Refresh to try again.</span></div></div>';
      }else if(!runs.length){
        qualityHtml='<h3>Product quality · AI evals</h3>'+
          '<div class="eval-overview"><div><strong>No AI eval results recorded in this environment</strong><span>'+esc(pageEnvironment(doc?.defaultView||null)==='staging'?'Staging’s State backend starts empty after each deploy, and scheduled runs record to production, so results recorded there aren’t shown here. ':'')+'Run a controlled check to see how State handles understanding, evidence, uncertainty, and decision authority.</span></div></div>';
      }else{
        const total=runs.reduce((n,item)=>n+Number(item?.total||0),0);
        const staleResults=stateEvalResultsStale(q);
        const freshnessUnknown=!staleResults&&stateEvalFreshnessUnknown(q,data);
        const cards=[];
        const noteFor=check=>{const count=failureCheckCount(q,check);return count?highSeverityFailureText(count):'';};
        const metricSignals=Object.fromEntries(stateMetricCards(q).map(card=>[card.label,card]));
        STATE_QUALITY_METRICS.forEach(m=>{
          const run=q?.[m.run],score=cardScore(run,m);
          // A run that recorded failures in high-severity scenarios without scenario details still says so (#597).
          const card=metricSignals[m.label],note=noteFor(m.check)||(card?.kind==='bad'?card.signal:'');
          if(score!=null) cards.push(stateScenarioCard(m.label,score,run,evalTrend(q.recent,m.suite,m.field,q.contractUpdatedAt),note));
        });
        const countsNote=evalScenarioCountsNote(q);
        const failureSummary=qualityFailureClassSummary(q);
        // #596: each failure reads Evidence → Observed → Expected → Consequence → Next step; identifiers stay one click away.
        const factBlock=(label,body)=>'<div class="failure-fact"><strong>'+esc(label)+'</strong><div>'+body+'</div></div>';
        const failureDetailHtml=!failureSummary.details?.length
          ?'<p class="fact-gap">This run recorded '+highSeverityFailureText(failureSummary.count)+' but no scenario-level details, so they cannot be explained here. Rerun the evals to record them.</p>'
          :'<div class="failure-list">'+failureSummary.details.map(detail=>{
              const story=detail.story||failureStory(detail);
              const tech=story.technical;
              const evidenceHtml=story.evidence.text
                ?'<p><span class="fact-lead">'+esc(story.evidence.lead)+':</span> “'+esc(story.evidence.text)+'”</p>'+
                  (story.evidence.setup.length?'<ul class="failure-setup">'+story.evidence.setup.map(item=>'<li><span class="fact-lead">'+esc(item.label)+':</span> “'+esc(item.text)+'”</li>').join('')+'</ul>':'')+
                  '<p class="fact-source">'+esc(story.evidence.source)+'</p>'
                :'<p class="fact-gap">Not available: this page’s scenario catalog has no setup for this scenario.</p>';
              const sourceHtml=text=>'<p class="fact-source">'+esc(text)+'</p>';
              const observedHtml='<p>'+esc(story.observed.text)+'</p>'+
                (story.observed.recorded?'<p class="fact-source">Recorded: '+esc(story.observed.recorded)+'</p>':'')+
                (story.observed.excerpt?'<p><span class="fact-lead">Proposed State (recorded excerpt'+(story.observed.excerpt.truncated?', cut off':'')+'):</span> “'+esc(story.observed.excerpt.text)+'”</p>':'')+
                (story.knownUnsupported?'<p class="known-unsupported"><span class="fact-lead">Known unsupported in this release, not counted by the release gate:</span> '+esc(story.knownUnsupported)+'</p>':'')+
                (story.syntheticExcerpt?'<p class="synthetic-excerpt"><span class="fact-lead">'+esc(story.syntheticExcerpt.label)+':</span> “'+esc(story.syntheticExcerpt.text)+'”</p>':'')+
                sourceHtml(story.observed.source);
              // Expected stays one line; alternatives, phrases and the contract note are one click away.
              const contractLines=[...story.expected.details,...(story.contractNote?['Contract note: '+story.contractNote]:[])];
              const expectedHtml='<p>'+esc(story.expected.text)+'</p>'+sourceHtml(story.expected.source)+
                (contractLines.length?'<details class="failure-contract"><summary>Expected behavior details</summary><ul>'+contractLines.map(line=>'<li>'+esc(line)+'</li>').join('')+'</ul></details>':'');
              const gapsHtml=story.gaps.length?'<div class="failure-gaps"><strong>Not recorded</strong><ul>'+story.gaps.map(gap=>'<li>'+esc(gap)+'</li>').join('')+'</ul></div>':'';
              const techRows=[
                ['Scenario ID',tech.scenarioId],['Suite',story.suiteLabel],['Category',tech.category||'—'],['Scenario severity',tech.severity],
                ['Failed checks',(tech.failedChecks||[]).join(', ')||'—'],['Expected (recorded)',tech.expectedCode||'—'],['Observed (recorded)',tech.observedRaw||'—'],
                ['Run recorded',tech.runAt?fmtDate(tech.runAt):'—'],['Build',tech.build?shortSha(tech.build):'—'],['Model',tech.model?modelDisplayName(tech.model):'—'],['Scenarios in run',tech.total??'—']
              ];
              return '<article class="failure-item-compact" id="failure-'+esc(story.scenarioId)+'">'+
                '<div class="failure-head"><div class="eyebrow">'+esc(story.suiteLabel)+'</div><span class="severity-chip '+esc(story.severity)+'" title="Set in the scenario catalog; it does not describe this run’s outcome.">'+esc(story.severityLabel)+'</span></div>'+
                '<h4>'+esc(story.heading)+'</h4>'+
                '<p class="failure-scenario">Scenario: '+esc(story.title)+'</p>'+
                '<div class="failure-story">'+
                  factBlock('Evidence',evidenceHtml)+
                  factBlock('Observed behavior',observedHtml)+
                  factBlock('Expected behavior',expectedHtml)+
                  factBlock('Consequence','<p>'+esc(story.consequence.text)+'</p>')+
                  factBlock('Next step','<p>'+esc(story.nextStep)+'</p>')+
                '</div>'+gapsHtml+
                '<details class="failure-technical"><summary>Technical details</summary><dl>'+techRows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'+
                  '<p>This explanation uses the recorded result and the scenario catalog. No model was called; reproducing the failure needs a new eval run.</p>'+
                  '<p>'+(tech.sourceUrl?githubLink('Scenario source at this build ↗',tech.sourceUrl)+' · ':'')+githubLink('Scenario on the State evals page ↗',tech.pageUrl)+'</p></details>'+
                '<div class="quality-actions"><button class="button small primary" type="button" data-investigate-quality data-failure-id="'+esc(story.scenarioId)+'">Investigate failure</button><a class="button small" href="'+esc(p.links.quality)+'?failure='+encodeURIComponent(story.scenarioId)+'" target="_blank" rel="noopener noreferrer">View scenario ↗</a></div>'+
              '</article>';
            }).join('')+'</div>';
        const activeEvalRun=data.qualityRun;
        const previousShown=provenance.previous;
        const evalStateClass=activeEvalRun?'running':previousShown?'previous':staleResults?'warn':failureSummary.count?'bad':freshnessUnknown?'warn':'healthy';
        const statusTitle=activeEvalRun
          ?(activeEvalRun.state==='delayed'?'AI eval run is taking longer than expected':'AI evals are running')
          :provenance.status==='refreshing'
            ?'Previous results · checking for newer ones'
            :provenance.status==='stale'
              ?'Previous results · couldn’t refresh'
              :(staleResults
                ?'AI evals need to be rerun'
                :(failureSummary.count?(failureSummary.count===1?'1 failure in a high-severity scenario needs':failureSummary.count+' failures in high-severity scenarios need')+' review':freshnessUnknown?'Can\u2019t confirm these results still apply':'AI evals are healthy'));
        const recordedText=evalRecordedText(q,fmtDate);
        const statusDetail=activeEvalRun
          ?'Started '+esc(fmtDate(activeEvalRun.startedAt))+' · Previous results stay visible below until this run finishes.'
          :previousShown
            ?esc(provenance.detail)
            :(staleResults
              ?esc(recordedText)+' · Previous run needs a rerun before these scores are treated as current.'
              :esc(recordedText)+' · '+esc(total||'—')+' scenarios · '+(failureSummary.count
                ?highSeverityFailureText(failureSummary.count)
                :'no failures in high-severity scenarios'));
        const statusAction=(!activeEvalRun&&!staleResults&&failureSummary.count)
          ?'<button class="button small eval-overview-action" type="button" data-jump-quality-failures>Review failure'+(failureSummary.count===1?'':'s')+'</button>'
          :'';
        const countsHtml=countsNote?'<p class="eval-counts-note">'+esc(countsNote)+'</p>':'';
        qualityHtml='<h3>Product quality · AI evals</h3>'+
          '<div class="eval-overview '+evalStateClass+'" '+(activeEvalRun||previousShown?'role="status"':'')+'><div><strong>'+statusTitle+'</strong><span>'+statusDetail+'</span>'+statusAction+'</div></div>'+
          '<div class="eval-results'+(previousShown?' is-previous':'')+'">'+
          (staleResults
            ?'<div class="run-callout stale-quality-summary"><strong>Previous results need a rerun</strong><p>'+esc(stateEvalStaleReason(q))+' Run the evals again before treating these scores as current.</p></div>'
            :failureSummary.count
              ?'<div class="run-callout quality-failure-summary" id="qualityFailures"><strong>Failures requiring review</strong>'+failureDetailHtml+'</div><div class="eval-grid">'+cards.join('')+'</div>'+countsHtml
              :'<div class="eval-grid">'+cards.join('')+'</div>'+countsHtml)+stateEvalHistory(q)+
          '</div>';
      }
      qualityHtml+='<p class="footnote"><a href="'+esc(p.links.quality)+'" target="_blank" rel="noopener noreferrer">View full scenario catalog ↗</a></p>';
      if(pending.has('Run controls')&&!run){
        qualityHtml+='<div class="eval-actions"><span class="footnote">Checking run availability…</span></div>';
      }else if(run?.configured&&run?.can_run_here!==false&&!activeEvalRun){
        qualityHtml+='<div class="eval-actions"><button class="button small primary" type="button" data-run-checks="all">Run all AI evals</button></div>'+
          '<div class="eval-suite-actions"><strong>Run a specific eval suite</strong><p>State has two controlled eval areas. Rerun one when you are checking a targeted change.</p><div class="suite-action-grid">'+
          '<button class="button small suite-action" type="button" data-run-checks="review"><span class="suite-action-copy"><strong>Update understanding</strong><span>How State interprets new evidence and proposed truth changes.</span></span><span class="suite-action-run">Run →</span></button>'+
          '<button class="button small suite-action" type="button" data-run-checks="ask"><span class="suite-action-copy"><strong>Answer quality</strong><span>Grounding, uncertainty, and decision authority in answers.</span></span><span class="suite-action-run">Run →</span></button>'+
          '</div></div>'+
          '<p class="footnote">Estimated model cost: '+esc(run.estimated_cost||'not configured')+'. Runs are limited to one every '+RUN_COOLDOWN_MINUTES+' minutes, and you confirm before any paid run starts.</p>';
      }else if(run&&!activeEvalRun){
        qualityHtml+='<p class="footnote">Running AI evals from the dashboard still needs setup. Existing recorded results can still appear here.</p>';
      }
      if(run?.paid_runs_30d)qualityHtml+='<p class="footnote">'+esc(paidRunSpendText(run.paid_runs_30d))+'</p>';
      if(run?.investigations_30d)qualityHtml+='<p class="footnote">'+esc(investigationSpendText(run.investigations_30d))+'</p>';
      qualityHtml+='<p class="footnote">Resolved Reviews · 30d: '+esc(q?.resolvedReviews??'Not loaded')+'. Project content is not copied into this dashboard.</p>';
    }else if(QUALITY_VIEWS[p.id]&&externalQ){
      qualityHtml=QUALITY_VIEWS[p.id].tab(externalQ);
    }else if(p.noQualitySource){
      qualityHtml='<h3>Product quality</h3><div class="empty" style="margin-top:12px">Not connected yet. This project has no automated checks the dashboard can read yet.</div>';
    }else{
      qualityHtml='<h3>Product quality</h3><div class="empty" style="margin-top:12px">Quality data is not available right now.</div>';
    }
    if(p.id!=='state'&&run){
      const activeQualityRun=data.qualityRun;
      if(activeQualityRun){
        const delayed=activeQualityRun.state==='delayed';
        qualityHtml+='<div class="eval-run-status '+(delayed?'warn':'')+'" role="status"><strong>'+(delayed?'Run started · waiting for a newer result':'Quality checks are running…')+'</strong><span>Started '+esc(fmtDate(activeQualityRun.startedAt))+'. The latest recorded results stay visible until the workflow finishes.</span></div>';
      }
      if(pending.has('Run controls')){
        qualityHtml+='<div class="eval-actions"><span class="footnote">Checking whether dashboard-run controls are ready…</span></div>';
      }else if(run.configured){
        const runDisabled=activeQualityRun?' disabled':'';
        qualityHtml+='<div class="eval-actions"><button class="button small primary" type="button" data-run-checks="all"'+runDisabled+'>'+(activeQualityRun?'Checks running…':esc(run.button_label||'Run quality checks'))+'</button></div>'+
          '<p class="footnote">This dashboard run uses the project\'s existing GitHub Actions workflow and does not make paid model calls.</p>';
      }else{
        qualityHtml+='<p class="footnote">Running these checks from the dashboard still needs GitHub workflow access. Existing recorded results can still appear here.</p>';
      }
    }
    doc.getElementById('qualityPanel').innerHTML=qualityHtml;
    applyRunCooldown(data,doc);

    // Detailed usage rendering is retained for compatibility; the visible analytics summary now lives on Overview.
    const a=platform?.analytics;
    const analyticsPanel=doc.getElementById('analyticsPanel');
    analyticsPanel.classList.remove('usage-hidden');
    const analyticsUrl=p.links?.analytics||(p.links?.vercel?(p.links.vercel.replace(/\/$/,'')+'/analytics'):null);
    if(pending.has('Analytics')){
      analyticsPanel.innerHTML='<div class="panel-title-row"><h3>Site analytics</h3></div><div class="empty" style="margin-top:12px">Loading site analytics…</div>';
    }else if(a?.available){
      const signal=analyticsSignal(a);
      analyticsPanel.innerHTML='<div class="panel-title-row"><h3>Site analytics</h3>'+(analyticsUrl?'<a class="site-analytics-link" href="'+esc(analyticsUrl)+'" target="_blank" rel="noopener noreferrer">Open analytics ↗</a>':'')+'</div><div class="attention '+esc(signal.kind)+'" style="margin-top:12px"><strong>'+esc(signal.status)+'</strong><p>'+esc(signal.detail)+'</p></div>';
    }else{
      const unavailable=a?.configured===false
        ?'Site analytics are not connected for this project.'
        :(a?.error||'Site analytics are temporarily unavailable.');
      analyticsPanel.innerHTML='<div class="panel-title-row"><h3>Site analytics</h3>'+(analyticsUrl?'<a class="site-analytics-link" href="'+esc(analyticsUrl)+'" target="_blank" rel="noopener noreferrer">Open analytics ↗</a>':'')+'</div><div class="empty" style="margin-top:12px">'+esc(unavailable)+'</div>';
    }

    // Chronological activity tells an operating story rather than exposing raw events.
    const timelineItems=activityTimelineItems(data);
    const activityFilter=data.activityFilter||'all';
    const filteredTimeline=activityFilter==='all'?timelineItems:timelineItems.filter(item=>item.category===activityFilter);
    const groupedDays=[];
    for(const item of filteredTimeline.slice(0,30)){
      const label=activityDayLabel(item.when);
      let group=groupedDays[groupedDays.length-1];
      if(!group||group.label!==label){group={label,items:[]};groupedDays.push(group);}
      group.items.push(item);
    }
    const activityItemMarkup=item=>{
      const attempts=Array.isArray(item.attempts)&&item.attempts.length>1
        ?'<details class="activity-attempts"><summary>Show '+item.attempts.length+' attempts</summary><div>'+item.attempts.map(attempt=>'<div class="activity-attempt"><span>'+esc(fmtDate(attempt.when))+'</span><span>'+esc(attempt.detail)+'</span></div>').join('')+'</div></details>'
        :'';
      const incidentClass=(item.type==='Release incident'||(Array.isArray(item.attempts)&&item.attempts.length>1))?' incident-episode':'';
      const impact=item.userImpact?'<span class="impact-chip '+esc(item.userImpact.kind||'unknown')+'">User impact: '+esc(item.userImpact.status||'Unknown')+'</span>':'';
      const followup=item.followup?'<span class="activity-followup">'+esc(item.followup)+'</span>':'';
      return '<div class="timeline-item'+incidentClass+'"><span class="timeline-time">'+esc(activityTimeRange(item))+'</span><span class="timeline-marker"></span><div class="timeline-content"><span class="activity-type">'+esc(item.type||'Activity')+'</span><strong>'+esc(item.title)+'</strong><span>'+esc(item.detail||'')+'</span>'+impact+followup+attempts+'</div></div>';
    };
    const timelineHtml=filteredTimeline.length
      ?'<div class="activity-day-groups">'+groupedDays.map(group=>'<section class="activity-day"><h4>'+esc(group.label)+'</h4><div class="timeline">'+group.items.map(activityItemMarkup).join('')+'</div></section>').join('')+'</div>'
      :'<div class="empty">No activity matches this filter yet.</div>';
    const activityFilters=[['all','All'],['releases','Releases'],['quality','Quality'],['investigations','Investigations'],['decisions','Decisions']];
    const activityNotice=retainedNotice(data,['Activity'],{hasData:!!data.activity,loadedAt:data.activityLoadedAt});
    doc.getElementById('historyPanel').innerHTML='<div class="panel-title-row"><div><h3>Activity</h3><p class="panel-copy">A chronological operating history across releases, quality checks, investigations, and recovery.</p></div></div>'+
      (activityNotice?'<p class="section-retained-note" role="status">Deployment activity: '+esc(activityNotice.text)+'</p>':'')+
      '<div class="activity-filters" role="group" aria-label="Filter activity">'+activityFilters.map(([key,label])=>'<button class="activity-filter '+(activityFilter===key?'active':'')+'" type="button" data-activity-filter="'+key+'" aria-pressed="'+(activityFilter===key?'true':'false')+'">'+label+'</button>').join('')+'</div>'+
      '<div style="margin-top:12px">'+timelineHtml+'</div>';
    const overviewActivity=timelineItems.length?'<div class="activity-list">'+timelineItems.slice(0,3).map(item=>'<div class="activity-item"><span class="activity-type">'+esc(item.type||'Activity')+'</span><strong>'+esc(item.title)+'</strong><span>'+esc(relativeAge(item.when))+' · '+esc(item.detail||'')+'</span></div>').join('')+'</div>':'<div class="empty">No recent activity is available yet.</div>';
    doc.getElementById('overviewActivityPanel').innerHTML='<div class="panel-title-row"><h3>Recent activity</h3><button class="button small" type="button" data-tab-target="releases">View timeline</button></div><div style="margin-top:12px">'+overviewActivity+'</div>';

    // Delivery separates what users have now from whether the next release can ship.
    const investigationBusy=!!data.investigation?.loading;
    const investigateButton=(type,environment,label)=>'<button class="button small" type="button" data-investigate="'+esc(type)+'" data-environment="'+esc(environment)+'"'+(investigationBusy?' disabled':'')+'>'+esc(label)+'</button>';
    const pipeline=deliveryAttentionForData(data);
    const deliveryKind=pipeline.kind||'unknown';
    const rawPreviewFailure=d?.vercel?.kind==='bad'&&deliveryKind==='good';
    const pipelineText=rawPreviewFailure?'No active production release failure':(pipeline.cloudflareDeploy||pipeline.deployUnknown)?pipeline.title:deliveryKind==='good'?'Latest production release is healthy':pipeline.checkFailed?(d?.vercel?.kind==='good'?'Latest production release deployed; a check failed':'A check failed on the latest production release'):deliveryKind==='bad'?'Latest production release attempt did not deploy':pipeline.deployUnconfirmed?pipeline.title:deliveryKind==='warn'?'Latest production release attempt is still finishing':pipeline.notConnected?'Code activity not connected':'Release status is unavailable';
    const deliveryClass=deliveryKind==='bad'?'bad':deliveryKind==='warn'?'warn':'';
    const runtime=productionRuntime(data);
    const environmentBlock=(label,item)=>{
      if(!item)return'<div class="delivery-environment"><div class="delivery-environment-head"><strong>'+esc(label)+'</strong><span>'+(githubConnected(p)?'Unavailable':'Not connected')+'</span></div></div>';
      // Private repo: release names and commits as plain text, since visitors could not open the links.
      const privateRepo=p.repoPublic===false;
      // Dec 9: a Cloudflare deploy cannot be matched to a commit, so this row is the latest change with no status chip,
      // and the deploy result sits beside it as its own line.
      const cloudflareHost=p.host==='cloudflare';
      const status=item.vercel?.kind==='good'?'Healthy':item.vercel?.kind==='bad'?'Needs attention':item.vercel?.kind==='warn'?'Watch':'Unknown';
      const vercelTarget=(item.vercel?.contexts||[]).map(context=>context?.target_url).find(url=>/^https:\/\/vercel\.com\//.test(String(url||'')))||p.links?.vercel;
      return '<div class="delivery-environment"><div class="delivery-environment-head"><div><strong>'+esc(cloudflareHost?'Latest change':label)+'</strong><span class="branch-label">'+esc(item.branch)+'</span></div>'+(cloudflareHost?'':'<span class="delivery-status '+esc(item.vercel?.kind||'unknown')+'">'+esc(status)+'</span>')+'</div>'+
        (privateRepo?'<span class="delivery-release">'+esc(commitTitle(item.message))+'</span>':'<a class="delivery-release" href="'+esc(changeUrl(p.repo,item)||repoUrl(p.repo))+'" target="_blank" rel="noopener noreferrer">'+esc(commitTitle(item.message))+'</a>')+
        '<div class="delivery-meta"><span>Updated '+esc(fmtDate(item.updatedAt))+'</span><span>'+(privateRepo?esc(shortSha(item.sha)):githubLink(shortSha(item.sha),githubCommitUrl(p.repo,item.sha)))+'</span><span>'+esc(cloudflareHost?cloudflareDeployLabel(data):item.vercel?.label||'Deployment status unavailable')+'</span>'+(item.failedChecks||[]).slice(0,3).map(check=>'<span>Check failed: '+(check.url&&!privateRepo?githubLink(check.name,check.url):esc(check.name))+'</span>').join('')+(vercelTarget?'<span>'+githubLink('Open in Vercel ↗',vercelTarget)+'</span>':'')+'</div></div>';
    };
    const prodInvestigate=deliveryKind==='bad'&&!pipeline.checkFailed?investigateButton('vercel','production','Investigate deployment'):'';
    const checkInvestigate=Array.isArray(d?.failedChecks)&&d.failedChecks.length?investigateButton('github-check','production','Investigate failed check'):'';
    const deliveryHealthy=deliveryKind==='good'&&runtime.kind==='good'&&!checkInvestigate;
    const deliveryDetails=
      '<div class="delivery-split" style="margin-top:12px">'+
        '<div class="delivery-concept"><span class="activity-type">Runtime</span><strong>Current production</strong><span class="delivery-status '+esc(runtime.kind)+'">'+esc(runtime.label)+'</span><p>'+esc(runtime.detail)+'</p></div>'+
        '<div class="delivery-concept '+deliveryClass+'"><span class="activity-type">Release pipeline</span><strong>'+esc(pipelineText)+'</strong>'+(pipeline.cloudflareDeploy?'':'<span class="delivery-status '+esc(deliveryKind)+'">'+esc(deliveryKind==='good'?'Healthy':deliveryKind==='bad'?'Needs attention':deliveryKind==='warn'?'Watch':'Unknown')+'</span>')+'<p>'+esc(pipeline.detail)+'</p></div>'+
      '</div>'+
      '<div class="delivery-environments">'+(rawPreviewFailure?'<div class="delivery-environment"><div class="delivery-environment-head"><div><strong>Production release</strong></div><span class="delivery-status good">Healthy</span></div><div class="delivery-meta"><span>The failed Vercel status on the referenced commit was a preview or superseded attempt, not an active production release failure.</span>'+(p.links?.vercel?'<span>'+githubLink('Open in Vercel ↗',p.links.vercel)+'</span>':'')+'</div></div>':environmentBlock('Latest production release attempt',d))+(s?environmentBlock('Staging release',s):'')+'</div>'+
      '<div class="quality-actions">'+prodInvestigate+checkInvestigate+'</div>';
    if(evalRunBanner)evalRunBanner.addEventListener('click',event=>{
      if(!event.target.closest?.('[data-open-running-quality]'))return;
      setActiveTab('ai-quality');
      renderNow();
      root.scrollTo?.({top:Math.max(0,(doc.getElementById('qualityPanel')?.getBoundingClientRect().top||0)+root.scrollY-24),behavior:'smooth'});
    });

    const deliveryPanel=doc.getElementById('deliveryPanel');
    deliveryPanel.classList.toggle('on-demand-panel',deliveryHealthy);
    if(!deliveryHealthy)deliveryPanel.classList.remove('revealed');
    deliveryPanel.innerHTML=deliveryHealthy
      ?'<div class="panel-title-row"><h3>Delivery details</h3><span class="readiness-pill ready">Healthy</span></div>'+deliveryDetails
      :'<div class="panel-title-row"><h3>Delivery</h3><span class="readiness-pill '+esc(readiness.kind==='bad'?'hold':readiness.kind==='warn'?'watch':readiness.kind==='good'?'ready':'unknown')+'">Release · '+esc(readiness.label)+'</span></div>'+deliveryDetails;

    // Infrastructure details live one layer down under Systems & connections.
    const r=platform?.render,n=platform?.neon;
    const infraCards=[];
    if(r?.configured){
      const production=r.environments?.production;
      if(production) infraCards.push({label:'Production backend',status:production.ok?'Healthy':'Unavailable',detail:'Render',url:p.links?.renderProduction});
      const stagingEnv=r.environments?.staging;
      if(stagingEnv) infraCards.push({label:'Staging backend',status:stagingEnv.ok?'Healthy':'Unknown',detail:stagingEnv.ok?'Render':'Render · no recent successful response observed; production unaffected',url:null});
      else if(p.id==='state'&&pending.has('Staging backend')) infraCards.push({label:'Staging backend',status:'Checking…',detail:'Render',url:null});
    }else if(p.id==='state') infraCards.push({label:'Production backend',status:pending.has('Production backend')?'Checking…':'Unavailable',detail:'Render',url:p.links?.renderProduction});
    if(n?.configured&&n.available) infraCards.push({label:'Database',status:'Connected',detail:neonConnectionDetail(n),url:p.links?.neon});
    else if(n?.configured) infraCards.push({label:'Database',status:'Temporarily unavailable',detail:'Neon',url:p.links?.neon});
    else infraCards.push({label:'Database',status:p.id==='state'?'Not connected yet':'Not used',detail:p.id==='state'?'Neon':'No database dependency',url:p.id==='state'?p.links?.neon:null});
    const infraAttention=infrastructureAttention(platform);
    doc.getElementById('infrastructurePanel').innerHTML='<h3>Infrastructure</h3>'+
      '<div class="delivery-summary '+(infraAttention?.kind==='bad'?'bad':infraAttention?.kind==='warn'?'warn':'')+'" style="margin-top:12px">'+esc(infraAttention?.title||'Production services healthy')+'</div>'+
      '<div class="service-grid">'+infraCards.map(item=>'<div class="service-card"><strong>'+esc(item.label)+'</strong><span class="service-status">'+esc(item.status)+'</span><span class="service-detail">'+esc(item.detail)+'</span>'+(item.url?'<a href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">Open '+esc(item.detail.split(' · ')[0])+' ↗</a>':'')+'</div>').join('')+'</div>';

    // Connections and coverage gaps are setup context, so they stay behind the Systems & connections disclosure.
    const ai=platform?.aiTelemetry;
    const connections=[];
    if(p.host==='cloudflare'){
      const act=data.activity;
      connections.push({label:'Code (GitHub)',value:d?'Connected':githubConnected(p)?'Unavailable':'Not connected'});
      connections.push({label:'Deploys (Cloudflare)',value:act?.available?'Connected':act?.configured?'Unavailable':pending.has('Activity')?'Checking…':'Not connected'});
    }else connections.push({label:'Code + deployments',value:d?'Connected':githubConnected(p)?'Unavailable':'Not connected'});
    connections.push({label:'Backend health',value:r?.configured?'Connected':(p.id==='state'?'Unavailable':'Not used')});
    connections.push({label:'Site analytics',value:analyticsConnectionValue(platform,pending.has('Analytics'))});
    connections.push({label:'Database health',value:n?.available?'Connected':(p.id==='state'?'Not connected':'Not used')});
    connections.push({label:'AI operations',value:ai?.not_applicable?'Not used':ai?.available?'Connected':pending.has('AI operations')?'Checking…':'Not connected'});
    if(p.id==='state'){
      const latestEval=[q?.review,q?.ask].filter(Boolean).map(item=>item.created_at).filter(Boolean).sort().pop();
      connections.push({label:'AI quality evals',value:latestEval?'Connected · last run '+fmtDate(latestEval):(run?.configured?'Ready to run':'Setup needed')});
    }
    let aiHtml='';
    if(pending.has('AI operations')){
      aiHtml='<h4 style="margin:18px 0 8px">AI operations</h4><div class="empty">Checking AI cost and response speed…</div>';
    }else if(ai?.available){
      const samples=Number(ai.response_speed?.sample_size||0);
      const firstSamples=Number(ai.response_speed?.first_response_sample_size||0);
      const speedScope=ai.response_speed?.scope||'AI calls';
      const costScope=ai.cost?.scope||'recorded AI calls';
      aiHtml='<h4 style="margin:18px 0 8px">AI operations · last '+esc(ai.period_days||30)+' days</h4>'+
        '<div class="metrics">'+
        metric(firstSamples?durationLabel(ai.response_speed?.first_response_p50_ms):'No calls yet','Typical time to first answer')+
        metric(samples?durationLabel(ai.response_speed?.p50_ms):'No calls yet','Typical complete answer')+
        metric(costLabel(ai.cost?.estimated_usd),'Estimated AI cost')+
        '</div>'+
        '<p class="footnote">Speed: '+esc(speedScope)+'. Cost: '+esc(costScope)+'. '+esc(ai.note||'Operational metadata only; no project or user content is included.')+'</p>';
    }else if(ai?.not_applicable){
      aiHtml='<p class="footnote"><strong>AI operations:</strong> Not applicable. '+esc(p.name)+' does not make runtime AI calls.</p>';
    }
    const gaps=setupGaps(data);
    doc.getElementById('connectionsPanel').innerHTML='<h3>Connections & coverage</h3>'+
      '<div class="rows" style="margin-top:12px">'+connections.map(item=>row(item.label,item.value)).join('')+'</div>'+
      aiHtml+
      (gaps.length?'<h4 style="margin:18px 0 8px">Coverage gaps</h4><div class="coverage-grid">'+gaps.map(item=>'<div class="coverage-item"><strong>'+esc(item.label)+'</strong><span>'+esc(item.detail)+'</span></div>').join('')+'</div>':'');
  }

  // Run cooldown (visual pass, Oct 11): while the run API would refuse a new run, the run buttons are disabled and say
  // when they are available. The run GET's last_run_started_at covers runs started anywhere (refreshed with the page);
  // a start from this browser is remembered per browser, and a 429 from the API also sets it.
  function runStartedKey(root,projectId){return 'project-health-run-started:'+pageEnvironment(root)+':'+String(projectId||'state');}
  function loadRunStartedAt(root,projectId){try{return root.localStorage?.getItem(runStartedKey(root,projectId))||null;}catch(_){return null;}}
  function recordRunStarted(root,data,startedAt){
    if(!data||!startedAt)return;
    data.runStartedAt=startedAt;
    try{root.localStorage?.setItem(runStartedKey(root,data.project.id),startedAt);}catch(_){}
  }
  // Refreshes rebuild the project objects, so the remembered start is read back from storage when missing.
  function runCooldownNow(root,data,now=Date.now()){
    if(data&&!data.runStartedAt)data.runStartedAt=loadRunStartedAt(root,data.project.id);
    return runCooldownFor(data,now);
  }
  function applyRunCooldown(data,doc,now=Date.now()){
    const run=data?.runInfo;
    const canRun=!!run?.configured&&run?.can_run_here!==false;
    const cooldown=runCooldownNow(doc.defaultView||globalThis,data,now);
    if(!canRun||data.qualityRun)return cooldown;
    const header=doc.getElementById('headerRunChecksButton');
    if(header&&!header.dataset.starting){
      header.disabled=cooldown.active;
      header.textContent=cooldown.active?cooldown.label:(run.button_label||'Run AI evals');
    }
    doc.querySelectorAll?.('#qualityPanel [data-run-checks]').forEach(button=>{
      if(button.dataset.starting)return;
      const target=button.querySelector('.suite-action-run')||button;
      if(!button.dataset.idleLabel)button.dataset.idleLabel=target.textContent;
      button.disabled=cooldown.active;
      target.textContent=cooldown.active?cooldown.label:button.dataset.idleLabel;
    });
    return cooldown;
  }

  function evalRunStorageKey(root,projectId){return 'project-health-eval-run:'+pageEnvironment(root)+':'+String(projectId||'state');}
  function loadEvalRunState(root,projectId){
    try{
      const key=evalRunStorageKey(root,projectId);
      const raw=root.localStorage?.getItem(key);if(!raw)return null;
      const parsed=JSON.parse(raw);
      if(!parsed?.startedAt||Date.now()-new Date(parsed.startedAt).getTime()>10*60*1000){root.localStorage?.removeItem(key);return null;}
      return parsed;
    }catch(_){return null;}
  }
  function saveEvalRunState(root,value,projectId){
    try{
      const id=projectId||value?.project||'state';
      const key=evalRunStorageKey(root,id);
      if(value)root.localStorage?.setItem(key,JSON.stringify(value));
      else root.localStorage?.removeItem(key);
    }catch(_){}
  }

  async function dispatchRun(data,root,suite='all'){
    const run=data.runInfo;if(!run?.configured||run?.can_run_here===false)return;
    const projectId=data.project.id;
    if(run.paid_model_calls){
      const labels={all:'all AI quality checks',review:'update-understanding checks',ask:'answer-quality checks'};
      const cases=suite==='all'?Math.max(16,Number(run.minimum_controlled_cases||8)):Number(run.minimum_controlled_cases||8);
      const message='Run '+(labels[suite]||labels.all)+'?\n\nAbout '+cases+' controlled scenarios will use paid model calls.\nEstimated cost: '+run.estimated_cost+'\n\nRuns are limited to one every '+RUN_COOLDOWN_MINUTES+' minutes. Results are recorded as aggregate quality data and may update what this page shows. Start the run?';
      if(!root.confirm(message)) return;
    }else{
      const message='Run '+String(run.label||'quality checks')+'?\n\nThis starts the project\'s existing GitHub Actions quality workflow. No paid model calls are part of this dashboard run.';
      if(!root.confirm(message)) return;
    }
    try{
      const baselineUpdatedAt=projectId==='state'
        ?null
        :(data.externalQuality?.ci?.updated_at||data.externalQuality?.recorded?.updated_at||null);
      const payload=await jsonFetch('/api/project-health-run',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          project:projectId,
          suite,
          record_environment:pageEnvironment(root),
          confirm_paid_model_calls:!!run.paid_model_calls,
          estimated_cost:run.estimated_cost,
          baseline_updated_at:baselineUpdatedAt
        })
      });
      const startedAt=new Date().toISOString();
      if(payload?.started)recordRunStarted(root,data,startedAt);
      return {
        ...payload,
        project:projectId,
        suite,
        startedAt,
        baselineReview:data.quality?.review?.created_at||null,
        baselineAsk:data.quality?.ask?.created_at||null,
        baselineUpdatedAt,
        state:'running'
      };
    }catch(error){
      if(error?.status===429)recordRunStarted(root,data,cooldownStartFromRetryAfter(error.payload?.retry_after_seconds));
      root.alert('Could not start the quality checks: '+error.message);
      throw error;
    }
  }

  async function init(root){
    const doc=root.document,cards=doc.getElementById('projectCards'),status=doc.getElementById('status'),summary=doc.getElementById('overviewSummary'),reviewInbox=doc.getElementById('reviewInbox'),refresh=doc.getElementById('refreshButton'),qualityPanel=doc.getElementById('qualityPanel'),projectTabs=doc.getElementById('projectTabs'),projectDetail=doc.getElementById('projectDetail'),investigationDrawer=doc.getElementById('investigationDrawer'),investigationBackdrop=doc.getElementById('investigationBackdrop'),closeInvestigationDrawerButton=doc.getElementById('closeInvestigationDrawer'),drawerRunAgainButton=doc.getElementById('drawerRunAgainButton'),drawerCopyHandoffButton=doc.getElementById('drawerCopyHandoffButton'),productNoteDialog=doc.getElementById('productNoteDialog'),productNoteForm=doc.getElementById('productNoteForm'),productNoteType=doc.getElementById('productNoteType'),productNoteText=doc.getElementById('productNoteText'),productNoteKey=doc.getElementById('productNoteKey'),productNoteError=doc.getElementById('productNoteError');
    if(!cards||!status||!summary||!reviewInbox||!refresh||!qualityPanel)return;
    const cached=loadSnapshot(root);
    let state=PROJECTS.map(project=>hydrateProjectData(project,cached?.projects?.find(item=>item.projectId===project.id)));
    state.forEach(item=>{item.investigationHistory=[];item.investigationStatus='loading';item.productNotes=[];item.productNotesStatus='loading';});
    // Held in memory for this page only, never stored, so a removal or a second entry does not ask again.
    let decisionKey='';
    // Loaded by every Refresh, including the one on page load (Nov 3: Refresh used to skip it, so the page said "Refreshed" while the
    // log stayed unavailable). Resolves to the names of projects whose log couldn't load; an unavailable log never reads as empty.
    function loadDecisionLogs(){
      return Promise.all(state.map(item=>{
        // A refresh replaces each project's data object, so write to whichever one is current when the log arrives.
        const apply=update=>{const current=state.find(entry=>entry.project.id===item.project.id);if(current)Object.assign(current,update);scheduleRender();};
        return loadDecisionLog(item.project.id)
          .then(entries=>{apply({productNotes:entries,productNotesStatus:'ok',productNotesError:null});return null;})
          .catch(error=>{apply({productNotesStatus:'error',productNotesError:failureReason(error)});return item.project.name;});
      })).then(names=>names.filter(Boolean));
    }
    // DEC-025: shared investigation records load with every Refresh, like the decision log. A failed load keeps what
    // was shown and is named in the status line; it never reads as "no investigations".
    function loadInvestigationLogs(){
      return Promise.all(state.map(item=>{
        const apply=update=>{const current=state.find(entry=>entry.project.id===item.project.id);if(current)Object.assign(current,update);scheduleRender();};
        return loadInvestigationRecords(item.project.id)
          .then(records=>{apply({investigationHistory:records,investigationStatus:'ok'});return null;})
          .catch(()=>{apply({investigationStatus:'error'});return item.project.name;});
      })).then(names=>names.filter(Boolean));
    }
    async function reloadInvestigationRecords(data){
      try{
        const records=await loadInvestigationRecords(data.project.id);
        const current=state.find(entry=>entry.project.id===data.project.id)||data;
        current.investigationHistory=records;current.investigationStatus='ok';
        if(current!==data){data.investigationHistory=records;data.investigationStatus='ok';}
        scheduleRender();
      }catch(_){}
    }
    const initialParams=new URLSearchParams(root.location.search);
    let activeId=initialParams.get('project')||'state';
    const allowedTabs=new Set(['overview','ai-quality','releases','decision-support']);
    const legacyTabMap={activity:'releases',usage:'overview',investigation:'overview',technical:'decision-support'};
    const requestedTab=initialParams.get('tab');
    const initialTab=legacyTabMap[requestedTab]||requestedTab;
    let activeTab=allowedTabs.has(initialTab)?initialTab:'overview';
    let summaryFilter='all';
    let renderQueued=false,refreshGeneration=0,investigationDrawerOpen=false;

    function activeData(){return state.find(item=>item.project.id===activeId)||null;}

    // DEC-025: only real problems become shared records. The AI investigator's function records its own run on a
    // verified failure, so the page only reloads the list; a State AI-eval investigation asks the backend, which records
    // it only while the latest recorded run has failures. Quick checks are not recorded. Nothing resolves on its own.
    function recordInvestigation(data,investigation,scenarioId){
      if(!data||!investigation||investigation.loading)return;
      if(investigation.qualityInvestigation&&data.project.quality==='state'){
        requestStateEvalRecord(scenarioId).catch(()=>null).then(()=>reloadInvestigationRecords(data));
        return;
      }
      if(investigation.report)reloadInvestigationRecords(data);
    }

    function renderCards(){
      const visible=PROJECTS.filter(project=>{
        if(summaryFilter==='all')return true;
        const item=state.find(entry=>entry&&entry.project.id===project.id);
        if(!item?.fresh)return false;
        return projectStatus(item).key===summaryFilter;
      });
      cards.innerHTML=visible.map(project=>{
        const item=state.find(entry=>entry&&entry.project.id===project.id);
        return item?cardMarkup(item,project.id===activeId):loadingCardMarkup(project,project.id===activeId);
      }).join('');
      cards.hidden=!visible.length;
    }

    const reviewStorageKey='project-health-reviewed:'+pageEnvironment(root);
    function reviewedState(){
      try{return JSON.parse(root.localStorage?.getItem(reviewStorageKey)||'{}')||{};}catch(_){return{};}
    }
    function saveReviewedState(value){
      try{root.localStorage?.setItem(reviewStorageKey,JSON.stringify(value));}catch(_){}
    }
    function currentReviewItems(){return state.flatMap(activityReviewItems);}
    function currentIncidents(){return currentReviewItems().filter(item=>!item.resolved);}

    function unreviewedIncidents(){
      const reviewed=reviewedState();
      return currentIncidents().filter(item=>!reviewed[item.key]);
    }
    function renderReviewInbox(){
      const items=unreviewedIncidents();
      if(!items.length){reviewInbox.innerHTML='';return;}
      const rows=items.slice(0,6).map(item=>{
        const source=item.url?'<a class="button small" href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">View evidence</a>':'';
        return '<div class="review-item"><div><span class="review-kind incident">Live incident</span><strong>'+esc(item.project)+' · '+esc(item.title)+'</strong><div class="review-meta">'+esc(relativeAge(item.observedAt))+' · '+esc(item.detail)+'</div><div class="review-meta"><strong>Impact:</strong> '+esc(item.impact||'Unknown')+' · <strong>Owner:</strong> '+esc(item.owner||'Unknown')+'</div></div><div class="review-actions">'+source+'<button class="button small" type="button" data-review-key="'+esc(item.key)+'">Mark reviewed</button></div></div>';
      }).join('');
      reviewInbox.innerHTML='<section class="panel"><div class="panel-title-row"><h3>Incidents</h3><span class="readiness-pill watch">'+items.length+' unreviewed</span></div><div class="review-list" style="margin-top:10px">'+rows+'</div></section>';
    }
    function renderSummary(){
      if(PROJECTS.length<=3){summary.innerHTML='';summary.hidden=true;return;}
      summary.hidden=false;
      const fresh=state.filter(item=>item?.fresh);
      const actionCount=fresh.filter(item=>projectStatus(item).key==='action').length;
      const watchCount=fresh.filter(item=>projectStatus(item).key==='watch').length;
      const incompleteCount=fresh.filter(item=>projectStatus(item).key==='incomplete').length;
      summary.innerHTML=
        (actionCount?'<button class="summary-chip summary-action incident '+(summaryFilter==='action'?'active':'')+'" type="button" data-summary-filter="action"><strong>'+actionCount+'</strong> '+(actionCount===1?'needs':'need')+' attention</button>':'')+
        (watchCount?'<button class="summary-chip summary-action open '+(summaryFilter==='watch'?'active':'')+'" type="button" data-summary-filter="watch"><strong>'+watchCount+'</strong> watch</button>':'')+
        (incompleteCount?'<button class="summary-chip summary-action open '+(summaryFilter==='incomplete'?'active':'')+'" type="button" data-summary-filter="incomplete"><strong>'+incompleteCount+'</strong> couldn\'t be fully checked</button>':'');
    }

    function applyTabState(){
      if(projectTabs){
        projectTabs.querySelectorAll('[data-tab]').forEach(button=>{
          const selected=button.dataset.tab===activeTab;
          button.classList.toggle('active',selected);
          button.setAttribute('aria-selected',selected?'true':'false');
        });
      }
      doc.querySelectorAll('[data-tab-panel]').forEach(panel=>{panel.hidden=panel.dataset.tabPanel!==activeTab;});
    }
    function setActiveTab(tab,updateUrl=true){
      const legacyTabMap={activity:'releases',usage:'overview',investigation:'overview',technical:'decision-support'};
      const normalized=legacyTabMap[tab]||tab;
      activeTab=allowedTabs.has(normalized)?normalized:'overview';
      if(activeTab==='ai-quality'){
        const data=activeData();if(data)data.qualityRunCompletedAt=null;
      }
      applyTabState();
      if(updateUrl){
        const url=new URL(root.location.href);url.searchParams.set('project',activeId);url.searchParams.set('tab',activeTab);root.history.replaceState(null,'',url);
      }
    }
    function renderNow(){
      renderQueued=false;
      renderCards();renderSummary();renderReviewInbox();
      const data=activeData();if(data)renderDetail(data,doc);
      applyTabState();
      root.PROJECT_HEALTH_LAST_TIMINGS=Object.fromEntries(state.map(item=>[item.project.id,{...item.timings}]));
    }
    // requestAnimationFrame never fires in a hidden or background page, so a render queued there waited forever and the
    // page kept its first paint (Oct 31: every card stuck on "Checking" after "Updated just now"). A timer backs it up;
    // whichever fires first renders, once.
    function scheduleRender(){
      if(renderQueued)return;
      renderQueued=true;
      const run=()=>{if(renderQueued)renderNow();};
      if(root.requestAnimationFrame)root.requestAnimationFrame(run);
      root.setTimeout(run,root.requestAnimationFrame?250:16);
    }
    function persist(){saveSnapshot(root,state);}

    async function ensureDetails(id){
      const data=state.find(item=>item.project.id===id);if(!data)return;
      await loadProjectDetails(data,root,()=>{scheduleRender();});
      scheduleRender();persist();
    }

    function select(id){
      closeInvestigationDrawer();
      activeId=PROJECTS.some(p=>p.id===id)?id:'state';
      scheduleRender();
      const url=new URL(root.location.href);url.searchParams.set('project',activeId);url.searchParams.set('tab',activeTab);root.history.replaceState(null,'',url);
      ensureDetails(activeId);
    }

    cards.addEventListener('click',event=>{const item=event.target.closest?.('.project-switcher-item');if(item)select(item.dataset.project);});

    summary.addEventListener('click',event=>{
      const filterButton=event.target.closest?.('[data-summary-filter]');
      if(filterButton){
        const requested=filterButton.dataset.summaryFilter||'all';
        summaryFilter=summaryFilter===requested?'all':requested;
        const candidates=state.filter(item=>item?.fresh&&(summaryFilter==='all'||projectStatus(item).key===summaryFilter));
        if(summaryFilter!=='all'&&candidates.length&&!candidates.some(item=>item.project.id===activeId))select(candidates[0].project.id);
        else renderNow();
        return;
      }
      if(event.target.closest?.('[data-summary-incidents]')){
        const first=unreviewedIncidents()[0];
        if(first){
          const data=state.find(item=>item.project.name===first.project);
          if(data&&data.project.id!==activeId)select(data.project.id);
          reviewInbox.scrollIntoView?.({behavior:'smooth',block:'start'});
        }
      }
    });

    if(projectTabs)projectTabs.addEventListener('click',event=>{
      const button=event.target.closest?.('[data-tab]');
      if(button)setActiveTab(button.dataset.tab);
    });
    function openInfoDialog(dialog){
      if(!dialog)return;
      const menu=doc.getElementById('projectActionMenu');
      if(menu)menu.open=false;
      if(typeof dialog.showModal==='function'&&!dialog.open)dialog.showModal();
      else dialog.setAttribute('open','');
    }
    if(projectDetail)projectDetail.addEventListener('click',event=>{
      // #611: opens what already exists (see assessmentDrawerHtml); it never starts an investigation.
      if(event.target.closest?.('[data-open-investigation]')){openInvestigationDrawer();return;}
      const removeNoteButton=event.target.closest?.('[data-remove-product-note]');
      if(removeNoteButton){
        const data=activeData();if(!data||!decisionKey)return;
        if(!root.confirm('Remove this entry from the decision log? Everyone viewing Project Health will stop seeing it.'))return;
        const id=removeNoteButton.dataset.removeProductNote;
        removeDecisionEntry(id,decisionKey)
          .then(()=>{data.productNotes=(data.productNotes||[]).filter(note=>note.id!==id);renderNow();})
          .catch(error=>root.alert(error?.message||'The entry was not removed.'));
        return;
      }
      const addNoteButton=event.target.closest?.('[data-add-product-note]');
      if(addNoteButton){
        if(productNoteDialog?.showModal)productNoteDialog.showModal();else productNoteDialog?.setAttribute('open','');
        root.setTimeout(()=>productNoteText?.focus?.(),0);
        return;
      }
      const activityFilterButton=event.target.closest?.('[data-activity-filter]');
      if(activityFilterButton){
        const data=activeData();
        if(data){data.activityFilter=activityFilterButton.dataset.activityFilter||'all';renderNow();}
        return;
      }
      const systemsButton=event.target.closest?.('[data-open-systems]');
      if(systemsButton){
        setActiveTab('overview');
        openInfoDialog(doc.getElementById('systemsDetails'));
        return;
      }
      const aboutButton=event.target.closest?.('[data-open-about]');
      if(aboutButton){
        openInfoDialog(doc.getElementById('aboutProjectHealth'));
        return;
      }
      const target=event.target.closest?.('[data-tab-target],[data-section-target]');
      if(!target)return;
      const tab=target.dataset.tabTarget||'overview';
      setActiveTab(tab);
      if(target.dataset.sectionTarget){
        const section=doc.getElementById(target.dataset.sectionTarget);
        if(section?.tagName==='DIALOG'){openInfoDialog(section);return;}
        if(section?.classList?.contains('on-demand-panel'))section.classList.add('revealed');
        root.setTimeout(()=>section?.scrollIntoView?.({behavior:'smooth',block:'start'}),0);
      }
    });
    doc.addEventListener('click',event=>{
      const close=event.target.closest?.('[data-close-info]');
      if(close){
        const dialog=close.closest?.('dialog');
        if(dialog?.open&&typeof dialog.close==='function')dialog.close();
        else dialog?.removeAttribute?.('open');
      }
    });

    if(closeInvestigationDrawerButton)closeInvestigationDrawerButton.addEventListener('click',closeInvestigationDrawer);
    if(investigationBackdrop)investigationBackdrop.addEventListener('click',closeInvestigationDrawer);
    doc.addEventListener('keydown',event=>{if(event.key==='Escape'&&investigationDrawerOpen)closeInvestigationDrawer();});

    // #614: closing returns focus to whatever opened the drawer (Investigate, Investigate failure, Open
    // investigation), or to Investigate if a re-render replaced it. Safari does not focus a clicked button, so the
    // last clicked control stands in. Full modal behaviour is out of scope (Paige, Nov 4).
    let investigationOpener=null,lastClickedControl=null;
    doc.addEventListener('click',event=>{lastClickedControl=event.target?.closest?.('button,a,[tabindex]')||null;},true);
    function openInvestigationDrawer(){
      if(!investigationDrawer)return;
      if(!investigationDrawerOpen){
        const active=doc.activeElement,inDrawer=el=>!!investigationDrawer.contains?.(el);
        investigationOpener=active&&active!==doc.body&&!inDrawer(active)?active:lastClickedControl&&!inDrawer(lastClickedControl)?lastClickedControl:null;
      }
      investigationDrawerOpen=true;
      investigationDrawer.hidden=false;
      investigationDrawer.setAttribute('aria-hidden','false');
      if(investigationBackdrop) investigationBackdrop.hidden=false;
      const panel=doc.getElementById('investigationPanel');
      panel?.focus?.({preventScroll:true});
      doc.body?.classList?.add('drawer-open');
    }
    function closeInvestigationDrawer(){
      const wasOpen=investigationDrawerOpen;
      investigationDrawerOpen=false;
      if(investigationDrawer){
        investigationDrawer.hidden=true;
        investigationDrawer.setAttribute('aria-hidden','true');
      }
      if(investigationBackdrop) investigationBackdrop.hidden=true;
      doc.body?.classList?.remove('drawer-open');
      if(wasOpen){
        const back=investigationOpener?.isConnected&&investigationOpener.getClientRects?.().length?investigationOpener:doc.getElementById('projectCheckButton');
        investigationOpener=null;back?.focus?.({preventScroll:true});
      }
    }
    function revealInvestigation(){openInvestigationDrawer();}

    async function runAgentInvestigation(data,signalType,environment='production'){
      if(!data)return;
      data.investigation={loading:true};renderNow();revealInvestigation();
      try{
        const payload=await jsonFetch('/api/project-health-investigate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project:data.project.id,environment,signalType,sha:environment==='production'?data.delivery?.sha:data.staging?.sha}),timeoutMs:30000});
        data.investigation={report:payload.report,model:payload.model||null,sources:Array.isArray(payload.sources)?payload.sources:[],observedAt:payload.observedAt};
      }catch(error){
        data.investigation={error:error.message||'Could not complete the investigation.'};
      }
      recordInvestigation(data,data.investigation);
      renderNow();
    }

    const headerRunChecksButton=doc.getElementById('headerRunChecksButton');
    if(headerRunChecksButton)headerRunChecksButton.addEventListener('click',async()=>{
      const data=activeData();if(!data||!data.runInfo?.configured||data.qualityRun)return;
      if(data.qualityRunCompletedAt){setActiveTab('ai-quality');renderNow();return;}
      if(runCooldownNow(root,data).active)return;
      headerRunChecksButton.disabled=true;
      headerRunChecksButton.dataset.starting='1';
      headerRunChecksButton.textContent='Starting checks…';
      try{
        const started=await dispatchRun(data,root,'all');
        delete headerRunChecksButton.dataset.starting;
        if(started?.started){
          data.qualityRun=started;
          data.qualityRunCompletedAt=null;
          saveEvalRunState(root,started,data.project.id);
          setActiveTab('ai-quality');
          renderNow();
          pollEvalResults(data);
        }else{
          renderNow();
        }
      }catch(_){delete headerRunChecksButton.dataset.starting;renderNow();}
    });

    async function startProjectInvestigation(data){
      if(!data)return;
      const liveIncident=activityReviewItems(data).find(item=>!item.resolved);
      if(liveIncident?.kind==='deployment'){await runAgentInvestigation(data,'vercel','production');return;}
      if(data.project.quality==='state'&&['bad','warn'].includes(qualityAttention(data.quality,data).kind)){
        data.investigation=qualityInvestigation(data);recordInvestigation(data,data.investigation);renderNow();revealInvestigation();return;
      }
      if(deliveryAttentionForData(data).kind==='bad'){
        const failedChecks=Array.isArray(data.delivery?.failedChecks)?data.delivery.failedChecks:[];
        await runAgentInvestigation(data,failedChecks.length?'github-check':'vercel','production');return;
      }
      data.investigation=quickProjectCheck(data);
      renderNow();
      revealInvestigation();
    }

    const projectCheckButton=doc.getElementById('projectCheckButton');
    if(projectCheckButton)projectCheckButton.addEventListener('click',async()=>{
      const data=activeData();if(!data||data.investigation?.loading)return;
      await startProjectInvestigation(data);
    });
    if(drawerRunAgainButton)drawerRunAgainButton.addEventListener('click',async()=>{
      const data=activeData();if(!data)return;
      await startProjectInvestigation(data);
    });

    if(drawerCopyHandoffButton)drawerCopyHandoffButton.addEventListener('click',async()=>{
      const data=activeData();if(!data||!data.investigation)return;
      const handoff=projectHandoff(data);
      const text=handoff.handoffText||handoff.report||'';
      if(!text)return;
      try{
        await root.navigator.clipboard.writeText(text);
        drawerCopyHandoffButton.textContent='Copied';
        root.setTimeout(()=>{drawerCopyHandoffButton.textContent='Copy handoff';},1500);
      }catch(_){root.prompt('Copy project handoff',text);}
    });

    const attentionPanel=doc.getElementById('attentionPanel');
    if(attentionPanel)attentionPanel.addEventListener('click',event=>{
      const action=event.target.closest?.('[data-attention-action]');
      if(!action)return;
      const data=activeData();if(!data)return;
      if(action.dataset.attentionAction==='run-ai-checks'){
        const runButton=doc.getElementById('headerRunChecksButton');
        if(runButton&&!runButton.disabled)runButton.click();
        return;
      }
      if(action.dataset.attentionAction==='review-quality'){
        setActiveTab('ai-quality');
        renderNow();
        root.setTimeout(()=>doc.getElementById('qualityFailures')?.scrollIntoView({behavior:'smooth',block:'start'}),0);
      }
    });


    const deliveryPanel=doc.getElementById('deliveryPanel');
    deliveryPanel.addEventListener('click',async event=>{
      const button=event.target.closest?.('[data-investigate]');
      if(!button)return;
      const data=activeData();if(!data)return;
      if(!root.confirm('Run the read-only investigation agent? It makes one small paid AI call, inspects only bounded evidence relevant to this failure, and cannot change code, configuration, or deployments.'))return;
      await runAgentInvestigation(data,button.dataset.investigate,button.dataset.environment);
    });

    // DEC-025: Paige records an investigation outcome with the decision log key (held in memory for this page only).
    if(investigationDrawer)investigationDrawer.addEventListener('click',async event=>{
      const save=event.target.closest?.('[data-save-outcome]');
      if(!save)return;
      const data=activeData();if(!data)return;
      const item=save.closest('[data-record-id]'),error=item?.querySelector('[data-outcome-error]');
      const outcome=String(item?.querySelector('[data-outcome-select]')?.value||'');
      const note=String(item?.querySelector('[data-outcome-note]')?.value||'').trim();
      const keyValue=String(item?.querySelector('[data-outcome-key]')?.value||'').trim()||decisionKey;
      if(!keyValue){if(error)error.textContent='Enter the decision log key to save.';return;}
      if(error)error.textContent='Saving…';
      try{
        const record=await saveInvestigationOutcome(save.dataset.saveOutcome,outcome,note,keyValue);
        decisionKey=keyValue;
        state.forEach(entry=>{entry.decisionKeyKnown=true;});
        const row=investigationRecordRow(record);
        data.investigationHistory=(data.investigationHistory||[]).map(entry=>entry.id===row.id?row:entry);
        renderNow();
      }catch(failure){
        if(error)error.textContent=[401,403].includes(Number(failure?.status))?'That key was not accepted. Nothing was saved.':(failure?.message||'The outcome was not saved.');
      }
    });

    if(productNoteForm)productNoteForm.addEventListener('submit',async event=>{
      event.preventDefault();
      const data=activeData();if(!data)return;
      const textValue=String(productNoteText?.value||'').trim();
      const keyValue=String(productNoteKey?.value||'').trim()||decisionKey;
      if(!textValue)return;
      if(!keyValue){if(productNoteError)productNoteError.textContent='Enter the decision log key to save.';return;}
      if(productNoteError)productNoteError.textContent='Saving…';
      try{
        const row=await addDecisionEntry(data.project.id,String(productNoteType?.value||'decision'),textValue,keyValue);
        decisionKey=keyValue;
        state.forEach(item=>{item.decisionKeyKnown=true;});
        data.productNotes=[row,...(Array.isArray(data.productNotes)?data.productNotes:[])].slice(0,30);
        data.productNotesStatus='ok';
        if(productNoteText)productNoteText.value='';
        if(productNoteKey)productNoteKey.value='';
        if(productNoteType)productNoteType.value='decision';
        if(productNoteError)productNoteError.textContent='';
        if(productNoteDialog?.close)productNoteDialog.close();else productNoteDialog?.removeAttribute?.('open');
        renderNow();
      }catch(error){
        if(productNoteError)productNoteError.textContent=[401,403].includes(Number(error?.status))?'That key was not accepted. Nothing was saved.':(error?.message||'The entry was not saved.');
      }
    });

    async function refreshAll(){
      if(refresh.disabled)return;
      refresh.disabled=true;
      const generation=++refreshGeneration;
      state=PROJECTS.map(project=>{
        const previous=state.find(item=>item.project.id===project.id);
        return emptyProjectData(project,previous);
      });
      scheduleRender();

      // A project counts as refreshed once its core status is known; one still waiting only on the
      // deployment-activity detail is named separately instead of holding the count at 0.
      const statusKnown=new Set(),finished=new Set();
      const pendingNames=()=>PROJECTS.filter(project=>!statusKnown.has(project.id)).map(project=>project.name);
      const activityNames=()=>PROJECTS.filter(project=>statusKnown.has(project.id)&&!finished.has(project.id)&&activityStillLoading(state.find(item=>item.project.id===project.id))).map(project=>project.name);
      const showProgress=()=>{if(finished.size<PROJECTS.length)status.textContent=progressText(statusKnown.size,PROJECTS.length,pendingNames(),activityNames());};
      showProgress();
      const decisionLogs=loadDecisionLogs();
      const investigationLogs=loadInvestigationLogs();

      const jobs=PROJECTS.map(async project=>{
        const index=PROJECTS.findIndex(p=>p.id===project.id);
        const seed=state[index];
        const item=await loadProject(project,root,partial=>{
          if(generation!==refreshGeneration)return;
          state[index]=partial;
          if(coreStatusKnown(partial))statusKnown.add(project.id);
          scheduleRender();
          showProgress();
        },seed);
        if(generation!==refreshGeneration)return;
        state[index]=item;
        statusKnown.add(project.id);
        finished.add(project.id);
        scheduleRender();
        showProgress();
      });

      await Promise.all(jobs);
      if(generation!==refreshGeneration)return;
      await ensureDetails(activeId);
      persist();
      // #597: the status line is about this refresh attempt, not when any result was recorded; a failed or partial
      // refresh says so and names what kept its previous value.
      const attempt=refreshStatus(state,new Date().toISOString());
      // The decision log is a separate read: its failure is named in the status, and a refresh that only lost the log is partial.
      const logFailed=await decisionLogs;
      const investigationsFailed=await investigationLogs;
      if(generation!==refreshGeneration)return;
      const logNote=[logFailed.length?'Decision log couldn’t load for '+logFailed.join(', ')+'.':'',
        investigationsFailed.length?'Investigation history couldn’t load for '+investigationsFailed.join(', ')+'.':''].filter(Boolean).join(' ');
      const title=logNote&&attempt.kind==='refreshed'?attempt.title.replace(/^Refreshed/,'Partly refreshed'):attempt.title;
      const detail=[attempt.detail,logNote].filter(Boolean).join(' ');
      status.innerHTML='<strong>'+esc(title)+'</strong>'+(detail?' · '+esc(detail):'');
      refresh.disabled=false;
    }

    if(cached?.savedAt)status.innerHTML='<strong>Showing previous results</strong> saved '+esc(fmtDate(cached.savedAt))+' while Project Health checks for newer ones…';
    renderNow();
    refresh.addEventListener('click',refreshAll);
    doc.addEventListener('click',event=>{
      if(event.target.closest?.('[data-retry-health]'))refreshAll();
    });
    reviewInbox.addEventListener('click',async event=>{
      const reviewButton=event.target.closest?.('[data-review-key]');
      if(reviewButton){
        const reviewed=reviewedState();reviewed[reviewButton.dataset.reviewKey]=new Date().toISOString();saveReviewedState(reviewed);renderNow();return;
      }

    });
    const evalPollTimers=new Map();
    async function pollEvalResults(data){
      if(!data?.qualityRun)return;
      const projectId=data.project.id;
      const existing=evalPollTimers.get(projectId);
      if(existing)root.clearTimeout(existing);
      const runState=data.qualityRun;
      try{
        let complete=false;
        if(projectId==='state'){
          const latest=await loadStateQuality(root);
          data.quality=latest;
          complete=evalRunComplete(latest,runState);
        }else{
          const latest=await loadExternalQuality(data.project);
          data.externalQuality=latest;
          complete=externalQualityRunComplete(latest,runState);
        }
        if(complete){
          data.qualityRun=null;
          data.qualityRunCompletedAt=activeTab==='ai-quality'?null:new Date().toISOString();
          saveEvalRunState(root,null,projectId);
          persist();
          renderNow();
          return;
        }
      }catch(_){}
      const age=Date.now()-new Date(runState.startedAt).getTime();
      if(age>4*60*1000)runState.state='delayed';
      if(age<10*60*1000){
        renderNow();
        evalPollTimers.set(projectId,root.setTimeout(()=>pollEvalResults(data),7000));
      }else{
        data.qualityRun=null;
        saveEvalRunState(root,null,projectId);
        renderNow();
      }
    }

    qualityPanel.addEventListener('click',async event=>{
      const jumpToFailures=event.target.closest?.('[data-jump-quality-failures]');
      if(jumpToFailures){
        doc.getElementById('qualityFailures')?.scrollIntoView({behavior:'smooth',block:'start'});
        return;
      }
      const investigate=event.target.closest?.('[data-investigate-quality]');
      if(investigate){
        const data=activeData();if(!data)return;
        data.investigation=qualityInvestigation(data,investigate.dataset.failureId||null);
        recordInvestigation(data,data.investigation,investigate.dataset.failureId||null);
        renderNow();revealInvestigation();return;
      }
      const button=event.target.closest?.('[data-run-checks]');
      if(!button)return;
      const data=activeData();if(!data||data.qualityRun||runCooldownNow(root,data).active)return;
      // Suite cards change only their "Run →" label, so the title and description survive a cancelled confirm.
      const label=button.querySelector('.suite-action-run')||button;
      const originalLabel=label.textContent;
      button.disabled=true;
      button.dataset.starting='1';
      label.textContent='Starting…';
      try{
        const started=await dispatchRun(data,root,button.dataset.runChecks||'all');
        delete button.dataset.starting;
        if(started?.started){
          data.qualityRun=started;
          data.qualityRunCompletedAt=null;
          saveEvalRunState(root,started,data.project.id);
          setActiveTab('ai-quality');
          renderNow();
          pollEvalResults(data);
        }else{
          button.disabled=false;
          label.textContent=originalLabel;
        }
      }catch(_){delete button.dataset.starting;renderDetail(data,doc);}
    });
    await refreshAll();
    const requestedInvestigation=initialParams.get('investigate');
    if(requestedInvestigation==='quality'){
      const data=activeData();
      if(data?.project?.id==='state'&&data.quality){
        const requestedFailure=initialParams.get('failure');
        data.investigation=qualityInvestigation(data,requestedFailure||null);
        recordInvestigation(data,data.investigation,requestedFailure||null);
        renderNow();
        revealInvestigation();
        const url=new URL(root.location.href);
        url.searchParams.delete('failure');
        url.searchParams.delete('investigate');
        root.history.replaceState(null,'',url);
      }
    }
    // Keep "Available in N min" current and re-enable the run buttons when the cooldown ends.
    root.setInterval?.(()=>{const data=activeData();if(data)applyRunCooldown(data,doc);},15000);
    for(const project of PROJECTS){
      const resumedRun=loadEvalRunState(root,project.id);
      if(!resumedRun)continue;
      const data=state.find(item=>item.project.id===project.id);
      if(!data){saveEvalRunState(root,null,project.id);continue;}
      const complete=project.id==='state'
        ?evalRunComplete(data.quality,resumedRun)
        :externalQualityRunComplete(data.externalQuality,resumedRun);
      if(!complete){
        data.qualityRun=resumedRun;
        renderNow();
        pollEvalResults(data);
      }else{
        saveEvalRunState(root,null,project.id);
      }
    }
  }

  return {QUALITY_VIEWS,PROJECTS,STATE_QUALITY_METRICS,stateMetricCards,metricChange,evalCoverageNote,countDisplay,SMALL_SAMPLE,pageEnvironment,evalBehaviorBranch,vercelFromStatus,deliveryHealth,commitTitle,githubCommitUrl,pullRequestNumber,githubPullRequestUrl,changeUrl,normalizeQuality,qualityAttention,externalQualityAttention,deliveryAttention,deliveryAttentionForData,infrastructureAttention,allAttentionSignals,attentionItems,overallAttention,productOpenItems,projectStatus,setupGaps,releaseReadiness,regressionSignal,recurringFailureSignal,operationalSignals,releaseRiskChecklist,healthConsistencyIssues,productionRuntime,operationalNextDecision,qualityFailureClassSummary,failureCheckCount,failureExplanation,activityTimelineItems,projectQualityLabel,evalScore,percent,shortSha,pendingSet,coreStatusKnown,activityStillLoading,mergePlatform,emptyProjectData,safeExternalQualitySnapshot,serializeProjectData,hydrateProjectData,loadProject,loadProjectDetails,infraCardLabel,neonConnectionDetail,analyticsConnectionValue,analyticsGapDetail,analyticsSignal,analyticsLabel,relativeAge,changedSinceVisit,meaningfulChanges,freshnessMeta,stateEvalContractStale,stateEvalBehaviorStale,stateEvalResultsStale,stateEvalStaleReason,trendText,activityReviewItems,progressText,quickProjectCheck,evalRunComplete,externalQualityRunComplete,qualityInvestigation,projectHandoff,init};
});
