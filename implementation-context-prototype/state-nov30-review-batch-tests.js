// Nov 30 production-review batch (#741 #742 #747 #748 #749 #751 #746): Paige's triage decisions, pinned so they
// don't quietly regress. No network, no model calls.
const fs=require('fs'), vm=require('vm'), path=require('path');
const dir=__dirname;
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');

const stub={innerHTML:'',hidden:true,classList:{toggle(){},add(){},remove(){}},setAttribute(){},addEventListener(){},querySelector(){return null},querySelectorAll(){return []},focus(){}};
const document={title:'State',getElementById(id){return stub},querySelectorAll(){return []},querySelector(){return null},addEventListener(){},body:stub,contains(){return true},activeElement:null};
const context={window:{},document,navigator:{clipboard:{writeText(){}}},location:{protocol:'file:',search:''},requestAnimationFrame(fn){fn()},HTMLElement:function(){},console,setTimeout,URLSearchParams,history:{replaceState(){}}};
vm.createContext(context);
for(const f of ['context-data.js','context-notes-view.js','context-open-items-view.js','context-project-view.js','context-backend-sync.js']) vm.runInContext(read(f),context);
context.window.STATE_API=null;
for(const f of ['context-app-dialogs.js','context-app-navigation.js','context-app-hydration.js','context-app-review-actions.js','context-app.js']) vm.runInContext(read(f),context);
const api=context.window.STATE_ASK_TEST_API;
const SYNC=context.window.STATE_BACKEND_SYNC;

let pass=0,fail=0;
function check(name,ok,detail=''){if(ok){pass++;console.log('✓',name)}else{fail++;console.error('✗',name,detail)}}

// #748: the fallback source label is sentence case, like the hand-written ones.
check('#748 unknown source labels are sentence case',SYNC.sourceLabel('project_note')==='Project note'&&SYNC.sourceLabel('vendor_email')==='Vendor email',`${SYNC.sourceLabel('project_note')} / ${SYNC.sourceLabel('vendor_email')}`);
check('#748 hand-written labels are unchanged',SYNC.sourceLabel('demo_seed')==='Project note'&&SYNC.sourceLabel('manual_note')==='Project update'&&SYNC.sourceLabel('slack')==='Slack');
check('#748 a missing source still reads "Note"',SYNC.sourceLabel('')==='Note'&&SYNC.sourceLabel(undefined)==='Note');

// #751: Add Evidence submit is disabled until there is a note.
check('#751 empty Add Evidence dialog starts with submit disabled',/data-action="save-info" disabled>Add Evidence<\/button>/.test(api.addDialogHtml()));
check('#751 whitespace-only prefill keeps submit disabled',/data-action="save-info" disabled>/.test(api.addDialogHtml('   ')));
check('#751 a prefilled note starts with submit enabled',/data-action="save-info">Add Evidence<\/button>/.test(api.addDialogHtml('A real finding.')));
const app=read('context-app.js');
check('#751 typing in the note re-checks the submit button',/if\(e\.target\.id==='addInfoText'\) syncEvidenceSubmit\(\);/.test(app));
check('#751 example chips re-check the submit button after filling the note',/t\.setSelectionRange\(t\.value\.length,t\.value\.length\);syncEvidenceSubmit\(\);/.test(app));

// #742: Workspace has no stage line, cold or after hydration.
stub.innerHTML='';
api.state.data.knowledge=[{id:'k-stage',title:'Project stage',state:'current',statement:'Late discovery is nearly complete.'}];
try{api.renderOverview()}catch(e){}
check('#742 Workspace renders no stage line even when the stage fact is loaded',stub.innerHTML.includes('<h1>Workspace</h1>')&&!stub.innerHTML.includes('overview-stage')&&!stub.innerHTML.includes('Late discovery'),stub.innerHTML.slice(0,300));
check('#742 hydration no longer patches a stage line',!/overview-stage/.test(read('context-app-hydration.js'))&&!/workspaceStageHtml|currentProjectStage/.test(app));

// #749: one visible h1 per view, per-view tab titles, skip link, favicon.ico.
const index=read('index.html');
check('#749 index.html has no visually hidden h1 (the view heading is the h1)',!/<h1 class="visually-hidden"/.test(index));
for(const [f,heading] of [['context-app.js','Workspace'],['context-project-view.js','Current State'],['context-open-items-view.js','Open Items'],['context-notes-view.js','Notes'],['context-app.js','History'],['context-settings.js','Settings']])
  check(`#749 ${heading} view heading is an h1`,read(f).includes(`<h1>${heading}</h1>`));
