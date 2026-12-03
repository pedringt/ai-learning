// Site analytics (Umami, Dec 3): site-analytics.js, shared by the portfolio and State.
// docs/product/SITE_ANALYTICS.md is the reference these checks hold the code to.
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
let pass=0,fail=0;
function check(name,ok,detail=''){if(ok){pass++;console.log('ok',name)}else{fail++;console.error('FAIL',name,detail)}}

const A=require('../site-analytics.js');
check('the State folder serves the same loader as the portfolio',
  fs.readFileSync(path.join(root,'site-analytics.js'),'utf8')===fs.readFileSync(path.join(__dirname,'site-analytics.js'),'utf8'));

function storage(init={}){const m=new Map(Object.entries(init));return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),_m:m};}
function fakeWin({host='www.contextswitch.tech',search='',nav={},store={}}={}){
  const win={location:{hostname:host,search,pathname:'/tastemake',hash:'#x',href:'https://'+host+'/tastemake'+search},navigator:nav,localStorage:storage(store),
    history:{state:null,replaced:null,replaceState(_s,_t,u){this.replaced=u;}},listeners:{},
    addEventListener(t,f){(this.listeners[t]=this.listeners[t]||[]).push(f);},innerHeight:800,scrollY:0};
  return win;
}
function fakeDoc(){
  const appended=[];
  return{appended,listeners:{},head:{appendChild:n=>appended.push(n)},documentElement:{scrollHeight:4000,scrollTop:0},
    addEventListener(t,f){(this.listeners[t]=this.listeners[t]||[]).push(f);},
    createElement(){const attrs={},ls={};return{attrs,ls,setAttribute:(k,v)=>attrs[k]=v,addEventListener:(t,f)=>ls[t]=f};}};
}

// Where it counts
for(const host of ['www.contextswitch.tech','contextswitch.tech','state.contextswitch.tech'])
  check('counts on production host '+host,A.blockReason(fakeWin({host}))===null);
for(const host of ['localhost','127.0.0.1','ai-learning-git-staging-cairn10.vercel.app','state-git-staging-cairn10.vercel.app','','example.com'])
  check('never counts on '+(host||'file://'),A.blockReason(fakeWin({host}))==='host');
check('Global Privacy Control stops it',A.blockReason(fakeWin({nav:{globalPrivacyControl:true}}))==='gpc');
check('Do Not Track stops it',A.blockReason(fakeWin({nav:{doNotTrack:'1'}}))==='dnt');

// Opt-out
{
  const w=fakeWin({search:'?nostats&utm_source=x'});A.optOutFromUrl(w);
  check('?nostats sets the opt-out flag and removes itself from the URL',w.localStorage.getItem('paigeOwnerMode')==='true'&&w.history.replaced==='/tastemake?utm_source=x#x');
  check('an opted-out browser is not counted',A.blockReason(w)==='opt-out');
  const w2=fakeWin({search:'?stats',store:{paigeOwnerMode:'true'}});A.optOutFromUrl(w2);
  check('?stats clears it',w2.localStorage.getItem('paigeOwnerMode')===null);
  const w3=fakeWin({search:'?owner=true'});A.optOutFromUrl(w3);
  check('the older ?owner=true still opts out',w3.localStorage.getItem('paigeOwnerMode')==='true');
}

// Loading
{
  const d=fakeDoc();check('nothing loads when blocked',A.start(fakeWin({host:'localhost'}),d)===false&&d.appended.length===0);
  const d2=fakeDoc(),w=fakeWin();A.start(w,d2);const s=d2.appended[0];
  check('loads the Umami script with the site id',s&&s.src==='https://cloud.umami.is/script.js'&&s.attrs['data-website-id']===A.WEBSITE_ID);
  check('portfolio pages are tagged portfolio',s.attrs['data-tag']==='portfolio');
  check('hash dropped, Do Not Track honoured, before-send hook set',s.attrs['data-exclude-hash']==='true'&&s.attrs['data-do-not-track']==='true'&&typeof w[s.attrs['data-before-send']]==='function');
  const d3=fakeDoc();A.start(fakeWin({host:'state.contextswitch.tech'}),d3);
  check('State pages are tagged state and add no click or scroll events (State has its own usage events)',d3.appended[0].attrs['data-tag']==='state'&&!d3.listeners.click);
}

// What is sent
{
  const p=A.beforeSend('event',{url:'https://www.contextswitch.tech/tastemake?utm_source=LinkedIn&email=a@b.c&q=secret#top',referrer:'https://www.google.com/search?q=paige'});
  check('page URLs keep only utm_*/ref parameters, lower-cased tokens',p.url==='https://www.contextswitch.tech/tastemake?utm_source=linkedin',p.url);
  check('referrers are cut to their origin',p.referrer==='https://www.google.com',p.referrer);
}

// Events, and the queue before Umami has loaded
{
  const d=fakeDoc(),w=fakeWin();A.start(w,d);
  const sent=[];
  const click=href=>d.listeners.click[0]({target:{closest:()=>({getAttribute:()=>href})}});
  click('mailto:someone@example.com');
  w.umami={track:(n,data)=>sent.push([n,data])};d.appended[0].ls.load();
  click('https://www.linkedin.com/in/someone');
  click('resume.pdf');
  click('https://state.contextswitch.tech/');
  click('https://github.com/pedringt/ai-learning/blob/main/docs/how-state-works.md');
  click('tastemake.html');
  w.listeners.beforeprint[0]();
  check('events sent before the tracker loads are queued, then sent in order',JSON.stringify(sent[0])===JSON.stringify(['contact_click',{type:'email'}]));
  check('contact, resume, demo, outbound and print events',JSON.stringify(sent.slice(1).map(e=>e[0]+':'+(e[1]?Object.values(e[1]).join(','):'')))===
    JSON.stringify(['contact_click:linkedin','contact_click:resume','state_demo_click:','outbound_click:github.com','print:']),JSON.stringify(sent));
  check('no event carries an email address or a full URL',sent.every(e=>!JSON.stringify(e).match(/@|https?:/)));
}

// Every portfolio page loads it once; the old loaders are gone.
{
  const pages=fs.readdirSync(root).filter(f=>f.endsWith('.html')).concat(fs.readdirSync(path.join(root,'cheat-sheets')).filter(f=>f.endsWith('.html')).map(f=>'cheat-sheets/'+f));
  const missing=pages.filter(p=>(fs.readFileSync(path.join(root,p),'utf8').match(/<script defer src="\/site-analytics\.js"><\/script>/g)||[]).length!==1);
  check('every portfolio page and cheat sheet loads /site-analytics.js exactly once',missing.length===0,missing.join(', '));
  const old=pages.filter(p=>/_vercel\/insights|cdn\.vercel-insights|cloud\.umami\.is/.test(fs.readFileSync(path.join(root,p),'utf8')));
  check('no page loads Vercel Web Analytics or Umami directly',old.length===0,old.join(', '));
  check('site-shell.js no longer loads Umami',!/umami\.is/.test(fs.readFileSync(path.join(root,'site-shell.js'),'utf8')));
  for(const p of ['index.html','state-product-health.html']){
    const html=fs.readFileSync(path.join(__dirname,p),'utf8');
    check('State '+p+' loads the loader on the production host only, and not Vercel Insights',
      html.includes("!=='state.contextswitch.tech') return;")&&html.includes("s.src='/site-analytics.js'")&&!/vercel-insights/.test(html));
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
if(fail)process.exit(1);
