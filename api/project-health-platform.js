const TEAM_ID='team_UxrzvAczWhPiXlO3nvWPAu5b';

const PROJECTS={
  state:{
    vercelProjectId:'prj_zQtHJg96oM7Ol4qTapiwk1mV8iRl',
    // #508: production State keeps its data in SQLite on the Render state-api disk (since #145, Sept 15),
    // so the idle Neon "State" project is not monitored. The Render health checks below cover the service.
    databaseNote:'State stores its data in SQLite on its Render disk, not in Neon. The Render health checks cover the service.',
    aiTelemetry:{kind:'state',url:'https://state-api-6waw.onrender.com/api/admin/product-analytics'},
    // Dec 3: State's page views moved from Vercel Web Analytics to Umami (docs/product/SITE_ANALYTICS.md). Umami's free
    // Hobby plan has no API, so this card says where the numbers are instead of checking them.
    analyticsProvider:'umami',
    analyticsNote:'State\u2019s page views are counted in Umami, in the portfolio\u2019s site (tag \u201cstate\u201d). Umami\u2019s free plan has no API, so Project Health does not read it.',
    render:{
      production:'https://state-api-6waw.onrender.com/health',
      staging:'https://state-api-staging.onrender.com/health'
    }
  },
  tastemake:{
    vercelProjectId:'prj_UWguNtKhGJkLr0X3jswk2rgBKLGu',
    neonProjectEnv:'PROJECT_HEALTH_NEON_PROJECT_TASTEMAKE',
    aiTelemetry:{kind:'tastemake',url:'https://tastemake.vercel.app/api/ai-metrics'}
  },
  narc:{
    vercelProjectId:'prj_SKJS8qSkSAiceK5qZ4GkcZEbI41H',
    neonProjectEnv:'PROJECT_HEALTH_NEON_PROJECT_NARC',
    aiTelemetry:{kind:'none'}
  },
  'authority-lab':{
    vercelProjectId:'prj_DEsIbVajmdgFqxtVFeZLQsa6QJ69',
    aiTelemetry:{kind:'none'}
  },
  // Cloudflare-hosted, no runtime AI. Dec 4: its PostHog project is read with a read-only personal API key
  // (PROJECT_HEALTH_POSTHOG_KEY_PLEASE_REWIND, scoped to that one project) for the same connection signal as the
  // Vercel projects: whether site opens are arriving, never how many. Cloudflare Web Analytics is not read.
  'please-rewind':{
    host:'cloudflare',
    aiTelemetry:{kind:'none'},
    analyticsProvider:'posthog',
    posthog:{keyEnv:'PROJECT_HEALTH_POSTHOG_KEY_PLEASE_REWIND',queryUrl:'https://us.posthog.com/api/projects/@current/query/',event:'site_opened'},
    analyticsNote:'The game\u2019s anonymous analytics are in PostHog. Project Health reads them once its read-only PostHog key is set.'
  }
};

async function timedJson(url,options={}){
  const started=Date.now();
  const controller=new AbortController();
  const timeoutMs=Number(options.timeoutMs||5000);
  const fetchOptions={...options};delete fetchOptions.timeoutMs;
  const timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
    const response=await fetch(url,{...fetchOptions,signal:controller.signal});
    const payload=await response.json().catch(()=>({}));
    return {ok:response.ok,status:response.status,payload,latency_ms:Date.now()-started};
  }catch(error){
    return {ok:false,status:null,payload:{},latency_ms:Date.now()-started,error:error?.name==='AbortError'?'timeout':'unavailable'};
  }finally{
    clearTimeout(timer);
  }
}

function safeRenderHealth(result){
  const p=result.payload||{};
  return {
    ok:!!result.ok,
    status:result.status,
    latency_ms:result.latency_ms,
    build:p.build||p.commit||p.version||null,
    service_status:p.status||p.state||null,
    error:result.error||null
  };
}

async function renderSignal(project,environment){
  const url=project.render?.[environment];
  if(!url) return {configured:false};
  const timeoutMs=environment==='staging'?3500:4000;
  const result=await timedJson(url,{headers:{Accept:'application/json'},timeoutMs});
  return {configured:true,environments:{[environment]:safeRenderHealth(result)}};
}

function isoDay(date){return date.toISOString().slice(0,10);}

async function analyticsWindow(project,token,since,until){
  const qs=new URLSearchParams({
    projectId:project.vercelProjectId,
    since:isoDay(since),
    until:isoDay(until),
    teamId:TEAM_ID
  });
  return timedJson('https://api.vercel.com/v1/query/web-analytics/visits/count?'+qs.toString(),{
    headers:{Authorization:'Bearer '+token,Accept:'application/json'},
    timeoutMs:4500
  });
}

function numericCount(value){
  const number=Number(value);
  return Number.isFinite(number)?number:null;
}

