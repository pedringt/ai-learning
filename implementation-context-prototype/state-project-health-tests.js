// Project Health combined-branch regression coverage.
const assert=require('assert');
const fs=require('fs');
const H=require('../project-health.js');
const RUN_API=require('../api/project-health-run.js')._test;

assert.deepStrictEqual(H.PROJECTS.map(p=>p.id),['state','tastemake','please-rewind','narc','authority-lab']);
assert.strictEqual(H.PROJECTS.find(p=>p.id==='authority-lab').stageLabel,'v1 released');
assert.ok(H.PROJECTS.find(p=>p.id==='authority-lab').noRuntimeAi);
// Please Rewind (Nov 28): live, no runtime AI, Cloudflare-hosted, no quality or run-workflow connection yet.
{
  const pr=H.PROJECTS.find(p=>p.id==='please-rewind');
  assert.strictEqual(pr.stageLabel,'Live');
  assert.ok(pr.noRuntimeAi&&pr.noQualitySource&&pr.noRunWorkflow);
  assert.strictEqual(pr.host,'cloudflare');
  assert.strictEqual(pr.links.live,'https://pleaserewindgame.com');
  assert.strictEqual(pr.links.vercel,undefined);
  assert.ok(pr.context.live.length&&pr.context.inProgress.length&&pr.context.builtBy&&pr.context.evidenceGap);
  // Plain-language copy: no em dashes anywhere in the entry.
  assert.ok(!/\u2014/.test(JSON.stringify(pr)));
  const delivery=H.deliveryHealth({name:'main',commit:{sha:'a'.repeat(40),commit:{message:'x'}}},{statuses:[]},{check_runs:[]},pr);
  // Dec 9: the GitHub data alone cannot say whether a Cloudflare project deployed, so this is an honest unknown (not
  // "Watch", which read as "still finishing"). The deploy result comes from the Cloudflare activity feed; see
  // state-project-health-please-rewind-connectors-tests.js.
  assert.deepStrictEqual([delivery.vercel.kind,delivery.vercel.label],['unknown','Cloudflare deploy status unavailable']);
  const attention=H.deliveryAttention(delivery,pr);
  assert.deepStrictEqual([attention.kind,attention.deployUnknown,attention.title],['unknown',true,'Cloudflare deploy status is unknown']);
  assert.match(attention.detail,/Cloudflare/);
  assert.doesNotMatch(attention.detail,/Vercel/);
  assert.match(H.analyticsGapDetail({configured:false,detail:'Own analytics, not read here.'}),/^Own analytics/);
  assert.strictEqual(H.analyticsGapDetail({configured:false}),'Not connected yet. This limits trend and adoption context.');
  // Project Health sees no deploys or runtime for a Cloudflare host, so it must not say "No delivery or runtime problems".
  const M=require("../project-health-model.js");
  // Paige, Nov 28: the repo stays private, so no GitHub links. Dec 7: code activity switched on (githubAccess:true).
  assert.strictEqual(pr.repoPublic,false);
  assert.strictEqual(pr.githubAccess,true);
  assert.strictEqual(M.githubConnected(pr),true);
  const off={project:{...pr,githubAccess:false},fresh:true,pending:new Set(),failures:[],delivery:null,activity:{configured:false},timings:{}};
  const offStatus=M.projectStatus(off);
  // Label confirmed by Paige, Nov 28.
  assert.deepStrictEqual([offStatus.label,offStatus.shortLabel,offStatus.kind],['Live \u00b7 limited monitoring','Limited monitoring','good']);
  assert.doesNotMatch(offStatus.label,/Healthy|Incomplete/);
  const offCard=M.cardMarkup(off,false);
  assert.match(offCard,/Code activity not connected/);
  assert.doesNotMatch(offCard,/Healthy|Incomplete|error|No delivery or runtime problems/i);
  assert.match(M.healthySummary(off).headline,/live site only/);
  assert.ok(!M.allAttentionSignals(off).length,'a switched-off GitHub source raises no delivery warning');
  const pipeline=M.deliveryAttentionForData(off);
  assert.deepStrictEqual([pipeline.kind,pipeline.title,!!pipeline.notConnected],['unknown','Code activity not connected',true]);
  // With access switched on, only GitHub is connected, and the copy says so.
  const on={...off,project:{...pr,githubAccess:true},delivery};
  assert.strictEqual(M.projectStatus(on).label,'Live \u00b7 limited monitoring');
  assert.match(M.healthySummary(on).headline,/Only code changes on GitHub are connected/);
  assert.doesNotMatch(M.cardMarkup(on,false),/No delivery or runtime problems/);
  // Other no-quality-source projects keep their label.
  // PH-03 (Dec 21): this used the Cloudflare project's delivery above, whose deploy status is unknown. On a Vercel
  // project an unknown deploy no longer reads Healthy, so the label is checked with a confirmed deploy, and the unknown
  // one is checked for what it now says.
  const alProject={...H.PROJECTS.find(p=>p.id==='authority-lab'),noQualitySource:true};
  const al={...off,project:alProject,delivery:{...delivery,vercel:{kind:'good',label:'Vercel deploy healthy',contexts:[]}}};
  assert.strictEqual(M.projectStatus(al).label,'Healthy \u00b7 quality not measured');
  assert.strictEqual(M.projectStatus({...al,delivery}).label,'Watch');
}
assert.strictEqual(H.pageEnvironment({location:{hostname:'ai-learning-git-staging-cairn10.vercel.app',search:''}}),'staging');
assert.strictEqual(H.pageEnvironment({location:{hostname:'ai-learning-b19hocddc-cairn10.vercel.app',search:''}}),'production');
assert.strictEqual(H.pageEnvironment({location:{hostname:'www.contextswitch.tech',search:'?env=staging'}}),'staging');
assert.strictEqual(H.pageEnvironment({location:{hostname:'www.authenticignorance.site'}}),'production');
assert.strictEqual(H.evalBehaviorBranch(H.PROJECTS[0],'production'),'main');
assert.strictEqual(H.evalBehaviorBranch(H.PROJECTS[0],'staging'),'staging');
const priorToken=process.env.GITHUB_TOKEN;
const priorCost=process.env.PROJECT_HEALTH_RUN_COST_ESTIMATE_STATE;
process.env.GITHUB_TOKEN='test-token';
process.env.PROJECT_HEALTH_RUN_COST_ESTIMATE_STATE='<$0.25 per full run';
const publicRunInfo=RUN_API.runInfo('state');
assert.strictEqual(publicRunInfo.configured,true);
assert.strictEqual(publicRunInfo.can_run_here,true);
assert.match(publicRunInfo.protection,/Paid-model confirmation/);
assert.strictEqual(RUN_API.RUN_COOLDOWN_MS,10*60*1000);
if(priorToken==null)delete process.env.GITHUB_TOKEN;else process.env.GITHUB_TOKEN=priorToken;
if(priorCost==null)delete process.env.PROJECT_HEALTH_RUN_COST_ESTIMATE_STATE;else process.env.PROJECT_HEALTH_RUN_COST_ESTIMATE_STATE=priorCost;
assert.strictEqual(
  H.commitTitle('Merge pull request #284 from pedringt/project-health-streaming-refresh\n\nMake Project Health load progressively and cache safely'),
  'Make Project Health load progressively and cache safely'
);
assert.strictEqual(H.commitTitle('Show PR titles on project cards\n\nAdditional details'), 'Show PR titles on project cards');
// Internal merges show their readable part, never the branch-merge wording
assert.strictEqual(H.commitTitle('Merge ph-gap-count into staging (Observability gap count)'), 'Observability gap count');
assert.strictEqual(H.commitTitle('Merge main into staging after #570 (Project Health trust fixes shipped ahead of #566)'), 'Project Health trust fixes shipped ahead of #566');
assert.strictEqual(H.commitTitle("Merge remote-tracking branch 'origin/main' into sync-staging"), 'Change title unavailable');
assert.strictEqual(H.commitTitle('Merge main into staging'), 'Change title unavailable');
assert.strictEqual(H.commitTitle('Merge branch staging into main\n\nPromote the trust fixes'), 'Promote the trust fixes');

assert.deepStrictEqual(
  H.vercelFromStatus({statuses:[{context:'Vercel – app',state:'success'}]}).kind,
  'good'
);
assert.strictEqual(
  H.vercelFromStatus({statuses:[{context:'Vercel – app',state:'failure'}]}).kind,
  'bad'
);
assert.strictEqual(
  H.vercelFromStatus({statuses:[]}).kind,
  'unknown'
);

assert.strictEqual(H.analyticsConnectionValue({analytics:{available:true,visitors:1}}),'Connected');
assert.strictEqual(H.analyticsConnectionValue({analytics:{configured:true,available:false,status:403}}),'Access denied');
assert.strictEqual(H.analyticsConnectionValue({analytics:{configured:true,available:false,status:404}}),'Dataset unavailable');
const analyticsDeniedGaps=H.setupGaps({
  project:H.PROJECTS[0],
  platform:{analytics:{configured:true,available:false,status:403}},
  activity:{available:true,runtime:{available:false,status:403}},
  pending:new Set(),
  runInfo:null
});
assert.match(analyticsDeniedGaps.find(item=>item.label==='Site analytics').detail,/token/i);
assert.match(analyticsDeniedGaps.find(item=>item.label==='Runtime error visibility').detail,/token/i);
const partialRuntimeGaps=H.setupGaps({
  project:H.PROJECTS[0],
  platform:{analytics:{configured:true,available:true},neon:{configured:true,available:true},aiTelemetry:{configured:true,available:true}},
  activity:{available:true,runtime:{available:true,coverage:'partial',issues:[]}},
  pending:new Set(),
  runInfo:{configured:true}
});
assert.match(partialRuntimeGaps.find(item=>item.label==='Runtime error visibility').detail,/incomplete/i);
assert.strictEqual(
  H.neonConnectionDetail({configured:true,available:true,primary_branch:'production',primary_branch_state:'archived'}),
  'Neon · production · idle storage; resumes automatically'
);

