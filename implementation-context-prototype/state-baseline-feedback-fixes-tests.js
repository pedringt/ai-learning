const fs=require('fs'), path=require('path');
const dir=__dirname;
const index=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const evidence=fs.readFileSync(path.join(dir,'context-evidence-resilience.js'),'utf8');
const layerCss=require('./state-layer-css');
// The three Baseline layers were consolidated into context-baseline.js (#450).
const baselineJs=fs.readFileSync(path.join(dir,'context-baseline.js'),'utf8');
const setup=baselineJs+layerCss('baseline-setup');
const polish=baselineJs+layerCss('baseline-polish');
const appJs=['context-app.js','context-app-dialogs.js','context-app-navigation.js','context-app-hydration.js','context-app-review-actions.js'].map(file=>fs.readFileSync(path.join(dir,file),'utf8')).join('\n');
const projectViewJs=fs.readFileSync(path.join(dir,'context-project-view.js'),'utf8');
let pass=0,fail=0;
function check(name,ok,detail=''){if(ok){pass++;console.log('ok',name)}else{fail++;console.error('FAIL',name,detail)}}
check('evidence resilience loads before context-app',index.indexOf('context-evidence-resilience.js')>0&&index.indexOf('context-evidence-resilience.js')<index.indexOf('context-app.js'));
check('Baseline module replaces the three layers',index.includes("'context-baseline.js'")&&!index.includes('context-baseline-polish.js')&&!index.includes('context-baseline-setup.js'));
check('long synchronous Evidence fallback keeps a two-minute client window',evidence.includes('LONG_EVIDENCE_TIMEOUT_MS = 120000'));
check('baseline paste and upload use fast-ack routes',evidence.includes("'/api/baseline/evidence'")&&evidence.includes("'/api/baseline/evidence/upload'"));
// #731: the paste route now goes through postJsonEvidence (it adds the idempotency key and the older-backend fallback).
check('ordinary synchronous paste and upload remain fallback routes',evidence.includes("postJsonEvidence('/api/evidence'")&&evidence.includes("request('/api/evidence/upload'"));
check('baseline fast-ack starts bounded draft polling instead of resubmitting Evidence',evidence.includes('pollBaselineUntilSettled')&&evidence.includes("request('/api/baseline/draft'")&&evidence.includes('BASELINE_POLL_INTERVAL_MS = 1500')&&evidence.includes('BASELINE_POLL_MAX_MS = 300000'));
check('reanalysis still uses the long Evidence request',evidence.includes('/reanalyze'));
check('baseline mode hides the competing onboarding banner',polish.includes('state-baseline-active .state-reviewer-guide'));
check('old Finish Baseline interception is gone',!polish.includes('data-baseline-finish')&&!polish.includes('window.confirm('));
check('banner avoids the oversized primary button treatment',!baselineJs.includes('primary-button')&&!baselineJs.includes('baseline-review-button'));
check('banner is spaced into the workspace rather than pinned to the top edge',setup.includes('.baseline-setup-banner{margin:24px 30px 0')&&setup.includes('body.state-baseline-active .app-workspace>.view-root{padding-top:16px}'));
check('mobile baseline spacing stays compact',setup.includes('@media(max-width:760px){.baseline-setup-banner{margin:14px 0 0}'));
check('banner has compact force-safe styling',polish.includes('#baselineSetupBanner')&&polish.includes('box-shadow:none!important'));
check('legacy setup description is hidden from project wiki',projectViewJs.includes('Baseline section created from human-authorized project material.')&&projectViewJs.includes('LEGACY_BASELINE_AREA_DESCRIPTION'));
check('banner copy is correct in the owning renderer',baselineJs.includes('Add existing project material, or enter what you already know.')&&(baselineJs.match(/function render\w*Banner/g)||[]).length===1);
check('baseline Evidence success copy describes Starting State instead of no Review',appJs.includes('State is using it to update your Starting State')&&appJs.includes('Current State did not need a Review')&&appJs.includes('function evidenceNoReviewCopy'));
check('question-only draft warns that Starting State may be incomplete',baselineJs.includes('State found Questions but no Starting State facts')&&baselineJs.includes('State found unresolved Questions but no durable Starting State facts'));
check('starting-source patience copy remains explicit',appJs.includes('starting sources can take a little while'));
check('blank baseline offers a direct manual entry path',baselineJs.includes('Enter Current State manually')&&baselineJs.includes('data-baseline-start-manual'));
check('manual Starting State uses the dedicated baseline endpoint',polish.includes('/api/baseline/manual')&&polish.includes('Add to Starting State'));
check('manual setup keeps confirmation as the authority boundary',baselineJs.includes('then review everything before confirming Current State.')&&baselineJs.includes('Nothing below becomes Current State until you confirm it.'));
console.log(`\n${pass} passed, ${fail} failed`);
if(fail)process.exit(1);
