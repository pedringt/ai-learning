// #228 step 5: the portfolio points at State's own subdomain, and the old
// in-portfolio app paths redirect there on the production host only.
//
// The redirects must NOT apply on staging/preview hosts: Deep QA still targets
// the portfolio's old staging path until #228 step 6 repoints it, and a
// redirect there would send it to the production State app.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const SUBDOMAIN='https://state.contextswitch.tech/';
const PROD_HOST='www.contextswitch.tech';
let pass=0,fail=0;
function check(name,ok,detail=''){if(ok){pass++;console.log('ok',name)}else{fail++;console.error('FAIL',name,detail)}}

const pages=fs.readdirSync(root).filter(f=>f.endsWith('.html'));
const anchors=[];
for(const page of pages){
  const html=fs.readFileSync(path.join(root,page),'utf8');
  for(const m of html.matchAll(/<a\b[^>]*>/g)){
    const tag=m[0],href=(tag.match(/\bhref="([^"]*)"/)||[])[1]||'';
    anchors.push({page,tag,href});
  }
}

const oldPath=anchors.filter(a=>a.href.includes('implementation-context-prototype'));
check('no portfolio page links to the old in-portfolio State path',oldPath.length===0,oldPath.map(a=>a.page).join(', '));

const toState=anchors.filter(a=>a.href===SUBDOMAIN);
check('the portfolio links to State\'s own subdomain as its no-JS production fallback (5 links across 3 pages, one on the 404 page)',toState.length===5&&new Set(toState.map(a=>a.page)).size===3,`${toState.length} links, ${new Set(toState.map(a=>a.page)).size} pages`);
check('every State link is environment-aware',toState.every(a=>/data-state-app-link/.test(a.tag)));
check('every State link opens in a new tab safely',toState.every(a=>/target="_blank"/.test(a.tag)&&/rel="[^"]*noopener/.test(a.tag)));

const ENV_LINKS=require('../site-environment.js');
check('production Context Switch hosts open the production State app',
  ENV_LINKS.stateAppUrl('www.contextswitch.tech')===SUBDOMAIN&&ENV_LINKS.stateAppUrl('contextswitch.tech')===SUBDOMAIN);
check('staging and preview hosts keep State in the same environment',
  ENV_LINKS.stateAppUrl('ai-learning-git-staging-cairn10.vercel.app')==='/implementation-context-prototype/'&&
  ENV_LINKS.stateAppUrl('ai-learning-example-cairn10.vercel.app')==='/implementation-context-prototype/'&&
  ENV_LINKS.stateAppUrl('localhost')==='/implementation-context-prototype/');

for(const statePage of ['implementation-context-prototype/index.html','implementation-context-prototype/state-product-health.html']){
  const html=fs.readFileSync(path.join(root,statePage),'utf8');
  check(statePage+' gates Vercel Insights to the production State hostname',
    html.includes("if(host!=='state.contextswitch.tech') return;")&&
    html.includes("analytics.src='https://cdn.vercel-insights.com/v1/script.js'")&&
    !html.includes('<script defer src="https://cdn.vercel-insights.com/v1/script.js"></script>'));
}

const cfg=JSON.parse(fs.readFileSync(path.join(root,'vercel.json'),'utf8'));
const redirects=cfg.redirects||[];
const legacy=redirects.filter(r=>/^\/(implementation-context-prototype|state-product-health)/.test(r.source));
const sources=legacy.map(r=>r.source);
check('old app paths and the old dashboard URL redirect to the subdomain',
  ['/implementation-context-prototype','/implementation-context-prototype/index.html','/implementation-context-prototype/:path*','/state-product-health'].every(s=>sources.includes(s))&&legacy.every(r=>r.destination.startsWith(SUBDOMAIN)),
  sources.join(', '));
check('those redirects apply on the production host only (never on staging/preview)',
  legacy.length>0&&legacy.every(r=>(r.has||[]).length===1&&r.has[0].type==='host'&&r.has[0].value===PROD_HOST),
  JSON.stringify(legacy.map(r=>r.has)));
check('those redirects are temporary until the move has proven stable',legacy.every(r=>r.permanent===false));
check('the specific index.html rule comes before the catch-all so it is not shadowed',
  sources.indexOf('/implementation-context-prototype/index.html')<sources.indexOf('/implementation-context-prototype/:path*'));
