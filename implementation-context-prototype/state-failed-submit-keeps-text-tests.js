// Dec 21 QA, D-01 / E-02: the Add Evidence dialog reopened after a submit that did not go through. The browser test
// (state-project-complete/test_failed_submit_keeps_text_browser.py) covers the flow; these pin the dialog's markup.
// No network, no model calls.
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

let pass=0,fail=0;
function check(name,ok,detail=''){if(ok){pass++;console.log('✓',name)}else{fail++;console.error('✗',name,detail)}}

const plain=api.addDialogHtml();
check('an ordinary Add Evidence dialog shows no failure note',!plain.includes('role="alert"'),plain);

const reopened=api.addDialogHtml('Budget is <b>$40k</b> & "final".',{error:'This didn’t go through. <script>x</script>'});
check('the reopened dialog shows the reason as an alert',/<p class="dialog-field-error" role="alert">This didn’t go through\. &lt;script&gt;x&lt;\/script&gt;<\/p>/.test(reopened),reopened);
check('the typed note is back in the box, escaped',reopened.includes('aria-label="Evidence" placeholder="Paste a finding, decision, meeting update, or other project information...">Budget is &lt;b&gt;$40k&lt;/b&gt; &amp; &quot;final&quot;.</textarea>'),reopened);
check('the submit button is ready to send it again',/data-action="save-info">Add Evidence<\/button>/.test(reopened),reopened);
check('the reason sits above the box, not after the buttons',reopened.indexOf('role="alert"')<reopened.indexOf('<textarea'),reopened);

const changed=api.addDialogHtml('note',{description:'What changed or what is incorrect?',error:'This didn’t go through.'});
check('a reopened "Something changed?" dialog keeps its own description',changed.includes('What changed or what is incorrect?')&&changed.includes('role="alert"'),changed);

const app=read('context-app.js');
check('Add Evidence hands its text back to the dialog on failure',/catch\(e\)\{ await showAnalysisFailure\(e,\{retry:note=>reopenAddDialog\(text,note\)\}\); \}/.test(app));
check('answering a Question hands its text back to its dialog on failure',/retry:note=>showDialog\(answerQuestionDialogHtml\(q,text,note\)\)/.test(app));
check('a note the server saved still gets "Saved, but not analyzed" before any reopen',app.indexOf("if(error?.evidenceId){")<app.indexOf('if(retry&&!error?.projectUnavailable)')&&app.indexOf("if(error?.evidenceId){")>app.indexOf('async function showAnalysisFailure'));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
