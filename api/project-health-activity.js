'use strict';

const TEAM_ID='team_UxrzvAczWhPiXlO3nvWPAu5b';
const TEAM_SLUG='cairn10';
const LOOKBACK_DAYS=7;
// Oct 19: Vercel's runtime-logs endpoint is a live tail with no time range, so it never returns past
// errors (every read here timed out with no rows). History needs Log Drains, which this plan lacks.
// Server errors are reported as not monitored rather than as a clean or partial scan.
const RUNTIME_NOT_MONITORED_NOTE='Not monitored: Vercel only streams live runtime logs, so past server errors cannot be read on this plan. Log Drains (Vercel Pro) would add history.';
const DEPLOYMENTS_TIMEOUT_MS=6500;
const PROJECTS={
  state:{vercelProjectId:'prj_zQtHJg96oM7Ol4qTapiwk1mV8iRl',slug:'state'},
  tastemake:{vercelProjectId:'prj_UWguNtKhGJkLr0X3jswk2rgBKLGu',slug:'tastemake'},
  narc:{vercelProjectId:'prj_SKJS8qSkSAiceK5qZ4GkcZEbI41H',slug:'narc'},
  'authority-lab':{vercelProjectId:'prj_DEsIbVajmdgFqxtVFeZLQsa6QJ69',slug:'authority-lab'},
  // Hosted on Cloudflare Workers (script "please-rewind"). Deploys are read with a read-only Cloudflare API token
  // (Workers Scripts: Read) once CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are set in Vercel; until then
  // the signal reports "not configured".
  'please-rewind':{host:'cloudflare',slug:'please-rewind',cloudflareScript:'please-rewind'}
};
// Cloudflare keeps no runtime log history Project Health can read, and a failed `wrangler deploy` never reaches
// Cloudflare, so only successful deploys are listed.
const CLOUDFLARE_RUNTIME_NOTE='Not monitored: Project Health reads Cloudflare deploys only, not Worker logs or errors.';
const CLOUDFLARE_FAILURES_NOTE='Cloudflare records successful deploys only; a deploy that fails before upload leaves no record.';

async function timedJson(url,options={}){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),Number(options.timeoutMs||6000));
  const fetchOptions={...options};delete fetchOptions.timeoutMs;
  try{
    const response=await fetch(url,{...fetchOptions,signal:controller.signal});
    const payload=await response.json().catch(()=>({}));
    return {ok:response.ok,status:response.status,payload};
  }catch(error){
    return {ok:false,status:null,payload:{},error:error?.name==='AbortError'?'timeout':'unavailable'};
  }finally{clearTimeout(timer);}
}

function safeText(value,max=220){
  return String(value||'')
    .replace(/\bBearer\s+[^\s]+/gi,'Bearer [REDACTED]')
    .replace(/\b(?:sk-ant-[A-Za-z0-9_-]+|gh[pousr]_[A-Za-z0-9_]+|vercel_[A-Za-z0-9_-]+|vcp_[A-Za-z0-9_-]+)\b/gi,'[REDACTED_TOKEN]')
    .replace(/\b([A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASSWORD))\s*[:=]\s*[^\s,;]+/gi,'$1=[REDACTED]')
    .replace(/https?:\/\/[^\s]+/g,'[URL]')
    .slice(0,max);
}

function deploymentCreated(item){
  const value=Number(item?.created||item?.createdAt||0);
  return Number.isFinite(value)?value:0;
}

function isIgnoredBuildSkip(item){
  if(String(item?.state||'').toUpperCase()!=='CANCELED')return false;
  const detail=String(item?.errorMessage||item?.errorCode||'');
  return /ignored build step|returned exit code 0/i.test(detail);
}

function summarizeDeployments(items){
  const deployments=(Array.isArray(items)?items:[])
    .filter(item=>String(item.target||'').toLowerCase()==='production')
    .sort((a,b)=>deploymentCreated(b)-deploymentCreated(a));
  const skipped=deployments.filter(isIgnoredBuildSkip);
  const meaningful=deployments.filter(item=>!isIgnoredBuildSkip(item));
  const failed=meaningful.filter(item=>['ERROR','CANCELED'].includes(String(item.state||'').toUpperCase()));
  const ready=meaningful.filter(item=>String(item.state||'').toUpperCase()==='READY');
  const recentFailures=failed.slice(0,5).map(item=>{
    const created=deploymentCreated(item);
    const recovery=ready.find(candidate=>deploymentCreated(candidate)>created);
    const uid=String(item.uid||item.id||'');
    return {
      id:uid,
      state:String(item.state||'ERROR').toUpperCase(),
      created_at:created||null,
      recovered:!!recovery,
      recovered_at:recovery?deploymentCreated(recovery):null,
      url:uid?'https://vercel.com/'+TEAM_SLUG+'/'+String(item.name||'project')+'/'+encodeURIComponent(uid):null,
      message:safeText(item.errorMessage||item.errorCode||'Deployment failed',180)
    };
  });
  return {
    total:deployments.length,
    failed:failed.length,
    skipped:skipped.length,
    ready:ready.length,
    latest:meaningful[0]||null,
    recent_failures:recentFailures
  };
}

