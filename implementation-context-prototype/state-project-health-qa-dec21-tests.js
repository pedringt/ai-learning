// Dec 21 production deep QA (docs/qa/prod-deep-qa-2026-12-21-project-health.md): PH-01 to PH-05, PH-07, PH-09.
// Project Health's rule: unknown is not healthy, and nothing stale or unrelated is presented as a current failure.
// No network and no model calls: GitHub is a fake that answers from the shapes the real API returned on Dec 21.
process.env.TZ='America/Los_Angeles';
const assert=require('assert');
const fs=require('fs');
const path=require('path');
const M=require('../project-health-model.js');
const api=require('../api/project-health-github.js');
const T=api._test;

let pass=0,fail=0;
async function check(name,fn){try{await fn();pass++;console.log('✓',name);}catch(error){fail++;console.error('✗',name,'\n ',error.message);}}

const state=M.PROJECTS.find(project=>project.id==='state');
const MATRIX='.github/workflows/state-eval-matrix.yml';
const QUALITY='.github/workflows/question-review-live.yml';
const TESTS='.github/workflows/tests.yml';
// The check runs and workflow runs GitHub listed for main's tip (773a6b8) on Dec 21, trimmed to the fields read.
const checkRun=(name,conclusion,suite,completed_at='2026-12-21T22:21:34Z')=>({name,conclusion,completed_at,check_suite:{id:suite},html_url:'https://github.com/pedringt/ai-learning/actions/runs/50913261223/job/157163119683'});
const dec21Checks=()=>({check_runs:[
  checkRun('aggregate','skipped',137557941048),
  checkRun('run ${{ matrix.name }}','skipped',137557941048),
  checkRun('plan','failure',137557941048),
  checkRun('walkthrough','skipped',137550885871),
  checkRun('quality','success',137550885871),
  checkRun('python','success',135021937774,'2026-12-17T01:48:28Z'),
  checkRun('javascript','success',135021937774,'2026-12-17T01:48:39Z')
]});
const dec21Runs=()=>({workflow_runs:[
  {id:50913261223,name:'State eval matrix',path:MATRIX,event:'schedule',check_suite_id:137557941048},
  {id:50910567017,name:'State AI quality check',path:QUALITY,event:'schedule',check_suite_id:137550885871},
  {id:49953789415,name:'State QA Fast',path:TESTS,event:'push',check_suite_id:135021937774}
]});
const tipCommit=(message='Merge pull request #776 from pedringt/staging\n\nRelease: town ground-stripe fix')=>({sha:'tip',commit:{message,committer:{date:'2026-12-17T01:48:06Z'}},parents:[{sha:'p1'},{sha:'p2'}]});