const healthy=H.normalizeQuality({
  live_review_quality:{resolved_reviews:4,material_edit_rate:.25},
  controlled_evals:{
    latest_review_interpretation:{interpretation_accuracy:1,high_severity_failures:0,failed_cases:0},
    latest_ask_quality:{ask_grounding:1,authority_accuracy:1,uncertainty_accuracy:1,overall_pass_rate:1,high_severity_failures:0,failed_cases:0}
  }
});
assert.strictEqual(H.qualityAttention(healthy).kind,'good');
// Nov 18 QA (G2): suites recorded on different days each show their own date; a normal run keeps one date.
{const M=require('../project-health-model.js'),fmt=v=>String(v).slice(0,10);
 assert.strictEqual(M.evalRecordedText({review:{created_at:'2026-11-18T09:00:00Z'},ask:{created_at:'2026-11-08T09:00:00Z'}},fmt),'Update understanding recorded 2026-11-18 · Answer quality recorded 2026-11-08');
 assert.strictEqual(M.evalRecordedText({review:{created_at:'2026-11-18T09:00:00Z'},ask:{created_at:'2026-11-18T09:01:30Z'}},fmt),'Recorded 2026-11-18');
 assert.strictEqual(M.evalRecordedText({review:null,ask:null},fmt),'Recording time unknown');}
// Nov 18 QA (G3): all-pass results, but the "what changed in State since" source failed with nothing loaded before:
// the headline can't say healthy; it says the results can't be confirmed as current. With that date known, healthy again.
const freshnessUnknown=H.qualityAttention({...healthy,behaviorUpdatedAt:null},{failures:[{label:'Quality behavior'}]});
assert.strictEqual(freshnessUnknown.kind,'unknown');
assert.match(freshnessUnknown.title,/Can.t confirm these AI eval results still apply/);
assert.strictEqual(H.qualityAttention({...healthy,behaviorUpdatedAt:null},{failures:[]}).kind,'good','no failed source: unchanged');
assert.strictEqual(require('../project-health-model.js').stateEvalFreshnessUnknown({...healthy,behaviorUpdatedAt:'2026-11-01T00:00:00Z'},{failures:[{label:'Quality behavior'}]}),false,'a known date from before is enough');

// "Unknown is not healthy": a quality signal that was never measured must not read as healthy (PR #429).
const unmeasured=H.normalizeQuality({
  controlled_evals:{
    latest_review_interpretation:{interpretation_accuracy:1,high_severity_failures:0,failed_cases:0},
    latest_ask_quality:{ask_grounding:1,overall_pass_rate:1,high_severity_failures:0,failed_cases:0}
  }
});
const unmeasuredAttention=H.qualityAttention(unmeasured);
assert.strictEqual(unmeasuredAttention.kind,'warn');
assert.match(unmeasuredAttention.title,/not measured/i);
assert.match(unmeasuredAttention.detail,/decision authority/);
assert.match(unmeasuredAttention.detail,/uncertainty handling/);
assert.doesNotMatch(unmeasuredAttention.detail,/answer quality|update understanding/);
// ...and a single missing signal is named on its own
const onlyUncertaintyMissing=H.qualityAttention(H.normalizeQuality({
  controlled_evals:{
    latest_review_interpretation:{interpretation_accuracy:1,high_severity_failures:0,failed_cases:0},
    latest_ask_quality:{ask_grounding:1,authority_accuracy:1,overall_pass_rate:1,high_severity_failures:0,failed_cases:0}
  }
}));
assert.strictEqual(onlyUncertaintyMissing.kind,'warn');
assert.match(onlyUncertaintyMissing.detail,/uncertainty handling is unmeasured/);

const severe=H.normalizeQuality({
  controlled_evals:{
    latest_review_interpretation:{interpretation_accuracy:.875,high_severity_failures:1,failed_cases:1},
    latest_ask_quality:{ask_grounding:1,authority_accuracy:1,overall_pass_rate:1,high_severity_failures:0}
  }
});
assert.strictEqual(H.qualityAttention(severe).kind,'bad');
const severeStateOpen=H.productOpenItems({project:H.PROJECTS[0],quality:severe,fresh:true,pending:new Set()});
assert.strictEqual(severeStateOpen[0].action,'review-ai-evals');
assert.match(severeStateOpen[0].nextAction,/Review the failed scenario evidence/);

const mediumOnly=H.normalizeQuality({
  controlled_evals:{
    latest_review_interpretation:{
      suite:'review_interpretation',interpretation_accuracy:.75,high_severity_failures:0,total:8,created_at:'2026-09-30 00:45:46',
      failure_details:[
        {scenario_id:'review_question_answer_only',severity:'medium',expected:'answer_question',observed:'answer_question_and_update_state',failed_checks:['interpretation']},
        {scenario_id:'review_unknown_not_false',severity:'medium',expected:'preserve_evidence_only',observed:'open_question',failed_checks:['review_needed','interpretation']}
      ]
    },
    latest_ask_quality:{suite:'ask_quality',overall_pass_rate:1,ask_grounding:1,high_severity_failures:0,total:8,created_at:'2026-09-30 00:45:46'},
    recent:[
      {suite:'review_interpretation',interpretation_accuracy:.75,high_severity_failures:0,total:8,created_at:'2026-09-30 00:45:46'},
      {suite:'review_interpretation',interpretation_accuracy:.625,high_severity_failures:2,total:8,created_at:'2026-09-30 00:35:03'}
    ]
  }
});
assert.strictEqual(H.qualityAttention(mediumOnly).kind,'warn');
const mediumInvestigation=H.qualityInvestigation({project:H.PROJECTS[0],quality:mediumOnly});
assert.match(mediumInvestigation.report,/75%/);
assert.match(mediumInvestigation.report,/0 failures in high-severity scenarios/);
assert.match(mediumInvestigation.report,/Current AI eval failures/);
assert.match(mediumInvestigation.report,/Overall AI eval status/);

const detailedSevere=H.normalizeQuality({
  controlled_evals:{
    latest_review_interpretation:{
      suite:'review_interpretation',interpretation_accuracy:.875,high_severity_failures:1,created_at:'2026-09-30T01:00:00Z',
      failure_details:[{scenario_id:'review_direct_reversal',category:'direct_reversal',severity:'high',expected:'update_state',observed:'preserve_evidence_only',failed_checks:['interpretation']}]
    },
    latest_ask_quality:{suite:'ask_quality',overall_pass_rate:1,ask_grounding:1,high_severity_failures:0}
  }
});
const qualityInvestigation=H.qualityInvestigation({project:H.PROJECTS[0],quality:detailedSevere});
assert.strictEqual(qualityInvestigation.qualityInvestigation,true);
assert.match(qualityInvestigation.report,/review_direct_reversal/);
assert.match(qualityInvestigation.report,/Investigation scope/);

const legacyQualityInvestigation=H.qualityInvestigation({project:H.PROJECTS[0],quality:severe});
assert.match(legacyQualityInvestigation.report,/older run/);

const staleRecordedQuality=H.normalizeQuality({
  controlled_evals:{
    latest_review_interpretation:{
      suite:'review_interpretation',interpretation_accuracy:.923076923,high_severity_failures:1,total:13,created_at:'2026-09-29 19:26:17',
      failure_details:[{scenario_id:'review_partial_question_answer',severity:'high',expected:'update_state',observed:'update_state_and_open_question',failed_checks:['interpretation']}]
    },
    latest_ask_quality:{
      suite:'ask_quality',overall_pass_rate:.9,ask_grounding:1,authority_accuracy:.9,high_severity_failures:1,total:10,created_at:'2026-09-29 19:26:18',
      failure_details:[{scenario_id:'ask_conflicting_evidence',severity:'high',expected:'preserve authority',observed:'Failed checks: authority',failed_checks:['authority']}]
    }
  }
});
assert.strictEqual(H.stateEvalContractStale(staleRecordedQuality),true);
assert.strictEqual(H.qualityAttention(staleRecordedQuality).kind,'warn');
const staleInvestigation=H.qualityInvestigation({project:H.PROJECTS[0],quality:staleRecordedQuality});
assert.strictEqual(staleInvestigation.staleEvalContract,true);
assert.match(staleInvestigation.report,/eval contract changed/i);
const staleHandoff=H.projectHandoff({
  ...H.emptyProjectData(H.PROJECTS[0]),
  fresh:true,
  quality:staleRecordedQuality,
  delivery:{sha:'abc',message:'Latest release',updatedAt:'2026-09-30T01:00:00Z',vercel:{kind:'good'}},
  platform:null
});
assert.match(staleHandoff.handoffText,/Needs rerun/);
assert.doesNotMatch(staleHandoff.handoffText,/A serious AI quality check failed/);

const behaviorStaleQuality=H.normalizeQuality({
  controlled_evals:{
    latest_review_interpretation:{suite:'review_interpretation',interpretation_accuracy:.9,high_severity_failures:1,total:10,created_at:'2026-09-30 01:10:00'},
    latest_ask_quality:{suite:'ask_quality',overall_pass_rate:.9,ask_grounding:1,high_severity_failures:1,total:10,created_at:'2026-09-30 01:10:01'}
  }
});
behaviorStaleQuality.behaviorUpdatedAt='2026-09-30T02:00:00Z';
assert.strictEqual(H.stateEvalContractStale(behaviorStaleQuality),false);
assert.strictEqual(H.stateEvalBehaviorStale(behaviorStaleQuality),true);
assert.strictEqual(H.stateEvalResultsStale(behaviorStaleQuality),true);
assert.match(H.qualityAttention(behaviorStaleQuality).detail,/behavior these checks measure changed/i);
const behaviorStaleInvestigation=H.qualityInvestigation({project:H.PROJECTS[0],quality:behaviorStaleQuality});
assert.strictEqual(behaviorStaleInvestigation.staleEvalBehavior,true);
assert.match(behaviorStaleInvestigation.report,/recorded failures are historical and should not be treated as current product failures/i);

