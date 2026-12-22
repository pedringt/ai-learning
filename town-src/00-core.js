// Internal links follow the host the page is served from (staging stays on staging); file:// falls back to production.
// Touch screens (no hover): instructions say tap, and item buildings list their items in the card.
var TOUCH=!!(window.matchMedia&&matchMedia('(hover:none) and (pointer:coarse)').matches);
var SITE=(/^https?:$/.test(location.protocol)?location.origin:'https://www.contextswitch.tech')+'/',CS=SITE+'cheat-sheets/';
var G='Guide',S1='Product and strategy',S2='Architecture and building',S3='Evals, reliability, governance',CF='Case file';

// ---------- Places. actions: [label,url]. items: [title,url,kicker,sub] shown on objects in the world ----------
var places=[
 {id:'hall',name:'Town Hall',kind:'Welcome',x:-24,z:14,w:10,d:8,h:6,color:0xe8d9b5,roof:0x7a4b3a,classic:SITE,
  blurb:'Paige Edrington: eight-plus years in software QA and project management, now applied-AI product work.',
  actions:[['About Paige',SITE],['Skills and career','#skills']]},
 {id:'state',name:'State',kind:'Workshop Row',inside:true,rf:'flat',wall:'siding',x:-28,z:-13,w:8,d:7,h:7.4,color:0x4f7cac,roof:0x2f4a66,classic:SITE+'implementation-context.html',
  blurb:'Prototype that tracks what a project should treat as true now.',
  actions:[['Try the live tool','https://state.contextswitch.tech/'],['Read the case study',SITE+'implementation-context.html'],['Architecture and cost',SITE+'state-architecture-cost.html']]},
 {id:'taste',name:'Tastemake',kind:'Workshop Row',inside:true,lin:0x2a1f2b,floorC:0x5a3344,rf:'flat',wall:'stucco',x:-17,z:-13,w:8,d:7,h:6.6,color:0x3d2a3a,roof:0xc96f8e,classic:SITE+'tastemake.html',
  blurb:'Recommendation prototype where users can correct what it learns about their taste.',
  actions:[['Try the live tool','https://tastemake.vercel.app/'],['Read the case study',SITE+'tastemake.html']]},
 {id:'health',name:'Project Health',kind:'Workshop Row',inside:true,floorT:'pavers',floorC:0xe4ebe6,rf:'hip',wall:'stucco',x:-6,z:-13,w:8,d:7,h:5,color:0xf3f1ea,roof:0x356148,classic:SITE+'project-health-case-study.html',
  blurb:'Dashboard for release readiness and issue triage.',
  actions:[['Open the dashboard',SITE+'project-health.html'],['Read the case study',SITE+'project-health-case-study.html']]},
 {id:'library',name:'Library',kind:'Learning library',interior:true,x:17,z:-15,w:18,d:10,h:7,color:0xd9c9a8,roof:0x8a6a4a,classic:SITE,
  blurb:'Every book is a page. Hover one for its title, click to open it. Guides are the tall gold ones.',
  blurbT:'Every book is a page. Tap one to see its title, or pick from the list. Guides are the tall gold ones.',
  itemWord:'book',
  items:[
   ['AI Business Solutions Map',SITE+'ai-business-solutions-map.html',G],
   ['AI Governance Handbook',SITE+'ai-governance-handbook.html',G],
   ['AI Professional Edge',SITE+'ai-professional-edge.html',G],
   ['Durable AI Knowledge',SITE+'ai-durable-knowledge.html',G],
   ['AI Power-User Playbook',SITE+'ai-power-user-playbook.html',G],
   ['Discovery questions',CS+'AI_Product_Discovery_Questions.html',S1],
   ['Enterprise data readiness',CS+'enterprise-data-readiness-ai.html',S1],
   ['Build / boost / buy',CS+'BUILD_BOOST_BUY_DECISION_TREE.html',S1],
   ['Evaluating AI vendors',CS+'evaluating-ai-vendors-platforms.html',S1],
   ['AI pilot to production',CS+'ai-pilot-to-production.html',S1],
   ['Metrics and experimentation',CS+'ai-product-metrics-experimentation.html',S1],
   ['Human + AI workflow design',CS+'Human_AI_Workflow_Design_Cheat_Sheet.html',S1],
   ['LLM application anatomy',CS+'Anatomy_of_an_LLM_Application.html',S2],
   ['Choosing an AI architecture',CS+'choosing-ai-architecture.html',S2],
   ['Efficient AI use for product work',CS+'Efficient_AI_Use_for_Product_Work.html',S2],
   ['Building software with AI',CS+'Building_Software_with_AI.html',S2],
   ['AI product evals',CS+'AI_Product_Evals_Cheat_Sheet.html',S3],
   ['Testing probabilistic systems',CS+'Testing_and_Evaluating_AI_Systems.html',S3],
   ['Reliability and observability',CS+'AI_Production_Reliability_and_Observability.html',S3],
   ['Debugging Claude-based agents',CS+'debugging-claude-agents.html',S3],
   ['Managed agents and tracing',CS+'Claude_Managed_Agents_Tracing_Cheat_Sheet.html',S3],
   ['AI governance, safety and privacy',CS+'AI_Governance_Risk_PM_Cheat_Sheet.html',S3]]},
 {id:'cases',name:'Case Study Office',kind:'Applied work',interior:true,x:-5,z:14,w:12,d:8,h:6,color:0xb7a7c9,roof:0x5e4f7a,classic:SITE,
  blurb:'Four case files are pinned up inside. Hover one, click to read it.',
  blurbT:'Four case files are pinned up inside. Tap one, or pick from the list.',
  itemWord:'case file',
  items:[
   ['Debugging AI Systems',SITE+'debugging-ai-systems.html',CF,'Tracing failures to the right layer'],
   ['Evaluating a Legal AI Opportunity',SITE+'legal-ai-governance.html',CF,'Why the answer was "not without stronger buyer evidence"'],
   ['AI Support Workflow Exercise',SITE+'meridian.html',CF,'Simulated Meridian support case'],
   ['Where AI Earned Its Place in State',SITE+'state-architecture-cost.html',CF,'Architecture and cost']]},
 {id:'exp',name:'Career Path',kind:'Experience',x:11,z:11,w:9,d:1.2,h:0,classic:SITE+'#experience',
  blurb:'Three plaques along the path, oldest first. Hover or click one.',
  blurbT:'Three plaques along the path, oldest first. Tap one, or read them in the list.',
  itemWord:'plaque',
  actions:[['Experience on the site',SITE+'#experience']],
  items:[
   ['QA analyst',null,'Plaque 1','Synapse Studios, from 2013'],
   ['Project manager',null,'Plaque 2','Synapse Studios, 2016 to 2022. Several client teams at once.'],
   ['Applied-AI product work',null,'Plaque 3','Independent: State, Tastemake, Project Health']]},
 {id:'post',name:'Post Office',kind:'Contact',inside:true,rf:'flat',x:27,z:14,w:9,d:7,h:5,color:0xd98c5f,roof:0x7a3f25,classic:SITE,
  blurb:'Get in touch, or take a résumé with you.',note:'paige.edrington@gmail.com',
  actions:[['Résumé (PDF)',SITE+'resume.pdf'],['LinkedIn','https://www.linkedin.com/in/paige-edrington-38214722']]},
 {id:'arcade',name:'Arcade',kind:'Side project',inside:true,rf:'flat',wall:'stucco',x:38,z:-13,w:8,d:7,h:4,color:0x8d7bd6,roof:0x4a3f8a,classic:SITE,
  blurb:'Please Rewind is a daily movie puzzle game set in an independent video store. I designed it and run it, and it\'s live now with a new puzzle every day.',
  actions:[["Play today's puzzle",'https://pleaserewindgame.com/']]},
 {id:'park',fun:true,name:'Fountain Park',kind:'Just for fun',x:-44,z:13,w:5.4,d:5.4,h:0,classic:SITE,
  blurb:'Nothing to read here. Take a breath.',door:[-48.6,10.6]}
];
places.forEach(function(p){var s=p.z<0?1:-1;p.s=s;p.door=p.door||[p.x,-s*7];p.actions=p.actions||[];p.items=p.items||[];if(p.inside)p.tip='Step up to look inside: the objects are '+(TOUCH?'tappable':'clickable')+' too.';if(TOUCH&&p.blurbT)p.blurb=p.blurbT});

