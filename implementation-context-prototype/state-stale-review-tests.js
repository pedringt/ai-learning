// Dec 21 QA, E-04: a Review whose Current State item changed or was removed after the change was proposed can never
// be applied (the server refuses it: stale proposals fail closed). The card used to offer Update and Adjust anyway
// and each answered "State item state_… changed after interpretation; refresh and review again" for ever. It now says
// what happened and blocks them, as a Review with no recorded source does; "Keep Current State as is" still closes it.
// No network, no model calls.
const fs=require('fs'), vm=require('vm'), path=require('path');
const dir=__dirname;
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');

const stub={innerHTML:'',hidden:true,classList:{toggle(){},add(){},remove(){}},setAttribute(){},addEventListener(){},querySelector(){return null},querySelectorAll(){return []}};
const document={getElementById(id){return stub},querySelectorAll(){return []},querySelector(){return null},addEventListener(){},body:stub,contains(){return true},activeElement:null};
const context={window:{},document,navigator:{clipboard:{writeText(){}}},location:{protocol:'file:',search:''},requestAnimationFrame(fn){fn()},HTMLElement:function(){},console,setTimeout,URLSearchParams,history:{replaceState(){}}};
vm.createContext(context);
for(const file of ['context-data.js','context-notes-view.js','context-open-items-view.js','context-project-view.js','context-backend-sync.js']) vm.runInContext(read(file),context);
context.window.STATE_API=null;
for(const file of ['context-app-dialogs.js','context-app-navigation.js','context-app-hydration.js','context-app-review-actions.js','context-app.js']) vm.runInContext(read(file),context);
const api=context.window.STATE_ASK_TEST_API;
const openItems=context.window.STATE_OPEN_ITEMS_VIEW;

let pass=0,fail=0;
function check(name,ok,detail=''){if(ok){pass++;console.log('✓',name)}else{fail++;console.error('✗',name,detail)}}
const btn=(html,action)=>(html.match(new RegExp(`<button[^>]*data-action="${action}"[^>]*>`))||[''])[0];
const note=html=>(html.match(/<p class="review-blocked-note"[^>]*>[\s\S]*?<\/p>/)||[''])[0];

const review={
  id:'r-training', review_type:'proposed_update',
  decision_question:'Should training move to one week before launch?', why_consequential:'It changes what the project treats as true.',
  proposals:[{id:'p1',state_item_id:'state_dc54b7c2045e',operation:'update',expected_state_version:1,status:'pending',proposed_statement:'Training runs one week before launch.',rationale:'The note says so.'}],
  affected_state_items:[{id:'state_dc54b7c2045e',topic:'Training',statement:'Training runs two weeks before launch.',version:2,status:'active'}],
  evidence_content:'Training moves to one week before launch.',
  evidence_items:[{id:'e1',content:'Training moves to one week before launch.',source_type:'manual_note',source_name:null,submitted_at:'2026-12-21'}],
};
const card=extra=>openItems.reviewCard(api.mapApiReview({...review,...extra},''),true,true);

// A Review that still fits its item
check('mapApiReview leaves staleReason null when the server sends none',api.mapApiReview(review,'').staleReason===null&&api.mapApiReview({...review,stale_reason:null},'').staleReason===null);
const fresh=card({stale_reason:null});
check('a Review that still fits offers Update, Adjust and Keep',[ 'review-update','open-adjust-review','review-keep'].every(a=>btn(fresh,a)&&!/ disabled/.test(btn(fresh,a))),fresh);
check('a Review that still fits shows no blocked note',note(fresh)==='',note(fresh));