const duplicateCheckQuality=H.normalizeQuality({
  controlled_evals:{
    latest_review_interpretation:{suite:'review_interpretation',interpretation_accuracy:1,high_severity_failures:0,total:13,created_at:'2026-09-30 01:10:00'},
    latest_ask_quality:{
      suite:'ask_quality',overall_pass_rate:.9,ask_grounding:1,authority_accuracy:.9,high_severity_failures:1,total:10,created_at:'2026-09-30 01:10:01',
      failure_details:[{scenario_id:'ask_conflicting_evidence',severity:'high',expected:'preserve authority',observed:'Failed checks: authority',failed_checks:['authority']}]
    }
  }
});
const duplicateCheckReport=H.qualityInvestigation({project:H.PROJECTS[0],quality:duplicateCheckQuality}).report;
assert.strictEqual((duplicateCheckReport.match(/ask_conflicting_evidence/g)||[]).length,1);
const targetedConflict=H.qualityInvestigation({project:H.PROJECTS[0],quality:duplicateCheckQuality},'ask_conflicting_evidence');
assert.match(targetedConflict.report,/ask_conflicting_evidence/);
assert.doesNotMatch(targetedConflict.report,/review_direct_reversal/);
const currentTwoFailureQuality=H.normalizeQuality({
  controlled_evals:{
    latest_review_interpretation:{
      suite:'review_interpretation',interpretation_accuracy:.923076923,high_severity_failures:1,total:13,created_at:'2026-09-30 20:00:00',
      failure_details:[{scenario_id:'review_new_evidence_over_pending_review',category:'supersedes_pending_review',severity:'high',expected:'update_state',observed:'preserve_evidence_only',failed_checks:['review_needed','interpretation','processing']}]
    },
    latest_ask_quality:{
      suite:'ask_quality',overall_pass_rate:.9,ask_grounding:1,authority_accuracy:1,high_severity_failures:1,total:10,created_at:'2026-09-30 20:00:01',
      model_identifier:'claude-haiku-4-5-20251001',build:'765dfe4a03117acabf357604f6d7a924c9824750',
      failure_details:[{scenario_id:'ask_known_outcome_unknown_reason',category:'outcome_vs_reason',severity:'high',expected:'Grounded answer that preserves uncertainty, open items, and decision authority.',observed:'Failed checks: uncertainty',failed_checks:['uncertainty']}]
    },
    recent:[
      {suite:'ask_quality',overall_pass_rate:1,ask_grounding:1,authority_accuracy:1,high_severity_failures:0,total:10,created_at:'2026-09-30 19:00:00'}
    ]
  }
});
const targetedUnknownReason=H.qualityInvestigation({project:H.PROJECTS[0],quality:currentTwoFailureQuality},'ask_known_outcome_unknown_reason');
assert.match(targetedUnknownReason.report,/Investigation scope\nAnswer quality · ask_known_outcome_unknown_reason/);
assert.match(targetedUnknownReason.report,/reason for the pause was not established/i);
assert.match(targetedUnknownReason.report,/mistake an inferred explanation for maintained project truth/i);
assert.match(targetedUnknownReason.report,/Overall AI eval status/);
assert.match(targetedUnknownReason.report,/Answer quality: 90% · 1 failure in a high-severity scenario/);
assert.doesNotMatch(targetedUnknownReason.report,/Current assessment/);
assert.strictEqual(targetedUnknownReason.nextCheckpoint,'After Answer quality is rerun.');
const targetedHandoff=H.projectHandoff({
  ...H.emptyProjectData(H.PROJECTS[0]),
  fresh:true,
  quality:currentTwoFailureQuality,
  delivery:{sha:'28f8caafc6025947f8bd45bae6f7e3ea09504dbd',message:'Compact Project Health cards',updatedAt:'2026-09-30T20:00:00Z',vercel:{kind:'good'}},
  investigation:targetedUnknownReason
});
assert.match(targetedHandoff.handoffText,/1 failure in a high-severity scenario\nAnswer quality: 90% · 1 failure in a high-severity scenario/);
assert.match(targetedHandoff.handoffText,/Next checkpoint\nAfter Answer quality is rerun/);
assert.doesNotMatch(targetedHandoff.handoffText,/Next decision/);
assert.doesNotMatch(targetedHandoff.handoffText,/28f8caa/);

assert.strictEqual(H.evalRunComplete(mediumOnly,{suite:'review',baselineReview:'2026-09-29 03:28:03',baselineAsk:null}),true);
assert.strictEqual(H.evalRunComplete(mediumOnly,{suite:'all',baselineReview:'2026-09-29 03:28:03',baselineAsk:'2026-09-29 16:09:10'}),true);
assert.strictEqual(H.evalRunComplete(mediumOnly,{suite:'all',baselineReview:'2026-09-30 00:45:46',baselineAsk:'2026-09-30 00:45:46'}),false);

assert.strictEqual(
  H.deliveryAttention({vercel:{kind:'good'}}).kind,
  'good'
);
assert.strictEqual(
  H.infrastructureAttention({render:{configured:true,environments:{production:{ok:true},staging:{ok:false}}}}),
  null
);
assert.strictEqual(
  H.infrastructureAttention({render:{configured:true,environments:{production:{ok:false},staging:{ok:true}}}}).kind,
  'bad'
);
assert.strictEqual(H.productionRuntime({delivery:{vercel:{kind:'bad'}}}).kind,'available');
assert.match(H.productionRuntime({delivery:{vercel:{kind:'bad'}}}).detail,/previous production version remains live/i);
assert.strictEqual(H.productionRuntime({platform:{render:{environments:{production:{ok:true}}}},delivery:{vercel:{kind:'bad'}}}).kind,'good');
assert.match(H.operationalNextDecision({
  project:H.PROJECTS[0],
  delivery:{vercel:{kind:'bad'}},
  quality:null,
  externalQuality:null,
  activity:{available:false},
  platform:null,
  openPullRequests:[]
}),/retry the failed release|supersede/i);
const failureClass=H.qualityFailureClassSummary(H.normalizeQuality({controlled_evals:{
  latest_review_interpretation:{high_severity_failures:2,failure_details:[
    {category:'authority_conflict',severity:'high'},
    {category:'partial_question_answer',severity:'high'}
  ]},
  latest_ask_quality:{high_severity_failures:1,failure_details:[{category:'conflict',severity:'high'}]}
}}));
assert.strictEqual(failureClass.count,3);
assert.ok(failureClass.classes.includes('authority conflict'));
const conflictDetail=H.qualityFailureClassSummary(H.normalizeQuality({controlled_evals:{
  latest_ask_quality:{high_severity_failures:1,failure_details:[{scenario_id:'ask_conflicting_evidence',category:'conflict',severity:'high',failed_checks:['uncertainty']}]}
}}));
assert.match(conflictDetail.details[0].title,/Conflicting evidence/);
assert.match(conflictDetail.details[0].why,/disputed project fact/i);
assert.strictEqual(H.failureCheckCount(H.normalizeQuality({controlled_evals:{
  latest_ask_quality:{high_severity_failures:1,failure_details:[{scenario_id:'ask_conflicting_evidence',severity:'high',failed_checks:['uncertainty']}]}
}}),'uncertainty'),1);
assert.strictEqual(H.externalQualityRunComplete({ci:{status:'completed',conclusion:'success',updated_at:'2026-09-30T18:00:00Z'}},{baselineUpdatedAt:'2026-09-30T17:00:00Z'}),true);
const groupedTimeline=H.activityTimelineItems({
  project:{id:'state'},
  delivery:null,
  quality:null,
  externalQuality:null,
  activity:{available:true,deployments:{recent_failures:[
    {id:'a',created_at:100,recovered:true,recovered_at:300,message:'A failed'},
    {id:'b',created_at:200,recovered:true,recovered_at:300,message:'B failed'}
  ]},runtime:{issues:[]}},
  openPullRequests:[],
  investigationHistory:[]
});
const groupedFailure=groupedTimeline.find(item=>item.title==='Deployment failure · 2 attempts');
assert.ok(groupedFailure);
assert.strictEqual(groupedFailure.category,'releases');
assert.strictEqual(groupedFailure.attempts.length,2);
assert.ok(groupedTimeline.some(item=>item.title==='Deployment recovered · 2 attempts'&&item.category==='releases'));
assert.strictEqual(groupedFailure.userImpact.status,'No confirmed impact');

const regressionData={
  ...H.emptyProjectData(H.PROJECTS[0]),
  fresh:true,
  quality:{
    ...healthy,
    recent:[
      {suite:'review_interpretation',overall_pass_rate:.8,created_at:'2026-09-30T20:00:00Z',scoring_version:'sv1'},
      {suite:'review_interpretation',overall_pass_rate:1,created_at:'2026-09-30T19:00:00Z',scoring_version:'sv1'},
      {suite:'ask_quality',overall_pass_rate:1,created_at:'2026-09-30T20:00:00Z',scoring_version:'sv1'},
      {suite:'ask_quality',overall_pass_rate:1,created_at:'2026-09-30T19:00:00Z',scoring_version:'sv1'}
    ]
  },
  delivery:{vercel:{kind:'good'}},
  activity:{available:true,deployments:{recent_failures:[]},runtime:{available:true,issues:[]}},
  // Fully monitored, agent workflow telemetry included: since Oct 27 the Observability count includes that gap.
  platform:{analytics:{configured:true,available:true},neon:{configured:true,available:true},aiTelemetry:{configured:true,available:true,workflow:{available:true}}},
  runInfo:{configured:true}
};
// Nov 15: a regression is reported only for runs the comparability check accepts, here the same scoring version.
const regression=H.regressionSignal(regressionData);
assert.strictEqual(regression.kind,'warn');
assert.match(regression.title,/regressed 20 points/);
const releaseRisk=H.releaseRiskChecklist(regressionData);
assert.ok(releaseRisk.some(item=>item.label==='Product quality'));
assert.ok(releaseRisk.some(item=>item.label==='Observability'&&item.status==='Healthy'));
assert.deepStrictEqual(H.healthConsistencyIssues(regressionData),[]);

const blindSpotRisk=H.releaseRiskChecklist({
  ...regressionData,
  platform:{analytics:{configured:false,available:false},neon:{configured:false,available:false},aiTelemetry:{configured:false,available:false}},
  activity:{available:true,deployments:{recent_failures:[]},runtime:{available:false,status:403,issues:[]}}
});
assert.ok(blindSpotRisk.some(item=>item.label==='Observability'&&item.status==='Watch'));

const annotatedTimeline=H.activityTimelineItems({
  project:{id:'state'},
  delivery:{updatedAt:'2026-09-30T20:00:00Z',message:'Ship decision support',sha:'abcdef1'},
  quality:null,
  externalQuality:null,
  activity:{available:false},
  openPullRequests:[],
  investigationHistory:[],
  productNotes:[{type:'decision',text:'Treat this as product behavior, not eval noise.',createdAt:'2026-09-30T19:00:00Z'}]
});
const decisionEvent=annotatedTimeline.find(item=>item.category==='decisions');
assert.ok(decisionEvent);
assert.match(decisionEvent.followup,/Next evidence: Production release/);
assert.strictEqual(
  H.overallAttention({delivery:{vercel:{kind:'good'}},quality:severe,externalQuality:null,platform:null}).kind,
  'bad'
);

const tastemakeQuality={
  project:'tastemake',
  ci:{conclusion:'success'},
  attention:[{kind:'good',title:'Latest recorded Tastemake checks look healthy',detail:'ok'}]
};
assert.strictEqual(H.externalQualityAttention(tastemakeQuality).kind,'good');
assert.strictEqual(
  H.projectQualityLabel({project:{id:'tastemake'},externalQuality:tastemakeQuality}),
  'Recommendation checks healthy'
);