// ---------- DOM helpers ----------
var $=function(id){return document.getElementById(id)};
function el(tag,text,cls){var e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
// Same-site pages open in this tab; other sites and the résumé PDF open in a new tab.
// Every link opened from the town opens in a new tab, so visitors keep their place here (Paige, Dec 7). The Classic switch stays in this tab: it leaves the town on purpose.
function newTab(url){return !/^mailto:/.test(url)}
function link(text,url,cls){var a=el('a',text,cls);a.href=url;if(newTab(url)){a.target='_blank';a.rel='noopener'}return a}
function arrow(text,url){return newTab(url)?text+'\u00a0↗':text}
var sheet=$('sheet'),sheetBody=$('sheetBody'),card=$('card'),tip=$('tip'),itemCard=$('itemCard'),classic=$('classic'),hintEl=$('hint');
if(TOUCH)hintEl.textContent='Tap anywhere to walk there. Tap a building to visit it. Drag to turn and tilt, pinch to zoom.';
$('more').addEventListener('click',function(){var o=$('tools').classList.toggle('open');this.setAttribute('aria-expanded',o)});
if(window.innerWidth>640){$('tools').classList.add('open');$('more').setAttribute('aria-expanded','true')}   // zoom, night and sound show from the start on desktop (Paige, Dec 8); phones keep them folded for room
// prompts show for a few seconds whenever their wording changes, then leave
var hintT=0,hintWas='',hintN=0;function hintShow(){if(introOpen())return;var isH=hintEl.textContent===HINT,k=hintEl.textContent+(isH&&near?'@':'');if(k===hintWas)return;hintWas=k;
  if(!k||(isH&&++hintN>2)){hintEl.classList.remove('on');return}   // the how-to-move prompt shows when the welcome closes and once more in the open (Paige, Dec 8)
  hintEl.classList.add('on');clearTimeout(hintT);hintT=setTimeout(function(){hintEl.classList.remove('on')},9000)}
setInterval(hintShow,400);
var TOWN3D=false,HINT=hintEl.textContent,sheetOpen=false,lastFocus=null,walkToPlace=function(){};

// Directory (redesigned Dec 6 with Paige): grouped into projects, writing and about; links as small buttons;
// the long lists fold. It is also the whole town when 3D is unavailable, so "Walk there" only shows when it can work.
function short(t){return t.replace(/^Read the case study$/,'Case study').replace(/^Try the live tool$/,'Live tool').replace(/^Open the dashboard$/,'Dashboard')}
function pills(list){var d=el('div',null,'dpills');list.forEach(function(a){d.appendChild(link(arrow(a[0],a[1]),a[1],'dpill'))});return d}
function walkBtn(p){if(!TOWN3D)return null;var b=el('button','Walk there','dwalk');b.type='button';b.setAttribute('aria-label','Walk to '+p.name);
  b.addEventListener('click',function(){closeSheet();walkToPlace(p)});return b}
function fold(p,title){
  var d=el('details',null,'dfold'),sm=el('summary');sm.appendChild(el('strong',title));sm.appendChild(el('span',p.items.length+'','dcount'));d.appendChild(sm);
  var w=walkBtn(p);if(w)d.appendChild(w);
  var grp=null,ul=null,mixed=p.items.some(function(o){return o[2]!==p.items[0][2]});
  p.items.forEach(function(it){if(mixed&&it[2]!==grp){grp=it[2];d.appendChild(el('h4',grp));ul=null}
    if(!ul){ul=el('ul');d.appendChild(ul)}var li=el('li');li.appendChild(link(arrow(it[0],it[1]),it[1]));if(it[3])li.appendChild(el('span',it[3]));ul.appendChild(li)});
  return d}
function openDirectory(){
  sheetCtx='dir';sheetBody.textContent='';
  var h=el('h2','Directory');h.id='sheetTitle';sheetBody.appendChild(h);
  sheetBody.appendChild(el('p','Everything in town, without the walk.'));
  var P=function(id){return places.filter(function(p){return p.id===id})[0]},box=el('div',null,'dir');
  box.appendChild(el('h3','Projects'));
  ['state','taste','health','arcade'].forEach(function(id){var p=P(id),row=el('div',null,'drow'),hd=el('div',null,'dhead');row.setAttribute('data-place',id);
    hd.appendChild(el('strong',p.name));var w=walkBtn(p);if(w)hd.appendChild(w);row.appendChild(hd);
    row.appendChild(el('p',p.blurb));row.appendChild(pills(p.actions.map(function(a){return [short(a[0]),a[1]]})));box.appendChild(row)});
  box.appendChild(el('h3','Writing'));
  [['cases','Case studies'],['library','Library: guides and cheat sheets']].forEach(function(f){var d=fold(P(f[0]),f[1]);d.setAttribute('data-place',f[0]);box.appendChild(d)});
  box.appendChild(el('h3','About Paige'));
  var post=P('post');
  box.appendChild(pills([['About',SITE],['Experience',SITE+'#experience']].concat(post.actions.map(function(a){return [a[0].replace(' (PDF)',''),a[1]]})).concat([['Email','mailto:'+post.note]])));
  sheetBody.appendChild(box);
  sheetShow();
}
var CAREER=[['Applied-AI product work','Independent, now. Built State, Tastemake and Project Health.'],['Project manager','Synapse Studios, 2016 to 2022. Several client teams at once.'],['QA analyst','Synapse Studios, from 2013.']];
var SKILLS=[
 ['Applied AI product',[['State: live tool','https://state.contextswitch.tech/'],['State case study',SITE+'implementation-context.html'],['Tastemake: live tool','https://tastemake.vercel.app/'],['Tastemake case study',SITE+'tastemake.html'],['Where AI Earned Its Place in State',SITE+'state-architecture-cost.html']]],
 ['Quality and testing',[['Debugging AI Systems',SITE+'debugging-ai-systems.html'],['Testing probabilistic systems',CS+'Testing_and_Evaluating_AI_Systems.html'],['AI product evals',CS+'AI_Product_Evals_Cheat_Sheet.html']]],
 ['Project and release management',[['Project Health dashboard',SITE+'project-health.html'],['Project Health case study',SITE+'project-health-case-study.html'],['AI pilot to production',CS+'ai-pilot-to-production.html']]],
 ['AI governance and risk',[['Evaluating a Legal AI Opportunity',SITE+'legal-ai-governance.html'],['AI Governance Handbook',SITE+'ai-governance-handbook.html'],['AI governance, safety and privacy',CS+'AI_Governance_Risk_PM_Cheat_Sheet.html']]],
 ['Customer support and debugging',[['AI Support Workflow Exercise',SITE+'meridian.html'],['Debugging Claude-based agents',CS+'debugging-claude-agents.html']]]];
function openSkills(){
  sheetCtx='skills';sheetBody.textContent='';
  var h=el('h2','Skills and career');h.id='sheetTitle';sheetBody.appendChild(h);
  sheetBody.appendChild(el('h3','Career track'));var ol=el('ol');CAREER.forEach(function(c){var li=el('li');li.appendChild(el('b',c[0]));li.appendChild(el('span',c[1]));ol.appendChild(li)});sheetBody.appendChild(ol);
  sheetBody.appendChild(el('h3','Skills'));
  SKILLS.forEach(function(s){var sec=el('section'),h4=el('h4',s[0]);sec.appendChild(h4);var ul=el('ul');s[1].forEach(function(l){var li=el('li');li.appendChild(link(arrow(l[0],l[1]),l[1]));ul.appendChild(li)});sec.appendChild(ul);sheetBody.appendChild(sec)});
  sheetShow();
}
function sheetShow(){lastFocus=document.activeElement;sheet.classList.add('open');sheetOpen=true;sheet.scrollTop=0;var h=$('sheetTitle');$('close').setAttribute('aria-label','Close '+(h?h.textContent:'panel'));$('close').focus()}
// While the welcome box or a side panel is open, Tab stays inside it and Escape closes it.
function introOpen(){return getComputedStyle($('intro')).display!=='none'}
document.addEventListener('keydown',function(e){var box=introOpen()?$('intro'):sheetOpen?sheet:null;if(!box)return;
  if(e.key==='Escape'&&box.id==='intro'){$('go').click();e.preventDefault();return}
  if(e.key==='Escape'&&box===sheet&&!renderer){closeSheet();e.preventDefault();return}
  // arrow and page keys scroll an open panel (T-045)
  var SC={ArrowDown:60,ArrowUp:-60,PageDown:0.85,PageUp:-0.85,Home:-1e6,End:1e6}[e.key];if(SC&&box===sheet&&!e.metaKey&&!e.ctrlKey&&!e.altKey){sheet.scrollTop+=Math.abs(SC)<1?SC*sheet.clientHeight:SC;e.preventDefault();return}
  if(e.key!=='Tab')return;var f=[].filter.call(box.querySelectorAll('a[href],button,summary,[tabindex]'),function(x){return !x.disabled&&x.tabIndex>=0&&x.offsetParent!==null});if(!f.length)return;
  var a=document.activeElement,i=f.indexOf(a);if(i<0||(e.shiftKey&&i===0)||(!e.shiftKey&&i===f.length-1)){e.preventDefault();f[i<0?0:e.shiftKey?f.length-1:0].focus()}},true);
function closeSheet(){sheet.classList.remove('open');sheetOpen=false;if(lastFocus&&lastFocus.focus)lastFocus.focus()}
$('close').addEventListener('click',closeSheet);
$('dirBtn').addEventListener('click',openDirectory);$('skillBtn').addEventListener('click',openSkills);
$('go').addEventListener('click',function(){$('intro').style.display='none';this.blur();hintShow()});   // the prompt comes up with the click, not up to 0.4 s later, so the card opens clear of it from the start (QA C-06)
setTimeout(function(){if(introOpen())$('go').focus()},0);

function fillCard(p){
  card.textContent='';
  card.appendChild(el('div',p.kind,'kind'));card.appendChild(el('h2',p.name));card.appendChild(el('p',p.blurb));
  if(p.actions.length){var d=el('div',null,'acts'),lead=p.id==='hall'&&TOWN3D;
    if(lead){var sw=el('button','See my work','pill');sw.type='button';sw.addEventListener('click',function(){walkToPlace(places.filter(function(q){return q.id==='cases'})[0])});d.appendChild(sw)}   // every visitor starts here (Paige, Dec 8)
    p.actions.forEach(function(a,i){if(lead)i=1;if(a[1]==='#skills'){var b=el('button',a[0],'pill alt');b.type='button';b.addEventListener('click',openSkills);d.appendChild(b)}else d.appendChild(link(arrow(a[0],a[1]),a[1],i?'pill alt':'pill'))});card.appendChild(d)}
  if(p.note){var nt=el('div',null,'note');nt.appendChild(link(p.note,'mailto:'+p.note));card.appendChild(nt)}
  if(p.items.length){ // the objects are small to tap on a phone, so list them too, grouped by their kicker
    var box=el('div',null,'items'),ul=null,grp=null;
    p.items.forEach(function(it){var g=it[1]?it[2]:null;
      if(g!==grp||!ul){grp=g;if(g&&p.items.some(function(o){return o[2]!==p.items[0][2]}))box.appendChild(el('h3',g));ul=el('ul');box.appendChild(ul)}
      var li=el('li');if(it[1])li.appendChild(link(arrow(it[0],it[1]),it[1]));else{li.appendChild(el('strong',it[0]));if(it[3])li.appendChild(el('span',it[3]))}
      ul.appendChild(li)});
    card.appendChild(box)}
  if(p.tip)card.appendChild(el('div',p.tip,'note'));
  // On phones the card arrives as a small bar (name only) so walking past a building does not cover the screen:
  // tap it to open the links, tap the cross to put it away until you next arrive somewhere.
  card.classList.remove('mini');
  if(TOUCH||window.innerWidth<=640){card.classList.add('mini');
    var mb=el('button','\u25be','cbtn cmore'),xb=el('button','\u00d7','cbtn cx');mb.type=xb.type='button';mb.setAttribute('aria-label','Show links for '+p.name);mb.setAttribute('aria-expanded','false');xb.setAttribute('aria-label','Close');
    var tog=function(open){card.classList.toggle('mini',!open);mb.textContent=open?'\u25b4':'\u25be';mb.setAttribute('aria-expanded',open?'true':'false');mb.setAttribute('aria-label',(open?'Hide':'Show')+' links for '+p.name)};
    mb.addEventListener('click',function(e){e.stopPropagation();tog(card.classList.contains('mini'))});
    xb.addEventListener('click',function(e){e.stopPropagation();card.style.display='none'});
    card.onclick=function(e){if(card.classList.contains('mini')&&!e.target.closest('a'))tog(true)};
    card.appendChild(mb);card.appendChild(xb)}else card.onclick=null;
  card.style.display='block';
}

// ---------- Missions and achievements (Dec 7, decided with Paige) ----------
// Opening any link counts (Paige). One mission per stop, plus a few themed achievements; a HUD counter opens the list;
// progress is remembered in this browser only (localStorage), nothing is sent anywhere, and Reset clears it.
// Achievement names and wording are drafts for Paige's review.
var MKEY='cs-town-missions',prog={stops:{},urls:{}};
try{var mv=JSON.parse(localStorage.getItem(MKEY)||'null');if(mv&&mv.stops&&mv.urls)prog=mv}catch(e){}
function saveProg(){try{localStorage.setItem(MKEY,JSON.stringify(prog))}catch(e){}}
var URLMAP={}; // url -> [{id,label}]
places.forEach(function(p){(p.actions||[]).forEach(function(a){(URLMAP[a[1]]=URLMAP[a[1]]||[]).push({id:p.id,label:a[0]})});
  (p.items||[]).forEach(function(it){if(it[1])(URLMAP[it[1]]=URLMAP[it[1]]||[]).push({id:p.id,label:'item'})});
  if(p.note&&/@/.test(p.note))(URLMAP['mailto:'+p.note]=URLMAP['mailto:'+p.note]||[]).push({id:p.id,label:'Email'})});
function urlsWhere(f){var out=[];Object.keys(URLMAP).forEach(function(u){if(URLMAP[u].some(f))out.push(u)});return out}
var LIVE=urlsWhere(function(h){return /^(Try the live tool|Open the dashboard)$/.test(h.label)});
var ACH=[
 {id:'live',name:'Hands-on',desc:'Open all three live tools.',done:function(){return LIVE.every(function(u){return prog.urls[u]})},count:function(){return LIVE.filter(function(u){return prog.urls[u]}).length+'/'+LIVE.length}},
 {id:'case',name:'Case file',desc:'Read a case study.',done:function(){return Object.keys(prog.urls).some(function(u){return (URLMAP[u]||[]).some(function(h){return /case study/i.test(h.label)||h.id==='cases'})})}},
 {id:'books',name:'Bookworm',desc:'Open three books in the Library.',done:function(){return booksRead()>=3},count:function(){return Math.min(3,booksRead())+'/3'}},
 {id:'hello',name:'Say hello',desc:'Open a link at the Post Office.',done:function(){return !!prog.stops.post}},
 {id:'tour',name:'Full tour',desc:'Complete every stop’s mission.',done:function(){return stopsDone()===MSTOPS.length}},
 {id:'castle',name:'Beachcomber',desc:'Found the sandcastle on the beach.',hidden:true,done:function(){return !!prog.egg}},
 {id:'joyride',name:'Joyrider',desc:'Tried a car that wasn’t yours.',hidden:true,done:function(){return !!prog.car}}];   // hidden until found (draft wording for Paige)
// Missions cover the stops that have links (Fountain Park is just for fun, so it has none).
var MSTOPS=places.filter(function(p){return (p.actions&&p.actions.length)||(p.items&&p.items.length)});
function booksRead(){return Object.keys(prog.urls).filter(function(u){return (URLMAP[u]||[]).some(function(h){return h.id==='library'})}).length}
function stopsDone(){return MSTOPS.filter(function(p){return prog.stops[p.id]}).length}
var mBtn=$('missionsBtn'),toastEl=$('toast'),toastQ=[],toastBusy=false;
function toast(kind,text){toastQ.push([kind,text]);if(!toastBusy)nextToast()}
function nextToast(){var t=toastQ.shift();if(!t){toastBusy=false;return}toastBusy=true;toastEl.textContent='';if(t[0])toastEl.appendChild(el('small',t[0]));toastEl.appendChild(el('strong',t[1]));
  toastEl.classList.add('on');setTimeout(function(){toastEl.classList.remove('on');setTimeout(nextToast,400)},2800)}
var sayEl=$('say'),sayT=0,sayH=0;
function say(who,text){clearInterval(sayT);clearTimeout(sayH);var p=sayEl.querySelector('p'),i=0,still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  sayEl.querySelector('b').textContent=who;sayEl.querySelector('span').textContent=who+': '+text;p.textContent=still?text:'';sayEl.classList.add('on');
  if(!still)sayT=setInterval(function(){i++;p.textContent=text.slice(0,i);if(i>=text.length)clearInterval(sayT)},26);
  sayH=setTimeout(function(){sayEl.classList.remove('on')},3800)}
function updateHud(){var b=mBtn.querySelector('b');b.textContent=stopsDone()+'/'+MSTOPS.length;mBtn.style.setProperty('--done',MSTOPS.length?stopsDone()/MSTOPS.length:0)}
var sheetCtx=null; // which sheet a click came from, so Skills links count for Town Hall
// an object's button uses the same words as that link's button on its building's card
function itemVerb(url){var v='Read it';places.forEach(function(p){(p.actions||[]).forEach(function(a){if(a[1]===url)v=a[0]})});return v}
function credit(url,from,at){
  if(!url||/^#/.test(url)||url===SITE+'town'||url===SITE+'town.html')return;
  var before=ACH.filter(function(a){return a.done()}).map(function(a){return a.id});
  prog.urls[url]=1;
  var hits=URLMAP[url]||[],id=null;
  if(from==='card'&&near&&hits.some(function(h){return h.id===near.id}))id=near.id;
  else if(at&&hits.some(function(h){return h.id===at}))id=at;   // the Directory section the link sits in
  else if(from==='skills')id='hall';
  else if(hits.length)id=hits[0].id;
  if(url===SITE&&!id)id='hall';
  if(id&&!prog.stops[id]&&MSTOPS.some(function(p){return p.id===id})){prog.stops[id]=1;var pl=places.filter(function(p){return p.id===id})[0];toast('Mission complete',pl.name)}
  ACH.forEach(function(a){if(a.done()&&before.indexOf(a.id)<0)toast('Achievement',a.name)});
  saveProg();updateHud()}
function onLink(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.id==='classic'||a.closest('#views'))return;
  var href=a.getAttribute('href'),from=a.closest('#card')?'card':a.closest('#itemCard')?'item':a.closest('#sheet')?(sheetCtx||'sheet'):'other',pl=a.closest('[data-place]');credit(href,from,pl?pl.getAttribute('data-place'):null)}
document.addEventListener('click',onLink,true);document.addEventListener('auxclick',function(e){if(e.button===1)onLink(e)},true);
function openMissions(){
  sheetCtx='missions';sheetBody.textContent='';
  var h=el('h2','Missions');h.id='sheetTitle';sheetBody.appendChild(h);
  sheetBody.appendChild(el('p','Open a link at each stop to complete its mission. Progress is saved in this browser only.'));
  var ul=el('ul',null,'mis');
  MSTOPS.forEach(function(p){var li=el('li',null,prog.stops[p.id]?'done':'');li.appendChild(el('span',prog.stops[p.id]?'✓':'','tick'));
    var t=el('div',null,'mt');t.appendChild(el('strong',p.name));t.appendChild(el('span','Open a link at '+p.name+'.'));li.appendChild(t);
    var w=walkBtn(p);if(w)li.appendChild(w);ul.appendChild(li)});
  sheetBody.appendChild(ul);
  sheetBody.appendChild(el('h3','Achievements'));
  var ua=el('ul',null,'mis');
  ACH.forEach(function(a){var d=a.done();if(a.hidden&&!d)return;var li=el('li',null,d?'done':'');li.appendChild(el('span',d?'✓':'','tick'));
    var t=el('div',null,'mt');t.appendChild(el('strong',a.name+(a.count&&!d?' ('+a.count()+')':'')));t.appendChild(el('span',a.desc));li.appendChild(t);ua.appendChild(li)});
  sheetBody.appendChild(ua);
  var rb=el('button','Reset progress','mreset');rb.type='button';rb.addEventListener('click',function(){if(!confirm('Clear your missions and achievements in this browser?'))return;prog={stops:{},urls:{}};saveProg();updateHud();openMissions()});
  sheetBody.appendChild(rb);
  sheetShow();
}
mBtn.addEventListener('click',openMissions);updateHud();