// Cowork, Oct 11: the public card shows the signal, not the counts. Raw page-view and visitor numbers never leave
// this function; the response says only whether analytics is connected and receiving page views, and how recently.
const ANALYTICS_PERIOD_DAYS=30;
const ANALYTICS_RECENT_DAYS=7;
function analyticsSignal(currentPayload,recentResult){
  const pageviews=numericCount(currentPayload?.data?.pageviews);
  const recentPageviews=recentResult?.ok?numericCount(recentResult.payload?.data?.pageviews):null;
  return {
    configured:true,
    available:true,
    period_days:ANALYTICS_PERIOD_DAYS,
    receiving:pageviews==null?null:pageviews>0,
    recent_days:ANALYTICS_RECENT_DAYS,
    recent:recentPageviews==null?null:recentPageviews>0
  };
}

async function vercelAnalytics(project){
  if(project.analyticsProvider==='umami') return {configured:false,reason:'Counted in Umami',detail:project.analyticsNote};
  if(!project.vercelProjectId) return {configured:false,reason:'Not hosted on Vercel',detail:project.analyticsNote||null};
  const token=process.env.VERCEL_TOKEN;
  if(!token) return {configured:false,reason:'VERCEL_TOKEN not configured'};
  const until=new Date();
  const since=new Date(until.getTime()-ANALYTICS_PERIOD_DAYS*24*60*60*1000);
  const recentSince=new Date(until.getTime()-ANALYTICS_RECENT_DAYS*24*60*60*1000);
  const [currentResult,recentResult]=await Promise.all([
    analyticsWindow(project,token,since,until),
    analyticsWindow(project,token,recentSince,until)
  ]);
  if(!currentResult.ok){
    const error=currentResult.error||currentResult.payload?.error?.message||currentResult.payload?.message||'Web Analytics unavailable';
    // Nov 15: Vercel answers 400 "Web Analytics is not enabled for this project" for a project without it. That is a
    // setting, not a failed query, so say so instead of suggesting a retry.
    return {configured:true,available:false,status:currentResult.status,error,...(/not enabled/i.test(error)?{not_enabled:true}:{})};
  }
  return analyticsSignal(currentResult.payload,recentResult);
}

// Dec 4: one HogQL query returns two counts; only the two booleans leave this function (same rule as Vercel above).
async function posthogAnalytics(project){
  const config=project.posthog;
  const key=process.env[config.keyEnv];
  if(!key) return {configured:false,provider:'posthog',reason:config.keyEnv+' not configured',detail:project.analyticsNote};
  const query="SELECT countIf(timestamp > now() - INTERVAL "+ANALYTICS_PERIOD_DAYS+" DAY), countIf(timestamp > now() - INTERVAL "+ANALYTICS_RECENT_DAYS+" DAY) FROM events WHERE event = '"+config.event+"' AND timestamp > now() - INTERVAL "+ANALYTICS_PERIOD_DAYS+" DAY";
  const result=await timedJson(config.queryUrl,{
    method:'POST',
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify({query:{kind:'HogQLQuery',query}}),
    timeoutMs:6000
  });
  if(!result.ok){
    return {configured:true,available:false,provider:'posthog',status:result.status,error:result.error||'PostHog query unavailable'};
  }
  const row=Array.isArray(result.payload?.results)?result.payload.results[0]:null;
  const period=Array.isArray(row)&&row[0]!=null?numericCount(row[0]):null,recent=Array.isArray(row)&&row[1]!=null?numericCount(row[1]):null;
  return {
    configured:true,
    available:true,
    provider:'posthog',
    period_days:ANALYTICS_PERIOD_DAYS,
    receiving:period==null?null:period>0,
    recent_days:ANALYTICS_RECENT_DAYS,
    recent:recent==null?null:recent>0
  };
}

function siteAnalytics(project){
  return project.analyticsProvider==='posthog'?posthogAnalytics(project):vercelAnalytics(project);
}