// #721 (Paige, Nov 30): the old testing/debugging case study was superseded by Debugging AI Systems and removed.
const retired=['/state-testing-debugging','/state-testing-debugging.html'].map(source=>redirects.find(r=>r.source===source));
check('the retired testing/debugging page redirects permanently to Debugging AI Systems, on every host',
  retired.every(r=>r&&r.destination==='/debugging-ai-systems'&&r.permanent===true&&!r.has),JSON.stringify(retired));
check('the retired testing/debugging page is gone and nothing links to it',
  !fs.existsSync(path.join(root,'state-testing-debugging.html'))
  &&!fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').includes('state-testing-debugging')
  &&pages.every(page=>!fs.readFileSync(path.join(root,page),'utf8').includes('state-testing-debugging')));
check('the legacy Vercel redirect points to Context Switch',redirects.some(r=>r.source==='/:path*'&&(r.has||[]).some(h=>h.value==='ai-learning-rouge.vercel.app')&&r.destination==='https://www.contextswitch.tech/:path*'));

// With trailingSlash:false a folder page is served as /docs/review/<name>, so a relative asset path resolves one folder
// too high (#595 staging review, Nov 3). docs/review pages must use root-absolute asset paths.
const vercelConfig=JSON.parse(fs.readFileSync(path.join(root,'vercel.json'),'utf8'));
const reviewRoot=path.join(root,'docs','review');
const reviewPages=fs.existsSync(reviewRoot)?fs.readdirSync(reviewRoot).map(d=>path.join(reviewRoot,d,'index.html')).filter(f=>fs.existsSync(f)):[];
const relativeAssets=reviewPages.flatMap(f=>[...fs.readFileSync(f,'utf8').matchAll(/\b(?:src|srcset|href)="([^"#]*)"/g)]
  .map(m=>m[1]).filter(u=>u&&!/^(\/|https?:|mailto:|data:)/.test(u)).map(u=>path.relative(root,f)+': '+u));
check('review folder pages use root-absolute asset paths (the site drops trailing slashes)',vercelConfig.trailingSlash!==false||relativeAssets.length===0,relativeAssets.join(', '));

// Nov 4 (Paige): the #595 capture trial is an internal review artifact. It stays in the repository but is never
// deployed, and no site page links to it.
const vercelIgnorePath=path.join(root,'.vercelignore');
const vercelIgnore=fs.existsSync(vercelIgnorePath)?fs.readFileSync(vercelIgnorePath,'utf8').split('\n').map(l=>l.trim()):[];
check('the #595 capture trial is excluded from deployment',vercelIgnore.includes('docs/review/595-state-capture-trial'));
const trialLinks=anchors.filter(a=>a.href.includes('595-state-capture-trial')).map(a=>a.page);
check('no site page links to the #595 capture trial',trialLinks.length===0,trialLinks.join(', '));

// Nov 29 (Paige): the portfolio's own pages open in the same tab, so Back and the pages' Home / Back links work and
// reviewers don't pile up copies of the home page. New tabs are for other sites, the State app and the résumé PDF.
const sitePages=[...pages,...fs.readdirSync(path.join(root,'cheat-sheets')).filter(f=>f.endsWith('.html')).map(f=>'cheat-sheets/'+f)];
const ownNewTab=[];
for(const page of sitePages){
  for(const m of fs.readFileSync(path.join(root,page),'utf8').matchAll(/<a\b[^>]*>/g)){
    const tag=m[0],href=(tag.match(/\bhref="([^"]*)"/)||[])[1]||'';
    const own=href==='https://www.contextswitch.tech/'||(href&&!/^(https?:|mailto:|#|\/?resume\.pdf$|\$\{)/.test(href));
    if(own&&/target="_blank"/.test(tag))ownNewTab.push(page+': '+href);
  }
}
check('links to the portfolio\'s own pages open in the same tab',ownNewTab.length===0,ownNewTab.join(', '));
const edge=require('../ai-professional-edge-render.js');
const edgeHtml=edge.renderDocument('<!-- edge-review: 2026-11-29 -->\n## A\n\n[own](ai-durable-knowledge.html) [other](https://example.com)\n').body;
check('AI Professional Edge opens its own-page links in the same tab and other sites in a new tab',
  /<a href="ai-durable-knowledge.html">own<\/a>/.test(edgeHtml)&&/<a href="https:\/\/example.com" rel="noopener" target="_blank">other<\/a>/.test(edgeHtml),edgeHtml);
if(fail)process.exit(1);
