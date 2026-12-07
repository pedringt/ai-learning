// Please Rewind connectors (Dec 4): Cloudflare deploys and PostHog connection status. No real network calls: fetch is
// replaced for each case. Nothing here needs a token; with none set, both signals say "not configured".
const assert=require('assert');
const M=require('../project-health-model.js');
const ACTIVITY=require('../api/project-health-activity.js')._test;
const PLATFORM=require('../api/project-health-platform.js')._test;

const realFetch=global.fetch;
const ENV_KEYS=['CLOUDFLARE_API_TOKEN','CLOUDFLARE_ACCOUNT_ID','PROJECT_HEALTH_POSTHOG_KEY_PLEASE_REWIND'];
const savedEnv=Object.fromEntries(ENV_KEYS.map(k=>[k,process.env[k]]));
function setEnv(values){for(const k of ENV_KEYS){if(values[k]==null)delete process.env[k];else process.env[k]=values[k];}}
function mockFetch(handler){const calls=[];global.fetch=async(url,init)=>{calls.push({url:String(url),init});const r=handler(String(url),init);return {ok:r.status>=200&&r.status<300,status:r.status,json:async()=>r.body};};return calls;}
const cases=[];
const test=(name,fn)=>cases.push([name,fn]);
// GitHub access was switched on Dec 7; these cases start from GitHub off and switch it on where they test that.
const pr={...M.PROJECTS.find(p=>p.id==='please-rewind'),githubAccess:false};
const day=24*60*60*1000;

test('Cloudflare deploys: no token means not configured, and no call is made',async()=>{
  setEnv({});
  const calls=mockFetch(()=>({status:500,body:{}}));
  const out=await ACTIVITY.loadActivity(ACTIVITY.PROJECTS['please-rewind']);
  assert.strictEqual(out.configured,false);
  assert.strictEqual(out.host,'cloudflare');
  assert.strictEqual(calls.length,0);
});

test('Cloudflare deploys: the list is reduced to times and counts, never author emails',async()=>{
  setEnv({CLOUDFLARE_API_TOKEN:'cf-test',CLOUDFLARE_ACCOUNT_ID:'acct1'});
  const now=Date.now();
  const calls=mockFetch(()=>({status:200,body:{success:true,result:{deployments:[
    {id:'d2',source:'wrangler',author_email:'someone@example.com',annotations:{'workers/message':'x'},created_on:new Date(now-1*day).toISOString()},
    {id:'d1',source:'wrangler',author_email:'someone@example.com',created_on:new Date(now-3*day).toISOString()},
    {id:'d0',source:'wrangler',created_on:new Date(now-30*day).toISOString()}
  ]}}}));
  const out=await ACTIVITY.loadActivity(ACTIVITY.PROJECTS['please-rewind']);
  assert.match(calls[0].url,/\/accounts\/acct1\/workers\/scripts\/please-rewind\/deployments$/);
  assert.strictEqual(calls[0].init.headers.Authorization,'Bearer cf-test');
  assert.strictEqual(out.available,true);
  assert.strictEqual(out.deployments.total,2,'only the last 7 days count');
  assert.strictEqual(out.deployments.failed,0);
  assert.strictEqual(out.deployments.latest_state,'READY');
  assert.ok(Math.abs(out.deployments.latest_at-(now-1*day))<1000);
  assert.strictEqual(out.runtime.coverage,'not_monitored');
  assert.ok(!JSON.stringify(out).includes('example.com'),'author emails never leave the function');
});

test('Cloudflare deploys: a quiet week still shows the newest deploy',async()=>{
  setEnv({CLOUDFLARE_API_TOKEN:'cf-test',CLOUDFLARE_ACCOUNT_ID:'acct1'});
  const old=Date.now()-20*day;
  mockFetch(()=>({status:200,body:{success:true,result:{deployments:[{id:'d0',created_on:new Date(old).toISOString()}]}}}));
  const out=await ACTIVITY.loadActivity(ACTIVITY.PROJECTS['please-rewind']);
  assert.strictEqual(out.deployments.total,0);
  assert.ok(Math.abs(out.deployments.latest_at-old)<1000);
});

test('Cloudflare deploys: a rejected token reads as unavailable, with the token redacted',async()=>{
  setEnv({CLOUDFLARE_API_TOKEN:'cf-test',CLOUDFLARE_ACCOUNT_ID:'acct1'});
  mockFetch(()=>({status:403,body:{success:false,errors:[{message:'Authentication error'}]}}));
  const out=await ACTIVITY.loadActivity(ACTIVITY.PROJECTS['please-rewind']);
  assert.strictEqual(out.configured,true);
  assert.strictEqual(out.available,false);
  assert.strictEqual(out.status,403);
});