async function aiTelemetry(project){
  const config=project.aiTelemetry;
  if(!config||config.kind==='none'){
    return {configured:false,not_applicable:true,reason:'This product does not make runtime AI calls.'};
  }
  const result=await timedJson(config.url,{headers:{Accept:'application/json'},timeoutMs:6500});
  if(!result.ok){
    return {configured:true,available:false,status:result.status,error:result.error||result.payload?.detail||result.payload?.error||'AI telemetry unavailable'};
  }
  if(config.kind==='state'){
    const reliability=result.payload?.reliability||{};
    const speed=reliability.ask_latency_ms||{};
    const firstResponse=reliability.ask_first_response_ms||{};
    const cost=reliability.model_cost||{};
    const tokens=reliability.token_usage||{};
    return {
      configured:true,
      available:true,
      period_days:30,
      response_speed:{
        scope:'browser-measured live streamed Ask requests',
        sample_size:Number(speed.sample_size||0),
        p50_ms:numericCount(speed.p50),
        p95_ms:numericCount(speed.p95),
        first_response_sample_size:Number(firstResponse.sample_size||0),
        first_response_p50_ms:numericCount(firstResponse.p50),
        first_response_p95_ms:numericCount(firstResponse.p95)
      },
      cost:{
        estimated_usd:cost.estimated_usd==null?null:Number(cost.estimated_usd),
        priced_calls:Number(cost.priced_calls||0),
        unpriced_calls:Number(cost.unpriced_calls||0),
        pricing_as_of:cost.pricing_as_of||null,
        scope:cost.scope||'recorded State model calls',
        partial:Number(cost.unpriced_calls||0)>0
      },
      tokens:{
        input:Number(tokens.input||0),
        output:Number(tokens.output||0),
        sample_size:Number(tokens.sample_size||0)
      },
      operations:reliability.model_calls_by_operation||{},
      last_call_at:null,
      note:Number(cost.unpriced_calls||0)>0
        ?'Response speed is measured in the browser from Ask submission to visible streamed output and final completion. Cost includes recorded State model calls with known pricing; unpriced calls are excluded.'
        :'Response speed is measured in the browser from Ask submission to visible streamed output and final completion. Cost includes recorded interpretation and Ask model calls.'
    };
  }
  const payload=result.payload||{};
  return {
    configured:payload.configured!==false,
    available:payload.available!==false,
    period_days:Number(payload.period_days||30),
    response_speed:{
      scope:'live recommendation model calls',
      sample_size:Number(payload.sample_count||0),
      p50_ms:numericCount(payload.latency_ms?.p50),
      p95_ms:numericCount(payload.latency_ms?.p95)
    },
    cost:{
      estimated_usd:payload.estimated_cost_usd==null?null:Number(payload.estimated_cost_usd),
      pricing_as_of:payload.pricing_as_of||null,
      scope:payload.scope||'live recommendation model calls',
      partial:false
    },
    tokens:payload.tokens||null,
    last_call_at:payload.last_call_at||null,
    note:'Metadata only. Recommendation content and user taste data are not included.'
  };
}

async function neonHealth(project){
  if(!project.neonProjectEnv) return {configured:false,not_applicable:true,reason:project.databaseNote||'This product does not use a database.'};
  const token=process.env.NEON_API_KEY;
  const projectId=process.env[project.neonProjectEnv];
  if(!token||!projectId){
    return {configured:false,reason:!token?'NEON_API_KEY not configured':project.neonProjectEnv+' not configured'};
  }
  const headers={Authorization:'Bearer '+token,Accept:'application/json'};
  const [projectResult,branchesResult]=await Promise.all([
    timedJson('https://console.neon.tech/api/v2/projects/'+encodeURIComponent(projectId),{headers,timeoutMs:4500}),
    timedJson('https://console.neon.tech/api/v2/projects/'+encodeURIComponent(projectId)+'/branches?limit=100',{headers,timeoutMs:4500})
  ]);
  if(!projectResult.ok){
    return {configured:true,available:false,status:projectResult.status,error:projectResult.error||projectResult.payload?.message||'Neon project unavailable'};
  }
  const record=projectResult.payload?.project||projectResult.payload||{};
  const branches=Array.isArray(branchesResult.payload?.branches)?branchesResult.payload.branches:[];
  const primary=branches.find(branch=>branch.primary||branch.default)||branches.find(branch=>branch.name==='main')||null;
  return {
    configured:true,
    available:true,
    name:record.name||null,
    region_id:record.region_id||record.region||null,
    updated_at:record.updated_at||null,
    branch_count:branches.length,
    primary_branch:primary?.name||null,
    primary_branch_state:primary?.current_state||primary?.state||null
  };
}

module.exports=async function handler(req,res){
  if(req.method!=='GET'){
    res.setHeader('Allow','GET');
    res.status(405).json({detail:'Method not allowed'});
    return;
  }
  const projectId=String(req.query?.project||'').toLowerCase();
  const signal=String(req.query?.signal||'production-render').toLowerCase();
  const project=PROJECTS[projectId];
  if(!project){
    res.status(400).json({detail:'Unknown project'});
    return;
  }

  let payload;
  if(signal==='production-render') payload={render:await renderSignal(project,'production')};
  else if(signal==='staging-render') payload={render:await renderSignal(project,'staging')};
  else if(signal==='analytics') payload={analytics:await siteAnalytics(project)};
  else if(signal==='neon') payload={neon:await neonHealth(project)};
  else if(signal==='ai-telemetry') payload={aiTelemetry:await aiTelemetry(project)};
  else {
    res.status(400).json({detail:'Unknown platform signal'});
    return;
  }

  res.setHeader('Cache-Control',signal.includes('render')?'s-maxage=15, stale-while-revalidate=60':'s-maxage=120, stale-while-revalidate=600');
  res.status(200).json({
    project:projectId,
    signal,
    ...payload,
    privacy:{
      content_included:false,
      analytics_scope:'Web Analytics and PostHog connection status only (no page-view or visitor counts) and metadata-only AI operations telemetry'
    }
  });
};

module.exports._test={safeRenderHealth,numericCount,analyticsSignal,vercelAnalytics,posthogAnalytics,siteAnalytics,PROJECTS,neonHealth};
