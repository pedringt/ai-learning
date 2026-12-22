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

  console.log(`\n${pass} passed, ${fail} failed`);
  if(fail)process.exit(1);
})();
