// Which commit Project Health calls a project's latest release, and which deploy it judges.
// Oct 12 (Cowork): State's delivery read "Unknown" because the newest State commit had no deploy status of its own
// (Vercel deploys only the last commit of a push).
// Nov 7 (production smoke test): a commit whose only deploys were staging previews read as the production release.
// Dec 21 (PH-02): the fallback to the branch tip made a town-only release State's "Latest release", with "Vercel deploy
// healthy" taken from a build Vercel had skipped for State and from the portfolio's deploy of the same commit.
// The rule now: the release is the project's own latest Vercel deployment for the branch's environment, if it contains
// the newest commit that changed the project's release paths; otherwise that commit, with whatever the branch tip's
// status for this project says, and a skipped build is never a deploy. No network: GitHub is a fake.
const path=require('path');
const api=require(path.join(__dirname,'..','api','project-health-github.js'));
const T=api._test;
let pass=0,fail=0;
function check(name,ok,detail=''){if(ok){pass++;console.log('✓',name)}else{fail++;console.error('✗',name,detail)}}
const project=T.PROJECTS.state;
const commit=(sha,minutesAgo,message)=>({sha,commit:{message,committer:{date:new Date(Date.UTC(2026,11,21)-minutesAgo*60000).toISOString()}}});
const context=(name,state,description)=>({context:'Vercel – '+name,state,description});
const built=name=>context(name,'success','Deployment has completed');
const skipped=name=>context(name,'success','Canceled by Ignored Build Step');
const deployment=(id,sha,environment,minutesAgo,state='success')=>({id,sha,environment,created_at:new Date(Date.UTC(2026,11,21)-minutesAgo*60000).toISOString(),state});

// repo.paths[ref]: the commits GitHub lists for the release paths as seen from that ref (branch name or commit).
// repo.deployments: every deployment record; the fake filters by the environment asked for, as GitHub does.
function fakeGh(repo){
  const asked=[];
  const gh=async url=>{
    asked.push(url);
    let m;
    if((m=url.match(/\/branches\/([^/?]+)$/)))return {name:m[1],commit:repo.tips[m[1]]};
    if((m=url.match(/\/commits\?sha=([^&]+)&path=([^&]+)/))){
      // One list per path in the real API; the fake returns them all for the first path and none for the second.
      return decodeURIComponent(m[2])===project.releasePaths[0]?(repo.paths[decodeURIComponent(m[1])]||[]):[];
    }
    if((m=url.match(/\/commits\?sha=([^&]+)&per_page=1$/)))return repo.commits?.[m[1]]?[repo.commits[m[1]]]:[];
    if((m=url.match(/\/deployments\?environment=([^&]+)/))){
      if(repo.deploymentsFail)throw new Error('GitHub request timed out');
      const environment=decodeURIComponent(m[1]);
      return (repo.deployments||[]).filter(item=>item.environment===environment);
    }
    if((m=url.match(/\/deployments\/(\d+)\/statuses/))){
      const found=(repo.deployments||[]).find(item=>String(item.id)===m[1]);
      return found?[{state:found.state,description:found.state==='success'?'Deployment has completed':'Deployment failed',created_at:found.created_at}]:[];
    }
    if((m=url.match(/\/commits\/([^/]+)\/status$/)))return {statuses:repo.statuses?.[m[1]]||[]};
    if(/\/check-runs/.test(url))return {check_runs:[]};
    if(/\/actions\/runs/.test(url))return {workflow_runs:[]};
    throw new Error('unexpected GitHub path in test: '+url);
  };
  return {gh,asked};
}

// Dec 21 on main, as GitHub reported it. The tip is a town-only release; State's newest release-path commit went out
// in the Dec 11 merge, which is State's latest Production deployment. Both commits carry a skipped "Vercel – state"
// status: the Dec 11 one was overwritten when staging was fast-forwarded to it and the preview build was skipped.
const townMerge=commit('773a6b8',0,'Merge pull request #776 from pedringt/staging\n\nRelease: town ground-stripe fix');
const dec11Merge=commit('beac15f',7000,'Merge pull request #771 from pedringt/staging\n\nRelease: town first-load fix, loading bar, case-study images');
const stateChange=commit('54ae04e',8000,'Round 3: staging review fixes, wide State image, résumé update');
const olderChange=commit('d9dd947',9000,'#759 #761: judge proposals on meaning');
const dec21=()=>({
  tips:{main:townMerge,staging:townMerge},
  paths:{main:[stateChange,olderChange],staging:[stateChange,olderChange],beac15f:[stateChange,olderChange]},
  commits:{beac15f:dec11Merge},
  statuses:{'773a6b8':[skipped('state'),built('ai-learning')],beac15f:[skipped('state'),built('ai-learning')]},
  deployments:[deployment(2,'beac15f','Production – state',7000),deployment(3,'773a6b8','Production – ai-learning',0),deployment(4,'beac15f','Preview – ai-learning',6999),deployment(1,'c9588cb','Production – state',9500)]
});