const nav=read('context-app-navigation.js');
check('#749 the tab title names the view',/document\.title=viewTitle\?`\$\{viewTitle\} · State`:'State'/.test(nav)&&/'open-items':'Open Items'/.test(nav));
check('#749 skip link is the first thing in the body',/<body>\s*<a class="skip-link" href="#viewRoot" data-action="skip-to-content">Skip to main content<\/a>/.test(index));
check('#749 skip link focuses the view heading without changing the hash route',/skip-to-content[\s\S]{0,200}e\.preventDefault\(\);[\s\S]{0,200}#viewRoot h1/.test(read('context-layout.js')));
check('#749 favicon.ico ships with the app',fs.existsSync(path.join(dir,'favicon.ico'))&&fs.statSync(path.join(dir,'favicon.ico')).size>500);
check('#749 favicon.ico is not excluded from the deploy',!/\.ico/.test(read('.vercelignore')));

// #741 / #747: CSS decisions.
const v3=read('state-v3.css'), appCss=read('state-app.css');
check('#741 small section headings use lighter tracking and some word space',/\.settings-section h3\{letter-spacing:-\.015em!important;word-spacing:\.08em!important\}/.test(v3)&&/open-items-section-title,/.test(v3.slice(v3.indexOf('#741'))));
check('#747 phone tap areas for text links are 44px tall',/details\.reasoning>summary::after\{content:"";position:absolute;left:0;right:0;top:50%;height:max\(100%,44px\)/.test(appCss));

// #746: Slack channels only while connected (or when the connection check failed and State can't tell).
const settingsCtx={window:{},document:{getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},dispatchEvent(){}},console,setTimeout,CustomEvent:function(){}};
vm.createContext(settingsCtx); vm.runInContext(read('context-settings.js'),settingsCtx);
const visible=settingsCtx.window.STATE_SETTINGS_VIEW.slackChannelsVisible;
check('#746 channels hidden while Slack is not connected',visible({loading:false,healthFailed:false,health:{connected:false}})===false);
check('#746 channels hidden while still loading',visible({loading:true,healthFailed:false,health:null})===false);
check('#746 channels shown when Slack is connected',visible({loading:false,healthFailed:false,health:{connected:true}})===true);
check('#746 channels shown when the connection check failed',visible({loading:false,healthFailed:true,health:null})===true);

// #750: the Blockers card lists blocking Questions (max 3), with "Blocks:" only when recorded.
const qs=n=>Array.from({length:n},(_,i)=>({id:`q${i}`,text:`Question ${i}?`,status:'open',blocking:true,blocks:i===1?null:`Thing ${i}`,backendManaged:true}));
const blockersCard=list=>{api.state.data.questions=list;return api.intentAskHtml({kind:'blockers'})};
let card=blockersCard(qs(0));
check('#750 zero blockers: no list, still says none',!card.includes('ask-routing-list')&&card.includes('0 questions are blocking progress.'),card);
card=blockersCard(qs(1));
check('#750 one blocker is named and opens its Question',card.includes('1 question is blocking progress.')&&card.includes('data-action="open-question" data-question-id="q0">Question 0?</button>')&&card.includes('Blocks: Thing 0'),card);
card=blockersCard(qs(3));
check('#750 three blockers all listed, no "more" line',(card.match(/ask-routing-item/g)||[]).length===3&&!card.includes('more in Open Items'));
check('#750 a blocker with nothing recorded shows just the question',/Question 1\?<\/button><\/li>/.test(card));
card=blockersCard(qs(5));
check('#750 more than 3: lists 3, then "+ 2 more in Open Items"',(card.match(/ask-routing-item/g)||[]).length===3&&card.includes('+ 2 more in Open Items'));
check('#750 non-blocking Questions are not listed',!blockersCard([...qs(1),{id:'qx',text:'Not blocking?',status:'open',blocking:false,backendManaged:true}]).includes('Not blocking?'));

// #743: the bulk bar explains that concerns aren't included.
check('#743 bulk bar notes that concerns are decided one by one',read('context-open-items-view.js').includes("reviews.some(r=>r.reviewType==='state_at_risk')?'<p class=\"review-bulk-note\">Concerns aren’t included. Open each one to decide.</p>'"));

// #732: at 1024px and below the Ask button hides while scrolling down, never above 1024px, and shows on focus.
const polish=read('context-product-polish.js');
check('#732 hide-on-scroll only applies at 1024px and below',/matchMedia\?\.\('\(max-width:1024px\)'\)/.test(polish)&&/\.is-scroll-hidden\{transform:translateY\(calc\(100% \+ 40px\)\)!important;opacity:0!important;pointer-events:none!important\}/.test(v3)&&v3.lastIndexOf('@media (max-width:1024px)')>v3.indexOf('#732'));
check('#732 scrolling up or reaching the end brings it back',/setLauncherScrollHidden\(delta>0&&y>80&&!nearEnd\)/.test(polish));
check('#732 keyboard focus always reveals it',/focusin[\s\S]{0,80}askStateLauncher'\)setLauncherScrollHidden\(false\)/.test(polish)&&/!launcher\.contains\(document\.activeElement\)/.test(polish));

console.log(`\n${pass} passed, ${fail} failed`);
if(fail) process.exitCode=1;
