// Project Health GitHub reads, batched per project (QA, Oct 10).
// The page used to call api.github.com directly from the browser: ~23 unauthenticated requests per load against
// GitHub's 60/hour per-IP limit, so a couple of reloads broke it. This function does the same reads server-side,
// authenticated with GITHUB_TOKEN when set, and returns one edge-cached response per project.
// Repos, branches, and paths come only from the project list in project-health-model.js; nothing from the
// request is used as a GitHub path except the project id and environment, which are both allowlisted.
const MODEL=require('../project-health-model.js');

const GITHUB_TIMEOUT_MS=5000;
const PROJECTS=Object.fromEntries(MODEL.PROJECTS.map(project=>[project.id,project]));

function githubHeaders(){
  const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'project-health'};
  if(process.env.GITHUB_TOKEN) headers.Authorization='Bearer '+process.env.GITHUB_TOKEN;
  return headers;
}

function makeGithubFetch(fetchImpl=fetch,headers=githubHeaders()){
  return async function githubJson(path){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),GITHUB_TIMEOUT_MS);
    try{
      const response=await fetchImpl(MODEL.githubApi(path),{headers,signal:controller.signal});
      const payload=await response.json().catch(()=>({}));
      if(!response.ok){
        const error=new Error(payload?.message||('GitHub request failed: '+response.status));
        error.status=response.status;
        throw error;
      }
      return payload;
    }catch(error){
      if(error?.name==='AbortError'){const timeout=new Error('GitHub request timed out');timeout.status=504;throw timeout;}
      throw error;
    }finally{clearTimeout(timer);}
  };
}

function commitDate(item){return MODEL.dateMs(item?.commit?.committer?.date||item?.commit?.author?.date)||0;}

// PH-02 (Dec 21): which commit is a project's latest release, and what deployed it.
// A project with release paths (State, which shares its repo with the portfolio) used to fall back to the branch tip
// whenever its newest release commit had no deploy status of its own. The tip is whatever merged last, so State showed a
// town-only release as its own, with "Vercel deploy healthy" read from a build Vercel had skipped for State.
// The rules now:
// - The newest commit that changed the project's release paths is its latest change (ignored titles skipped).
// - The deploy is the project's own latest Vercel deployment for this branch's environment (GitHub's Deployments list:
//   Vercel records one only for a build it actually ran, and it is not overwritten when the same commit is built again
//   for another environment, which the commit status is). It counts only if it contains that latest change.
// - On the production branch the release is the deploy itself, so the deployed commit is the one named (Nov 7: a
//   commit whose only deploys were staging previews is not the production release).
// - If the latest change is not in that deploy, the branch tip's status for this project says why (pending, failed,
//   or skipped), and a skipped build is never a deploy (vercelFromStatus in the model).
async function releaseCommits(gh,project,ref){
  const groups=await Promise.all(project.releasePaths.map(path=>
    gh('/repos/'+project.repo+'/commits?sha='+encodeURIComponent(ref)+'&path='+encodeURIComponent(path)+'&per_page=6').catch(()=>[])
  ));
  const candidates=groups.flat().filter(item=>item?.sha).filter((item,index,all)=>all.findIndex(other=>other.sha===item.sha)===index);
  candidates.sort((a,b)=>commitDate(b)-commitDate(a));
  // The ignore rule is for titles ("Project Health: ..."), not for a body that happens to mention the dashboard.
  return candidates.filter(item=>!project.releaseIgnore?.test(MODEL.commitTitle(item.commit?.message)));
}
function deployEnvironment(project,production){return (production?'Production':'Preview')+' \u2013 '+project.vercelProject;}
const DEPLOYMENT_STATES={success:'success',failure:'failure',error:'failure',queued:'pending',in_progress:'pending',pending:'pending'};
// The project's newest Vercel deployment for the environment, as {sha,status}; status has the shape of a commit
// status so the model reads it the same way. Null when there is none or it could not be read.
async function latestProjectDeploy(gh,project,production){
  if(!project.vercelProject)return null;
  const environment=deployEnvironment(project,production);
  const list=await gh('/repos/'+project.repo+'/deployments?environment='+encodeURIComponent(environment)+'&per_page=5').catch(()=>null);
  const deployment=(Array.isArray(list)?list:[]).filter(item=>item?.sha&&item.id!=null&&item.environment===environment)
    .sort((a,b)=>(MODEL.dateMs(b.created_at)||0)-(MODEL.dateMs(a.created_at)||0))[0];
  if(!deployment)return null;
  const statuses=await gh('/repos/'+project.repo+'/deployments/'+encodeURIComponent(deployment.id)+'/statuses?per_page=5').catch(()=>null);
  const latest=(Array.isArray(statuses)?statuses:[]).slice().sort((a,b)=>(MODEL.dateMs(b?.created_at)||0)-(MODEL.dateMs(a?.created_at)||0))[0];
  const state=DEPLOYMENT_STATES[String(latest?.state||'').toLowerCase()]||'unknown';
  return {sha:deployment.sha,status:{statuses:[{context:'Vercel \u2013 '+project.vercelProject,state,description:String(latest?.description||'').slice(0,140)}]}};
}