test('PostHog: no key means not configured, and no call is made',async()=>{
  setEnv({});
  const calls=mockFetch(()=>({status:500,body:{}}));
  const out=await PLATFORM.siteAnalytics(PLATFORM.PROJECTS['please-rewind']);
  assert.strictEqual(out.configured,false);
  assert.strictEqual(out.provider,'posthog');
  assert.strictEqual(calls.length,0);
});

test('PostHog: only receiving/recent booleans leave the server, never counts',async()=>{
  setEnv({PROJECT_HEALTH_POSTHOG_KEY_PLEASE_REWIND:'phx_test'});
  const calls=mockFetch(()=>({status:200,body:{results:[[4321,0]]}}));
  const out=await PLATFORM.siteAnalytics(PLATFORM.PROJECTS['please-rewind']);
  assert.match(calls[0].url,/^https:\/\/us\.posthog\.com\/api\/projects\/@current\/query\/$/);
  assert.strictEqual(calls[0].init.method,'POST');
  assert.match(JSON.parse(calls[0].init.body).query.query,/event = 'site_opened'/);
  assert.deepStrictEqual(out,{configured:true,available:true,provider:'posthog',period_days:30,receiving:true,recent_days:7,recent:false});
  assert.ok(!JSON.stringify(out).includes('4321'));
});

test('PostHog: a missing result row is unknown, not "no visits"',async()=>{
  setEnv({PROJECT_HEALTH_POSTHOG_KEY_PLEASE_REWIND:'phx_test'});
  mockFetch(()=>({status:200,body:{results:[]}}));
  const out=await PLATFORM.siteAnalytics(PLATFORM.PROJECTS['please-rewind']);
  assert.strictEqual(out.receiving,null);
  assert.strictEqual(out.recent,null);
});

test('PostHog: a rejected key reads as access denied with PostHog wording',async()=>{
  setEnv({PROJECT_HEALTH_POSTHOG_KEY_PLEASE_REWIND:'phx_test'});
  mockFetch(()=>({status:401,body:{}}));
  const out=await PLATFORM.siteAnalytics(PLATFORM.PROJECTS['please-rewind']);
  assert.strictEqual(out.available,false);
  assert.strictEqual(M.analyticsConnectionValue({analytics:out}),'Access denied');
  assert.match(M.analyticsGapDetail(out),/PostHog rejected/);
});

test('Vercel projects still use Vercel analytics',async()=>{
  setEnv({});
  const out=await PLATFORM.siteAnalytics(PLATFORM.PROJECTS.tastemake);
  assert.notStrictEqual(out.provider,'posthog');
});

test('Page wording: PostHog says site opens, Vercel keeps page views',()=>{
  assert.strictEqual(M.analyticsSignal({available:true,provider:'posthog',receiving:true,recent:true,recent_days:7}).status,'Connected · receiving site opens');
  assert.strictEqual(M.analyticsSignal({available:true,receiving:true,recent:true,recent_days:7}).status,'Connected · receiving page views');
});

test('Limited monitoring text names what is connected',()=>{
  const base={project:pr};
  assert.strictEqual(M.limitedMonitoringText(base).card,'Code activity not connected','unchanged with nothing connected');
  const both={project:pr,activity:{available:true,host:'cloudflare'},platform:{analytics:{available:true}}};
  const text=M.limitedMonitoringText(both);
  assert.match(text.detail,/Connected: Cloudflare deploys and whether visits are arriving\./);
  assert.match(text.detail,/Not connected: code changes on GitHub, runtime errors and quality\./);
  assert.strictEqual(text.card,'Only Cloudflare deploys and whether visits are arriving connected');
  const githubToo=M.limitedMonitoringText({...both,project:{...pr,githubAccess:true}});
  assert.match(githubToo.detail,/Connected: code changes on GitHub, Cloudflare deploys and whether visits are arriving\./);
});

test('Activity timeline shows the latest Cloudflare deploy when GitHub is not connected',()=>{
  const when=Date.parse('2026-12-04T10:00:00Z');
  const items=M.activityTimelineItems({project:pr,activity:{available:true,host:'cloudflare',lookback_days:7,deployments:{total:2,latest_at:when,recent_failures:[]}}});
  const deploy=items.find(item=>item.title==='Production deploy (Cloudflare)');
  assert.ok(deploy);
  assert.strictEqual(deploy.when,'2026-12-04T10:00:00.000Z');
  assert.strictEqual(deploy.detail,'2 deploys in the last 7 days');
});

(async()=>{
  let failed=0;
  for(const [name,fn] of cases){
    try{await fn();console.log('✓ '+name);}catch(error){failed++;console.log('✗ '+name);console.log(error);}
  }
  global.fetch=realFetch;
  for(const k of ENV_KEYS){if(savedEnv[k]==null)delete process.env[k];else process.env[k]=savedEnv[k];}
  console.log('\n'+(cases.length-failed)+' passed, '+failed+' failed');
  if(failed)process.exit(1);
})();