(async()=>{
  // ---- PH-01: an eval workflow's jobs are quality evidence, never release checks ----
  await check('PH-01: the eval matrix\'s failed "plan" job is not a failed release check',()=>{
    const delivery=M.deliveryHealth({name:'main',commit:tipCommit()},{statuses:[{context:'Vercel – state',state:'success',description:'Deployment has completed'}]},dec21Checks(),state,dec21Runs());
    assert.deepStrictEqual(delivery.failedChecks,[]);
    const attention=M.deliveryAttention(delivery,state);
    assert.notStrictEqual(attention.kind,'bad');
    assert.doesNotMatch(attention.title,/release check failed/i);
  });
  await check('PH-01: every job of an eval workflow is left out, whatever it is called',()=>{
    const checks={check_runs:[checkRun('plan','failure',1),checkRun('run review','failure',1),checkRun('aggregate','timed_out',1)]};
    const runs={workflow_runs:[{path:MATRIX,check_suite_id:1}]};
    assert.deepStrictEqual(M.deliveryHealth({name:'main',commit:tipCommit()},{statuses:[]},checks,state,runs).failedChecks,[]);
  });
  await check('PH-01: a job named "plan" in a workflow that is not an eval still counts',()=>{
    const checks={check_runs:[checkRun('plan','failure',7)]};
    const runs={workflow_runs:[{path:'.github/workflows/deploy.yml',check_suite_id:7},{path:MATRIX,check_suite_id:8}]};
    const failed=M.deliveryHealth({name:'main',commit:tipCommit()},{statuses:[]},checks,state,runs).failedChecks;
    assert.deepStrictEqual(failed.map(item=>item.name),['plan']);
  });
  await check('PH-01: a real release check failing beside a failing eval job is still reported',()=>{
    const checks=dec21Checks();
    checks.check_runs.push(checkRun('python','failure',135021937774,'2026-12-17T02:00:00Z'));
    const failed=M.deliveryHealth({name:'main',commit:tipCommit()},{statuses:[]},checks,state,dec21Runs()).failedChecks;
    assert.deepStrictEqual(failed.map(item=>item.name),['python']);
  });
  await check('PH-01: when the workflow lookup fails, a failed check is kept, not dropped unidentified',()=>{
    assert.strictEqual(M.evalCheckSuiteIds(null,state),null);
    assert.strictEqual(M.evalCheckSuiteIds({message:'Not Found'},state),null);
    const failed=M.deliveryHealth({name:'main',commit:tipCommit()},{statuses:[]},dec21Checks(),state,null).failedChecks;
    assert.deepStrictEqual(failed.map(item=>item.name),['plan']);
  });
  await check('PH-01: a project that names no eval workflows is judged as before',()=>{
    const tastemake=M.PROJECTS.find(project=>project.id==='tastemake');
    assert.strictEqual(M.evalCheckSuiteIds(dec21Runs(),tastemake),null);
    assert.strictEqual(M.deliveryHealth({name:'main',commit:tipCommit()},{statuses:[]},dec21Checks(),tastemake,dec21Runs()).failedChecks.length,1);
  });
  await check('PH-01: State\'s eval workflows exist, and its named eval jobs all live in them',()=>{
    const dir=path.join(__dirname,'..');
    const jobsIn=file=>{
      const text=fs.readFileSync(path.join(dir,file),'utf8');
      const jobs=text.slice(text.search(/^jobs:\s*$/m));
      return [...jobs.matchAll(/^  ([A-Za-z0-9_-]+):\s*$/gm)].map(match=>match[1]);
    };
    assert.ok(state.evalWorkflows.includes(MATRIX)&&state.evalWorkflows.includes(QUALITY));
    const jobs=state.evalWorkflows.flatMap(file=>{assert.ok(fs.existsSync(path.join(dir,file)),file+' is missing');return jobsIn(file);});
    for(const name of ['plan','run','aggregate',...state.evalCheckNames])assert.ok(jobs.includes(name),name+' is not a job of an eval workflow');
    // The release checks themselves must never be listed as eval workflows.
    assert.ok(!state.evalWorkflows.includes(TESTS));
  });
  await check('PH-01: the GitHub function asks which workflow each check came from, for the commit it judges',async()=>{
    const asked=[];
    const gh=async url=>{
      asked.push(url);
      if(/\/branches\//.test(url))return {name:'main',commit:tipCommit()};
      if(/\/commits\?sha=/.test(url))return [];
      if(/\/commits\/tip\/status$/.test(url))return {statuses:[{context:'Vercel – state',state:'success',description:'Deployment has completed'}]};
      if(/\/commits\/tip\/check-runs/.test(url))return dec21Checks();
      if(/\/actions\/runs\?head_sha=tip/.test(url))return dec21Runs();
      return null;
    };
    const delivery=await T.loadDelivery(gh,state,'main');
    assert.ok(asked.some(url=>/\/actions\/runs\?head_sha=tip&/.test(url)),asked.join('\n'));
    assert.deepStrictEqual(delivery.failedChecks,[]);
    // The lookup failing must not fail the whole delivery read.
    const flaky=async url=>{if(/\/actions\/runs/.test(url))throw new Error('GitHub request timed out');return gh(url);};
    const kept=await T.loadDelivery(flaky,state,'main');
    assert.deepStrictEqual(kept.failedChecks.map(item=>item.name),['plan']);
  });
  await check('PH-01: a project with no eval workflows costs no extra GitHub request',async()=>{
    const asked=[];
    const gh=async url=>{asked.push(url);if(/\/branches\//.test(url))return {name:'main',commit:tipCommit()};if(/check-runs/.test(url))return {check_runs:[]};return {statuses:[]};};
    await T.loadDelivery(gh,M.PROJECTS.find(project=>project.id==='tastemake'),'main');
    assert.ok(!asked.some(url=>/\/actions\/runs/.test(url)),asked.join('\n'));
  });

  // ---- PH-07: only a commit's title leaves the server ----
  const BODY='Publish Dec 22 to Dec 28\n\nSeven puzzles approved on the Review Desk.\nUnreleased answer: a private note.\n\nCo-Authored-By: someone';
  await check('PH-07: a commit message is cut to its title before it is returned',()=>{
    const delivery=M.deliveryHealth({name:'main',commit:{sha:'a'.repeat(40),commit:{message:BODY,committer:{date:'2026-12-21T05:00:00Z'}}}},{statuses:[]},{check_runs:[]},state);
    assert.strictEqual(delivery.message,'Publish Dec 22 to Dec 28');
    assert.strictEqual(M.publicCommitMessage('  One line  '),'One line');
    assert.strictEqual(M.publicCommitMessage(''),'');
    assert.strictEqual(M.publicCommitMessage(null),'');
  });
  await check('PH-07: a merge commit keeps the pull request title the page shows, and nothing after it',()=>{
    const merge='Merge pull request #776 from pedringt/staging\n\nRelease: town ground-stripe fix\n\nLong notes that the page never shows.';
    const kept=M.publicCommitMessage(merge);
    assert.strictEqual(kept,'Merge pull request #776 from pedringt/staging\n\nRelease: town ground-stripe fix');
    // The page reads the same title and pull request link from the shortened message as from the full one.
    for(const message of [merge,BODY,'Show PR titles on project cards (#284)\n\nDetails','Merge ph-gap-count into staging (Observability gap count)','Merge main into staging',"Merge remote-tracking branch 'origin/main' into sync-staging\n\nNotes"]){
      const short=M.publicCommitMessage(message);
      assert.strictEqual(M.commitTitle(short),M.commitTitle(message),message);
      assert.strictEqual(M.pullRequestNumber(short),M.pullRequestNumber(message),message);
      assert.ok(short.split('\n').filter(Boolean).length<=2,short);
    }
  });
  await check('PH-07: the public GitHub response for the private Please Rewind repo carries no commit body',async()=>{
    const gh=async url=>{
      if(/\/branches\//.test(url))return {name:'main',commit:{sha:'b'.repeat(40),commit:{message:BODY,committer:{date:'2026-12-21T05:00:00Z'}}}};
      if(/check-runs/.test(url))return {check_runs:[]};
      if(/\/pulls\?/.test(url))return [];
      return {statuses:[]};
    };
    const payload=await T.githubSummary('please-rewind','production',gh);
    assert.strictEqual(payload.delivery.value.message,'Publish Dec 22 to Dec 28');
    assert.doesNotMatch(JSON.stringify(payload),/Review Desk|private note|Co-Authored-By/);
    // Every project, not only the private one.
    const tastemake=await T.githubSummary('tastemake','production',gh);
    assert.doesNotMatch(JSON.stringify(tastemake),/Review Desk|private note|Co-Authored-By/);
  });

  // ---- PH-02: a skipped build is not a deploy, and another project's deploy is not this one's ----
  // (Which commit is the release is covered in state-project-health-deploy-commit-tests.js.)
  const built=name=>({context:'Vercel – '+name,state:'success',description:'Deployment has completed'});
  const skippedBuild=name=>({context:'Vercel – '+name,state:'success',description:'Canceled by Ignored Build Step'});
  await check('PH-02: a build Vercel skipped is never "Vercel deploy healthy"',()=>{
    // main's tip on Dec 21: State's build skipped, the portfolio's deployed.
    const vercel=M.vercelFromStatus({statuses:[skippedBuild('state'),built('ai-learning')]},state);
    assert.deepStrictEqual([vercel.kind,vercel.label,vercel.skipped],['unknown','Vercel build skipped',true]);
    assert.deepStrictEqual(vercel.contexts.map(item=>item.context),['Vercel – state']);
    // A project with one Vercel project in its repo: a skipped build is still not a deploy.
    assert.strictEqual(M.vercelFromStatus({statuses:[skippedBuild('tastemake')]}).kind,'unknown');
  });
  await check('PH-02: only the project\'s own Vercel project is read when the repo has two',()=>{
    assert.strictEqual(state.vercelProject,'state');
    assert.strictEqual(M.vercelFromStatus({statuses:[built('ai-learning')]},state).label,'No Vercel status found');
    assert.strictEqual(M.vercelFromStatus({statuses:[built('state'),{context:'Vercel – ai-learning',state:'failure'}]},state).kind,'good');
    assert.strictEqual(M.vercelFromStatus({statuses:[{context:'Vercel – state',state:'failure'},built('ai-learning')]},state).kind,'bad');
    assert.strictEqual(M.vercelFromStatus({statuses:[{context:'Vercel – state',state:'pending'},built('ai-learning')]},state).kind,'warn');
    // Unchanged for a project that names no Vercel project.
    assert.strictEqual(M.vercelFromStatus({statuses:[built('app')]}).kind,'good');
    assert.strictEqual(M.vercelFromStatus({statuses:[]}).label,'No Vercel status found');
  });
  await check('PH-02: a skipped build reads as an unconfirmed deploy on the Releases tab, not as "still finishing"',()=>{
    const delivery=M.deliveryHealth({name:'main',commit:tipCommit()},{statuses:[skippedBuild('state'),built('ai-learning')]},{check_runs:[]},state);
    const attention=M.deliveryAttention(delivery,state);
    assert.deepStrictEqual([attention.kind,attention.deployUnconfirmed],['warn',true]);
    assert.match(attention.title,/skipped the build/);
    assert.doesNotMatch(attention.title+attention.detail,/healthy|still finishing/i);
    // A deploy that really is pending keeps its own wording.
    const pending=M.deliveryAttention({vercel:{kind:'warn',label:'Vercel deploy pending'},failedChecks:[]},state);
    assert.ok(!pending.deployUnconfirmed);
    assert.strictEqual(pending.title,'A deployment is still finishing');
  });

  // ---- PH-03: unknown delivery must not read Healthy ----
  const RUN_AT='2026-12-21 22:11:00';
  const goodRun=(suite,extra={})=>({suite,build:'773a6b8c9036d6928bfa9fc350313dc4cea2734b',total:16,errors:0,failed_cases:0,high_severity_failures:0,overall_pass_rate:1,created_at:RUN_AT,failure_details:[],...extra});
  const goodQuality=()=>({review:goodRun('review_interpretation',{interpretation_accuracy:1}),ask:goodRun('ask_quality',{total:13,ask_grounding:1,uncertainty_accuracy:1,open_item_accuracy:1,authority_accuracy:1}),recent:[],resolvedReviews:0,behaviorUpdatedAt:'2026-12-10T05:07:32Z'});
  const backendUp=()=>({render:{configured:true,environments:{production:{ok:true,status:200}}}});
  const project=id=>M.PROJECTS.find(item=>item.id===id);
  const deliveryWith=(statuses,forProject,checks={check_runs:[]})=>M.deliveryHealth({name:'main',commit:{sha:'a'.repeat(40),commit:{message:'Release: a change',committer:{date:'2026-12-21T05:00:00Z'}}}},{statuses},checks,forProject);
  const dataFor=(id,overrides={})=>{
    const forProject=project(id);
    const base={...M.emptyProjectData(forProject),fresh:true,delivery:deliveryWith([built(forProject.vercelProject||'app')],forProject)};
    if(id==='state')Object.assign(base,{quality:goodQuality(),platform:backendUp()});
    else Object.assign(base,{externalQuality:{attention:[{kind:'good',title:'Automated checks pass'}]}});
    return {...base,...overrides};
  };
  await check('PH-03: the fixtures read Healthy when the deploy is known (so the next checks mean something)',()=>{
    assert.strictEqual(M.projectStatus(dataFor('state')).key,'healthy');
    assert.strictEqual(M.projectStatus(dataFor('tastemake')).key,'healthy');
    assert.strictEqual(M.projectStatus(dataFor('authority-lab')).label,'Healthy on what\u2019s measured');
  });
  for(const id of ['state','tastemake','narc','authority-lab']){
    await check('PH-03: '+id+' with no Vercel status is not Healthy on the card or the Overview',()=>{
      const data=dataFor(id,{delivery:deliveryWith([],project(id))});
      assert.strictEqual(data.delivery.vercel.label,'No Vercel status found');
      const status=M.projectStatus(data),overall=M.overallAttention(data);
      assert.deepStrictEqual([status.key,status.label],['watch','Watch']);
      assert.strictEqual(overall.title,'Deployment status is not connected');
      assert.doesNotMatch(status.label+' '+overall.title+' '+overall.detail,/healthy/i);
      const card=M.cardMarkup(data,true);
      assert.match(card,/Deployment status is not connected/);
      assert.doesNotMatch(card,/Healthy|No current product-quality action|No delivery or runtime problems/);
      // The Overview banner lists it, so it cannot say "Everything looks healthy right now".
      const actionable=M.attentionItems(data).filter(item=>item.kind!=='good');
      assert.deepStrictEqual(actionable.map(item=>item.title),['Deployment status is not connected']);
      // And it agrees with the Releases tab, which already said the release could not be confirmed.
      assert.strictEqual(M.releaseReadiness(data).label,'Unknown');
    });
  }
  await check('PH-03: a skipped build is not Healthy either',()=>{
    const data=dataFor('state',{delivery:deliveryWith([skippedBuild('state'),built('ai-learning')],state)});
    assert.strictEqual(M.projectStatus(data).key,'watch');
    assert.match(M.overallAttention(data).title,/skipped the build/);
  });
  await check('PH-03: a Cloudflare project keeps its own wording, and a failed load still reads Incomplete',()=>{
    const rewind=project('please-rewind');
    const cloudflare={...M.emptyProjectData(rewind),fresh:true,delivery:deliveryWith([],rewind)};
    assert.strictEqual(M.projectStatus(cloudflare).label,'Live \u00b7 limited monitoring');
    const failed=dataFor('tastemake',{delivery:null,failures:[{label:'Delivery',reason:'request timed out'}]});
    assert.strictEqual(M.projectStatus(failed).key,'incomplete');
  });

  // ---- PH-04: a production outage is always shown, and leads ----
  const OUTAGE='Production service is unavailable';
  const backendDown=()=>({render:{configured:true,environments:{production:{ok:false,status:502}}}});
  const failedCheck=forProject=>deliveryWith([built(forProject.vercelProject||'app')],forProject,{check_runs:[{name:'python',conclusion:'failure',completed_at:'2026-12-21T05:10:00Z'}]});
  // A State behavior change after the runs makes the eval results stale: a Watch item.
  const staleQuality=()=>({...goodQuality(),behaviorUpdatedAt:'2026-12-22T01:00:00Z'});
  const titles=data=>M.attentionItems(data).filter(item=>item.kind!=='good').map(item=>item.title);
  await check('PH-04: an outage on its own reads as before',()=>{
    const data=dataFor('state',{platform:backendDown()});
    assert.strictEqual(M.projectStatus(data).label,'Needs attention');
    assert.strictEqual(M.overallAttention(data).title,OUTAGE);
    assert.deepStrictEqual(titles(data),[OUTAGE]);
  });
  await check('PH-04: an outage behind stale evals reads Needs attention, not Watch, and is listed first',()=>{
    const data=dataFor('state',{platform:backendDown(),quality:staleQuality()});
    assert.strictEqual(M.qualityAttention(data.quality,data).title,'AI evals need to be rerun');
    assert.deepStrictEqual([M.projectStatus(data).key,M.projectStatus(data).label],['action','Needs attention']);
    assert.strictEqual(M.overallAttention(data).title,OUTAGE);
    assert.match(M.cardMarkup(data,true),/Production service is unavailable/);
    assert.deepStrictEqual(titles(data),[OUTAGE,'AI evals need to be rerun']);
    assert.strictEqual(M.operationalNextDecision(data),'Confirm user impact and assign the infrastructure response.');
  });
  await check('PH-04: an outage beside a failed release check is on the card and in the Overview list',()=>{
    const data=dataFor('state',{platform:backendDown(),delivery:failedCheck(state)});
    assert.strictEqual(M.overallAttention(data).title,OUTAGE);
    assert.match(M.cardMarkup(data,true),/Production service is unavailable/);
    assert.deepStrictEqual(titles(data),[OUTAGE,'A release check failed']);
  });
  await check('PH-04: an outage is listed beside a live deployment incident too',()=>{
    const activity={available:true,deployments:{recent_failures:[{id:'dpl_1',message:'Build failed',created_at:'2026-12-21T05:00:00Z',recovered:false}]},runtime:{issues:[]}};
    const data=dataFor('state',{platform:backendDown(),activity});
    assert.strictEqual(M.overallAttention(data).title,OUTAGE);
    assert.deepStrictEqual(titles(data),[OUTAGE,'Release blocked · production unaffected']);
  });
  await check('PH-04: a failed release check is not hidden behind a quality item that only reads Watch',()=>{
    const narc=project('narc');
    const watch={attention:[{kind:'warn',title:'First-run playtest is pending',nextAction:'Run the first-run playtest.'}]};
    const data=dataFor('narc',{externalQuality:watch,delivery:failedCheck(narc)});
    assert.deepStrictEqual([M.projectStatus(data).key,M.overallAttention(data).title],['action','A release check failed']);
    assert.deepStrictEqual(titles(data),['A release check failed','First-run playtest is pending']);
    // The next step follows the item the page leads with, and the Releases tab agrees.
    assert.match(M.operationalNextDecision(data),/retry the failed release/);
    assert.strictEqual(M.deliveryAttentionForData(data).kind,'bad');
    // Without the failed check the Watch item reads as before.
    const watchOnly=dataFor('narc',{externalQuality:watch});
    assert.deepStrictEqual([M.projectStatus(watchOnly).key,M.operationalNextDecision(watchOnly)],['watch','Run the first-run playtest.']);
    assert.deepStrictEqual(titles(watchOnly),['First-run playtest is pending']);
  });
  await check('PH-04: a quality item that needs attention still leads a failed release check',()=>{
    const failing=goodQuality();
    failing.review={...failing.review,high_severity_failures:1,overall_pass_rate:0.9375,interpretation_accuracy:0.9375,failure_details:[{scenario_id:'review_direct_reversal',severity:'high',failed_checks:['interpretation']}]};
    const data=dataFor('state',{quality:failing,delivery:failedCheck(state)});
    assert.match(M.overallAttention(data).title,/high-severity AI scenario needs review/);
    assert.strictEqual(titles(data).length,2);
    assert.strictEqual(titles(data)[1],'A release check failed');
    assert.match(M.operationalNextDecision(data),/Review the failed high-severity scenarios/);
  });

  // ---- PH-05: the runtime card agrees with the Overview when the backend check did not load ----
  await check('PH-05: a backend check that failed to load reads "Couldn\u2019t check", never Healthy',()=>{
    const data=dataFor('state',{platform:{},failures:[{label:'Production backend',reason:'request failed'}]});
    assert.strictEqual(data.delivery.vercel.kind,'good','the Vercel deploy is healthy, which used to be read as the runtime');
    const runtime=M.productionRuntime(data);
    assert.deepStrictEqual([runtime.kind,runtime.label],['unknown','Couldn\u2019t check']);
    assert.match(runtime.detail,/production backend check did not load \(request failed\)/);
    assert.doesNotMatch(runtime.label+' '+runtime.detail,/healthy|is deployed/i);
    // The Overview's line for the same state, which the card now agrees with.
    assert.strictEqual(M.overallAttention(data).title,'Couldn\'t check: Production backend (request failed)');
    assert.strictEqual(M.projectStatus(data).key,'incomplete');
  });
  await check('PH-05: while the backend check is still loading, the runtime is not called Healthy',()=>{
    const data=dataFor('state',{platform:{},pending:new Set(['Production backend'])});
    assert.deepStrictEqual([M.productionRuntime(data).kind,M.productionRuntime(data).label],['unknown','Checking\u2026']);
  });
  await check('PH-05: a backend that answered, and projects with no backend check, read as before',()=>{
    assert.strictEqual(M.productionRuntime(dataFor('state')).detail,'Production is responding normally.');
    assert.strictEqual(M.productionRuntime(dataFor('state',{platform:backendDown()})).label,'Unavailable');
    // Data loaded before a failed refresh is still shown (the page marks it as previously loaded).
    assert.strictEqual(M.productionRuntime(dataFor('state',{failures:[{label:'Production backend',reason:'request failed'}]})).label,'Healthy');
    assert.strictEqual(M.productionRuntime(dataFor('tastemake')).detail,'The latest production release is deployed.');
  });

  console.log(`\n${pass} passed, ${fail} failed`);
  if(fail)process.exit(1);
})();