async function loadDelivery(gh,project,branchName){
  const repo=project.repo;
  const branch=await gh('/repos/'+repo+'/branches/'+encodeURIComponent(branchName));
  let selectedCommit=branch?.commit||null;
  let preloadedStatus=null;
  let statusSha=null;
  if(Array.isArray(project.releasePaths)&&project.releasePaths.length){
    try{
      const tipSha=branch?.commit?.sha||null;
      const production=branchName===project.branch;
      const release=(await releaseCommits(gh,project,branchName))[0]||null;
      if(release){
        selectedCommit=release;
        const deploy=await latestProjectDeploy(gh,project,production);
        // The deploy contains the latest change when the release paths look the same from the deployed commit.
        const shipped=!!deploy&&(deploy.sha===release.sha||deploy.sha===tipSha||(await releaseCommits(gh,project,deploy.sha))[0]?.sha===release.sha);
        if(shipped){
          preloadedStatus=deploy.status;statusSha=deploy.sha;
          if(production&&deploy.sha!==release.sha){
            const deployed=deploy.sha===tipSha?branch.commit:(await gh('/repos/'+repo+'/commits?sha='+encodeURIComponent(deploy.sha)+'&per_page=1').catch(()=>[]))?.[0];
            if(deployed?.sha===deploy.sha)selectedCommit=deployed;
          }
        }else if(tipSha&&tipSha!==release.sha){
          // Not in any deploy Project Health can see: the tip contains the change, so its status for this project is
          // the latest word on it. A build that is running or failed there is the release attempt, and is named.
          const tipStatus=await gh('/repos/'+repo+'/commits/'+encodeURIComponent(tipSha)+'/status').catch(()=>null);
          if(tipStatus){
            preloadedStatus=tipStatus;statusSha=tipSha;
            const tipVercel=MODEL.vercelFromStatus(tipStatus,project);
            if(production&&tipVercel.contexts.length&&!tipVercel.skipped)selectedCommit=branch.commit;
          }
        }
      }
    }catch(_){}
  }else if(project.releasePath){
    try{
      const commits=await gh('/repos/'+repo+'/commits?sha='+encodeURIComponent(branchName)+'&path='+encodeURIComponent(project.releasePath)+'&per_page=1');
      if(Array.isArray(commits)&&commits[0]) selectedCommit=commits[0];
    }catch(_){}
  }
  const selectedSha=statusSha||selectedCommit?.sha||branch?.commit?.sha||branchName;
  // PH-01 (Dec 21): which workflow each check on this commit came from, asked only for a project that names eval
  // workflows. A scheduled eval run attaches to the branch tip, so its jobs showed up beside the release checks. If this
  // lookup fails the checks are judged as before (by job name only): a failed check is never dropped unidentified.
  const hasEvalWorkflows=Array.isArray(project.evalWorkflows)&&project.evalWorkflows.length>0;
  const [status,checkRuns,workflowRuns]=await Promise.all([
    preloadedStatus||gh('/repos/'+repo+'/commits/'+encodeURIComponent(selectedSha)+'/status'),
    gh('/repos/'+repo+'/commits/'+encodeURIComponent(selectedSha)+'/check-runs?per_page=50').catch(()=>({check_runs:[]})),
    hasEvalWorkflows?gh('/repos/'+repo+'/actions/runs?head_sha='+encodeURIComponent(selectedSha)+'&per_page=100').catch(()=>null):null
  ]);
  return MODEL.deliveryHealth({name:branch?.name||branchName,commit:selectedCommit},status,checkRuns,project,workflowRuns);
}