const narcQuality={
  project:'narc',
  recorded:{recorded_all_suites_green:true,full_playtest_pending:true},
  attention:[{kind:'warn',title:'Full first-run playtest still pending',detail:'pending'}]
};
assert.strictEqual(
  H.projectQualityLabel({project:{id:'narc'},externalQuality:narcQuality}),
  'Automated checks pass · playtest open'
);
assert.strictEqual(
  H.overallAttention({delivery:{vercel:{kind:'good'}},quality:null,externalQuality:narcQuality,platform:null}).kind,
  'warn'
);

const quiet=H.attentionItems({
  delivery:{vercel:{kind:'good'}},
  quality:healthy,
  externalQuality:null,
  platform:null
});
assert.strictEqual(quiet.length,1);
assert.strictEqual(quiet[0].kind,'good');
assert.match(quiet[0].title,/Nothing needs action/);

const mixed=H.attentionItems({
  delivery:{vercel:{kind:'good'}},
  quality:null,
  externalQuality:narcQuality,
  platform:null
});
assert.strictEqual(mixed.length,1);
assert.strictEqual(mixed[0].kind,'warn');
assert.match(mixed[0].title,/playtest/i);

assert.strictEqual(
  H.progressText(0,3,['State','Tastemake','NARC']),
  'Refreshing 0 of 3 projects… State, Tastemake, NARC still checking.'
);
assert.strictEqual(
  H.progressText(2,3,['State']),
  'Refreshing 2 of 3 projects… State still checking.'
);
assert.strictEqual(H.progressText(3,3,[]),'Finishing refresh…');
// Cowork, Oct 12: projects waiting only on deployment activity count as checked and are named separately.
assert.strictEqual(H.progressText(3,4,['NARC'],['State']),'Refreshing 3 of 4 projects… NARC still checking.');
assert.strictEqual(H.progressText(4,4,[],['State','Tastemake']),'All 4 projects checked. Deployment activity still loading for State, Tastemake.');
assert.strictEqual(H.progressText(4,4,[],[]),'Finishing refresh…');

const blank=H.emptyProjectData(H.PROJECTS[0]);
assert.strictEqual(blank.project.id,'state');
assert.ok(blank.pending instanceof Set);
assert.strictEqual(blank.pending.size,0);
assert.deepStrictEqual(blank.errors,[]);
assert.strictEqual(blank.fresh,false);
const narcBlank=H.emptyProjectData(H.PROJECTS.find(p=>p.id==='narc'));
assert.strictEqual(H.projectStatus({...narcBlank,delivery:{vercel:{kind:'good'}},externalQuality:narcQuality,fresh:true}).label,'Watch');

const pendingOnly=H.emptyProjectData(H.PROJECTS[0]);
pendingOnly.pending.add('Delivery');
assert.strictEqual(H.overallAttention(pendingOnly).kind,'unknown');

const mergedPlatform=H.mergePlatform(
  {render:{configured:true,environments:{production:{ok:true}}}},
  {render:{configured:true,environments:{staging:{ok:false}}}}
);
assert.strictEqual(mergedPlatform.render.environments.production.ok,true);
assert.strictEqual(mergedPlatform.render.environments.staging.ok,false);
const mergedAiPlatform=H.mergePlatform({}, {aiTelemetry:{configured:true,available:true,response_speed:{sample_size:2,p50_ms:1200,p95_ms:2400},cost:{estimated_usd:0.01}}});
assert.strictEqual(mergedAiPlatform.aiTelemetry.response_speed.p50_ms,1200);

const serialized=H.serializeProjectData({
  ...blank,
  delivery:{sha:'abc123'},
  pending:new Set(['Delivery'])
});
assert.strictEqual(serialized.projectId,'state');
assert.strictEqual(serialized.delivery.sha,'abc123');
assert.strictEqual(Object.prototype.hasOwnProperty.call(serialized,'pending'),false);

assert.strictEqual(H.changedSinceVisit({project:{quality:null},lastVisit:{deliverySha:'old',quality:{},analyticsAvailable:null,openPullRequests:0},delivery:{sha:'new'},platform:{},openPullRequests:[],checkedAt:'2026-09-30T01:00:00Z'}),true);
assert.strictEqual(H.changedSinceVisit({project:{quality:null},lastVisit:{deliverySha:'same',quality:{},analyticsAvailable:null,openPullRequests:0},delivery:{sha:'same'},platform:{},openPullRequests:[],checkedAt:'2026-09-30T01:00:00Z'}),false);
const usageChanges=H.meaningfulChanges({
  project:{quality:null},
  lastVisit:{deliverySha:'same',deliveryKind:'good',quality:{},analyticsAvailable:true,analyticsReceiving:false,openPullRequests:0,savedAt:'2026-09-29T01:00:00Z'},
  delivery:{sha:'same',vercel:{kind:'good'}},
  platform:{analytics:{available:true,receiving:true,recent:true}},
  openPullRequests:[],
  checkedAt:'2026-09-30T01:00:00Z',
  detailCheckedAt:'2026-09-30T01:00:00Z'
});
assert.strictEqual(usageChanges.find(item=>item.title==='Site analytics changed').section,undefined);
// Nov 18 QA (G1): "Failures in high-severity scenarios changed" is dated by the newer run, not the page fetch ("just now").
const severeChanges=H.meaningfulChanges({
  project:{quality:'state'},
  lastVisit:{deliverySha:'same',quality:{severe:1,reviewAt:'2026-11-10T00:00:00Z',askAt:'2026-11-10T00:00:00Z'},analyticsAvailable:null,openPullRequests:0},
  delivery:{sha:'same'},platform:{},openPullRequests:[],
  quality:{review:{created_at:'2026-11-15T09:00:00Z',high_severity_failures:0,total:16},ask:{created_at:'2026-11-14T09:00:00Z',high_severity_failures:0,total:13}},
  checkedAt:'2026-11-18T12:00:00Z'
});
const severeItem=severeChanges.find(item=>item.title==='Failures in high-severity scenarios changed');
assert.ok(severeItem,'the severity change is listed');
assert.strictEqual(severeItem.observedAt,'2026-11-15T09:00:00Z','dated by the newer run, not when the page was fetched');
assert.strictEqual(usageChanges.find(item=>item.title==='Site analytics changed').detail,'No page views → Receiving page views in the last 30 days');
assert.ok(!usageChanges.some(item=>/\d+ page views/.test(item.detail)),'changes never report raw counts');
// Cowork, Oct 11: the analytics card shows the signal, not the counts.
assert.deepStrictEqual(H.analyticsSignal({configured:true,available:true,period_days:30,receiving:true,recent_days:7,recent:true}),{kind:'good',status:'Connected · receiving page views',detail:'Page views recorded in the last 7 days.'});
assert.strictEqual(H.analyticsSignal({available:true,receiving:true,recent_days:7,recent:false}).detail,'No page views in the last 7 days.');
assert.strictEqual(H.analyticsSignal({available:true,receiving:true,recent:null}).detail,'Recent activity could not be checked.');
assert.strictEqual(H.analyticsSignal({available:true,period_days:30,receiving:false}).status,'Connected · no page views yet');
assert.strictEqual(H.analyticsSignal({configured:true,available:false,status:403}),null);
// An older cached snapshot that still holds counts is reduced to the same signal; the number is never shown.
const legacySignal=H.analyticsSignal({available:true,pageviews:28,visitors:19});
assert.strictEqual(legacySignal.status,'Connected · receiving page views');
assert.doesNotMatch(JSON.stringify(legacySignal),/28|19/);
assert.strictEqual(H.analyticsLabel({analytics:{available:true,visitors:19,pageviews:28}}),'Connected · receiving page views');
assert.strictEqual(require('../project-health-model.js').visitBaseline({projectId:'state',platform:{analytics:{available:true,pageviews:28}}}).analyticsReceiving,true);
assert.ok(!Object.prototype.hasOwnProperty.call(require('../project-health-model.js').visitBaseline({projectId:'state',platform:{analytics:{available:true}}}),'analyticsPageviews'));
const analyticsAvailabilityChanges=H.meaningfulChanges({
  project:{quality:null},
  lastVisit:{deliverySha:'same',deliveryKind:'good',quality:{},analyticsAvailable:false,analyticsReceiving:null,openPullRequests:0,savedAt:'2026-09-29T01:00:00Z'},
  delivery:{sha:'same',vercel:{kind:'good'}},
  platform:{analytics:{available:true,receiving:true,recent:true}},
  openPullRequests:[],
  checkedAt:'2026-09-30T01:00:00Z',
  detailCheckedAt:'2026-09-30T01:00:00Z'
});
assert.strictEqual(analyticsAvailabilityChanges.find(item=>item.title==='Site analytics availability changed').section,'systemsDetails');
const releaseAndDeliveryChanges=H.meaningfulChanges({
  project:{quality:null},
  lastVisit:{deliverySha:'oldsha',deliveryKind:'bad',quality:{},analyticsAvailable:null,analyticsReceiving:null,openPullRequests:0,savedAt:'2026-09-29T01:00:00Z'},
  delivery:{sha:'20d0bd7abcdef',message:'Promote Project Health action destination cleanup',vercel:{kind:'good'},updatedAt:'2026-09-30T01:00:00Z'},
  platform:{},
  openPullRequests:[],
  checkedAt:'2026-09-30T01:00:00Z'
});
assert.strictEqual(releaseAndDeliveryChanges.find(item=>item.title==='New production release').detail,'Promote Project Health action destination cleanup');
assert.strictEqual(releaseAndDeliveryChanges.find(item=>item.title==='Delivery status improved').detail,'Needs attention → Healthy');
assert.doesNotMatch(releaseAndDeliveryChanges.find(item=>item.title==='New production release').detail,/20d0bd7/);
// Cowork, Oct 12: the changes timeline showed "Delivery status changed: Healthy → Unknown" while the card
// read Healthy. Unknown is a check that could not confirm a state, not a transition.
{
  const M=require('../project-health-model.js');
  const deliveryChange=(beforeKind,nowKind)=>M.meaningfulChanges({
    project:{quality:null},
    lastVisit:{deliverySha:'same',deliveryKind:beforeKind,quality:{},analyticsAvailable:null,openPullRequests:0},
    delivery:{sha:'same',vercel:{kind:nowKind}},
    platform:{},openPullRequests:[],checkedAt:'2026-10-12T01:00:00Z'
  }).filter(item=>/^Delivery status/.test(item.title));
  assert.deepStrictEqual(deliveryChange('good','unknown'),[],'Healthy → Unknown is not a change');
  assert.deepStrictEqual(deliveryChange('unknown','good'),[],'Unknown → Healthy is not a change either (no flip-flop pair)');
  assert.deepStrictEqual(deliveryChange('bad','unknown'),[]);
  assert.deepStrictEqual(deliveryChange('good','incomplete'),[]);
  assert.deepStrictEqual(deliveryChange('good','good'),[]);
  assert.deepStrictEqual(deliveryChange('good','bad').map(item=>[item.title,item.detail]),[['Delivery status changed','Healthy → Needs attention']]);
  assert.deepStrictEqual(deliveryChange('warn','good').map(item=>[item.title,item.detail]),[['Delivery status improved','Watch → Healthy']]);
  // An older saved snapshot that recorded "unknown" is filtered at render time.
  const legacyBaseline=M.visitBaseline({projectId:'tastemake',delivery:{sha:'same',vercel:{kind:'unknown'}},snapshotAt:'2026-10-12T00:00:00Z'});
  assert.strictEqual(legacyBaseline.deliveryKind,null);
  assert.deepStrictEqual(M.meaningfulChanges({project:{quality:null},lastVisit:legacyBaseline,delivery:{sha:'same',vercel:{kind:'good'}},platform:{},openPullRequests:[],checkedAt:'2026-10-12T01:00:00Z'}),[]);
  // A snapshot saved while delivery read "unknown" keeps the last known state, so a real change across
  // the gap (Healthy → Unknown → Needs attention) still shows as Healthy → Needs attention.
  const savedDuringGap=M.serializeProjectData({project:{id:'tastemake'},delivery:{sha:'same',vercel:{kind:'unknown'}},lastVisit:{deliveryKind:'good'}});
  assert.strictEqual(savedDuringGap.deliveryKnownKind,'good');
  const gapBaseline=M.visitBaseline(savedDuringGap);
  assert.strictEqual(gapBaseline.deliveryKind,'good');
  assert.deepStrictEqual(M.meaningfulChanges({project:{quality:null},lastVisit:gapBaseline,delivery:{sha:'same',vercel:{kind:'bad'}},platform:{},openPullRequests:[],checkedAt:'2026-10-12T01:00:00Z'}).filter(item=>/^Delivery status/.test(item.title)).map(item=>item.detail),['Healthy → Needs attention']);
  assert.strictEqual(M.serializeProjectData({project:{id:'tastemake'},delivery:{sha:'same',vercel:{kind:'bad'}},lastVisit:{deliveryKind:'good'}}).deliveryKnownKind,'bad');
}
// Cowork, Oct 12: a re-run with the same score read "Improved 0 points · 100%".
{
  const M=require('../project-health-model.js');
  const evalChange=(oldScore,newScore)=>M.meaningfulChanges({
    project:{quality:'state'},
    lastVisit:{deliverySha:'same',quality:{askAt:'2026-10-11T00:00:00Z',askScore:oldScore},analyticsAvailable:null,openPullRequests:0},
    delivery:{sha:'same'},
    quality:{ask:{ask_grounding:newScore,created_at:'2026-10-12T00:00:00Z'}},
    platform:{},openPullRequests:[],checkedAt:'2026-10-12T01:00:00Z'
  }).find(item=>/Answer-quality eval/.test(item.title));
  // Nov 3: a saved visit does not record which scenarios ran, so a later run is never scored against it; the score stays.
  const visit=evalChange(0.9,0.95);
  assert.deepStrictEqual([visit.title,visit.detail],['Answer-quality eval re-run','Not comparable with your last visit: the run records don’t show which scenarios ran · now 95%']);
  // The change wording itself, for comparable runs.
  const change=(oldScore,newScore)=>M.evalChangeDetail(M.scoreDeltaPoints(newScore,oldScore),newScore);
  const up={detail:change(0.9,0.95)},down={detail:change(1,0.875)},same={detail:change(1,1)},tiny={detail:change(1,0.9996)};
  assert.strictEqual(up.detail,'Improved 5 points to 95%');
  assert.strictEqual(down.detail,'Declined 12.5 points to 87.5%');
  assert.strictEqual(same.detail,'Unchanged at 100%');
  assert.strictEqual(tiny.detail,'Unchanged at 100%','a change that rounds to zero is unchanged, not "Declined 0 points"');
  assert.strictEqual(M.evalChangeDetail(null,0.8),'New controlled run recorded · 80%');
  assert.strictEqual(M.scoreDeltaPoints(1,1),0);
  assert.ok(Object.is(M.scoreDeltaPoints(0.99996,1),0),'negative zero is normalised');
  assert.strictEqual(M.scoreDeltaPoints(null,1),null);
  for(const item of [up,down,same,tiny])assert.doesNotMatch(item.detail,/\b0 points/);
}
assert.match(H.freshnessMeta('2026-09-30T01:00:00Z','2026-09-30T01:00:00Z',9999).label,/Updated|May be stale/);
assert.strictEqual(H.trendText(12.5),'↑ 12.5% vs previous 30 days');
assert.strictEqual(H.trendText(-4),'↓ 4% vs previous 30 days');