(async()=>{
  // ---- PH-02: a release that did not touch State is not State's latest release ----
  let f=fakeGh(dec21());
  let delivery=await T.loadDelivery(f.gh,project,'main');
  check('PH-02: a town-only merge at the tip is not State\'s latest release',delivery.sha!=='773a6b8'&&!/town ground-stripe/.test(delivery.message),JSON.stringify(delivery).slice(0,300));
  check('PH-02: the release named is the merge commit State last deployed to production',delivery.sha==='beac15f'&&/town first-load fix, loading bar, case-study images/.test(delivery.message),delivery.sha+' '+delivery.message);
  check('PH-02: its deploy result comes from State\'s own Production deployment',delivery.vercel.kind==='good'&&delivery.vercel.label==='Vercel deploy healthy',JSON.stringify(delivery.vercel));
  check('PH-02: the checks judged are the deployed commit\'s',f.asked.some(url=>url.includes('/commits/beac15f/check-runs'))&&!f.asked.some(url=>url.includes('/commits/773a6b8/check-runs')),f.asked.join('\n'));
  check('PH-02: the release date is that commit\'s',delivery.updatedAt===dec11Merge.commit.committer.date,delivery.updatedAt);
  check('PH-02: only State\'s own deployments are asked for',f.asked.some(url=>url.includes('/deployments?environment='+encodeURIComponent('Production – state')))&&!f.asked.some(url=>/deployments\?sha=/.test(url)),f.asked.join('\n'));

  // A newer State change that Vercel has not deployed for State (a backend-only release: the build is skipped).
  let repo=dec21();
  const backendOnly=commit('aaa1111',10,'#800: tighten the review prompt checks');
  repo.paths.main=[backendOnly,stateChange,olderChange];
  f=fakeGh(repo);
  delivery=await T.loadDelivery(f.gh,project,'main');
  check('PH-02: a change newer than State\'s last deploy is the latest release',delivery.sha==='aaa1111',delivery.sha);
  check('PH-02: a skipped build is not reported as a deploy',delivery.vercel.kind==='unknown'&&delivery.vercel.label==='Vercel build skipped'&&!/healthy/i.test(JSON.stringify(delivery)),JSON.stringify(delivery.vercel));
  check('PH-02: the portfolio\'s deploy of the same commit says nothing about State',!JSON.stringify(delivery.vercel).includes('ai-learning'),JSON.stringify(delivery.vercel));

  // The release merge is at the tip and State's build is still running: no deployment record exists yet.
  repo=dec21();
  const releaseMerge=commit('ccc3333',0,'Merge pull request #777 from pedringt/staging\n\nRelease: State review fixes');
  const fresh=commit('bbb2222',5,'Review: fix the confirm button');
  repo.tips.main=releaseMerge;repo.paths.main=[fresh,stateChange];
  repo.statuses.ccc3333=[context('state','pending','Vercel is deploying your app'),built('ai-learning')];
  f=fakeGh(repo);
  delivery=await T.loadDelivery(f.gh,project,'main');
  check('a State build still running at the tip is the release attempt, and reads pending',delivery.sha==='ccc3333'&&delivery.vercel.kind==='warn'&&delivery.vercel.label==='Vercel deploy pending',JSON.stringify(delivery).slice(0,300));
  repo.statuses.ccc3333=[context('state','failure','Deployment rate limited — retry in 24 hours'),built('ai-learning')];
  f=fakeGh(repo);
  delivery=await T.loadDelivery(f.gh,project,'main');
  check('a State build that failed at the tip reads failed, whatever the portfolio did',delivery.sha==='ccc3333'&&delivery.vercel.kind==='bad',JSON.stringify(delivery.vercel));

  // The usual release: the merge at the tip changed State and State deployed it.
  repo.statuses.ccc3333=[built('state'),built('ai-learning')];
  repo.deployments.push(deployment(9,'ccc3333','Production – state',0));
  f=fakeGh(repo);
  delivery=await T.loadDelivery(f.gh,project,'main');
  check('a release merge State deployed is named, with its deploy',delivery.sha==='ccc3333'&&/State review fixes/.test(delivery.message)&&delivery.vercel.kind==='good',JSON.stringify(delivery).slice(0,300));
  check('and its checks are the ones judged',f.asked.some(url=>url.includes('/commits/ccc3333/check-runs')));
  repo.deployments[repo.deployments.length-1].state='failure';
  f=fakeGh(repo);
  delivery=await T.loadDelivery(f.gh,project,'main');
  check('a failed Production deployment reads as a failed deploy',delivery.sha==='ccc3333'&&delivery.vercel.kind==='bad'&&delivery.vercel.label==='Vercel deploy failed',JSON.stringify(delivery.vercel));

  // Nov 7: on main only a Production deployment is the release. The newest State commit was pushed to staging, where
  // it got a Preview deployment; the merge commit that took it to production is the release.
  repo=dec21();
  repo.deployments.push(deployment(11,'54ae04e','Preview – state',7900));
  repo.statuses['54ae04e']=[built('state')];
  f=fakeGh(repo);
  delivery=await T.loadDelivery(f.gh,project,'main');
  check('on main, a commit with only a staging Preview deploy is not the release',delivery.sha!=='54ae04e'&&!f.asked.some(url=>url.includes('/commits/54ae04e/check-runs')),delivery.sha);
  check('on main, the merge commit that deployed to Production is judged and named instead',delivery.sha==='beac15f'&&/^Merge pull request #771/.test(delivery.message)&&f.asked.some(url=>url.includes('/commits/beac15f/check-runs')),delivery.sha+' '+delivery.message);

  // Oct 12: on staging the newest State commit has no status of its own (it was not the last commit of its push).
  // The Preview deployment of the push's last commit contains it.
  repo={
    tips:{staging:commit('tip9999',1,'Docs for #136')},
    paths:{staging:[commit('newest1',2,'Make area identity project-scoped'),commit('older11',30,'Earlier change')]},
    statuses:{tip9999:[built('state'),built('ai-learning')]},
    deployments:[deployment(21,'tip9999','Preview – state',1),deployment(22,'old0000','Production – state',500)]
  };
  f=fakeGh(repo);
  delivery=await T.loadDelivery(f.gh,project,'staging');
  check('on staging, the newest State commit is the release even with no status of its own',delivery.sha==='newest1',delivery.sha);
  check('and it is not Unknown: the Preview deploy that contains it is judged',delivery.vercel.kind==='good'&&!/no vercel status found/i.test(JSON.stringify(delivery)),JSON.stringify(delivery.vercel));
  check('on staging, Preview deployments are the ones read',f.asked.some(url=>url.includes(encodeURIComponent('Preview – state')))&&!f.asked.some(url=>url.includes(encodeURIComponent('Production – state'))),f.asked.join('\n'));
  check('and check-runs come from that deployed commit',f.asked.some(url=>url.includes('/commits/tip9999/check-runs')));

  // The ignore rule is for titles. Dec 21: four of State's eight newest release commits were dropped because their
  // body mentioned "Project Health" or "dashboard", including a State backend change.
  repo=dec21();
  const bodyMention=commit('eee5555',20,'#759 #761: judge proposals on meaning\n\nProject Health keeps showing the dashboard numbers as before.');
  const dashboardTitle=commit('fff6666',15,'Project Health: reword the dashboard banner');
  repo.paths.main=[dashboardTitle,bodyMention,stateChange];repo.paths.beac15f=[stateChange];
  const releases=await T.releaseCommits(fakeGh(repo).gh,project,'main');
  check('PH-02: a commit whose body mentions the dashboard is still a State release',releases[0]?.sha==='eee5555',releases.map(item=>item.sha).join(' '));
  check('PH-02: a commit titled for Project Health is still ignored',!releases.some(item=>item.sha==='fff6666'));

  // When GitHub's deployment list cannot be read, the tip's status for State is used, and only State's.
  repo=dec21();repo.deploymentsFail=true;
  f=fakeGh(repo);
  delivery=await T.loadDelivery(f.gh,project,'main');
  check('with no deployment list, the portfolio\'s deploy is still not State\'s',delivery.vercel.kind==='unknown'&&delivery.sha==='54ae04e',JSON.stringify(delivery).slice(0,300));

  // No release-path commit found at all: the branch tip is judged, as before.
  repo=dec21();repo.paths.main=[];
  f=fakeGh(repo);
  delivery=await T.loadDelivery(f.gh,project,'main');
  check('with no release commits listed, the branch tip is judged',delivery.sha==='773a6b8'&&f.asked.some(url=>url.includes('/commits/773a6b8/status')),delivery.sha);

  console.log(`\n${pass} passed, ${fail} failed`);
  if(fail)process.exit(1);
})();
