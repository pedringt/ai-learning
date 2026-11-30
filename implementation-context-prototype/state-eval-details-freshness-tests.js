// #718 (Nov 30): /state-evals listed a stale run's failures as current ("Failed scenarios — Start here … latest recorded
// run") while Project Health had already relabelled them historical. The page now reads the same GitHub dates and calls
// Project Health's staleFailureContext. Paige's wording when the dates can't load: "Couldn't check whether these results
// are current." Runs the page's own inline script against stubbed responses. No model calls, no network.
process.env.TZ='America/Los_Angeles';
const assert=require('assert');
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'state-evals.html'),'utf8');
const catalog=require('../state-eval-catalog.js');
const model=require('../project-health-model.js');

let pass=0,fail=0;
async function check(name,fn){try{await fn();pass++;console.log('✓',name);}catch(error){fail++;console.error('✗',name,'\n ',error.message);}}

const inline=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const pageScript=inline[inline.length-1];
function element(id){
  return {id,innerHTML:'',textContent:'',hidden:false,dataset:{},
    classList:{toggle(){},add(){},remove(){}},setAttribute(){},addEventListener(){},
    querySelectorAll(){return [];},scrollIntoView(){}};
}
const json=body=>Promise.resolve({ok:true,json:()=>Promise.resolve(body)});
async function renderPage(quality,github){
  const ids=['catalogScenarioCount','scenarioCount','scenarioList','suiteIntro','reviewSummary','askSummary','failurePanel','failureHeading','failureCopy','failureFreshness','failureList','runHistory'];
  const els=Object.fromEntries(ids.map(id=>[id,element(id)]));
  const tabs=['review','ask'].map(suite=>Object.assign(element('tab-'+suite),{dataset:{suite}}));
  const document={getElementById:id=>els[id]||null,querySelectorAll:selector=>selector==='[data-suite]'?tabs:[],querySelector:()=>null};
  const window={STATE_EVAL_CATALOG:catalog,PROJECT_HEALTH_MODEL:model};
  const requested=[];
  const fetch=url=>{
    requested.push(url);
    if(url.startsWith('/api/project-health-state-quality'))return json(quality);
    if(url.startsWith('/api/project-health-github'))return github();
    return Promise.reject(new Error('unexpected '+url));
  };
  vm.runInNewContext(pageScript,{window,document,fetch,location:{search:''},URLSearchParams,CSS:{escape:value=>value},console});
  for(let i=0;i<8;i++)await new Promise(resolve=>setImmediate(resolve));
  return {els,requested};
}

// A run after the fixed contract date, with one failure.
const RUN_AT='2026-11-24 18:02:11';
const review={suite:'review_interpretation',total:16,errors:0,high_severity_failures:1,interpretation_accuracy:15/16,created_at:RUN_AT,scoring_version:'review-16-d8144c2649c8',
  failure_details:[{scenario_id:'review_direct_reversal',category:'direct_reversal',severity:'high',expected:'update_state',observed:'update_state | proposed State: Password-reset tickets are approved for automation.',failed_checks:['interpretation'],failed_items:[]}]};
const ask={suite:'ask_quality',total:13,errors:0,high_severity_failures:0,ask_grounding:1,overall_pass_rate:1,created_at:RUN_AT,scoring_version:'ask-13-64bf070e1bdb',failure_details:[]};
const quality={controlled_evals:{latest_review_interpretation:review,latest_ask_quality:ask,recent:[review,ask]}};
const github=(updatedAt,contractUpdatedAt='2026-11-01T00:00:00Z')=>()=>json({project:'state',environment:'production',evalBehavior:{ok:true,value:{sha:'abc1234',updatedAt,contractUpdatedAt}}});
const UNKNOWN='Couldn’t check whether these results are current.';