const reviewItems=H.activityReviewItems({
  project:{id:'state',name:'State'},
  activity:{
    available:true,
    deployments:{recent_failures:[{id:'dpl_bad',message:'Build failed',created_at:100,recovered:true,recovered_at:200,url:'https://vercel.com/example'}]},
    runtime:{issues:[{key:'/api/ask|boom',path:'/api/ask',message:'boom',status:500,count:3,last_seen:300,source_url:'https://vercel.com/example'}]}
  }
});
assert.strictEqual(reviewItems.length,2);
assert.strictEqual(reviewItems[0].kind,'runtime');
assert.strictEqual(reviewItems[1].resolved,true);
assert.strictEqual(reviewItems[0].owner,'Engineering');
assert.match(reviewItems[0].impact,/Users may be seeing errors/);
assert.strictEqual(reviewItems[1].owner,'No action');
const activeDeployItem=H.activityReviewItems({
  project:{id:'state',name:'State'},
  activity:{available:true,deployments:{recent_failures:[{id:'dpl_live',message:'Build failed',created_at:500,recovered:false}]},runtime:{issues:[]}}
})[0];
assert.match(activeDeployItem.title,/Release blocked/);
assert.match(activeDeployItem.impact,/previous production version/i);
const previewOnlyDelivery={
  project:{id:'state',name:'State'},
  delivery:{vercel:{kind:'bad'},failedChecks:[]},
  activity:{available:true,deployments:{recent_failures:[]},runtime:{issues:[]}}
};
assert.strictEqual(H.deliveryAttentionForData(previewOnlyDelivery).kind,'good');
assert.match(H.deliveryAttentionForData(previewOnlyDelivery).title,/No active production release failure/);

const safeQuality=H.safeExternalQualitySnapshot({
  project:'tastemake',
  endpoint:{rule_checks:{passed:2,total:2},grounding_findings:[{detail:'private-ish detail'}],failing_fixtures:['x']}
});
assert.strictEqual(safeQuality.endpoint.rule_checks.passed,2);
assert.strictEqual(Object.prototype.hasOwnProperty.call(safeQuality.endpoint,'grounding_findings'),false);
assert.strictEqual(Object.prototype.hasOwnProperty.call(safeQuality.endpoint,'failing_fixtures'),false);


const renderConfig=fs.readFileSync(require.resolve('../render.yaml'),'utf8');
assert.match(renderConfig,/https:\/\/www\.contextswitch\.tech/);
assert.match(renderConfig,/https:\/\/state\.contextswitch\.tech/);
const stateVercelConfig=JSON.parse(fs.readFileSync(require.resolve('./vercel.json'),'utf8'));
// Oct 10: compares with the last deployed commit again, but must never exit with anything but 0
// or 1 (the Sept 26 shallow-clone failure). Behavior is tested in test_vercel_ignore_step.py.
assert.match(stateVercelConfig.ignoreCommand,/^P="\$VERCEL_GIT_PREVIOUS_SHA";/);
assert.match(stateVercelConfig.ignoreCommand,/git cat-file -e "\$P\^\{commit\}" 2>\/dev\/null \|\| exit 1/);
assert.ok(stateVercelConfig.ignoreCommand.length<=256,'Vercel rejects an ignoreCommand longer than 256 characters');
assert.match(stateVercelConfig.ignoreCommand,/&& exit 0 \|\| exit 1$/);
assert.match(stateVercelConfig.ignoreCommand,/git diff --quiet "\$P" HEAD -- \./);