// The item changed after the proposal was made
const stale=card({stale_reason:'stale_state_version'});
check('mapApiReview carries the server\'s stale reason',api.mapApiReview({...review,stale_reason:'stale_state_version'},'').staleReason==='stale_state_version');
check('a stale Review says what happened and what still works',note(stale).includes('Current State changed after this change was proposed, so the proposal can no longer be applied. You can keep Current State as is.'),note(stale));
check('the note shows no internal id and does not say "refresh"',!/state_dc54b7c2045e|refresh|interpretation/i.test(note(stale)),note(stale));
check('Update Current State is disabled and points at the reason',/ disabled/.test(btn(stale,'review-update'))&&btn(stale,'review-update').includes('aria-describedby="review-blocked-r-training"')&&note(stale).includes('id="review-blocked-r-training"'),btn(stale,'review-update'));
check('Adjust is disabled and points at the reason too',/ disabled/.test(btn(stale,'open-adjust-review'))&&btn(stale,'open-adjust-review').includes('aria-describedby="review-blocked-r-training"'),btn(stale,'open-adjust-review'));
check('Keep Current State as is stays available',btn(stale,'review-keep')&&!/ disabled/.test(btn(stale,'review-keep')),btn(stale,'review-keep'));
check('the card still shows the current wording beside the old proposal',stale.includes('Training runs two weeks before launch.')&&stale.includes('Training runs one week before launch.'),stale);
check('a stale Review can still be picked for the bulk "Keep Current State as is"',openItems.reviewCard(api.mapApiReview({...review,stale_reason:'stale_state_version'},''),true,true,null,new Set()).includes('data-review-select="r-training"'));

// The item was removed
const removed=card({stale_reason:'state_not_active'});
check('a Review whose item was removed says so',note(removed).includes('The item this would change has since been removed from Current State, so the proposal can no longer be applied. You can keep Current State as is.'),note(removed));
check('and blocks Update and Adjust the same way',/ disabled/.test(btn(removed,'review-update'))&&/ disabled/.test(btn(removed,'open-adjust-review'))&&!/ disabled/.test(btn(removed,'review-keep')));

// Dec 23 (Paige, "point to the note"): the outdated card says how to get a fresh proposal and links to its source note
const nextStep=html=>(html.match(/<span class="review-blocked-next">[\s\S]*?<\/span>/)||[''])[0];
const sourceLink=html=>(nextStep(html).match(/<button[^>]*>[^<]*<\/button>/)||[''])[0];
check('an outdated Review says how to get a new proposal, in the order that works',/choose &ldquo;Keep Current State as is&rdquo; here, then use &ldquo;Propose for Current State&rdquo; on the note\./.test(nextStep(stale)),nextStep(stale));
check('and links to its source note with the read-only open-source action',sourceLink(stale).includes('data-action="open-review-source"')&&sourceLink(stale).includes('data-evidence-id="e1"')&&sourceLink(stale).includes('data-review-id="r-training"')&&sourceLink(stale).includes('>Open the source note<'),sourceLink(stale));
check('the same line shows when the item was removed',sourceLink(removed).includes('data-evidence-id="e1"'),nextStep(removed));
check('the link is not disabled and is not one of the decision buttons',!/ disabled/.test(sourceLink(stale))&&!/review-update|review-keep|open-adjust-review|promote-evidence/.test(sourceLink(stale)),sourceLink(stale));
check('the card adds no "propose" button of its own: the step stays on the note',!stale.includes('data-action="promote-evidence"'));
check('the disabled buttons are described by the reason only, not by the link text',(stale.match(/<span id="review-blocked-r-training">([\s\S]*?)<\/span>/)||[])[1]?.endsWith('You can keep Current State as is.'),stale);
check('a Review that still fits shows no such line',nextStep(fresh)==='');
check('the names in the line are the labels the app really uses',read('context-notes-view.js').includes('>Propose for Current State</button>')&&/Keep Current State as is/.test(btn(stale,'review-keep')+stale),btn(stale,'review-keep'));
// the note for a Review with an open decision offers no "Propose" yet, which is why the line says to keep first
check('"Propose for Current State" is offered only once no Review on the note is open',/canProposeForCurrentState=!!n\.evidenceId && \['accepted','reviewed','no_review_needed'\]\.includes\(n\.status\)/.test(read('context-notes-view.js'))&&/:open\.length\?'pending'/.test(read('context-backend-sync.js')));

// A missing source keeps its own note (one note, one id)
const missing=card({stale_reason:'stale_state_version',evidence_content:null,evidence_items:[]});
check('a Review with no recorded source keeps that note and shows only one',(missing.match(/class="review-blocked-note"/g)||[]).length===1&&note(missing).includes('No source Evidence is recorded'),note(missing));
check('and offers no source-note link, since there is no note to open',nextStep(missing)==='');

// A refused decision reloads the list
const actions=read('context-app-review-actions.js');
check('a 409 on a decision reloads the project record, so the card reflects it',/if\(e\?\.status===409\)\{try\{await hydrateBackend\(\);\}/.test(actions));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
