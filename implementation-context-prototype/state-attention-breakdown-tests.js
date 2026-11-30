// Regression coverage for a real bug found in live testing (2026-09-07):
// Workspace's "Needs your attention" breakdown line said "N blocking
// questions" using the full uncapped blockers count, while the attention
// list underneath only ever renders up to 2 rows total (reviews claim
// those slots first) -- so the heading could claim 3 blocking questions
// while showing 0 or 1. Fixed in workspaceAttentionHtml() (context-app.js)
// to describe exactly what's rendered, with an explicit "+N more in Open
// Items" note when items are truncated, instead of a silent mismatch.
const fs=require('fs'), vm=require('vm'), path=require('path');
const dir=__dirname;

const stub={innerHTML:'',hidden:true,classList:{toggle(){},add(){},remove(){}},setAttribute(){},addEventListener(){},querySelector(){return null},querySelectorAll(){return []}};
const badge={textContent:'',hidden:true,setAttribute(){}};
const document={getElementById(id){return stub},querySelectorAll(sel){return String(sel).includes('#openItemsActionCount')?[badge]:[]},querySelector(){return null},addEventListener(){},body:stub,contains(){return true},activeElement:null};

const context={window:{},document,navigator:{clipboard:{writeText(){}}},location:{protocol:'file:',search:''},requestAnimationFrame(fn){fn()},HTMLElement:function(){},console,setTimeout,URLSearchParams,history:{replaceState(){}}};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(dir,'context-data.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(dir,'context-notes-view.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(dir,'context-open-items-view.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(dir,'context-project-view.js'),'utf8'),context);
vm.runInContext(fs.readFileSync(path.join(dir,'context-backend-sync.js'),'utf8'),context);
context.window.STATE_API=null;
for(const file of ['context-app-dialogs.js','context-app-navigation.js','context-app-hydration.js','context-app-review-actions.js','context-app.js']) vm.runInContext(fs.readFileSync(path.join(dir,file),'utf8'),context);
const api=context.window.STATE_ASK_TEST_API;

let pass=0,fail=0;
function check(name,ok,detail=''){if(ok){pass++;console.log('✓',name)}else{fail++;console.error('✗',name,detail)}}

function countOccurrences(html,className){
  return (html.match(new RegExp(`class="attention-item [^"]*${className}`,'g'))||[]).length;
}

// V3.1 (#729, DEC-035): three count tiles carry the totals, and "Next in line" shows up to 3 rows with one kept for a
// blocking Question when there is one. The 2026-09-07 bug (a breakdown claiming totals the rows did not show) is
// guarded by labelling the rows "Next in line" and putting every total in a tile that matches the header.
const tileCount=(html,kind)=>{const m=html.match(new RegExp(`attention-tile ${kind}(?: is-zero)?"><span class="attention-tile-label">[^<]*</span><strong class="attention-tile-count">(\\d+)</strong>`));return m?Number(m[1]):null;};
const rowKinds=html=>[...html.matchAll(/class="attention-item (review|recheck|blocker)"/g)].map(m=>m[1]);

// 3 blocking questions, 0 Reviews: all three fit in the 3 rows.
api.state.data.reviews=[];
api.state.data.questions=[1,2,3].map(i=>({id:`q-${i}`,status:'open',blocking:true,text:`Blocker ${i}`,blocks:'launch'}));
api.state.result=null;
api.renderOverview();
let html=stub.innerHTML;
check('at most 3 rows, and 3 blocking questions fill them', rowKinds(html).join()==='blocker,blocker,blocker', rowKinds(html).join());
check('the blocking tile counts all 3', tileCount(html,'blocker')===3, html);
check('rows are labelled "Next in line", not presented as the total', html.includes('>Next in line<'), html);
check('the old breakdown line is gone', !html.includes('more in Open Items') && !html.includes('attention-intro-text'), html);

// 2 Reviews + 1 blocker: the blocker keeps its slot (the old 2-row list pushed it out).
api.state.data.reviews=[{id:'r-1',status:'pending',summary:'Review one'},{id:'r-2',status:'pending',summary:'Review two'}];
api.state.data.questions=[{id:'q-1',status:'open',blocking:true,text:'Blocker one',blocks:'launch'}];
api.renderOverview();
html=stub.innerHTML;
check('2 Reviews and 1 blocking question all render', rowKinds(html).join()==='review,review,blocker', rowKinds(html).join());

// Many Reviews and blockers: 2 Reviews + 1 blocking Question, the Northstar shape in DEC-035.
api.state.data.reviews=[1,2,3,4,5].map(i=>({id:`r-${i}`,status:'pending',summary:`Review ${i}`}));
api.state.data.questions=[1,2].map(i=>({id:`q-${i}`,status:'open',blocking:true,text:`Blocker ${i}`,blocks:'launch'}));
api.renderOverview();
html=stub.innerHTML;
check('with more than fit, one row is kept for a blocking Question', rowKinds(html).join()==='review,review,blocker', rowKinds(html).join());
check('tiles give the full totals: 5 Reviews, 2 blocking', tileCount(html,'review')===5 && tileCount(html,'blocker')===2, html);

// No blocking Questions: Reviews may use all 3 rows.
api.state.data.questions=[];
api.renderOverview();
html=stub.innerHTML;
check('with no blocker, Reviews fill all 3 rows', rowKinds(html).join()==='review,review,review', rowKinds(html).join());
check('the blocking tile says 0 rather than disappearing', tileCount(html,'blocker')===0, html);
check('a zero tile is marked so it is not shown as needing a person (R4)', html.includes('attention-tile blocker is-zero'), html);

// #685 (prod QA, Nov 16): the Workspace said "10 items are waiting on you" while the Open Items badge said 11,
// because the Workspace left out the bundled DEC-026 re-check entry. Both must count the same things.
const flagged=(id,needsRecheck)=>({id,state:'current',projectArea:'workflow',areaName:'Scope',areaSortOrder:10,title:id,statement:id,needsRecheck});
function workspaceTotal(){api.renderOverview();const m=stub.innerHTML.match(/(\d+) items? (?:is|are) waiting on you/);return m?Number(m[1]):0;}
function navTotal(){api.updateNav();return Number(badge.textContent||0);}
const manyReviews=[1,2,3,4,5,6,7].map(i=>({id:`r-${i}`,status:'pending',summary:`Review ${i}`}));
const threeBlockers=[1,2,3].map(i=>({id:`q-${i}`,status:'open',blocking:true,text:`Blocker ${i}`,blocks:'launch'}));
for(const [label,reviews,questions,knowledge] of [
  ['Northstar shape: 7 Reviews, 2 items to re-check, 3 blockers',manyReviews,threeBlockers,[flagged('a',true),flagged('b',true),flagged('c',false)]],
  ['no re-check items',manyReviews,threeBlockers,[flagged('c',false)]],
  ['re-check only',[],[],[flagged('a',true)]],
  ['1 Review, re-check, 1 blocker',[manyReviews[0]],[threeBlockers[0]],[flagged('a',true)]],
]){
  api.state.data.reviews=reviews;api.state.data.questions=questions;api.state.data.knowledge=knowledge;
  const w=workspaceTotal(), n=navTotal();
  check(`Workspace count equals the Open Items badge (${label})`, w===n, `workspace ${w}, badge ${n}`);
}
api.state.data.reviews=manyReviews;api.state.data.questions=threeBlockers;api.state.data.knowledge=[flagged('a',true),flagged('b',true)];
check('Northstar shape counts 11, the re-check entry as one', workspaceTotal()===11, stub.innerHTML);
api.state.data.reviews=[];api.state.data.questions=[];api.state.data.knowledge=[flagged('a',true)];
api.renderOverview();html=stub.innerHTML;
check('a re-check alone is not "You\'re caught up"; it renders a row that opens the filtered Current State',
  !html.includes("You're caught up") && /class="attention-item recheck" data-action="open-recheck-items"/.test(html) && /1 item is waiting on you/.test(html), html);
api.state.data.reviews=[manyReviews[0]];api.state.data.questions=[threeBlockers[0]];api.state.data.knowledge=[flagged('a',true),flagged('b',true)];
api.renderOverview();html=stub.innerHTML;
check('the re-check row sits after the Reviews and before blocking questions',
  rowKinds(html).join()==='review,recheck,blocker', rowKinds(html).join());
check('the re-check tile counts the bundled entry once and names how many items it covers',
  tileCount(html,'recheck')===1 && html.includes('covering 2 Current State items'), html);
check('the three tiles add up to the header total',
  (tileCount(html,'review')+tileCount(html,'recheck')+tileCount(html,'blocker'))===workspaceTotal(), html);

console.log(`\n${pass} passed, ${fail} failed`);
if(fail) process.exit(1);