// The latest commit touching any of the paths, or null when a lookup failed: a missed path must read as "could not
// check", never as "no change" (Oct 27).
async function latestCommitFor(gh,project,branch,paths){
  if(!paths.length)return {ok:true,commit:null};
  let failed=false;
  const rows=await Promise.all(paths.map(path=>gh('/repos/'+project.repo+'/commits?sha='+encodeURIComponent(branch)+'&path='+encodeURIComponent(path)+'&per_page=1').catch(()=>{failed=true;return [];})));
  if(failed)return {ok:false,commit:null};
  return {ok:true,commit:rows.flat().filter(Boolean).sort((a,b)=>commitDate(b)-commitDate(a))[0]||null};
}
const commitTime=commit=>commit?.commit?.committer?.date||commit?.commit?.author?.date||null;
async function loadEvalBehavior(gh,project,environment){
  const paths=Array.isArray(project?.evalBehaviorPaths)?project.evalBehaviorPaths:[];
  if(!paths.length)return null;
  const contractPaths=Array.isArray(project?.evalContractPaths)?project.evalContractPaths:[];
  const branch=MODEL.evalBehaviorBranch(project,environment);
  const [behavior,contract]=await Promise.all([latestCommitFor(gh,project,branch,paths),latestCommitFor(gh,project,branch,contractPaths)]);
  if(!behavior.ok||!behavior.commit)return null;
  return {sha:behavior.commit.sha||null,updatedAt:commitTime(behavior.commit),contractUpdatedAt:contract.ok?commitTime(contract.commit):null};
}

// Only the fields the page reads; PR bodies and file lists never leave this function.
function safePullRequest(pr){
  return {number:pr?.number??null,title:String(pr?.title||'').slice(0,200),html_url:/^https:\/\/github\.com\//.test(String(pr?.html_url||''))?pr.html_url:null,draft:!!pr?.draft,created_at:pr?.created_at||null,updated_at:pr?.updated_at||null};
}

async function loadOpenPullRequests(gh,project){
  try{
    const pulls=await gh('/repos/'+project.repo+'/pulls?state=open&per_page=5');
    if(!Array.isArray(pulls))return[];
    const releasePaths=Array.isArray(project.releasePaths)&&project.releasePaths.length?project.releasePaths:(project.releasePath?[project.releasePath]:[]);
    if(!releasePaths.length)return pulls.map(safePullRequest);
    const scoped=await Promise.all(pulls.map(async pr=>{
      if(project.releaseIgnore?.test(String(pr.title||'')))return null;
      try{
        const files=await gh('/repos/'+project.repo+'/pulls/'+encodeURIComponent(pr.number)+'/files?per_page=100');
        return Array.isArray(files)&&files.some(file=>releasePaths.some(path=>String(file.filename||'').startsWith(path+'/')))?pr:null;
      }catch(_){return null;}
    }));
    return scoped.filter(Boolean).map(safePullRequest);
  }catch(_){return[];}
}

function settle(promise){
  return promise.then(value=>({ok:true,value}),error=>({ok:false,status:Number(error?.status)||502,detail:String(error?.message||'GitHub request failed').slice(0,200)}));
}

async function githubSummary(projectId,environment,gh){
  const project=PROJECTS[projectId];
  if(!project)return null;
  const env=environment==='staging'?'staging':'production';
  const [delivery,staging,evalBehavior,openPullRequests]=await Promise.all([
    settle(loadDelivery(gh,project,project.branch)),
    project.stagingBranch?settle(loadDelivery(gh,project,project.stagingBranch)):Promise.resolve(null),
    settle(loadEvalBehavior(gh,project,env)),
    settle(loadOpenPullRequests(gh,project))
  ]);
  return {project:projectId,environment:env,delivery,staging,evalBehavior,openPullRequests};
}

module.exports=async function handler(req,res){
  res.setHeader('Content-Type','application/json; charset=utf-8');
  if(req.method&&req.method!=='GET'){
    res.setHeader('Allow','GET');
    res.status(405).json({detail:'Method not allowed'});
    return;
  }
  const projectId=String(req.query?.project||'').toLowerCase();
  const environment=String(req.query?.env||'production').toLowerCase()==='staging'?'staging':'production';
  if(!PROJECTS[projectId]){
    res.status(400).json({detail:'Unknown project'});
    return;
  }
  const payload=await githubSummary(projectId,environment,makeGithubFetch());
  const parts=[payload.delivery,payload.staging,payload.evalBehavior,payload.openPullRequests].filter(Boolean);
  // A failed part must not be pinned at the edge: the page shows it as "couldn't check" and offers a retry.
  res.setHeader('Cache-Control',parts.every(part=>part.ok)?'s-maxage=60, stale-while-revalidate=300':'no-store');
  res.status(200).json({...payload,authenticated:!!process.env.GITHUB_TOKEN});
};

module.exports._test={PROJECTS,makeGithubFetch,githubSummary,loadDelivery,loadEvalBehavior,loadOpenPullRequests,safePullRequest,GITHUB_TIMEOUT_MS,releaseCommits,latestProjectDeploy,deployEnvironment};