// Dec 4: Cloudflare's Workers deployments list, reduced to the same shape as the Vercel summary. Only times, ids and
// the deploy source are kept; author emails and annotations are dropped here and never leave this function.
function summarizeCloudflareDeployments(items,since){
  const deployments=(Array.isArray(items)?items:[])
    .map(item=>({id:String(item?.id||''),created:Date.parse(item?.created_on||'')||0,source:String(item?.source||'').slice(0,40)}))
    .filter(item=>item.created&&item.created>=since)
    .sort((a,b)=>b.created-a.created);
  const latest=deployments[0]||null;
  return {
    total:deployments.length,
    failed:0,
    skipped:0,
    ready:deployments.length,
    recent_failures:[],
    latest_state:latest?'READY':null,
    latest_at:latest?latest.created:null,
    latest_source:latest?latest.source||null:null,
    failures_note:CLOUDFLARE_FAILURES_NOTE
  };
}

async function loadCloudflareActivity(project){
  const token=process.env.CLOUDFLARE_API_TOKEN,account=process.env.CLOUDFLARE_ACCOUNT_ID;
  if(!token||!account)return {configured:false,host:'cloudflare',reason:'Cloudflare deploys not configured (CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID)'};
  const url='https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(account)+'/workers/scripts/'+encodeURIComponent(project.cloudflareScript)+'/deployments';
  const result=await timedJson(url,{headers:{Authorization:'Bearer '+token,Accept:'application/json'},timeoutMs:DEPLOYMENTS_TIMEOUT_MS});
  if(!result.ok||result.payload?.success===false){
    const message=Array.isArray(result.payload?.errors)&&result.payload.errors[0]?.message;
    return {configured:true,host:'cloudflare',available:false,status:result.status,error:safeText(result.error||message||'Cloudflare deployments unavailable',180)};
  }
  const since=Date.now()-LOOKBACK_DAYS*24*60*60*1000;
  // The newest deploy is kept even when it is older than the lookback, so a quiet week still shows what is live.
  const all=result.payload?.result?.deployments;
  const summary=summarizeCloudflareDeployments(all,since);
  if(!summary.latest_at){
    const newest=summarizeCloudflareDeployments(all,0);
    summary.latest_state=newest.latest_state;summary.latest_at=newest.latest_at;summary.latest_source=newest.latest_source;
  }
  return {
    configured:true,
    host:'cloudflare',
    available:true,
    lookback_days:LOOKBACK_DAYS,
    deployments:summary,
    runtime:{available:false,coverage:'not_monitored',status:null,error:null,note:CLOUDFLARE_RUNTIME_NOTE,issues:[]},
    observed_at:new Date().toISOString()
  };
}

async function loadActivity(project){
  if(project.host==='cloudflare')return loadCloudflareActivity(project);
  if(!project.vercelProjectId)return {configured:false,reason:'No deploy activity source for this project.'};
  const token=process.env.VERCEL_TOKEN;
  if(!token)return {configured:false,reason:'VERCEL_TOKEN not configured'};
  const headers={Authorization:'Bearer '+token,Accept:'application/json'};
  const since=Date.now()-LOOKBACK_DAYS*24*60*60*1000;
  const qs=new URLSearchParams({
    projectId:project.vercelProjectId,
    teamId:TEAM_ID,
    target:'production',
    since:String(since),
    limit:'25'
  });
  const deploymentsResult=await timedJson('https://api.vercel.com/v7/deployments?'+qs,{headers,timeoutMs:DEPLOYMENTS_TIMEOUT_MS});
  if(!deploymentsResult.ok){
    return {configured:true,available:false,status:deploymentsResult.status,error:deploymentsResult.error||deploymentsResult.payload?.error?.message||'Deployment activity unavailable'};
  }
  const summary=summarizeDeployments(deploymentsResult.payload?.deployments);
  const latest=summary.latest;
  return {
    configured:true,
    available:true,
    lookback_days:LOOKBACK_DAYS,
    deployments:{
      total:summary.total,
      failed:summary.failed,
      skipped:summary.skipped,
      ready:summary.ready,
      recent_failures:summary.recent_failures,
      latest_state:String(latest?.state||'').toUpperCase()||null,
      latest_at:deploymentCreated(latest)||null
    },
    runtime:{available:false,coverage:'not_monitored',status:null,error:null,note:RUNTIME_NOT_MONITORED_NOTE,issues:[]},
    observed_at:new Date().toISOString()
  };
}

module.exports=async function handler(req,res){
  if(req.method!=='GET'){
    res.setHeader('Allow','GET');
    res.status(405).json({detail:'Method not allowed'});
    return;
  }
  const projectId=String(req.query?.project||'').toLowerCase();
  const project=PROJECTS[projectId];
  if(!project){
    res.status(400).json({detail:'Unknown project'});
    return;
  }
  const activity=await loadActivity(project);
  res.setHeader('Cache-Control','s-maxage=60, stale-while-revalidate=180');
  res.status(200).json({
    project:projectId,
    activity,
    privacy:{
      content_included:false,
      runtime_scope:project.host==='cloudflare'?'not monitored (Cloudflare deploys only)':'not monitored (no runtime log history on this Vercel plan)'
    }
  });
};

module.exports._test={PROJECTS,loadActivity,loadCloudflareActivity,summarizeCloudflareDeployments,CLOUDFLARE_RUNTIME_NOTE,DEPLOYMENTS_TIMEOUT_MS,RUNTIME_NOT_MONITORED_NOTE,safeText,isIgnoredBuildSkip,summarizeDeployments};