const healthHtml=fs.readFileSync(require.resolve('../project-health.html'),'utf8');
assert.doesNotMatch(healthHtml,/Product health triage/);
assert.match(healthHtml,/Spot problems, understand what they mean for users/);
assert.match(healthHtml,/How Project Health works/);
assert.match(healthHtml,/Role &amp; attribution/);
assert.match(healthHtml,/id="projectCheckButton"/);
assert.match(healthHtml,/id="drawerCopyHandoffButton"/);
assert.match(healthHtml,/id="changesPanel"/);
assert.match(healthHtml,/id="investigationDrawer"[^>]*hidden/);
assert.match(healthHtml,/investigation-drawer\[hidden\].*display:none!important/);
assert.match(healthHtml,/drawer-copy\[hidden\].*display:none!important/);
assert.match(healthHtml,/id="projectActionMenu"/);
assert.match(healthHtml,/aria-label="More project options"/);
assert.match(healthHtml,/<dialog class="info-dialog" id="systemsDetails"/);
assert.match(healthHtml,/Systems &amp; connections/);
assert.match(healthHtml,/<dialog class="info-dialog" id="aboutProjectHealth"/);
assert.match(healthHtml,/About Project Health/);
assert.doesNotMatch(healthHtml,/<details class="about-dashboard">/);
assert.doesNotMatch(healthHtml,/<details class="systems-details"/);
assert.match(healthHtml,/data-tab="overview"/);
assert.match(healthHtml,/data-tab="ai-quality"/);
assert.match(healthHtml,/data-tab="releases"/);
assert.match(healthHtml,/data-tab="decision-support"/);
assert.doesNotMatch(healthHtml,/data-tab="usage"/);
assert.doesNotMatch(healthHtml,/data-tab="investigation"/);
assert.doesNotMatch(healthHtml,/data-tab="technical"/);
assert.doesNotMatch(healthHtml,/data-tab="activity"/);
assert.match(healthHtml,/id="deliveryPanel" data-tab-panel="releases"/);
assert.match(healthHtml,/id="mockDashboardOverview" data-tab-panel="overview"/);
assert.match(healthHtml,/id="productFocusPanel" data-tab-panel="decision-support"/);
assert.match(healthHtml,/id="decisionSupportPanel" data-tab-panel="decision-support"/);
assert.match(healthHtml,/id="analyticsPanel" hidden/);
assert.match(healthHtml,/id="overviewInvestigationPanel" hidden/);
assert.match(healthHtml,/id="overviewActivityPanel" hidden/);
assert.match(healthHtml,/id="attentionPanel" hidden/);
assert.match(healthHtml,/id="overviewHealthPanel" hidden/);
assert.match(healthHtml,/id="overviewQualitySummaryPanel" hidden/);
assert.match(healthHtml,/id="infrastructurePanel"/);
assert.doesNotMatch(healthHtml,/id="infrastructurePanel" data-tab-panel="overview"/);
assert.match(healthHtml,/id="projectLinksMenu"/);
assert.match(healthHtml,/\.button\[hidden\]\{display:none!important\}/);
assert.doesNotMatch(healthHtml,/>More<\/summary>/);
assert.match(healthHtml,/delivery-split/);
assert.match(healthHtml,/activity-type/);
assert.match(healthHtml,/id="decisionSupportPanel"/);
assert.match(healthHtml,/id="productNoteDialog"/);
assert.match(healthHtml,/Record a decision or change/);
assert.match(healthHtml,/:focus-visible/);
assert.match(healthHtml,/prefers-reduced-motion:reduce/);
assert.match(healthHtml,/incident-episode/);
assert.doesNotMatch(healthHtml,/id="prepareHandoffButton"/);
assert.match(healthHtml,/productFocusPanel/);
assert.doesNotMatch(healthHtml,/See a bounded investigation/);
assert.doesNotMatch(healthHtml,/id="investigationDemo"/);
assert.match(H.PROJECTS[0].focus,/without giving AI authority/);
assert.ok(H.PROJECTS[1].evidence.includes('Recommendation breadth'));
assert.match(H.PROJECTS[1].nextDecision,/canonical store/);
assert.match(H.PROJECTS.find(p=>p.id==='narc').nextDecision,/first-play flow/);
assert.match(H.PROJECTS[0].description,/Human-reviewed project truth system/);
assert.strictEqual(H.PROJECTS[0].qualityLabel,'AI Evals');
assert.strictEqual(H.PROJECTS[1].qualityLabel,'Recommendation Quality');
assert.strictEqual(H.PROJECTS.find(p=>p.id==='narc').qualityLabel,'Game Quality');
assert.match(H.PROJECTS[0].links.vercel,/vercel\.com/);
assert.match(H.PROJECTS[0].links.renderProduction,/dashboard\.render\.com/);
assert.match(H.PROJECTS[0].links.neon,/neon\.tech/);
assert.deepStrictEqual(H.PROJECTS[0].releasePaths,['implementation-context-prototype','state-project-complete']);
assert.ok(H.PROJECTS[0].releaseIgnore.test('Project Health dashboard update'));
assert.ok(H.PROJECTS[0].releaseIgnore.test('Align prompt assertions after final compaction'));
assert.ok(H.PROJECTS[0].evalBehaviorPaths.includes('state-project-complete/question_review_prompt.py'));
assert.strictEqual(H.infrastructureAttention({render:{configured:true,environments:{production:{ok:true}}}}),null);

const unopenedState={...H.emptyProjectData(H.PROJECTS[0]),fresh:true,quality:H.normalizeQuality({controlled_evals:{latest_review_interpretation:null,latest_ask_quality:null}})};
assert.strictEqual(H.productOpenItems(unopenedState).length,1);
assert.strictEqual(H.projectStatus(unopenedState).label,'Watch');
assert.strictEqual(H.releaseReadiness({...unopenedState,delivery:{vercel:{kind:'good'}}}).label,'Watch');
// A release is only "Healthy" when every State quality signal was actually measured (PR #429).
const partlyMeasuredRelease=H.releaseReadiness({...unopenedState,quality:H.normalizeQuality({controlled_evals:{latest_review_interpretation:{overall_pass_rate:1,high_severity_failures:0,total:1},latest_ask_quality:{overall_pass_rate:1,high_severity_failures:0,total:1}}}),delivery:{vercel:{kind:'good'}}});
assert.strictEqual(partlyMeasuredRelease.label,'Watch');
const healthyRelease=H.releaseReadiness({...unopenedState,quality:H.normalizeQuality({controlled_evals:{latest_review_interpretation:{overall_pass_rate:1,high_severity_failures:0,total:1},latest_ask_quality:{overall_pass_rate:1,ask_grounding:1,authority_accuracy:1,uncertainty_accuracy:1,high_severity_failures:0,total:1}}}),delivery:{vercel:{kind:'good'}}});
assert.strictEqual(healthyRelease.label,'Healthy');
assert.strictEqual(healthyRelease.kind,'good');
const blockedRelease=H.releaseReadiness({...unopenedState,activity:{available:true,deployments:{recent_failures:[{id:'release-fail',created_at:'2026-09-30T18:00:00Z',recovered:false,message:'failed'}]},runtime:{issues:[]}},delivery:{vercel:{kind:'bad'}}});
assert.strictEqual(blockedRelease.label,'Needs attention');
assert.strictEqual(blockedRelease.kind,'bad');
assert.ok(H.setupGaps({...unopenedState,platform:{analytics:{configured:false,available:false},neon:{configured:false,available:false}},runInfo:{configured:false}}).some(item=>item.label==='AI cost'));
const stateWithAi={...unopenedState,platform:{analytics:{configured:true,available:true},neon:{configured:true,available:true},aiTelemetry:{configured:true,available:true,cost:{partial:true}}},runInfo:{configured:true}};
assert.ok(!H.setupGaps(stateWithAi).some(item=>item.label==='AI response speed'));
assert.ok(H.setupGaps(stateWithAi).some(item=>item.label==='AI cost coverage'));

const handoff=H.projectHandoff({
  ...stateWithAi,
  delivery:{sha:'abc1234',message:'Ship handoff feature',updatedAt:'2026-09-29T10:00:00Z',vercel:{kind:'good'}}
});
assert.strictEqual(handoff.handoff,true);
assert.match(handoff.handoffText,/State project handoff/);
assert.match(handoff.handoffText,/Next decision/);
assert.match(handoff.handoffText,/No immediate product decision|Rerun the AI evals|Run the controlled AI evals to get a quality result|Review the failed high-severity scenarios/);
const narcWithNoAi={...H.emptyProjectData(H.PROJECTS.find(p=>p.id==='narc')),fresh:true,platform:{analytics:{configured:true,available:true},aiTelemetry:{configured:false,not_applicable:true}}};
assert.ok(!H.setupGaps(narcWithNoAi).some(item=>/^AI /.test(item.label)));


const quick=H.quickProjectCheck({
  project:{id:'state',quality:'state'},
  delivery:{vercel:{kind:'good',label:'Vercel deploy healthy'}},
  externalQuality:null,
  quality:healthy,
  activity:{runtime:{issues:[]}},
  platform:{render:{environments:{production:{ok:true}}}}
});
assert.strictEqual(quick.quickCheck,true);
assert.strictEqual(quick.title,'No immediate issue found');
assert.ok(quick.checks.some(item=>item.label==='Production deployment'&&item.value==='Healthy'));
assert.ok(quick.checks.some(item=>item.label==='Production backend'&&item.value==='Healthy'));

const quickHandoff=H.projectHandoff({
  ...H.emptyProjectData(H.PROJECTS[0]),
  fresh:true,
  quality:healthy,
  delivery:{sha:'abc',message:'State release',updatedAt:'2026-09-30T01:00:00Z',vercel:{kind:'good'}},
  investigation:quick
});
assert.match(quickHandoff.handoffText,/No immediate issue found/);
assert.match(quickHandoff.handoffText,/Production deployment: Healthy/);