(async()=>{
  await check('the page asks for the same production GitHub summary Project Health reads',async()=>{
    const {requested}=await renderPage(quality,github('2026-11-20T00:00:00Z'));
    assert.ok(requested.includes('/api/project-health-github?project=state&env=production'),requested.join(', '));
  });

  await check('stale: State behavior changed after the run, so the failures get Project Health’s historical heading, pill and note',async()=>{
    const {els}=await renderPage(quality,github('2026-11-26T09:00:00Z'));
    const expected=model.staleFailureContext({project:{quality:'state'},quality:{review,ask,behaviorUpdatedAt:'2026-11-26T09:00:00Z',contractUpdatedAt:'2026-11-01T00:00:00Z'}});
    assert.ok(expected,'the model calls this run stale');
    assert.strictEqual(els.failurePanel.hidden,false);
    assert.strictEqual(els.failureHeading.textContent,'Failed in the previous run');
    assert.strictEqual(els.failureCopy.textContent,expected.note);
    assert.match(els.failureCopy.textContent,/^Historical: recorded .*Not treated as a current product failure\.$/);
    assert.doesNotMatch(els.failureCopy.textContent,/Start here/);
    assert.ok(els.failureList.innerHTML.includes('<span class="historical">Failed in previous run</span>'),els.failureList.innerHTML.slice(0,400));
    assert.strictEqual(els.failureFreshness.hidden,true);
  });

  await check('stale: an eval-contract change after the run also makes the failures historical',async()=>{
    const {els}=await renderPage(quality,github('2026-11-20T00:00:00Z','2026-11-27T00:00:00Z'));
    assert.strictEqual(els.failureHeading.textContent,'Failed in the previous run');
  });

  await check('fresh: nothing changed since the run, so the failures stay current with the usual heading',async()=>{
    const {els}=await renderPage(quality,github('2026-11-20T00:00:00Z'));
    assert.strictEqual(els.failureHeading.textContent,'Failed scenarios');
    assert.strictEqual(els.failureCopy.textContent,'Start here. These are the scenarios that failed in the latest recorded AI eval run.');
    assert.ok(!els.failureList.innerHTML.includes('historical'),'no historical pill');
    assert.ok(els.failureList.innerHTML.includes('review_direct_reversal'));
    assert.strictEqual(els.failureFreshness.hidden,true);
    assert.strictEqual(els.failureFreshness.textContent,'');
  });

  for(const [name,response] of [
    ['the GitHub request fails',()=>Promise.reject(new Error('network'))],
    ['the GitHub request returns an error status',()=>Promise.resolve({ok:false,status:502,json:()=>Promise.resolve({})})],
    ['the behavior lookup inside the summary failed',()=>json({evalBehavior:{ok:false,status:502,detail:'GitHub request failed'}})],
    ['the behavior lookup found no date',()=>json({evalBehavior:{ok:true,value:null}})]
  ]){
    await check('freshness unknown ('+name+'): the failures show with Paige’s fallback line, not as definitely current',async()=>{
      const {els}=await renderPage(quality,response);
      assert.strictEqual(els.failurePanel.hidden,false);
      assert.strictEqual(els.failureFreshness.hidden,false);
      assert.strictEqual(els.failureFreshness.textContent,UNKNOWN);
      assert.ok(els.failureList.innerHTML.includes('review_direct_reversal'),'the failures stay listed for diagnosis');
      assert.ok(els.reviewSummary.innerHTML.includes('15/16'),'the summary still loads');
      assert.strictEqual(els.failureCopy.textContent,'These are the scenarios that failed in the latest recorded AI eval run.','no "Start here." when freshness is unknown (Paige, Nov 30)');
    });
  }

  await check('the page markup has the fallback slot and the heading/copy hooks the script fills',()=>{
    assert.match(html,/<h2 id="failureHeading">Failed scenarios<\/h2>/);
    assert.match(html,/<p class="panel-copy" id="failureCopy">/);
    assert.match(html,/<p class="freshness-note" id="failureFreshness" hidden><\/p>/);
  });

  console.log(`\n${pass} passed, ${fail} failed`);
  if(fail)process.exit(1);
})();