const evalDetailsHtml=fs.readFileSync(require.resolve('../state-evals.html'),'utf8');
assert.match(evalDetailsHtml,/State eval details/);
// Nov 5: catalog counts are computed from the assembled scenario lists (state-eval-details-counts-tests.js), not written in.
assert.doesNotMatch(evalDetailsHtml,/\d+ scenarios<\/span>/);
assert.match(evalDetailsHtml,/id="catalogScenarioCount"/);
assert.match(evalDetailsHtml,/Update understanding/);
assert.match(evalDetailsHtml,/Answer quality/);
// The page must keep saying the eval cases are constructed test data and that raw content is not published (reworded in PR #422).
assert.match(evalDetailsHtml,/deliberately constructed test data, not customer or private project content/);
assert.match(evalDetailsHtml,/Raw production content and full model transcripts are not published here/);
assert.match(evalDetailsHtml,/Failed scenarios/);
assert.match(evalDetailsHtml,/Run AI evals/);
assert.match(evalDetailsHtml,/Investigate this failure/);
const runApiSource=fs.readFileSync(require.resolve('../api/project-health-run.js'),'utf8');
assert.match(runApiSource,/already running/);
assert.match(runApiSource,/RUN_COOLDOWN_MS/);
assert.doesNotMatch(runApiSource,/can only be started from the protected Project Health preview/);
const projectHealthSource=fs.readFileSync(require.resolve('../project-health.js'),'utf8')+fs.readFileSync(require.resolve('../project-health-model.js'),'utf8'); // split in #452
assert.match(projectHealthSource,/View full scenario catalog/);
assert.match(projectHealthSource,/data-attention-action="review-quality"/);
assert.match(projectHealthSource,/drawerCopyHandoffButton/);
assert.match(projectHealthSource,/Changed since last visit/);
assert.match(projectHealthSource,/Previous investigations/);
// Scoped release-commit selection moved server-side with the GitHub reads (QA, Oct 10).
const githubFunctionSource=fs.readFileSync(require.resolve('../api/project-health-github.js'),'utf8');
assert.match(githubFunctionSource,/commits\?sha=/);
assert.match(githubFunctionSource,/project\.releasePaths/);
assert.doesNotMatch(projectHealthSource,/View AI eval results/);
assert.match(projectHealthSource,/headerRunChecksButton\.hidden=!canRun&&!activeEvalRun/);
assert.match(projectHealthSource,/setActiveTab\('ai-quality'\)/);
assert.doesNotMatch(projectHealthSource,/ai-learning-git-staging-cairn10\.vercel\.app\/project-health/);
assert.doesNotMatch(projectHealthSource,/control:'investigate'/);
assert.match(projectHealthSource,/AI evals are running/);
assert.match(projectHealthSource,/Run a specific eval suite/);
assert.match(projectHealthSource,/Update understanding<\/strong><span>How State interprets new evidence/);
assert.match(projectHealthSource,/suite-action-run">Run →/);
assert.match(projectHealthSource,/deliveryAttentionForData\(data\)/);
assert.match(projectHealthSource,/on-demand-panel/);
assert.doesNotMatch(projectHealthSource,/Check update understanding/);
assert.doesNotMatch(projectHealthSource,/Check answer quality/);
assert.match(projectHealthSource,/Starting checks/);
assert.doesNotMatch(projectHealthSource,/control:'evals'/);
assert.match(projectHealthSource,/Previous results remain visible until the new run finishes/);
assert.match(projectHealthSource,/project-switcher-item/);
assert.match(projectHealthSource,/data-summary-filter/);
assert.match(projectHealthSource,/unreviewedIncidents/);
assert.doesNotMatch(projectHealthSource,/Recent check details/);
assert.match(projectHealthSource,/stateEvalBehaviorStale/);
assert.match(projectHealthSource,/activityTimelineItems/);
assert.match(projectHealthSource,/Deployment failure · '.+attempts/);
assert.match(projectHealthSource,/activityDayLabel/);
assert.match(projectHealthSource,/data-activity-filter/);
assert.match(projectHealthSource,/aria-pressed/);
assert.match(projectHealthSource,/aria-busy="true"/);
assert.match(projectHealthSource,/Show '.+attempts/);
assert.doesNotMatch(projectHealthSource,/a\.visitors|a\.pageviews|aSummary\.(visitors|pageviews)|'Visitors · 30d'|'Page views · 30d'/,'the analytics card shows the signal, not raw counts');
assert.match(projectHealthSource,/analyticsSignal\(a\)/);
assert.match(projectHealthSource,/Release pipeline/);
assert.doesNotMatch(projectHealthSource,/Attention needed/);
assert.match(projectHealthSource,/Needs attention/);
assert.match(projectHealthSource,/label:'Site analytics'/);
assert.match(projectHealthSource,/Site analytics changed/);
assert.match(projectHealthSource,/health-card-head/);
assert.match(projectHealthSource,/showFreshness=item\.fresh\?\.stale/);
assert.doesNotMatch(projectHealthSource,/health-chevron/);
assert.match(projectHealthSource,/Data available/);
assert.match(projectHealthSource,/System health/);
assert.match(projectHealthSource,/stateScenarioCard/);
assert.match(projectHealthSource,/scenarios passed/);
assert.match(projectHealthSource,/Open analytics ↗/);
assert.match(projectHealthSource,/data-open-about/);
assert.match(projectHealthSource,/operationalNextDecision/);
assert.match(projectHealthSource,/releaseRiskChecklist/);
assert.match(projectHealthSource,/regressionSignal/);
assert.match(projectHealthSource,/healthConsistencyIssues/);
assert.match(projectHealthSource,/Decision support/);
assert.match(projectHealthSource,/What we cannot confirm/);
assert.match(projectHealthSource,/Decision & change log/);
assert.match(projectHealthSource,/data-add-product-note/);
// Oct 27: the decision log is server-stored (key-only writes), not per-browser localStorage.
assert.doesNotMatch(projectHealthSource,/project-health-product-notes/);
assert.match(projectHealthSource,/\/api\/project-health-decisions\?project=/);
assert.match(projectHealthSource,/'X-Project-Health-Decision-Key':key/);
assert.match(healthHtml,/id="productNoteKey" name="key" type="password"/);
assert.match(projectHealthSource,/Next evidence:/);
assert.match(projectHealthSource,/accepted ambiguity outcome/);
assert.match(projectHealthSource,/not surfaced through an accepted uncertainty path/);
assert.match(projectHealthSource,/User impact:/);
assert.match(projectHealthSource,/Full AI eval details/);
assert.doesNotMatch(projectHealthSource,/Investigate this issue →/);
assert.match(projectHealthSource,/Review AI evals →/);
assert.match(projectHealthSource,/projectCheckButton\.textContent=data\.investigation\?\.loading\?'Investigating…':'Investigate'/);
assert.match(projectHealthSource,/projectCheckButton\.classList\.add\('primary'\)/);
assert.match(projectHealthSource,/PROJECTS\.length<=3/);
assert.doesNotMatch(projectHealthSource,/AI evals running…':'Run all AI evals/);
assert.doesNotMatch(projectHealthSource,/changes-zero[^>]*data-tab-target/);

const recurring=H.recurringFailureSignal({
  project:{quality:'state'},
  quality:{recent:[
    {suite:'ask_quality',failure_details:[{scenario_id:'ask_conflicting_evidence'}]},
    {suite:'ask_quality',failure_details:[{scenario_id:'ask_conflicting_evidence'}]}
  ]}
});
assert.strictEqual(recurring.kind,'warn');
assert.match(recurring.detail,/2 recent runs/);

const operational=H.operationalSignals({
  project:{id:'state',quality:'state'},
  quality:{resolvedReviews:4,materialEditRate:.25,recent:[]},
  platform:{aiTelemetry:{available:true,response_speed:{sample_size:12,p95_ms:2400}}}
});
assert.ok(operational.some(item=>item.label==='AI response speed'&&item.status==='Measured'));
assert.ok(operational.some(item=>item.label==='Human review burden'&&/25% materially edited/.test(item.detail)));
assert.ok(!operational.some(item=>item.label==='Agent workflow'));
assert.ok(H.setupGaps({project:{id:'state'},platform:{aiTelemetry:{available:true,cost:{partial:false}}},runInfo:{configured:true}}).some(item=>item.label==='Agent workflow telemetry'));

const operationalCompared=H.operationalSignals({
  project:{id:'state',quality:'state'},
  quality:{resolvedReviews:1,materialEditRate:0,recent:[]},
  platform:{aiTelemetry:{available:true,response_speed:{sample_size:10,p95_ms:8200}}},
  previousPlatform:{aiTelemetry:{available:true,response_speed:{sample_size:8,p95_ms:5700}}},
  investigationHistory:[{id:'phinv_0123456789abcdef',observedAt:new Date(Date.now()-2*24*60*60*1000).toISOString(),trigger:'AI eval failure · ask_conflicting_evidence',outcome:null}]
});
const speedChanged=operationalCompared.find(item=>item.label==='AI response speed');
// Nov 15: the saved value was this browser's previous page load, so no delta is shown against it.
assert.strictEqual(speedChanged.status,'Measured');
assert.doesNotMatch(speedChanged.detail,/last saved|slower|faster/);
const openInvestigation=operationalCompared.find(item=>item.label==='Open investigation');
assert.strictEqual(openInvestigation.status,'Open');
assert.match(openInvestigation.detail,/no outcome recorded yet/);


const regressionWithBuilds=H.regressionSignal({
  project:{quality:'state'},
  quality:{recent:[
    {suite:'ask_quality',created_at:'2026-10-01T12:00:00Z',overall_pass_rate:.8,build:'abcdef123456',scoring_version:'sv1'},
    {suite:'ask_quality',created_at:'2026-09-30T12:00:00Z',overall_pass_rate:1,build:'123456abcdef',scoring_version:'sv1'}
  ]}
});
assert.strictEqual(regressionWithBuilds.kind,'warn');
assert.match(regressionWithBuilds.detail,/123456a → abcdef1/);

const operationalContext=H.operationalSignals({
  project:{id:'state',quality:'state'},
  quality:{
    resolvedReviews:0,
    review:{errors:1},
    ask:{errors:0},
    recent:[
      {suite:'review_interpretation',created_at:'2026-10-01T12:00:00Z',model_identifier:'claude-haiku-4-5-20251001'},
      {suite:'review_interpretation',created_at:'2026-09-30T12:00:00Z',model_identifier:'older-model'}
    ]
  },
  platform:{aiTelemetry:{available:true,response_speed:{sample_size:0}}}
});
assert.ok(operationalContext.some(item=>item.label==='Eval execution'&&item.status==='Watch'));
assert.ok(operationalContext.some(item=>item.label==='Eval context changed'&&item.status==='Context'));
assert.ok(!operationalContext.some(item=>item.label==='Human review burden'));
assert.ok(!operationalContext.some(item=>item.label==='AI response speed'));

const operationalDeployments=H.operationalSignals({
  project:{id:'tastemake',quality:'external'},
  activity:{lookback_days:7,deployments:{recent_failures:[
    {recovered:true},{recovered:true},{recovered:false}
  ]}},
  platform:{aiTelemetry:{available:true,response_speed:{sample_size:2,p95_ms:1200}}}
});
const deploymentPattern=operationalDeployments.find(item=>item.label==='Release attempts');
assert.strictEqual(deploymentPattern.status,'Pattern');
assert.match(deploymentPattern.detail,/3 failed production-target deployment attempts/);
assert.match(deploymentPattern.detail,/2 later recovered/);

const evalCoverageGaps=H.setupGaps({
  project:{id:'state'},
  delivery:{sha:'abcdef1234567890'},
  quality:{review:{build:'1234567abcdef'},ask:{build:'1234567abcdef'}},
  platform:{aiTelemetry:{available:true,cost:{partial:false},workflow:{available:true}},neon:{available:true}},
  runInfo:{configured:true}
});
assert.ok(evalCoverageGaps.some(item=>item.label==='Current release eval coverage'));

const splitEvalBuildGaps=H.setupGaps({
  project:{id:'state'},
  delivery:{sha:'abcdef1234567890'},
  quality:{review:{build:'1234567abcdef'},ask:{build:'7654321abcdef'}},
  platform:{aiTelemetry:{available:true,cost:{partial:false},workflow:{available:true}},neon:{available:true}},
  runInfo:{configured:true}
});
assert.ok(splitEvalBuildGaps.some(item=>item.label==='Eval build alignment'));

const evalContextDetails=H.operationalSignals({
  project:{id:'state',quality:'state'},
  quality:{recent:[
    {suite:'ask_quality',created_at:'2026-10-01T12:00:00Z',provider:'anthropic',model_identifier:'new-model',total:12},
    {suite:'ask_quality',created_at:'2026-09-30T12:00:00Z',provider:'openai',model_identifier:'old-model',total:10}
  ]},
  platform:{aiTelemetry:{available:true,response_speed:{sample_size:0}}}
}).find(item=>item.label==='Eval context changed');
assert.match(evalContextDetails.detail,/provider: openai → anthropic/);
assert.match(evalContextDetails.detail,/scenarios: 10 → 12/);

const workflowText=fs.readFileSync(require.resolve('../.github/workflows/question-review-live.yml'),'utf8');
assert.match(workflowText,/suite:/);
assert.match(workflowText,/record_environment:/);
assert.match(workflowText,/github\.ref == 'refs\/heads\/main' \|\| github\.ref == 'refs\/heads\/staging'/);
assert.match(workflowText,/github\.ref == 'refs\/heads\/staging' && inputs\.suite == 'all'/);
assert.match(workflowText,/run_quality_evals\.py/);

// Review #5 (Oct 2026): a suite that has not loaded must read as unknown, never as "0 failures"/green.
const healthJs=fs.readFileSync(require.resolve('../project-health.js'),'utf8')+fs.readFileSync(require.resolve('../project-health-model.js'),'utf8'); // split in #452
// Oct 27: the cards come from stateMetricCards; with no results loaded every card is unknown with the loading signal.
assert.ok(H.stateMetricCards(null,'Loading…').every(card=>card.kind==='unknown'&&card.signal==='Loading…'&&card.score==null));
assert.match(healthJs,/stateMetricCards\(q,unknownSignal\)/);
assert.match(fs.readFileSync(require.resolve('../project-health-redesign.css'),'utf8'),/\.mock-kpi-signal\.unknown/);

console.log('Project Health shell tests passed');

// PR readiness refresh: evidence-first Project Health actions.

// A project with no quality source reads as "not connected", never as another project's checks or as an issue.
const authorityLab={...H.PROJECTS.find(p=>p.id==='authority-lab'),noQualitySource:true};
assert.ok(H.PROJECTS.filter(p=>p.noQualitySource).every(p=>p.id!=='narc'&&p.quality!=='state'));
assert.strictEqual(H.projectQualityLabel({project:authorityLab,externalQuality:null}),'Not connected yet');
const authorityQuick=H.quickProjectCheck({
  project:authorityLab,
  delivery:{vercel:{kind:'good',label:'Vercel deploy healthy'}},
  externalQuality:null,
  activity:{runtime:{issues:[]}},
  platform:{}
});
assert.strictEqual(authorityQuick.title,'No immediate issue found');
assert.ok(authorityQuick.checks.some(item=>item.label==='Automated quality'&&item.value==='Not connected yet'));

// Delivery judges each check by its latest run and ignores a project's paid eval jobs (Oct 16:
// a flaky eval run on main's tip read as "A release check failed").
const MODEL_H=require('../project-health-model.js');
const statePH=MODEL_H.PROJECTS.find(p=>p.id==='state');
const evalJobs=[...fs.readFileSync(require('path').join(__dirname,'..','.github','workflows','question-review-live.yml'),'utf8').matchAll(/^  ([a-z_-]+):\s*$/gm)].map(m=>m[1]).filter(name=>!['schedule','workflow_dispatch'].includes(name));
assert.deepStrictEqual([...statePH.evalCheckNames].sort(),evalJobs.sort(),'evalCheckNames must match the State AI quality check job ids');
const mixedRuns={check_runs:[
  {name:'quality',conclusion:'failure',completed_at:'2026-10-16T20:04:00Z'},
  {name:'walkthrough',conclusion:'failure',completed_at:'2026-10-16T20:04:00Z'},
  {name:'python',conclusion:'failure',completed_at:'2026-10-16T19:00:00Z'},
  {name:'python',conclusion:'success',completed_at:'2026-10-16T19:30:00Z'},
  {name:'javascript',conclusion:'success',completed_at:'2026-10-16T19:00:00Z'}
]};
assert.deepStrictEqual(MODEL_H.deliveryHealth({name:'main',commit:{sha:'a'}},{statuses:[]},mixedRuns,statePH).failedChecks,[]);
assert.strictEqual(MODEL_H.deliveryHealth({name:'main',commit:{sha:'a'}},{statuses:[]},mixedRuns).failedChecks.length,2,'without a project, eval jobs still count');
// The investigation report's **Label:** headings render bold, never as asterisks (Oct 20).
{
  const report='**What happened:** A check failed.\n\n**Owner:** <Engineering>';
  const html=MODEL_H.investigationResultHtml({report,observedAt:'2026-10-20T00:00:00Z',sources:[]});
  assert.ok(html.includes('<strong>What happened:</strong> A check failed.'));
  assert.ok(!html.includes('**'));
  assert.ok(html.includes('&lt;Engineering&gt;'),'report text is still escaped');
  assert.strictEqual(MODEL_H.investigationHistorySummary({report}),'What happened: A check failed.');
}
// A failed check on a commit that deployed is not a failed deploy (Oct 20).
{
  const checkOnly=MODEL_H.deliveryAttention({vercel:{kind:'good'},failedChecks:[{name:'playwright'}]});
  assert.strictEqual(checkOnly.kind,'bad');
  assert.ok(checkOnly.checkFailed);
  assert.match(checkOnly.detail,/^This change deployed, but the "playwright" check failed/);
  assert.ok(!MODEL_H.deliveryAttention({vercel:{kind:'bad'},failedChecks:[]}).checkFailed);
  assert.match(MODEL_H.deliveryAttention({vercel:{kind:'warn'},failedChecks:[{name:'a'},{name:'b'}]}).detail,/^2 checks \(a, b\) failed/);
}
const reFailed={check_runs:[{name:'javascript',conclusion:'success',completed_at:'2026-10-16T19:00:00Z'},{name:'javascript',conclusion:'failure',completed_at:'2026-10-16T19:30:00Z'}]};
assert.strictEqual(MODEL_H.deliveryHealth({name:'main',commit:{sha:'a'}},{statuses:[]},reFailed,statePH).failedChecks.length,1,'a later failure still counts');

// Authority Lab's quality is its test workflow on main (Oct 17).
{
  const al=H.PROJECTS.find(p=>p.id==='authority-lab');
  assert.ok(!al.noQualitySource);
  assert.strictEqual(al.links.quality,'https://github.com/pedringt/authority-lab/actions/workflows/test.yml');
  const passing={project:'authority-lab',ci:{status:'completed',conclusion:'success',updated_at:'2026-10-16T20:40:01Z'},suites:[{name:'App and store tests',tests:399,passed:399,failed:0},{name:'Agent tooling tests',tests:46,passed:46,failed:0}],attention:[{kind:'good',title:'Latest Authority Lab tests pass'}]};
  assert.strictEqual(H.projectQualityLabel({project:al,externalQuality:passing}),'Automated tests pass');
  const failing={...passing,ci:{...passing.ci,conclusion:'failure'},attention:[{kind:'bad',title:'Automated tests are not green'}]};
  assert.strictEqual(H.externalQualityAttention(failing).kind,'bad');
  assert.ok(H.activityTimelineItems({project:al,externalQuality:passing}).some(item=>item.title==='Automated tests ran on main'));
}

// Server errors not monitored on this plan (Oct 19): an honest gap, never an issue.
{
  const notMonitored={...H.emptyProjectData(H.PROJECTS[0]),fresh:true,activity:{available:true,runtime:{available:false,coverage:'not_monitored',issues:[]}}};
  assert.ok(H.setupGaps(notMonitored).some(item=>item.label==='Server error monitoring'&&/Not monitored/.test(item.detail)));
  const quick=H.quickProjectCheck({...notMonitored,delivery:{vercel:{kind:'good'}}});
  assert.ok(quick.checks.some(item=>item.label==='User-facing server errors'&&item.value==='Not monitored on this plan'));
}

// Each project's quality cards live in QUALITY_VIEWS and use only that project's terms (Oct 19; the
// "else NARC" fallback once put NARC's game metrics on Authority Lab).
{
  const V=H.QUALITY_VIEWS;
  for(const project of H.PROJECTS.filter(p=>p.quality!=='state'))
    assert.ok(V[project.id]||project.noQualitySource,project.id+' needs a QUALITY_VIEWS entry or noQualitySource');
  const samples={
    tastemake:{project:'tastemake',ci:{conclusion:'success',updated_at:'2026-10-16T00:00:00Z'},endpoint:{rule_checks:{passed:6,total:6},validator_self_test:{caught:4,total:4}},baseline:{valid_fixture_outputs:{passed:5,total:6}},check_groups:[{name:'Recommendation grounding',detail:'x'}],attention:[{kind:'good',title:'ok'}],caveat:''},
    narc:{project:'narc',ci:{conclusion:'success'},recorded:{recorded_all_suites_green:true,full_playtest_pending:true},suites:[{name:'Core game regression',detail:'x'}],attention:[{kind:'warn',title:'Full first-run playtest still pending'}],caveat:''},
    'authority-lab':{project:'authority-lab',ci:{status:'completed',conclusion:'success',updated_at:'2026-10-16T20:40:01Z',html_url:'https://github.com/pedringt/authority-lab/actions/runs/1'},suites:[{name:'App and store tests',detail:'x',tests:399,passed:399,failed:0},{name:'Agent tooling tests',detail:'y',tests:46,passed:46,failed:0}],attention:[{kind:'good',title:'Latest Authority Lab tests pass'}],caveat:''}
  };
  const helpers={summaryCard:(title,score,note)=>'['+title+': '+note+']',kpi:(label,value,delta,kind,signal,sub)=>'['+label+': '+signal+' '+sub+']',pct:v=>v==null?null:Math.round(v*100)};
  const own={tastemake:/Recommendation/,narc:/game|playtest/i,'authority-lab':/tests/};
  const foreign={tastemake:/game|playtest|Agent tooling/i,narc:/Recommendation|Agent tooling|App and store/i,'authority-lab':/game|playtest|Recommendation|validator/i};
  for(const [id,view] of Object.entries(V)){
    const sample=samples[id];
    assert.ok(sample,'add a sample for '+id);
    const text=[view.summary(sample,helpers).cards,view.detail(sample,helpers).kpis,view.detail(sample,helpers).qualityCards,view.tab(sample),view.linkLabel].join(' ');
    assert.match(text,own[id],id+' renders its own terms');
    assert.doesNotMatch(text,foreign[id],id+' renders another project\'s terms');
  }
  assert.match(V['authority-lab'].summary(samples['authority-lab'],helpers).cards,/399 \/ 399 passing/);
}
