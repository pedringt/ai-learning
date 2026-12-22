// BUILT FILE: do not edit. Edit town-src/*.js and run `make town-build`. Sources, in order: 00-core.js, 01-setup.js, 02-buildings.js, 03-street.js, 04-nature.js, 04b-xmas.js, 05-people.js, 06-play.js, 07-extras.js
(function(){
'use strict';
var TOWN_BUILD='433b51ebaa7d';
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
// ---------- 3D setup ----------
var canvas=$('scene'),renderer=null;
try{if(typeof THREE!=='undefined')renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true})}catch(e){renderer=null}
if(!renderer){var bt=$('boot');if(bt)bt.remove();canvas.style.display='none';$('mini').style.display='none';$('intro').style.display='none';
  hintEl.textContent='3D is not available on this device, so here is the directory instead.';openDirectory();return}
TOWN3D=true;$('missionsBtn').style.display='block';
// The 3D scene is always built in daylight colours; only the ☾ button makes it night. The computer's dark mode
// darkens the page's cards and buttons (CSS) but not the town (Paige, Dec 7: it stayed night with the sun button on).
var dark=false;
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
var small=Math.min(window.innerWidth,window.innerHeight)<640;
// Late afternoon into sunset (art direction brief, Dec 7): a low warm sun, pink haze at the horizon, teal overhead.
var SKY=dark?0x1b2733:0xf4a48e,SKYTOP=dark?0x0e1622:0x3f8f9c;
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5)); // 1.5 is close to 2 by eye and nearly halves the pixels to shade
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;

var scene=new THREE.Scene();scene.fog=new THREE.Fog(SKY,38,160);var HAZE=[],FROZEN=false,STILL=false;   // far hills and mountains: unlit, tinted for night in applyNight
// The sky is a vertical gradient drawn on a small canvas; night mode redraws it.
var skyC=document.createElement('canvas');skyC.width=2;skyC.height=128;var skyG=skyC.getContext('2d'),skyT=new THREE.CanvasTexture(skyC);scene.background=skyT;
function drawSky(top,hor){var g=skyG.createLinearGradient(0,0,0,128);g.addColorStop(0,'#'+top.getHexString());g.addColorStop(0.62,'#'+top.clone().lerp(hor,0.6).getHexString());g.addColorStop(1,'#'+hor.getHexString());
  skyG.fillStyle=g;skyG.fillRect(0,0,2,128);skyT.needsUpdate=true}
drawSky(new THREE.Color(SKYTOP),new THREE.Color(SKY));
// The camera stays at least ~24 units from the town, so a near plane of 4 (not 0.1) keeps depth precise and stops close surfaces flickering.
var camera=new THREE.PerspectiveCamera(40,1,4,400);
var hemi=new THREE.HemisphereLight(dark?0x9fb4d8:0xb4bcf0,dark?0x1f2a24:0xa66878,dark?0.56:1.02);scene.add(hemi);
var sun=new THREE.DirectionalLight(dark?0xaec4ff:0xffa07e,dark?0.6:2.7);sun.castShadow=true;
sun.shadow.mapSize.set(small?1024:2048,small?1024:2048);
var sc=sun.shadow.camera;sc.left=-48;sc.right=48;sc.top=48;sc.bottom=-48;sc.near=1;sc.far=170;sun.shadow.bias=-0.0008;sun.shadow.normalBias=0.03;
scene.add(sun);scene.add(sun.target);
// The sun's shadow area follows you. It moves in whole shadow-map texels along the light's own axes, so shadow edges
// stay put as you walk instead of re-rasterising (which read as flicker). It also widens when you zoom out.
var SUN_OFF=new THREE.Vector3(60,15.5,38.6),SUN_D=SUN_OFF.clone().normalize(),SUN_R=new THREE.Vector3(0,1,0).cross(SUN_D).normalize(),SUN_U=SUN_D.clone().cross(SUN_R),SUN_V=new THREE.Vector3(),shadowHalf=48;
function placeSun(){
  var half=48*Math.max(1,zoomT||1);
  if(Math.abs(half-shadowHalf)>0.5){shadowHalf=half;sc.left=sc.bottom=-half;sc.right=sc.top=half;sc.updateProjectionMatrix()}
  var tex=2*shadowHalf/sun.shadow.mapSize.x;
  SUN_V.set(st.x,0,st.z);var a=Math.round(SUN_V.dot(SUN_R)/tex)*tex,b=Math.round(SUN_V.dot(SUN_U)/tex)*tex,d=SUN_V.dot(SUN_D);
  SUN_V.copy(SUN_R).multiplyScalar(a).addScaledVector(SUN_U,b).addScaledVector(SUN_D,d);
  sun.target.position.copy(SUN_V);sun.position.copy(SUN_V).add(SUN_OFF);
}

// materials: flat, smooth, and tiled canvas textures (siding, brick, shingles, planks, grass, asphalt, pavers)
var mats={},smats={},cvs={},CUR=null;
// plain: a solid colour nothing changes later, so mergeStatic may fold it into vertex colours.
// Whatever stands between the camera and the visitor (a hedge, a fence, a post, a tree) dissolves in a small circle round them,
// so the visitor is never hidden (Paige, Dec 8). Ground-level surfaces are left alone. Palms have their own, wider rule.
function seeThru(m){var prev=m.onBeforeCompile;m.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);sh.uniforms.uCut=PALMU.uCut;sh.uniforms.uPl=PALMU.uPl;sh.uniforms.uFy=PALMU.uFy;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 vStC;varying float vStY;').replace('#include <project_vertex>','#include <project_vertex>\nvStC=gl_Position;\n#ifdef USE_INSTANCING\nvStY=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).y;\n#else\nvStY=(modelMatrix*vec4(transformed,1.0)).y;\n#endif');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uCut;uniform float uFy;uniform vec3 uPl;varying vec4 vStC;varying float vStY;')
    .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vStY>uFy+0.45&&vStC.w<uCut){float sr=length((vStC.xy/vStC.w-uPl.xy)*vec2(uPl.z,1.0));if(sr<0.2)discard;}')};return m}
function mat(c){return mats[c]||(mats[c]=seeThru(plain(new THREE.MeshLambertMaterial({color:c}),'flat')))}
function smat(c){return smats[c]||(smats[c]=seeThru(plain(new THREE.MeshLambertMaterial({color:c}),'smooth')))}
function plain(m,k){m.userData.plain=k;return m}
function glow(c,o){var m=new THREE.MeshBasicMaterial({color:c,transparent:o!=null,opacity:o==null?1:o});return o==null?plain(m,'basic'):m}
var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
function canvasFor(kind){
  if(cvs[kind])return cvs[kind];
  var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d'),i,j;g.scale(2,2);
  if(kind!=='picket'){g.fillStyle='#fff';g.fillRect(0,0,128,128)}
  if(kind==='siding'){for(i=0;i<8;i++){g.fillStyle='rgba(0,0,0,.05)';g.fillRect(0,i*16+7,128,6);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(0,i*16+13,128,3)}}
  if(kind==='batten'){for(i=0;i<8;i++){g.fillStyle='rgba(0,0,0,.05)';g.fillRect(i*16+7,0,6,128);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(i*16+13,0,3,128)}}
  if(kind==='stucco'){for(i=0;i<900;i++){g.fillStyle='rgba(0,0,0,.045)';g.fillRect(rnd()*128,rnd()*128,2,2)}}
  if(kind==='brick'){g.fillStyle='#e6dccd';g.fillRect(0,0,128,128);
    for(j=0;j<8;j++)for(i=-1;i<4;i++){var v=rnd();g.fillStyle='rgb('+Math.round(168+v*34)+','+Math.round(88+v*24)+','+Math.round(66+v*18)+')';g.fillRect(i*32+(j%2?16:0)+1,j*16+1,30,14)}}
  if(kind==='shingle'){for(i=0;i<8;i++){g.fillStyle='rgba(0,0,0,.07)';g.fillRect(i*16+6,0,7,128);g.fillStyle='rgba(0,0,0,.26)';g.fillRect(i*16+13,0,3,128);
    g.fillStyle='rgba(0,0,0,.16)';for(j=0;j<4;j++)g.fillRect(i*16,j*32+(i%2?16:0),13,2)}}
  if(kind==='planks'){for(i=0;i<8;i++){g.fillStyle='rgba(0,0,0,'+(rnd()*0.1).toFixed(3)+')';g.fillRect(i*16,0,16,128);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(i*16,0,2,128);
    g.fillRect(i*16,Math.floor(rnd()*120),16,2)}}
  if(kind==='grass'){for(i=0;i<70;i++){g.fillStyle=rnd()>0.5?'rgba(20,30,0,.025)':'rgba(255,240,170,.02)';g.beginPath();g.arc(rnd()*128,rnd()*128,4+rnd()*9,0,7);g.fill()}
    for(i=0;i<260;i++){g.fillStyle='rgba(0,0,0,.07)';g.fillRect(rnd()*128,rnd()*128,1,3)}}
  if(kind==='asphalt'){for(i=0;i<700;i++){g.fillStyle=rnd()>0.5?'rgba(0,0,0,.1)':'rgba(255,255,255,.07)';g.fillRect(rnd()*128,rnd()*128,2,2)}}
  if(kind==='pavers'){g.fillStyle='rgba(0,0,0,.16)';g.fillRect(0,0,128,3);g.fillRect(0,64,128,3);g.fillRect(0,0,3,128);g.fillRect(64,0,3,128);
    for(i=0;i<120;i++){g.fillStyle='rgba(0,0,0,.05)';g.fillRect(rnd()*128,rnd()*128,2,2)}}
  if(kind==='picket'){g.fillStyle='#fff';for(i=0;i<4;i++){var x=i*32;g.fillRect(x+9,26,14,102);g.beginPath();g.moveTo(x+9,27);g.lineTo(x+16,10);g.lineTo(x+23,27);g.fill()}
    g.fillRect(0,52,128,11);g.fillRect(0,98,128,11);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,61,128,2);g.fillRect(0,107,128,2)}
  g.setTransform(1,0,0,1,0,0);var FINE={grass:[2600,'rgba(30,50,0,.09)','rgba(255,250,200,.07)',1,4],asphalt:[5000,'rgba(0,0,0,.12)','rgba(255,255,255,.08)',1,1],
    pavers:[1800,'rgba(0,0,0,.05)','rgba(255,255,255,.06)',1,1],stucco:[1400,'rgba(0,0,0,.04)','rgba(255,255,255,.05)',1,1]}[kind];
  if(FINE)for(i=0;i<FINE[0];i++){g.fillStyle=rnd()>0.5?FINE[1]:FINE[2];g.fillRect(rnd()*256,rnd()*256,FINE[3],FINE[4])}
  if(kind==='pavers')for(i=0;i<4;i++)for(j=0;j<4;j++){var v=0.92+rnd()*0.1;g.fillStyle='rgba('+(v>1?'255,255,255,'+((v-1)*1.2).toFixed(3):'0,0,0,'+((1-v)*1.2).toFixed(3))+')';g.fillRect(i*128+6,j*128+6,122,122)}
  return cvs[kind]=c;
}
// Large-scale colour variation in world space (worn patches, tyre tracks), so tiled ground does not read as a repeat.
var MACRO=(function(){var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d'),i;g.fillStyle='#fff';g.fillRect(0,0,256,256);
  for(i=0;i<90;i++){var x=rnd()*256,y=rnd()*256,r=10+rnd()*40,gr=g.createRadialGradient(x,y,0,x,y,r),d=rnd()>0.45;
    gr.addColorStop(0,d?'rgba(40,40,20,.16)':'rgba(255,245,200,.1)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;
    for(var ox=-256;ox<=256;ox+=256)for(var oy=-256;oy<=256;oy+=256)g.fillRect(x-r+ox,y-r+oy,2*r,2*r)}
  var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
function macroCompile(sh){sh.uniforms.macroMap={value:MACRO};
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vMacro;varying float vMY;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 mw=modelMatrix*vec4(transformed,1.0);vMacro=mw.xz;vMY=mw.y;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D macroMap;varying vec2 vMacro;varying float vMY;')
    .replace('varying float vMY;','varying float vMY;\n#ifdef DETILE\nvec4 dtTex(sampler2D s,vec2 uv){float k=smoothstep(0.4,0.6,texture2D(macroMap,vMacro/23.0+0.13).g);return mix(texture2D(s,uv),texture2D(s,mat2(0.825,0.565,-0.565,0.825)*uv*0.63+vec2(0.37,0.11)),k);}\n#endif')
    .replace('#include <normal_fragment_maps>','#ifdef DETILE\n'+THREE.ShaderChunk.normal_fragment_maps.split('texture2D( normalMap, vUv )').join('dtTex(normalMap,vUv)')+'\n#else\n#include <normal_fragment_maps>\n#endif')
    .replace('#include <map_fragment>','#if defined(USE_MAP)&&defined(DETILE)\nvec4 texelColor=mapTexelToLinear(dtTex(map,vUv));diffuseColor*=texelColor;\n#else\n#include <map_fragment>\n#endif\ndiffuseColor.rgb*=texture2D(macroMap,vMacro/38.0).rgb*mix(1.0,0.5*texture2D(macroMap,mat2(0.76,0.65,-0.65,0.76)*vMacro/13.7+0.37).r+0.5*texture2D(macroMap,mat2(0.34,-0.94,0.94,0.34)*vMacro/29.3).r,0.6);'
      +'\n#ifdef USE_AOMAP\ndiffuseColor.rgb*=mix(1.0,texture2D(aoMap,vUv2).r,0.3);\n#endif' // baked shading shows a little in direct light too
      +'\n#ifdef TRACKS\nfloat tz=abs(abs(vMacro.y+1.0)-1.6)-0.8;diffuseColor.rgb*=1.0-0.13*exp(-tz*tz/0.07);\n#endif'
      // walls: damp, dirty band near the ground and faint rain streaks down from the top
      +'\n#ifdef WALL\nfloat gm=texture2D(macroMap,vec2(vMacro.x+vMacro.y,vMY*0.2)/7.0).r;diffuseColor.rgb*=1.0-(1.0-smoothstep(0.0,1.3,vMY))*(0.2+0.25*(1.0-gm))-0.12*(1.0-texture2D(macroMap,vec2((vMacro.x+vMacro.y)/3.0,0.5)).r);\n#endif')}
function macro(m,tracks,wall){m.onBeforeCompile=macroCompile;if(tracks)m.defines={TRACKS:''};if(wall)m.defines={WALL:''};return m}
// the same picture laid in squares shows as a grid: this blends in a turned, larger copy in soft patches, so sand and lawn stop repeating
function detile(m){m.defines=m.defines||{};m.defines.DETILE='';return m}
// Sunlight through leaves: when you look towards the sun, foliage glows warm yellow-green at its thin edges.
var LEAFU={sunDir:{value:new THREE.Vector3(60,15.5,38.6).normalize()},day:{value:1}};
function leafCompile(sh){sh.uniforms.sunDir=LEAFU.sunDir;sh.uniforms.leafDay=LEAFU.day;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLW;varying vec3 vLN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLW=(modelMatrix*vec4(transformed,1.0)).xyz;vLN=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 sunDir;uniform float leafDay;varying vec3 vLW;varying vec3 vLN;')
    .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',
      'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;\n'
      +'vec3 V=normalize(vLW-cameraPosition);float back=pow(max(0.0,dot(V,sunDir)),2.0),rim=1.0-abs(dot(normalize(vLN),-V));'
      +'outgoingLight+=diffuseColor.rgb*vec3(1.0,1.08,0.45)*leafDay*(0.9*back*(0.35+0.65*rim)+0.12*rim*rim);')}
function tmat(kind,color,rx,ry,extra){
  var t=new THREE.CanvasTexture(canvasFor(kind));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;
  var o={color:color,map:t};if(extra)for(var k in extra)o[k]=extra[k];
  if(kind==='pavers'){o.roughness=0.92;o.metalness=0;var pm=new THREE.MeshStandardMaterial(o);PAVE.push([pm,rx,ry]);if(SURF.pavement)paveUse(PAVE[PAVE.length-1]);return pm}
  return new THREE.MeshLambertMaterial(o);
}
// ---------- photographed surface detail (Poly Haven, CC0; see ASSETS.md) ----------
// Each surface keeps its code-drawn texture until its two small pictures arrive: a neutral detail map the town's own
// colours tint, and a map of surface bumps. If a file fails to load, the drawn texture simply stays.
var PAVE=[],STUCCOS=[],SURF={},reduceData=!!(navigator.connection&&navigator.connection.saveData);
function surfLoad(name,cb){var got={},n=0;bootStep(1);   // the loading screen waits for ground textures too, so the pavement does not change look after the town appears
  ['d','n'].forEach(function(k){new THREE.TextureLoader().load('/assets/textures/'+name+'_'+k+'.webp',function(t){got[k]=t;if(++n===2){SURF[name]=got;cb(got);bootStep()}},undefined,function(){if(n>=0){n=-9;bootStep()}})})}
function surfTex(t,rx,ry){var c=t.clone();c.wrapS=c.wrapT=THREE.RepeatWrapping;c.repeat.set(rx,ry);c.anisotropy=4;c.needsUpdate=true;return c}
function surfUse(m,S,rx,ry,ns){m.map=surfTex(S.d,rx,ry);m.normalMap=surfTex(S.n,rx,ry);m.normalScale=new THREE.Vector2(ns,ns);m.needsUpdate=true}
function paveUse(e){surfUse(e[0],SURF.pavement,e[1]/3,e[2]/3,0.7)}   // the photo holds six slabs across where the drawn one held two
if(!reduceData)surfLoad('pavement',function(){PAVE.forEach(paveUse)});
function M(geo,c,x,y,z,parent,flat){var m=new THREE.Mesh(geo,typeof c==='number'?mat(c):c);m.position.set(x,y,z);m.castShadow=!flat;m.receiveShadow=true;(parent||CUR||scene).add(m);return m}
function box(w,h,d,c,x,y,z,parent,flat){return M(new THREE.BoxGeometry(w,h,d),c,x,y,z,parent,flat)}
function cyl(rt,rb,h,seg,c,x,y,z,parent,flat){return M(new THREE.CylinderGeometry(rt,rb,h,seg),typeof c==='number'?smat(c):c,x,y,z,parent,flat)}
function ball(r,c,x,y,z,parent,sy){var m=M(new THREE.SphereGeometry(r,12,9),typeof c==='number'?smat(c):c,x,y,z,parent);if(sy)m.scale.y=sy;return m}
function wallBox(w,h,d,kind,color,x,y,z,parent){
  var U=kind==='brick'?3.2:kind==='siding'?4:3.6,V=kind==='brick'?2.4:3.6,a=macro(tmat(kind,color,d/U,h/V),0,1),b=macro(tmat(kind,color,w/U,h/V),0,1),c=mat(color);
  return M(new THREE.BoxGeometry(w,h,d),[a,a,c,c,b,b],x,y,z,parent);
}
function gable(L,D,rise){ // triangular prism, ridge along x
  var sh=new THREE.Shape();sh.moveTo(-D/2,0);sh.lineTo(D/2,0);sh.lineTo(0,rise);sh.lineTo(-D/2,0);
  var g=new THREE.ExtrudeGeometry(sh,{depth:L,bevelEnabled:false});g.rotateY(Math.PI/2);g.translate(-L/2,0,0);return g;
}
function roofOn(L,D,rise,endColor,roofColor,x,y,z,parent){return M(gable(L,D,rise),[mat(endColor),tmat('shingle',roofColor,0.36,0.36)],x,y,z,parent)}

var GRASS=dark?0x33543a:0x5c9a48,LAWN=dark?0x375b3e:0x64a24d,ROAD=dark?0x2a2f36:0x61666e,WALK=dark?0x6b6468:0xe8c2c0,CURB=dark?0x4a5058:0xcfc8bc;
var WHITE=dark?0xd8dce0:0xfbfaf5,STONE=0xc9c2b4,WOOD=0x9a7448,DARKWOOD=0x6b4a32,HEDGE=dark?0x2b5a3c:0x47994f,BRICKEND=0xb5654a;
var GLASSM=new THREE.MeshPhongMaterial({color:dark?0xffe9a8:0x9fd4ea,emissive:dark?0x6a5520:0x1c3640,specular:0x9aa6b2,shininess:90});
var FLOWERS=[0xff4f7e,0xffd93b,0xffffff,0xe0409a,0xff7a45]; // hibiscus and bougainvillea colours

// ground and street
var SHORE=-31; // north of here the lawn gives way to the beach
M(new THREE.BoxGeometry(340,1,140-SHORE),detile(macro(tmat('grass',GRASS,60,31))),0,-0.5,(140+SHORE)/2,null,true);
var STREETL=380; // the street runs on past the last buildings and fades into the haze
var ROADM=macro(new THREE.MeshStandardMaterial({color:ROAD,map:tmat('asphalt',ROAD,92,2).map,roughness:0.94,metalness:0,envMapIntensity:0.2}),1),ROADC=new THREE.Color(ROAD);
// The street is 8.4 m wide: two 3.2 m lanes (the line between them at z=-1) and a 2 m parking lane along the south kerb.
M(new THREE.BoxGeometry(STREETL,0.1,8.4),ROADM,0,0.05,0,null,true);
if(!reduceData)surfLoad('asphalt',function(S){surfUse(ROADM,S,STREETL/3.5,2,1.4)});
[-1,1].forEach(function(q){
  box(STREETL,0.24,0.36,CURB,0,0.12,q*4.3,null,true);
  M(new THREE.BoxGeometry(STREETL,0.2,1.5),macro(tmat('pavers',WALK,172,0.7)),0,0.1,q*5.2,null,true);
});
for(var i=-184;i<=184;i+=6)box(2.6,0.02,0.22,0xf2d66b,i,0.12,-1,null,true);
// the parking lane: a white edge line, broken at the crossings, with a tick between bays
for(var i=-186;i<186;i+=6){if(Math.abs(i+3+24)<4||Math.abs(i+3-17)<4)continue;box(6,0.02,0.1,0xf4f1e8,i+3,0.12,2.2,null,true);box(0.1,0.02,0.9,0xf4f1e8,i,0.12,2.65,null,true)}
[-24,17].forEach(function(cx){for(var k=-4;k<=4;k++)box(3,0.02,0.5,0xf4f1e8,cx,0.125,k*0.93,null,true)});
[[-40,-0.8],[5,0.9],[36,-1]].forEach(function(mh){var c=cyl(0.33,0.33,0.012,18,0x3c4046,mh[0],0.105,mh[1],null,true);c.castShadow=false});

var clickable=[],colliders=[],itemMeshes=[],POOLS=[],NLIGHTS=[];
// Solid street furniture (fences, benches, pots, posts, bins): collected here and added to the colliders once the town is built,
// so the planting that looks for free ground lands exactly where it did before.
var SOLID=[];function solid(x,z,w,d){SOLID.push({x:x,z:z,w:w,d:d})}
function POOLT(){if(POOLT.t)return POOLT.t;var c=document.createElement('canvas');c.width=c.height=128;var g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fff');r.addColorStop(0.35,'#9a9a9a');r.addColorStop(0.7,'#2c2c2c');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,128,128);return POOLT.t=new THREE.CanvasTexture(c)}   // a soft-edged pool of light, not a disc
function tag(m,p,item){m.userData.place=p;if(item){m.userData.item=item;itemMeshes.push(m)}clickable.push(m);return m}
function label(text,x,y,z,fun){
  var c=document.createElement('canvas'),g=c.getContext('2d'),fs=44,pad=22,font='700 '+fs+'px system-ui,sans-serif';
  g.font=font;var w=Math.ceil(g.measureText(text).width)+pad*2,h=fs+pad*1.4;c.width=w;c.height=h;g.font=font;
  g.fillStyle=fun?'rgba(255,253,248,.92)':'#d2562f';var r=h/2;
  g.beginPath();g.moveTo(r,0);g.lineTo(w-r,0);g.arc(w-r,r,r,-Math.PI/2,Math.PI/2);g.lineTo(r,h);g.arc(r,r,r,Math.PI/2,Math.PI*1.5);g.fill();
  g.fillStyle=fun?'#5d6b75':'#ffffff';g.textBaseline='middle';g.textAlign='center';g.fillText(text,w/2,h/2+2);
  var t=new THREE.CanvasTexture(c);t.minFilter=THREE.LinearFilter;
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false}));var k=fun?0.016:0.021;
  s.scale.set(w*k,h*k,1);s.position.set(x,y,z);s.renderOrder=10;scene.add(s);return s;
}

// ---------- reusable pieces ----------
function win(x,y,z,rot,w,h,shut,flowers,parent){ // rot: 0 faces +z, PI faces -z, +-PI/2 faces +-x
  var g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=rot;(parent||CUR||scene).add(g);
  box(w+0.3,h+0.3,0.1,WHITE,0,0,0.03,g);box(w,h,0.12,GLASSM,0,0,0.05,g);
  box(0.07,h,0.15,WHITE,0,0,0.06,g);box(w,0.07,0.15,WHITE,0,0,0.06,g);box(w+0.5,0.12,0.3,WHITE,0,-h/2-0.2,0.12,g);
  if(shut){box(0.36,h+0.2,0.08,shut,-w/2-0.36,0,0.04,g);box(0.36,h+0.2,0.08,shut,w/2+0.36,0,0.04,g)}
  if(flowers){box(w+0.3,0.3,0.42,0x8a5a3a,0,-h/2-0.42,0.26,g);for(var i=0;i<5;i++)ball(0.23,FLOWERS[(i+flowers)%5],-w/2+0.1+i*(w-0.2)/4,-h/2-0.2,0.3,g)}
  return g;
}
function door(x,z,rot,color,parent){
  var g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;(parent||CUR||scene).add(g);
  box(1.9,3,0.1,WHITE,0,1.5,0.03,g);box(1.5,2.7,0.14,color,0,1.35,0.05,g);box(0.8,0.6,0.16,GLASSM,0,2.1,0.05,g);
  ball(0.09,0xe0b84a,0.5,1.3,0.15,g);box(2.6,0.25,1.2,STONE,0,0.12,0.6,g);return g;
}
// Picket fence built from real pickets and two rails (a cut-out texture shimmered, worst when seen side-on after
// turning the camera). mergeStatic folds all of it into one mesh, so the extra pieces cost nothing per frame.
var PICKTOP=null;
function fence(x1,x2,z){var len=x2-x1;if(len<0.5)return;solid((x1+x2)/2,z,len,0.12);
  var n=Math.max(1,Math.round(len/0.45)),sp=len/n;
  for(var i=0;i<n;i++){var x=x1+sp*(i+0.5);box(0.16,0.92,0.06,WHITE,x,0.48,z,null,true);
    M(PICKTOP||(PICKTOP=new THREE.ConeGeometry(0.113,0.2,4)),WHITE,x,1.04,z,null,true).rotation.y=Math.PI/4}
  [0.32,0.78].forEach(function(y){box(len,0.07,0.04,WHITE,(x1+x2)/2,y,z-0.06,null,true)})}
var hedged={};
function hedge(x,z1,z2){var k=x+'|'+z1;if(hedged[k])return;hedged[k]=1;var len=Math.abs(z2-z1),zc=(z1+z2)/2;
  hedgeBox(0.9,1.1,len,x,0.55,zc);colliders.push({x:x,z:zc,w:0.5,d:len})}
var LEAF=dark?[0x4a7c3a,0x5b8c42,0x3f6f38,0x6a9a4a,0x587f34]:[0x57a03f,0x6cb04a,0x4a9140,0x7fbf55,0x68a83c],BARK=0x6e5644;
function ell(rx,ry,rz,c,x,y,z,parent,flat){var m=M(ell.g||(ell.g=new THREE.SphereGeometry(1,14,10)),typeof c==='number'?smat(c):c,x,y,z,parent,flat);m.scale.set(rx,ry,rz);return m}
function blobGeo(){var C=blobGeo.c||(blobGeo.c=[]),i=Math.floor(rnd()*6);if(C[i])return C[i];
  var g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position,s=i*1.7+0.5;
  for(var k=0;k<p.count;k++){var x=p.getX(k),y=p.getY(k),z=p.getZ(k),n=1+0.17*Math.sin(x*5.1+s)*Math.cos(y*4.3+s*2)+0.11*Math.sin(z*7.7+s*3)+0.07*Math.sin((x+y+z)*11+s);p.setXYZ(k,x*n,y*n,z*n)}
  smoothNormals(g);return C[i]=g}
function smoothNormals(g){var p=g.attributes.position,acc={},k,i,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();g.computeVertexNormals();var n=g.attributes.normal;
  for(i=0;i<p.count;i++){k=Math.round(p.getX(i)*1e3)+','+Math.round(p.getY(i)*1e3)+','+Math.round(p.getZ(i)*1e3);(acc[k]=acc[k]||new THREE.Vector3()).add(a.fromBufferAttribute(n,i))}
  for(i=0;i<p.count;i++){k=Math.round(p.getX(i)*1e3)+','+Math.round(p.getY(i)*1e3)+','+Math.round(p.getZ(i)*1e3);b.copy(acc[k]).normalize();n.setXYZ(i,b.x,b.y,b.z)}n.needsUpdate=true}
// leaf clusters: light and dark leaves over a mid tone, multiplied with the foliage colour
var LEAFT=(function(){var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d'),i;g.fillStyle='rgb(222,222,222)';g.fillRect(0,0,256,256);
  for(i=0;i<1500;i++){var x=rnd()*256,y=rnd()*256,v=rnd();g.fillStyle=v<0.4?'rgba(40,50,20,.35)':v<0.75?'rgba(255,255,230,.35)':'rgba(120,130,60,.3)';
    g.save();g.translate(x,y);g.rotate(rnd()*6.28);g.beginPath();g.ellipse(0,0,5+rnd()*4,2.5+rnd()*2,0,0,7);g.fill();g.restore()}
  var t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,2);t.anisotropy=4;return t})();
function leafBox(w,h,d){var g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,S=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(var i=0;i<uv.count;i++){var f=S[Math.floor(i/4)];uv.setXY(i,uv.getX(i)*f[0]/1.6,uv.getY(i)*f[1]/1.6)}return g}
var lmats={};function lmat(c){if(!lmats[c]){lmats[c]=plain(new THREE.MeshLambertMaterial({color:c,map:LEAFT}),'leaf');lmats[c].onBeforeCompile=leafCompile;seeThru(lmats[c])}return lmats[c]}
// Loose leaves around every clump of foliage: small cut-out cards of leaves that stand off the solid shape, so trees, bushes and hedges
// have a broken, leafy outline instead of a smooth ball or box. They use their own random numbers, so the town's layout does not change.
var LEAFCARD=(function(){var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d'),i,r=4711;function R(){r=(r*9301+49297)%233280;return r/233280}
  for(i=0;i<30;i++){var x=44+R()*168,y=44+R()*168,a=R()*6.28,L=30+R()*18,w=L*(0.4+R()*0.16),v=140+Math.floor(R()*115);
    g.save();g.translate(x,y);g.rotate(a);g.fillStyle='rgb('+v+','+v+','+Math.round(v*0.9)+')';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(L*0.45,-w,L,0);g.quadraticCurveTo(L*0.45,w,0,0);g.fill();
    g.strokeStyle='rgba(255,255,230,.55)';g.lineWidth=1.4;g.beginPath();g.moveTo(2,0);g.lineTo(L-3,0);g.stroke();g.restore()}
  var t=new THREE.CanvasTexture(c);t.anisotropy=4;return t})();
var cmats={};function cmat(c){if(!cmats[c]){cmats[c]=new THREE.MeshLambertMaterial({color:new THREE.Color(c).multiplyScalar(0.82),map:LEAFCARD,alphaTest:0.4,side:THREE.DoubleSide});cmats[c].onBeforeCompile=leafCompile;seeThru(cmats[c])}return cmats[c]}
var QS=[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,-1,0,0],[1,1,1,1],[-1,1,0,1]];
function cardGeo(i){var C=cardGeo.c||(cardGeo.c=[]);if(C[i])return C[i];var P=[],N=[],U=[],r=i*977+31,k,j;function R(){r=(r*9301+49297)%233280;return r/233280}
  var n=76,d=new THREE.Vector3(),q=new THREE.Vector3(),t=new THREE.Vector3(),b=new THREE.Vector3(),nn=new THREE.Vector3();
  for(k=0;k<n;k++){var y=1-(k+0.5)/n*1.62,rr=Math.sqrt(Math.max(0,1-y*y)),a=k*2.39996+R();d.set(Math.cos(a)*rr,y,Math.sin(a)*rr);
    var rad=0.86+R()*0.26,s=0.3+R()*0.2;q.set(d.x+(R()-0.5)*1.2,d.y+(R()-0.5)*1.2+0.3,d.z+(R()-0.5)*1.2).normalize();
    t.set(R()-0.5,R()-0.5,R()-0.5).cross(q).normalize();b.crossVectors(q,t);nn.set(d.x*0.75,d.y*0.75+0.5,d.z*0.75).normalize();
    for(j=0;j<6;j++){var Q=QS[j];P.push(d.x*rad+(t.x*Q[0]+b.x*Q[1])*s,d.y*rad+(t.y*Q[0]+b.y*Q[1])*s,d.z*rad+(t.z*Q[0]+b.z*Q[1])*s);N.push(nn.x,nn.y,nn.z);U.push(Q[2],Q[3])}}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return C[i]=g}
function hedgeGeo(w,h,d){var sx=Math.max(2,Math.round(w/0.3)),sy=Math.max(3,Math.round(h/0.25)),sz=Math.max(2,Math.round(d/0.3)),g=new THREE.BoxGeometry(w,h,d,sx,sy,sz),p=g.attributes.position,uv=g.attributes.uv,r=Math.min(w,d,h)*0.42,i,v=new THREE.Vector3(),c=new THREE.Vector3();
  for(i=0;i<p.count;i++){v.fromBufferAttribute(p,i);var by=Math.max(-h/2,Math.min(h/2-r,v.y));c.set(Math.max(-w/2+r,Math.min(w/2-r,v.x)),by,Math.max(-d/2+r,Math.min(d/2-r,v.z)));v.sub(c);   // round the top and the corners, keep the foot square on the ground
    var l=v.length();if(l>1e-5){var n=0.07*Math.sin(c.x*3.1+c.z*4.7+v.y*5)+0.05*Math.sin((c.x+c.z)*7.3+v.x*9+v.z*8);v.multiplyScalar(Math.min(l,r)*(1+n)/l)}v.add(c);p.setXYZ(i,v.x,v.y,v.z);
    uv.setXY(i,(v.x+v.z)/1.6,(v.y+v.z*0.5)/1.6)}
  smoothNormals(g);return g}
function hedgeCards(geo,w,h,d){var P=[],N=[],U=[],r=Math.round(w*31+d*17+h*7)+5,p=geo.attributes.position,nm=geo.attributes.normal,i,j,k;function R(){r=(r*9301+49297)%233280;return r/233280}
  var cnt=Math.round((w*d+2*h*(w+d))*9),T=new THREE.Vector3(),B=new THREE.Vector3(),n=new THREE.Vector3(),o=new THREE.Vector3();
  for(i=0;i<cnt;i++){var vi=Math.floor(R()*p.count);o.fromBufferAttribute(p,vi);n.fromBufferAttribute(nm,vi);if(o.y<-h/2+0.05){continue}o.x+=(R()-0.5)*0.25;o.z+=(R()-0.5)*0.25;o.addScaledVector(n,0.01+R()*0.07);
    T.set(R()-0.5,R()-0.5,R()-0.5).cross(n).normalize();B.crossVectors(n,T).addScaledVector(n,(R()-0.5)*1.1);var s=0.15+R()*0.1;
    for(j=0;j<6;j++){var Q=QS[j];P.push(o.x+(T.x*Q[0]+B.x*Q[1])*s,o.y+(T.y*Q[0]+B.y*Q[1])*s,o.z+(T.z*Q[0]+B.z*Q[1])*s);N.push(n.x*0.7,n.y*0.7+0.6,n.z*0.7);U.push(Q[2],Q[3])}}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g}
function hedgeBox(w,h,d,x,y,z){var hg=hedgeGeo(w,h,d);M(hg,lmat(HEDGE),x,y,z);M(hedgeCards(hg,w,h,d),cmat(HEDGE),x,y,z,null,true)}
function blob(r,c,x,y,z,parent,sy,sx){var m=M(blobGeo(),lmat(c),x,y,z,parent);m.scale.set(r*(sx||1),r*(sy||1),r*(sx||1));m.rotation.y=rnd()*6.28;
  var cd=M(cardGeo(blob.n=((blob.n||0)+1)%5),cmat(c),x,y,z,parent,true);cd.scale.copy(m.scale);cd.rotation.y=m.rotation.y;return m}
function leaf(){return LEAF[Math.floor(rnd()*LEAF.length)]}
// Flowers: real petals round a centre on a thin stem with leaves. Petals, centres and stems take their colours from one small palette
// picture (a row each, dark at the base to light at the tip), so every flower in town shares one material.
var FPAL=[[[196,26,74],[255,120,158]],[[244,160,16],[255,230,84]],[[226,226,206],[255,255,255]],[[160,22,104],[240,92,180]],[[220,62,20],[255,160,90]],[[146,28,118],[246,134,200]],[[250,186,26],[255,228,100]],[[80,48,18],[142,94,32]],[[44,92,40],[112,168,72]],[[36,26,32],[64,46,52]]];
var FLM=(function(){var c=document.createElement('canvas');c.width=32;c.height=FPAL.length*4;var g=c.getContext('2d');
  FPAL.forEach(function(p,i){var gr=g.createLinearGradient(0,0,32,0);gr.addColorStop(0,'rgb('+p[0]+')');gr.addColorStop(1,'rgb('+p[1]+')');g.fillStyle=gr;g.fillRect(0,i*4,32,4)});
  var t=new THREE.CanvasTexture(c);t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;return new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide})})();
function FB(){var P=[],N=[],U=[];return {tri:function(a,b,c){[a,b,c].forEach(function(q){P.push(q[0],q[1],q[2]);N.push(q[3],q[4],q[5]);U.push(0.06+0.88*Math.max(0,Math.min(1,q[6])),1-(q[7]*4+2)/(FPAL.length*4))})},
  geo:function(){var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));return g}}}
function petals(B,n,L,w,cup,row,y0,off){for(var i=0;i<n;i++){var a=i/n*6.2832+(off||0),ca=Math.cos(a),sa=Math.sin(a),sh=0.82+0.18*((i*7)%3)/2,sc=Math.sin(cup),cc=Math.cos(cup*0.7);
    var pt=function(f,sd,dy,t){var r=0.012+L*f*cc;return [ca*r-sa*sd,(y0||0)+sc*L*f*(1.3-0.55*f)+dy,sa*r+ca*sd,ca*0.42,0.9,sa*0.42,t*sh,row]};
    var b=pt(0,0,0,0),l=pt(0.55,w/2,0,0.62),r2=pt(0.55,-w/2,0,0.62),m=pt(0.58,0,-w*0.14,0.5),t=pt(1,0,0,1);B.tri(b,l,m);B.tri(b,m,r2);B.tri(l,t,m);B.tri(m,t,r2)}}
function dome(B,cr,row,y0,hk){var top=[0,y0+cr*(hk||0.8),0,0,1,0,1,row];for(var j=0;j<6;j++){var a=j/6*6.2832,b=(j+1)/6*6.2832;
    B.tri(top,[Math.cos(b)*cr,y0,Math.sin(b)*cr,Math.cos(b)*0.6,0.8,Math.sin(b)*0.6,0.25,row],[Math.cos(a)*cr,y0,Math.sin(a)*cr,Math.cos(a)*0.6,0.8,Math.sin(a)*0.6,0.25,row])}}
function bloomGeo(k){var C=bloomGeo.c||(bloomGeo.c=[]);if(C[k])return C[k];var B=FB(),j;
  if(k===0){petals(B,5,0.115,0.115,0.5,0);dome(B,0.01,6,0.01,9)}                                   // hibiscus: five broad petals and a long stamen
  else if(k===1){petals(B,13,0.088,0.03,0.14,1);dome(B,0.03,7,0.004)}                               // yellow daisy with a brown eye
  else if(k===2){petals(B,12,0.08,0.03,0.1,2);dome(B,0.027,6,0.004)}                                // white daisy
  else if(k===3){petals(B,8,0.09,0.056,0.26,3);dome(B,0.02,6,0.006)}                                // cosmos
  else if(k===4){petals(B,5,0.085,0.1,0.95,4);petals(B,4,0.06,0.075,1.15,4,0,0.6);dome(B,0.02,9,0.006)} // poppy: a cup of petals
  else{dome(B,0.006,8,0,58);for(j=0;j<18;j++){var y=0.03+j*0.018,a=j*2.4,rd=0.036*(1-j/26),ca=Math.cos(a),sa=Math.sin(a),t=j/17;    // a spike of small florets
      B.tri([ca*0.004,y,sa*0.004,ca,0.5,sa,t*0.5,5],[ca*rd-sa*0.014,y+0.014,sa*rd+ca*0.014,ca,0.5,sa,t,5],[ca*rd+sa*0.014,y+0.014,sa*rd-ca*0.014,ca,0.5,sa,t,5]);
      B.tri([ca*0.004,y,sa*0.004,ca,0.5,sa,t*0.5,5],[ca*rd*1.15,y-0.004,sa*rd*1.15,ca,0.5,sa,t*0.8,5],[ca*rd-sa*0.014,y+0.014,sa*rd+ca*0.014,ca,0.5,sa,t,5])}}
  return C[k]=B.geo()}
function stemGeo(){if(stemGeo.g)return stemGeo.g;var B=FB(),j,R=0.007;for(j=0;j<3;j++){var a=j/3*6.2832,b=(j+1)/3*6.2832,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    var p0=[ca*R,0,sa*R,ca,0.3,sa,0.2,8],p1=[cb*R,0,sb*R,cb,0.3,sb,0.2,8],p2=[cb*R*0.7,1,sb*R*0.7,cb,0.3,sb,0.7,8],p3=[ca*R*0.7,1,sa*R*0.7,ca,0.3,sa,0.7,8];B.tri(p0,p1,p2);B.tri(p0,p2,p3)}
  [[0.9,0.28,0.085],[4,0.5,0.07],[2.4,0.14,0.07]].forEach(function(q){var ca=Math.cos(q[0]),sa=Math.sin(q[0]),L=q[2],w=L*0.24,y=q[1];
    var b=[0,y,0,0,1,0,0.3,8],l=[ca*L*0.5-sa*w,y+0.1,sa*L*0.5+ca*w,0,1,0,0.75,8],r=[ca*L*0.5+sa*w,y+0.1,sa*L*0.5-ca*w,0,1,0,0.75,8],t=[ca*L,y+0.13,sa*L,0,1,0,1,8];B.tri(b,l,r);B.tri(l,t,r)});
  return stemGeo.g=B.geo()}
function bloom(k,x,y,z,s,rx,ry,rz){var b=M(bloomGeo(k),FLM,x,y,z,null,true);b.rotation.set(rx||0,ry||0,rz||0);b.scale.setScalar(s||1);return b}
function flower(x,z,type,c,h){h=(h||0.42)*0.8;var s=M(stemGeo(),FLM,x,0.1,z,null,true);s.scale.y=h;s.rotation.y=x*7.3+z*3.1;
  bloom(type===2?5:Math.max(0,FLOWERS.indexOf(c)),x,h+0.1,z,type===2?1:0.9,Math.sin(x*5.1+z)*0.3,x*3+z,Math.cos(z*4.7+x)*0.3)}
// Bushes, bedding flowers and pot plants are models from a CC0 kit (ASSETS.md), drawn as instances once the pack has loaded.
// Each call still builds the old hand-made shapes into a group that is never shown, so the town's random numbers fall as before.
var PLANTS=[],DEADG=new THREE.Group();
function plant(kind,x,y,z,s){PLANTS.push([kind,x,y,z,s,x*7.3+z*3.1])}
function bush(x,z,k,fl){k*=0.8;var c=leaf(),dg=CUR?null:DEADG;blob(0.85*k,c,x,0.55*k,z,dg,0.75);blob(0.62*k,leaf(),x+0.6*k,0.45*k,z+0.2*k,dg,0.75);blob(0.5*k,c,x-0.5*k,0.4*k,z+0.3*k,dg,0.75);
  if(dg){var red=fl==null&&(bush.n=(bush.n||0)+1)%3===0;plant(red?'Bush_Common':'Bush_Common_Flowers',x,0.2*k,z,1.2*k);plant('Bush_Common_Flowers',x+0.75*k,0.12*k,z+0.3*k,0.7*k);plant('Fern_1',x-0.9*k,0.04,z+0.55*k,0.5*k);return}
  if(fl!=null)for(var i=0;i<6;i++){var a=i*1.05+fl;bloom((fl+i)%5,x+Math.cos(a)*0.7*k,0.84*k+Math.sin(a*1.7)*0.2*k,z+0.42*k+Math.sin(a)*0.46*k,1.25,0.75+Math.sin(a)*0.3,0,-Math.cos(a)*0.6)}}
function bed(x,z,w,fl){solid(x,z,w,0.8);box(w,0.16,0.9,0x4a3526,x,0.08,z);var n=Math.round(w/0.26);
  if(!CUR){var m=Math.max(2,Math.round(w/0.55));for(var q=0;q<m;q++){var bx=x-w/2+0.3+q*(w-0.6)/(m-1),t3=(q+fl)%3;plant(t3===0?'Flower_3_Group':t3===1?'Flower_4_Group':'Plant_7_Big',bx,0.16,z+[-0.12,0.14,0][q%3],t3===0?0.36:t3===1?0.3:0.62)}return}
  for(var i=0;i<n;i++){var t=(i+fl)%3;flower(x-w/2+0.15+i*0.26,z+[-0.26,0.05,0.28,-0.1][i%4],t,t===0?0xffffff:FLOWERS[(fl+i)%5],0.3+(i%3)*0.08)}}
function pot(x,z,fl){solid(x,z,0.7,0.7);cyl(0.42,0.32,0.7,10,0xb5562f,x,0.35,z);blob(0.52,0x5b8c42,x,1,z,CUR?null:DEADG,0.9);if(!CUR){plant('Plant_1_Big',x,0.66,z,0.5);return}if(fl!=null)for(var i=0;i<5;i++)bloom((fl+i)%5,x-0.36+i*0.18,1.5+(i%2)*0.12,z+0.3+(i%3)*0.05,1.5,0.7,i,(i-2)*-0.18)}
function bench(x,z,rot){(bench.all=bench.all||[]).push([x,z]);var bs=Math.abs(Math.sin(rot||0))>0.7;solid(x,z,bs?0.55:1.7,bs?1.7:0.55);var g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot||0;g.scale.setScalar(0.72);scene.add(g);
  box(2.4,0.14,0.7,WOOD,0,0.62,0,g);box(2.4,0.7,0.12,WOOD,0,1.05,-0.32,g);box(0.14,0.62,0.6,0x3a4048,-1,0.31,0,g);box(0.14,0.62,0.6,0x3a4048,1,0.31,0,g)}
function patio(x,z,umb){M(new THREE.BoxGeometry(5.4,0.1,3.4),tmat('pavers',WALK,3,2),x,0.06,z,null,true);
  cyl(0.75,0.75,0.1,12,WHITE,x,1,z);cyl(0.08,0.08,1,6,0x555555,x,0.5,z);
  cyl(0.06,0.06,2.8,6,0x555555,x,1.4,z);M(new THREE.ConeGeometry(1.7,0.7,10),smat(umb),x,3,z);
  [[-1.4,0],[1.4,0]].forEach(function(c){box(0.6,0.1,0.6,WHITE,x+c[0],0.6,z);box(0.6,0.7,0.1,WHITE,x+c[0]+(c[0]<0?-0.25:0.25),0.9,z).rotation.y=Math.PI/2})}
function lot(p,back){ // lawn, picket fence with a gate, hedges, mailbox, path
  var s=p.s,hw=p.w/2+1.5,zf=-s*6.25,zb=p.z-s*(p.d/2+back),fz=p.z+s*p.d/2;
  M(new THREE.BoxGeometry(hw*2,0.06,Math.abs(zb-zf)),detile(macro(tmat('grass',LAWN,hw/2,Math.abs(zb-zf)/4))),p.x,0.04,(zf+zb)/2,null,true);
  fence(p.x-hw,p.x-1.5,zf);fence(p.x+1.5,p.x+hw,zf);
  [-1.5,1.5].forEach(function(q){box(0.26,1.35,0.26,WHITE,p.x+q,0.68,zf);ball(0.17,WHITE,p.x+q,1.45,zf)});
  hedge(p.x-hw,zf,zb);hedge(p.x+hw,zf,zb);
  [-1,1].forEach(function(q,i){bed(p.x+q*(hw+1.5)/2,zf-s*0.8,hw-2.2,(Math.abs(p.x)+i)%5|0)});
  M(new THREE.BoxGeometry(2.2,0.1,Math.abs(fz+s*5.95)),tmat('pavers',WALK,2,Math.abs(fz+s*5.95)/1.1),p.x,0.07,(fz-s*5.95)/2,null,true);
  box(0.12,1.1,0.12,WHITE,p.x+2.4,0.55,-s*6.0);box(0.55,0.36,0.34,p.accent||0xd2562f,p.x+2.4,1.25,-s*6.0);
}
function roofFor(p,end,rise){ // one of four roof types; goes into CUR when the building can open up
  var rf=p.rf||'gable';
  if(rf==='flat'){ // parapet, colour band, roof deck with an AC unit and vent
    box(p.w+0.6,0.35,p.d+0.6,p.roof,p.x,p.h-0.35,p.z);
    [-1,1].forEach(function(q){box(p.w+0.5,0.9,0.35,end,p.x,p.h+0.45,p.z+q*p.d/2);box(p.w+0.7,0.14,0.55,WHITE,p.x,p.h+0.95,p.z+q*p.d/2);
      box(0.35,0.9,p.d+0.5,end,p.x+q*p.w/2,p.h+0.45,p.z);box(0.55,0.14,p.d+0.7,WHITE,p.x+q*p.w/2,p.h+0.95,p.z)});
    tag(box(p.w,0.1,p.d,0x5a5f66,p.x,p.h+0.05,p.z),p);
    box(1.7,0.8,1.2,0xc9ccd0,p.x-p.w*0.2,p.h+0.5,p.z-p.d*0.18);cyl(0.5,0.5,0.1,10,0x8a8f96,p.x-p.w*0.2,p.h+0.92,p.z-p.d*0.18);
    cyl(0.22,0.22,0.8,8,0x8a8f96,p.x+p.w*0.25,p.h+0.5,p.z-p.d*0.25);cyl(0.34,0.34,0.12,8,0x8a8f96,p.x+p.w*0.25,p.h+0.95,p.z-p.d*0.25);
    p.top=p.h+1.2;return;
  }
  box(p.w+1,0.24,p.d+1,WHITE,p.x,p.h+0.06,p.z);
  if(rf==='hip'){var hg=new THREE.Group();hg.position.set(p.x,p.h+0.18,p.z);hg.scale.set(p.w+1.5,1,p.d+1.7);(CUR||scene).add(hg);
    var hm=tmat('shingle',p.roof,4,4);hm.map.center.set(0.5,0.5);hm.map.rotation=Math.PI/2;
    var hr=M(new THREE.ConeGeometry(0.7072,rise,4),hm,0,rise/2,0,hg);hr.rotation.y=Math.PI/4;tag(hr,p)}
  else if(rf==='front'){var fr2=roofOn(p.d+1.6,p.w+1.3,rise,end,p.roof,p.x,p.h+0.18,p.z);fr2.rotation.y=Math.PI/2;tag(fr2,p)}
  else tag(roofOn(p.w+1.3,p.d+1.6,rise,end,p.roof,p.x,p.h+0.18,p.z),p);
  if(rf!=='front'){wallBox(0.9,2.2,0.9,'brick',0xffffff,p.x+p.w*0.3,p.h+rise*0.5+0.6,p.z-p.d*0.2);box(1.1,0.2,1.1,STONE,p.x+p.w*0.3,p.h+rise*0.5+1.75,p.z-p.d*0.2)}
  p.top=p.h+rise+0.3;
}
function shell(p,kind,rise){ // solid building: foundation, textured walls, white trim, roof
  var end=kind==='brick'?BRICKEND:p.color,wc=kind==='brick'?0xffffff:p.color;
  box(p.w+0.4,0.5,p.d+0.4,STONE,p.x,0.25,p.z);
  tag(wallBox(p.w,p.h,p.d,kind,wc,p.x,p.h/2,p.z),p);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){box(0.26,p.h,0.26,WHITE,p.x+c[0]*p.w/2,p.h/2,p.z+c[1]*p.d/2)});
  roofFor(p,end,rise);
}
function shellOpen(p,kind,rise){ // hollow building: the roof and the street-side or garden-side wall lift away
  var end=kind==='brick'?BRICKEND:p.color,wc=kind==='brick'?0xffffff:p.color,T=0.36,hw=p.w/2,hd=p.d/2,lin=p.lin||0xf1ece2;
  p.cut=new THREE.Group();p.cutN=new THREE.Group();p.roofG=new THREE.Group();scene.add(p.cut);scene.add(p.cutN);scene.add(p.roofG);
  box(p.w+0.4,0.5,p.d+0.4,STONE,p.x,0.25,p.z);
  tag(M(new THREE.BoxGeometry(p.w-0.2,0.12,p.d-0.2),tmat(p.floorT||'planks',p.floorC||0xc99a62,p.w/3,p.d/3),p.x,0.56,p.z,null,true),p);
  tag(wallBox(p.w,p.h,T,kind,wc,p.x,p.h/2,p.z+hd-T/2,p.cut),p);box(p.w-0.7,p.h-0.7,0.05,lin,p.x,p.h/2+0.3,p.z+hd-T-0.03,p.cut);
  tag(wallBox(p.w,p.h,T,kind,wc,p.x,p.h/2,p.z-hd+T/2,p.cutN),p);box(p.w-0.7,p.h-0.7,0.05,lin,p.x,p.h/2+0.3,p.z-hd+T+0.03,p.cutN);
  [-1,1].forEach(function(q){tag(wallBox(T,p.h,p.d,kind,wc,p.x+q*(hw-T/2),p.h/2,p.z),p);box(0.05,p.h-0.7,p.d-0.7,lin,p.x+q*(hw-T-0.03),p.h/2+0.3,p.z);box(T+0.14,0.1,p.d,WHITE,p.x+q*(hw-T/2),p.h+0.05,p.z)});
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){box(0.26,p.h,0.26,WHITE,p.x+c[0]*p.w/2,p.h/2,p.z+c[1]*p.d/2)});
  CUR=p.roofG;roofFor(p,end,rise);CUR=null;
}
// Furniture shared by every open room, at real sizes; F is the room's floor height.
function kit(F){
  function legs(cx,cz,w,d,h){[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){box(0.12,h,0.12,DARKWOOD,cx+c[0]*(w/2-0.1),F+h/2,cz+c[1]*(d/2-0.1))})}
  function plant(cx,cz){box(0.6,0.5,0.6,0xb5562f,cx,F+0.25,cz);blob(0.5,0x5b8c42,cx,F+0.95,cz,null,1.1)}
  function chair(cx,cz,c,face){[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){cyl(0.03,0.022,0.3,6,DARKWOOD,cx+q[0]*0.32,F+0.15,cz+q[1]*0.3)});
    box(0.78,0.12,0.72,0x3a4048,cx,F+0.36,cz);ell(0.36,0.09,0.32,c,cx,F+0.46,cz-face*0.02);
    var bk=box(0.78,0.62,0.1,c,cx,F+0.82,cz+face*0.36);bk.rotation.x=face*0.14;ell(0.33,0.24,0.06,c,cx,F+0.84,cz+face*0.31).rotation.x=face*0.14;
    [-1,1].forEach(function(q){box(0.08,0.22,0.66,c,cx+q*0.39,F+0.53,cz);cyl(0.045,0.045,0.66,8,0x3a4048,cx+q*0.39,F+0.65,cz).rotation.x=Math.PI/2})}
  function lamp(cx,cy,cz,c){cyl(0.07,0.09,0.02,10,0xc9a24a,cx,cy+0.01,cz);cyl(0.012,0.012,0.3,6,0xc9a24a,cx,cy+0.16,cz);var sh=cyl(0.07,0.14,0.13,12,c,cx,cy+0.34,cz);sh.castShadow=false;ball(0.05,glow(0xfff1d0),cx,cy+0.3,cz)}
  function books(cx,cy,cz){[[0x2f4a66,0.3],[0xd2562f,0.26],[0xe0b84a,0.28]].forEach(function(b,i){box(b[1],0.045,0.2,b[0],cx+(i%2)*0.02,cy+0.025+i*0.047,cz).rotation.y=(i-1)*0.18})}
  function mug(cx,cy,cz,c){cyl(0.04,0.035,0.09,10,c,cx,cy+0.045,cz);var h=new THREE.Mesh(new THREE.TorusGeometry(0.028,0.008,5,10),smat(c));h.position.set(cx+0.045,cy+0.045,cz);(CUR||scene).add(h)}
  return {legs:legs,plant:plant,chair:chair,lamp:lamp,books:books,mug:mug}}
function furnish(p){ // interiors: the building's links live on objects, readable from either side
  var F=0.62,x=p.x,z=p.z;
  function it(k,hint){return [p.actions[k][0],p.actions[k][1],p.name,hint]}
  var K=kit(F),legs=K.legs,plant=K.plant,chair=K.chair,lamp=K.lamp,books=K.books,mug=K.mug;
  if(p.id==='state'){ // a double-height studio at real sizes: 0.75 m desk, 0.48 m chair seat, 2.0 m rack
    var f=0.3;
    box(5,0.02,3.2,0x2f4a66,x,f+0.01,z+0.4,null,true);box(4.6,0.025,2.8,0x41648a,x,f+0.015,z+0.4,null,true);
    var dz=z-1.15;box(1.8,0.05,0.8,WOOD,x,f+0.74,dz);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){box(0.05,0.72,0.05,0x3a4048,x+c[0]*0.85,f+0.36,dz+c[1]*0.35)});
    box(0.32,0.02,0.2,0x22262b,x,f+0.775,dz-0.15);box(0.06,0.3,0.05,0x22262b,x,f+0.92,dz-0.17);box(1.0,0.6,0.05,0x22262b,x,f+1.3,dz-0.17);
    [1,-1].forEach(function(fs){tag(box(0.92,0.52,0.02,glow(0x8fd0ff),x,f+1.3,dz-0.17+fs*0.03,null,true),p,it(0,'On the monitor'));
      for(var i=0;i<3;i++)box(0.6-i*0.15,0.05,0.01,glow(0x2f4a66),x-fs*(0.08+i*0.07),f+1.44-i*0.12,dz-0.17+fs*0.045,null,true)});
    box(0.45,0.02,0.15,0x3a4048,x,f+0.775,dz+0.15);lamp(x-0.72,f+0.765,dz-0.2,0x41648a);mug(x+0.55,f+0.765,dz+0.2,0xf6f1e4);books(x+0.68,f+0.765,dz-0.18);
    box(1.5,0.8,0.34,WOOD,x+1.6,f+0.4,z-2.6);[0.27,0.54].forEach(function(h){box(1.44,0.03,0.36,DARKWOOD,x+1.6,f+h,z-2.6)});[0x2f4a66,0xd2562f,0x5fa37a,0xe0b84a,0x7a5fa8,0x2f4a66,0xf6f1e4].forEach(function(c,i){box(0.07+(i%3)*0.02,0.2+(i%2)*0.04,0.24,c,x+1.02+i*0.17,f+0.67,z-2.58)});
    var cz=dz+0.75;cyl(0.3,0.3,0.03,10,0x22262b,x,f+0.05,cz);cyl(0.03,0.03,0.4,6,0x8a8f96,x,f+0.25,cz);box(0.48,0.07,0.46,0x3a4048,x,f+0.48,cz);box(0.46,0.55,0.06,0x3a4048,x,f+0.8,cz+0.22);
    var wx=x-2.4,wz=z-2.3;[-0.95,0.95].forEach(function(q){box(0.05,1.9,0.05,0x8a8f96,wx+q,f+0.95,wz);box(0.05,0.03,0.5,0x8a8f96,wx+q,f+0.02,wz)});
    tag(box(1.8,1.1,0.05,0xfdfdfd,wx,f+1.45,wz),p,it(1,'On the whiteboard'));
    [1,-1].forEach(function(fs){[[0xd2562f,0.35,0.8],[0x2f4a66,0.15,1.1],[0x5fa37a,-0.05,0.7],[0x2f4a66,-0.25,0.95]].forEach(function(l){box(l[2],0.05,0.01,l[0],wx-fs*(0.75-l[2]/2-0.05),f+1.45+l[1],wz+fs*0.03,null,true)})});
    var tx=x+2.3,tz=z+1.5;box(1.6,0.05,1.0,WOOD,tx,f+0.9,tz);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){box(0.05,0.88,0.05,DARKWOOD,tx+c[0]*0.72,f+0.44,tz+c[1]*0.42)});
    tag(box(1.4,0.02,0.85,0x3f6fb5,tx,f+0.935,tz),p,it(2,'On the plan table'));
    [[0,0,1.1,0.03],[0,0.2,1.1,0.03],[0,-0.2,1.1,0.03],[-0.3,0,0.03,0.7],[0.25,0,0.03,0.7]].forEach(function(l){box(l[2],0.01,l[3],0xdfeaf7,tx+l[0],f+0.95,tz+l[1],null,true)});
    cyl(0.25,0.25,0.03,10,0x22262b,tx-1.2,f+0.05,tz);cyl(0.03,0.03,0.55,6,0x8a8f96,tx-1.2,f+0.32,tz);cyl(0.2,0.2,0.06,12,0x3a4048,tx-1.2,f+0.65,tz); // drafting stool
    box(0.6,2.0,0.8,0x22262b,x+3.1,f+1.0,z-2.4);for(var d=0;d<8;d++){box(0.06,0.04,0.01,glow(d%3?0x5fe08a:0xffc928),x+2.95+(d%2)*0.2,f+0.5+Math.floor(d/2)*0.35,z-1.995,null,true)}
    box(0.45,0.4,0.45,0xb5562f,x-3.1,f+0.2,z+2.5);blob(0.42,0x5b8c42,x-3.1,f+0.85,z+2.5,null,1.3);
    [-2,0,2].forEach(function(q){cyl(0.006,0.006,2.6,4,0x22262b,x+q,f+4.4,z);ball(0.22,glow(0xfff1d0),x+q,f+3.0,z)}); // globe pendants
  }
  if(p.id==='arcade'){ // a games room at real sizes. Cabinets stand along the side walls so they read from either view; the
    // video-store counter for Please Rewind is in the middle, with a television showing on both faces.
    var af=0.3,CABC=0x2b2540;
    for(var fi=0;fi<8;fi++)for(var fj=0;fj<8;fj++)box(0.82,0.012,0.8,(fi+fj)%2?0x8d80c4:0x6a5ca8,x-2.87+fi*0.82,af+0.004,z-2.8+fj*0.8,null,true);
    box(4.2,0.02,3.6,0x2a2250,x,af+0.014,z,null,true);box(3.8,0.025,3.2,0x4a3f8a,x,af+0.018,z,null,true);
    [[-1,-2.0,0xff5fb0,0x5fe0ff],[-1,-1.1,0x5fe0ff,0xffe08a],[-1,-0.2,0xffe08a,0x7dffb0],[1,-2.0,0x7dffb0,0xff5fb0],[1,-1.1,0xff5fb0,0xffe08a],[1,-0.2,0x5fe0ff,0x7dffb0]].forEach(function(c,i){var q=c[0],cx=x+q*3.0,cz=z+c[1];
      tag(box(0.7,1.75,0.72,CABC,cx,af+0.875,cz),p,it(0,'On the cabinet'));[-1,1].forEach(function(e){box(0.5,1.3,0.02,c[2],cx,af+0.95,cz+e*0.365,null,true)});
      box(0.02,0.42,0.56,glow(c[3]),cx-q*0.36,af+1.3,cz,null,true);box(0.01,0.05,0.4,glow(0x1c1630),cx-q*0.372,af+1.38,cz,null,true);box(0.01,0.05,0.24,glow(0x1c1630),cx-q*0.372,af+1.26,cz-0.08,null,true);
      box(0.04,0.2,0.72,glow(c[2]),cx-q*0.37,af+1.64,cz,null,true);box(0.5,0.03,0.6,glow(c[2]),cx,af+1.765,cz,null,true);
      var cp=box(0.34,0.06,0.72,0x3a3358,cx-q*0.46,af+0.98,cz);cp.rotation.z=q*0.25;cyl(0.012,0.012,0.1,6,0x8a8f96,cx-q*0.46,af+1.05,cz-0.15);ball(0.035,0xd2562f,cx-q*0.46,af+1.11,cz-0.15);
      [0.05,0.17].forEach(function(o,j){cyl(0.03,0.03,0.02,10,j?0xffe08a:0x5fe0ff,cx-q*0.47,af+1.01,cz+o)});
      if(i%3===1){var sx=cx-q*1.05;cyl(0.2,0.2,0.03,10,0x22262b,sx,af+0.05,cz);cyl(0.03,0.03,0.55,6,0x8a8f96,sx,af+0.32,cz);cyl(0.19,0.19,0.07,12,c[2],sx,af+0.63,cz)}});
    // the counter: a television showing today's puzzle, a player and a few tapes beside it
    var tz=z-0.7;box(2.0,0.95,0.62,DARKWOOD,x,af+0.475,tz);box(2.1,0.05,0.7,WOOD,x,af+0.975,tz);
    tag(box(0.86,0.66,0.6,0x2a2c31,x-0.3,af+1.33,tz),p,it(0,'On the screen'));
    [1,-1].forEach(function(fs){tag(box(0.68,0.5,0.02,glow(0x8fd0ff),x-0.3,af+1.35,tz+fs*0.305,null,true),p,it(0,'On the screen'));
      box(0.4,0.06,0.01,glow(0x2f4a66),x-0.3,af+1.47,tz+fs*0.32,null,true);[-1,0,1].forEach(function(e){box(0.14,0.2,0.01,glow([0xff5fb0,0xffe08a,0x7dffb0][e+1]),x-0.3+e*0.19,af+1.28,tz+fs*0.32,null,true)})});
    box(0.44,0.1,0.34,0x1a1c20,x+0.55,af+1.05,tz);[1,-1].forEach(function(fs){box(0.2,0.02,0.01,glow(0x5fe08a),x+0.55,af+1.06,tz+fs*0.172,null,true)});
    [0xd2562f,0x2f5fa8,0xe0b84a,0x5fa37a].forEach(function(c,i){box(0.19,0.026,0.105,c,x+0.55+(i%2)*0.015,af+1.115+i*0.027,tz).rotation.y=(i-1.5)*0.12});
    // tape shelves along the back wall, open on both faces
    var shz=z-2.95,TC=[0xd2562f,0x2f5fa8,0xe0b84a,0x5fa37a,0x7a5fa8,0xf6f1e4,0x22262b,0xff7ab8,0x2f4a66];
    [-1,1].forEach(function(e){box(0.04,1.3,0.26,DARKWOOD,x+e*1.15,af+0.65,shz)});
    [0.04,0.44,0.84,1.28].forEach(function(h,r){box(2.3,0.03,0.26,DARKWOOD,x,af+h,shz);if(r>2)return;
      for(var t=0;t<44;t++){if((t*5+r*3)%13===0)continue;var th=0.19+((t*7+r)%3)*0.012;box(0.04,th,0.2,TC[(t*7+r*4+(t>>2))%TC.length],x-1.08+t*0.05,af+h+0.015+th/2,shz)}});
    // a small table and stools near the door
    var ax=x+2.5,az=z+1.7;cyl(0.4,0.4,0.04,16,WOOD,ax,af+0.74,az);cyl(0.04,0.2,0.72,8,0x22262b,ax,af+0.36,az);
    [-1,1].forEach(function(e){var sx2=ax+e*0.75;cyl(0.2,0.2,0.03,10,0x22262b,sx2,af+0.05,az);cyl(0.03,0.03,0.4,6,0x8a8f96,sx2,af+0.25,az);cyl(0.19,0.19,0.07,12,e>0?0xff5fb0:0x5fe0ff,sx2,af+0.48,az)});
    cyl(0.04,0.035,0.11,10,0xf6f1e4,ax+0.12,af+0.815,az+0.1);cyl(0.04,0.035,0.11,10,0xf6f1e4,ax-0.15,af+0.815,az-0.08);
    [-1,1].forEach(function(q){box(0.04,0.05,5.4,glow(0xff5fb0),x+q*3.28,af+3.0,z,null,true);box(0.04,0.05,5.4,glow(0x5fe0ff),x+q*3.28,af+2.85,z,null,true)});
    return}
  if(p.id==='taste'){
    box(6.2,3.2,0.2,0x1c1c22,x,F+2.4,z-2.7);[-3.3,3.3].forEach(function(q){box(0.5,3.4,0.5,0xa8243a,x+q,F+1.7,z-2.7)});
    [1,-1].forEach(function(f){tag(box(5.8,2.8,0.04,glow(0xfff3d9),x,F+2.4,z-2.7+f*0.12,null,true),p,it(0,'On the big screen'));
      ell(0.7,0.7,0.02,glow(0xff7ac3),x-f*1.3,F+2.6,z-2.7+f*0.15,null,true);box(2.2,0.22,0.02,glow(0x3d2a3a),x+f*0.9,F+2.9,z-2.7+f*0.15,null,true);box(1.5,0.18,0.02,glow(0x3d2a3a),x+f*0.55,F+2.45,z-2.7+f*0.15,null,true)});
    for(var r=0;r<3;r++){var lift=r*0.2,rz=z-0.5+r*1.2;if(lift)box(6.6,lift,1.2,0x2a1f2b,x,F+lift/2,rz);
      for(var i=0;i<5;i++){var sx=x-2.6+i*1.3;box(0.8,0.3,0.6,0x22262b,sx,F+0.15+lift,rz);ell(0.42,0.12,0.34,0xb5303f,sx,F+0.4+lift,rz-0.03);
        var sb=box(0.84,0.7,0.12,0x8f2331,sx,F+0.82+lift,rz+0.34);sb.rotation.x=0.12;ell(0.38,0.3,0.07,0xb5303f,sx,F+0.84+lift,rz+0.29).rotation.x=0.12;var tp=cyl(0.06,0.06,0.84,10,0x8f2331,sx,F+1.17+lift,rz+0.385);tp.rotation.z=Math.PI/2;
        [-0.5,0.5].forEach(function(q){if(q>0&&i<4)return;box(0.09,0.5,0.56,0x22262b,sx+q,F+0.4+lift,rz);box(0.11,0.05,0.5,0x3a2a30,sx+q,F+0.67+lift,rz-0.03)})}
      [-3.25,3.25].forEach(function(q){box(0.04,0.03,1.1,glow(0xffd9a0),x+q*0.99,F+lift+0.03,rz,null,true)})}
    var px=x+3.1,pz=z+2.75;box(0.1,1,0.1,0xe0b84a,px,F+0.5,pz);tag(box(1.2,1.7,0.14,0xe0b84a,px,F+1.75,pz),p,it(1,'On the poster stand'));
    [1,-1].forEach(function(f){box(1,1.5,0.02,0xc96f8e,px,F+1.75,pz+f*0.08,null,true);ell(0.3,0.3,0.02,0xfff3d9,px,F+2,pz+f*0.1,null,true);box(0.7,0.1,0.02,0xfff3d9,px,F+1.3,pz+f*0.1,null,true)});
    box(1.7,1,0.8,0xc9302f,x-2.9,F+0.5,z+2.75);box(1.8,0.08,0.9,WHITE,x-2.9,F+1.04,z+2.75);blob(0.34,0xf7e39a,x-3.2,F+1.3,z+2.75,null,0.8);box(0.4,0.5,0.4,0xc9302f,x-2.5,F+1.33,z+2.75);
  }
  if(p.id==='health'){
    box(3.6,1.1,0.9,WHITE,x-0.6,F+0.55,z-2);box(3.8,0.1,1.1,0x356148,x-0.6,F+1.15,z-2);box(0.4,0.4,0.03,glow(0x2fae6a),x-0.6,F+0.6,z-1.53,null,true);
    box(0.1,0.3,0.1,0x22262b,x-0.6,F+1.35,z-2);box(1.3,0.85,0.08,0x22262b,x-0.6,F+1.9,z-2);
    [1,-1].forEach(function(f){tag(box(1.15,0.7,0.04,glow(0xd8f5e2),x-0.6,F+1.9,z-2+f*0.06,null,true),p,it(0,'On the reception computer'));
      [0.25,0.45,0.32,0.5].forEach(function(bh,i){box(0.16,bh,0.02,glow(0x2fae6a),x-0.6+f*(-0.38+i*0.25),F+1.62+bh/2,z-2+f*0.09,null,true)})});
    chair(x-0.6,z-2.9,0x3a4048,-1);lamp(x-2.1,F+1.2,z-2,0x356148);mug(x+0.5,F+1.2,z-1.8,0xf6f1e4);box(0.3,0.02,0.4,0xfdfdfd,x+0.9,F+1.21,z-2.05).rotation.y=0.2;box(3.5,0.5,0.03,0x7fbf9a,x-0.6,F+0.55,z-1.54,null,true);
    var cx=x+2.7,cz=z-1.3;box(0.1,2.6,0.1,0x8a8f96,cx-0.8,F+1.3,cz);box(0.1,2.6,0.1,0x8a8f96,cx+0.8,F+1.3,cz);
    tag(box(1.8,2,0.1,0xfdfdfd,cx,F+1.8,cz),p,it(1,'On the wall chart'));
    [1,-1].forEach(function(f){box(1.3,0.14,0.02,0x356148,cx,F+2.55,cz+f*0.07,null,true);[1.2,0.9,1.05,0.6].forEach(function(w,i){box(w,0.16,0.02,i===1?0xe8862e:0x7fbf9a,cx-f*(0.65-w/2),F+2.2-i*0.3,cz+f*0.07,null,true)})});
    for(var c=0;c<4;c++)chair(x-3.1+c*1.05,z+2.4,0x3f9a98,1);
    cyl(0.6,0.6,0.1,12,WOOD,x+1.9,F+0.6,z+1.7);cyl(0.1,0.14,0.55,8,DARKWOOD,x+1.9,F+0.28,z+1.7);box(0.5,0.04,0.35,0xd2562f,x+1.8,F+0.68,z+1.6);box(0.5,0.04,0.35,0x4f7cac,x+2.05,F+0.71,z+1.8);
    box(0.5,1.1,0.5,WHITE,x+3.2,F+0.55,z+2.5);cyl(0.2,0.2,0.5,10,0x6fc3e0,x+3.2,F+1.35,z+2.5);plant(x-3.2,z-2.5);
  }
  if(p.id==='post'){
    box(5.6,1.1,0.9,WOOD,x,F+0.55,z-0.3);box(5.8,0.1,1.1,DARKWOOD,x,F+1.15,z-0.3);ell(0.1,0.07,0.1,0xe0b84a,x+1.8,F+1.26,z-0.1);box(0.6,0.06,0.4,0x8a8f96,x-1.6,F+1.23,z-0.25);cyl(0.2,0.14,0.05,14,0xc9a24a,x-1.6,F+1.36,z-0.25);cyl(0.02,0.02,0.1,6,0x8a8f96,x-1.6,F+1.3,z-0.25);lamp(x+0.4,F+1.2,z-0.55,0x2f6a4a);
    var PANE=furnish.pane||(furnish.pane=new THREE.MeshLambertMaterial({color:0xcfe6ee,transparent:true,opacity:0.28,depthWrite:false}));
    [-2.7,-0.9,0.9,2.7].forEach(function(q){cyl(0.035,0.035,1.0,8,0xc9a24a,x+q,F+1.7,z-0.3)});box(5.5,0.07,0.09,0xc9a24a,x,F+2.2,z-0.3);
    [-1.8,0,1.8].forEach(function(q){var pn=box(1.7,0.62,0.02,PANE,x+q,F+1.87,z-0.3,null,true);pn.renderOrder=2;box(1.7,0.04,0.05,0xc9a24a,x+q,F+1.55,z-0.3)});
    var rx=x-2.8,rz=z+2.1;box(0.12,1,0.12,0x8a8f96,rx,F+0.5,rz);tag(box(1.2,1.5,0.5,0x2f4a66,rx,F+1.7,rz),p,it(0,'In the résumé rack'));
    [1,-1].forEach(function(f){for(var i=0;i<3;i++){box(0.9,0.36,0.03,0xfdf8ea,rx,F+1.25+i*0.45,rz+f*0.27,null,true);box(0.6,0.05,0.02,0x9aa3ab,rx,F+1.3+i*0.45,rz+f*0.29,null,true)}});
    var bx=x+2.8,bz=z+2.1;tag(box(0.95,1.5,0.85,0x2f5fa8,bx,F+0.75,bz),p,it(1,'In the blue postbox'));var top=cyl(0.475,0.475,0.85,12,0x2f5fa8,bx,F+1.5,bz);top.rotation.x=Math.PI/2;
    [1,-1].forEach(function(f){box(0.6,0.1,0.02,0x1c1c22,bx,F+1.25,bz+f*0.44,null,true);box(0.5,0.22,0.02,0xffffff,bx,F+0.8,bz+f*0.44,null,true)});
    box(3.4,2.3,0.5,DARKWOOD,x,F+1.9,z-2.6);[1,-1].forEach(function(f){for(var i=0;i<12;i++)box(0.62,0.5,0.02,i%4===1?0xfdf8ea:0xc9a876,x-1.2+(i%4)*0.8,F+1.2+Math.floor(i/4)*0.7,z-2.6+f*0.26,null,true)});
    [[3,-2.4,0.9],[3.1,-1.5,0.7],[2.9,-2.3,0.6]].forEach(function(b,i){box(b[2],b[2]*0.8,b[2],0xc19a6b,x+b[0],F+(i===2?1.05:b[2]*0.4),z+b[1])});
  }
}

// Every open room also gets the things a lived-in room has: skirting boards, framed prints and wall lights on the side
// walls, a bordered rug and hanging lamps. Prints are plain colour fields of my own (no pictures, no lettering).
function dressRoom(p){var f=0.3,x=p.x,z=p.z,hw=p.w/2-0.33,PAL={state:[0x7ff0dc,0xff7ab8,0x2f4a66],taste:[0xff6fb5,0x5fe0ff,0xe0b84a],health:[0x2fae6a,0xe8862e,0x356148],post:[0x2f5fa8,0xd98c5f,0xf3e2b0],library:[0x2f6f73,0xc9a24a,0xf7d9bd],cases:[0x5e4f7a,0xe6c35c,0xcfc2ea],arcade:[0xff5fb0,0x5fe0ff,0xffe08a]}[p.id]||[0x5fbfb5,0xf2a08a,0xf6e7c1],darkRoom=p.id==='taste'||p.id==='arcade';
  [-1,1].forEach(function(q){var wx=x+q*hw;
    box(0.05,0.16,p.d-1,DARKWOOD,wx,f+0.08,z);
    (p.id==='arcade'?[1.7]:[-1.45,1.45]).forEach(function(dz,i){var c=PAL[(i+(q>0?1:0))%3],c2=PAL[(i+(q>0?2:1))%3];
      box(0.05,1.05,0.85,DARKWOOD,wx,f+1.95,z+dz);box(0.03,0.9,0.7,0xf6f1e4,wx-q*0.02,f+1.95,z+dz,null,true);
      box(0.02,0.5,0.5,c,wx-q*0.035,f+2.05,z+dz,null,true);box(0.02,0.14,0.5,c2,wx-q*0.035,f+1.66,z+dz,null,true)});
    box(0.1,0.22,0.14,0x8a8f96,wx-q*0.03,f+2.35,z);ball(0.11,glow(darkRoom?0xffb0d8:0xfff1d0),wx-q*0.12,f+2.5,z)});
  if(p.id==='health'||p.id==='post'){var rz=z+(p.id==='post'?-1.9:0.35),rc=PAL[0];
    box(3.4,0.016,1.9,rc,x,f+0.008,rz,null,true);box(3.1,0.02,1.6,0xf3ead6,x,f+0.012,rz,null,true);box(2.6,0.024,1.1,PAL[1],x,f+0.014,rz,null,true);box(2.3,0.028,0.8,0xf3ead6,x,f+0.016,rz,null,true);
  }
  if(p.id==='library'){ // tall bookcases on the end walls, either side of the pictures
    var BK=[0x7a2f2a,0x2f4a66,0x355f45,0xb08a4a,0x5a3d6b,0xe6dcc6,0x8a4b3a,0x2f6f73,0x3a2e22,0xc96f4a];
    [-1,1].forEach(function(q){[-3.3,3.3].forEach(function(cz2,ci){var bx=x+q*(hw-0.13),sd=(q>0?2:0)+ci;
      box(0.04,2.34,2.0,DARKWOOD,bx+q*0.13,f+1.17,z+cz2);[-1,1].forEach(function(e){box(0.3,2.34,0.05,DARKWOOD,bx,f+1.17,z+cz2+e*1.0)});box(0.36,0.06,2.1,WOOD,bx,f+2.37,z+cz2);
      [0.06,0.5,0.94,1.38,1.82].forEach(function(h,r){box(0.3,0.04,1.96,DARKWOOD,bx,f+h,z+cz2);var zc=-0.94,t=0;
        while(zc<0.9){var k=(t*7+r*5+sd*3)%11,th=0.04+(k%4)*0.011,bh=0.25+((t*3+r+sd)%5)*0.022;t++;
          if(k===10&&zc<0.6){if((r+sd)%2){cyl(0.06,0.045,0.16,8,BK[(r+sd)%10],bx-q*0.02,f+h+0.1,z+cz2+zc+0.12)}else{[0,1,2].forEach(function(j){box(0.2,0.045,0.26,BK[(t+j*3)%10],bx-q*0.02,f+h+0.045+j*0.047,z+cz2+zc+0.15)})}zc+=0.32;continue}
          if(zc+th>0.94)break;box(0.2,bh,th,BK[(t*3+r*4+sd+(t>>1))%10],bx-q*0.03,f+h+0.02+bh/2,z+cz2+zc+th/2);zc+=th+0.004}})})});
  }
  var pend={health:[2.2,0.4],post:[2.2,0.4],library:[4.6,-1.15],cases:[2.5,1.15]}[p.id];
  if(pend)[-pend[0],pend[0]].forEach(function(q){cyl(0.006,0.006,p.h-f-2.9,4,0x22262b,x+q,(p.h+f+2.9)/2,z+pend[1]);var sh=cyl(0.12,0.34,0.3,14,PAL[2],x+q,f+2.85,z+pend[1]);sh.castShadow=false;ball(0.13,glow(0xfff1d0),x+q,f+2.7,z+pend[1])})
}

// ---------- business signs: every place gets its own shape, lettering and mounting ----------
var SERIF='Georgia,"Times New Roman",serif',SANS='system-ui,-apple-system,"Segoe UI",sans-serif';
var DECOF='"Futura","Century Gothic","Avenir Next","Trebuchet MS",'+SANS;
var SIGN={
  hall:{shape:'arch',bg:'#f3ead6',fg:'#3a2e22',line:'#c9a24a',caps:1,sp:7,font:'700 60px '+DECOF},
  state:{shape:'deco',bg:'#14304a',fg:'#f3ead6',line:'#7fd8cc',caps:1,sp:10,font:'700 70px '+DECOF},
  taste:{shape:'cinema',bg:'#2a1a2c',fg:'#2a1a2c',line:'#ffe08a',caps:1,sp:8,font:'900 80px '+DECOF},
  health:{shape:'pill',bg:'#0f2a20',fg:'#7dffb0',line:'#e9fff2',caps:1,neon:1,sp:5,font:'700 58px '+DECOF},
  library:{shape:'deco',bg:'#efe6d2',fg:'#3a2e22',line:'#c9a24a',caps:1,sp:9,font:'700 62px '+DECOF},
  cases:{shape:'oval',bg:'#1f2a44',fg:'#f0d27a',line:'#e6c35c',caps:1,sp:5,font:'700 56px '+DECOF},
  exp:{shape:'rect',bg:'#356148',fg:'#fdf6e3',font:'700 70px '+SERIF},
  post:{shape:'ribbon',bg:'#2f5fa8',fg:'#ffffff',line:'#f3e2b0',caps:1,sp:7,font:'700 60px '+DECOF},
  arcade:{shape:'ticket',bg:'#1c1630',fg:'#ff7ac3',line:'#ffe08a',caps:1,neon:1,sp:6,font:'700 68px '+DECOF},
  park:{shape:'wood',bg:'#7a5636',fg:'#fdf6e3',font:'italic 700 62px '+SERIF}
};
var SIGNALT=null;
function signTex(p){
  var st=SIGNALT||SIGN[p.id],text=st.caps?p.name.toUpperCase():p.name,sh=st.shape;
  var c=document.createElement('canvas'),g=c.getContext('2d');g.font=st.font;
  var sp=st.sp||0,tw=Math.ceil(g.measureText(text).width+sp*(text.length-1)),badge=p.fun?0:84,padX=sh==='oval'?120:sh==='ribbon'?100:sh==='pill'?80:sh==='deco'?84:64;
  var w=tw+badge+padX*2,hh=sh==='arch'?196:sh==='oval'?170:150,m=7;c.width=w;c.height=hh;
  function path(i){var x0=m+i,y0=m+i,x1=w-m-i,y1=hh-m-i,r;g.beginPath();
    if(sh==='oval'){g.ellipse(w/2,hh/2,(x1-x0)/2,(y1-y0)/2,0,0,7)}
    else if(sh==='arch'){g.moveTo(x0,y1);g.lineTo(x0,hh*0.5);g.bezierCurveTo(x0,y0-hh*0.12,x1,y0-hh*0.12,x1,hh*0.5);g.lineTo(x1,y1)}
    else if(sh==='deco'){var a=16,b=14;g.moveTo(x0+a*2,y0);g.lineTo(x1-a*2,y0);g.lineTo(x1-a*2,y0+b);g.lineTo(x1-a,y0+b);g.lineTo(x1-a,y0+b*2);g.lineTo(x1,y0+b*2);
      g.lineTo(x1,y1-b*2);g.lineTo(x1-a,y1-b*2);g.lineTo(x1-a,y1-b);g.lineTo(x1-a*2,y1-b);g.lineTo(x1-a*2,y1);g.lineTo(x0+a*2,y1);g.lineTo(x0+a*2,y1-b);g.lineTo(x0+a,y1-b);g.lineTo(x0+a,y1-b*2);g.lineTo(x0,y1-b*2);
      g.lineTo(x0,y0+b*2);g.lineTo(x0+a,y0+b*2);g.lineTo(x0+a,y0+b);g.lineTo(x0+a*2,y0+b)}
    else if(sh==='ribbon'){g.moveTo(x0,y0);g.lineTo(x1,y0);g.lineTo(x1-30,hh/2);g.lineTo(x1,y1);g.lineTo(x0,y1);g.lineTo(x0+30,hh/2)}
    else if(sh==='ticket'){r=24;g.moveTo(x0+r,y0);g.lineTo(x1-r,y0);g.arc(x1,y0,r,Math.PI,Math.PI/2,true);g.lineTo(x1,y1-r);g.arc(x1,y1,r,-Math.PI/2,Math.PI,true);
      g.lineTo(x0+r,y1);g.arc(x0,y1,r,0,-Math.PI/2,true);g.lineTo(x0,y0+r);g.arc(x0,y0,r,Math.PI/2,0,true)}
    else{r=sh==='pill'?(y1-y0)/2:sh==='marquee'?20:12;g.moveTo(x0+r,y0);g.lineTo(x1-r,y0);g.arc(x1-r,y0+r,r,-Math.PI/2,0);g.lineTo(x1,y1-r);g.arc(x1-r,y1-r,r,0,Math.PI/2);
      g.lineTo(x0+r,y1);g.arc(x0+r,y1-r,r,Math.PI/2,Math.PI);g.lineTo(x0,y0+r);g.arc(x0+r,y0+r,r,Math.PI,Math.PI*1.5)}
    g.closePath()}
  path(0);g.fillStyle=st.bg;g.fill();g.lineWidth=10;g.strokeStyle='#22262b';g.stroke();
  if(sh==='wood'){g.save();path(4);g.clip();g.fillStyle='rgba(0,0,0,.14)';for(var k=1;k<4;k++)g.fillRect(0,k*hh/4,w,3);g.restore()}
  if(sh==='cinema'){g.fillStyle='#fffbe8';g.fillRect(30,30,w-60,hh-60);g.fillStyle='#ffe08a';for(var cb=22;cb<w-10;cb+=26){g.beginPath();g.arc(cb,18,6,0,7);g.fill();g.beginPath();g.arc(cb,hh-18,6,0,7);g.fill()}
    for(cb=44;cb<hh-30;cb+=26){g.beginPath();g.arc(18,cb,6,0,7);g.fill();g.beginPath();g.arc(w-18,cb,6,0,7);g.fill()}}
  else if(st.neon){path(15);g.lineJoin='round';g.shadowColor=st.line;g.shadowBlur=16;g.strokeStyle=st.line;g.lineWidth=5;g.stroke();g.stroke();g.shadowBlur=0;g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1.6;g.stroke()}
  else if(sh==='deco'){g.strokeStyle=st.line;g.lineWidth=3;g.fillStyle=st.line;[26,34].forEach(function(y){g.fillRect(48,y,w-96,2.5);g.fillRect(48,hh-y-2.5,w-96,2.5)})}
  else if(sh!=='wood'){path(13);g.lineWidth=3;g.globalAlpha=0.7;g.strokeStyle=st.fg;g.stroke();g.globalAlpha=1}
  var cy=sh==='arch'?hh*0.6:hh/2,tx=w/2+badge/2;
  if(badge){var bxx=tx-tw/2-52;g.fillStyle='#f0764f';g.beginPath();g.arc(bxx,cy,30,0,7);g.fill();g.fillStyle='#fff';g.font='42px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillText('★',bxx,cy+3)}
  g.font=st.font;g.textAlign='center';g.textBaseline='middle';
  function draw(fn,dx,dy){var x=tx-tw/2+dx;g.textAlign='left';for(var i=0;i<text.length;i++){g[fn](text[i],x,cy+dy);x+=g.measureText(text[i]).width+sp}}
  if(st.neon){g.lineJoin='round';g.shadowColor=st.fg;g.shadowBlur=20;g.strokeStyle=st.fg;g.lineWidth=6;draw('strokeText',0,2);draw('strokeText',0,2);g.shadowBlur=0;g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.8;draw('strokeText',0,2)}
  else{g.fillStyle='rgba(0,0,0,.22)';draw('fillText',2,6);g.fillStyle=st.fg;draw('fillText',0,3)}
  var t=new THREE.CanvasTexture(c);t.minFilter=THREE.LinearFilter;t.anisotropy=4;return {tex:t,aspect:w/hh,tall:hh/150};
}
var SIGNPIV=[],PLAQ=[];
function signBoard(p,x,y,z,hgt,maxW,tilt,parent,cx,cz){ // lives in a pivot so it can turn to face a flipped camera
  if(cx==null){cx=x;cz=z}
  var T=signTex(p);hgt*=T.tall;var W=hgt*T.aspect;if(W>maxW){hgt*=maxW/W;W=maxW}
  var pv=new THREE.Group();pv.position.set(cx,0,cz);(parent||scene).add(pv);SIGNPIV.push(pv);
  var g=new THREE.Group();g.position.set(x-cx,y,z-cz);g.rotation.x=-tilt;pv.add(g);
  var bk=M(new THREE.PlaneGeometry(W*1.02,hgt*1.04),new THREE.MeshBasicMaterial({map:T.tex,color:0x1c1f24,transparent:true,alphaTest:0.5,side:THREE.DoubleSide}),0,-0.05,-0.1,g,true);bk.receiveShadow=false;
  var m=M(new THREE.PlaneGeometry(W,hgt),new THREE.MeshBasicMaterial({map:T.tex,transparent:true,alphaTest:0.5}),0,0,0,g,true);m.receiveShadow=false;tag(m,p);
  return {W:W,h:hgt,pv:pv};
}
function roofSign(p,rise,parent){
  var rf=p.rf||'gable',hgt=p.fun?1.4:1.9,D=(p.d+1.6)/2,zs,yr,tilt=0.6;
  if(rf==='flat'){zs=p.z+p.d/2-0.5;yr=p.h+0.9}
  else if(rf==='front'){zs=p.z+p.d/2+1.1;yr=p.h+0.2;tilt=0.5}
  else{zs=p.z+D*0.42;yr=p.h+0.18+rise*(1-(zs-p.z)/D)}
  var s=signBoard(p,p.x,yr+0.5+hgt*0.42,zs,hgt,p.w+0.6,tilt,parent,p.x,p.z);
  [-1,1].forEach(function(q){box(0.14,1.1,0.14,0x2b2f36,q*s.W*0.34,yr+0.4,zs-0.25-p.z,s.pv)});
}
function archSign(p){[-1,1].forEach(function(q){cyl(0.16,0.2,5.4,10,0x5a5348,p.x+q*6.4,2.7,p.z-4.7);ball(0.24,0xe0b84a,p.x+q*6.4,5.5,p.z-4.7)});
  box(12.8,0.18,0.18,0x5a5348,p.x,4.9,p.z-4.7);signBoard(p,p.x,5.9,p.z-4.7,1.55,12,0.5)}
function groundSign(p,x,z,hgt,maxW,postC){var s=signBoard(p,x,1.45+hgt*0.5,z,hgt,maxW,0.4);
  [-1,1].forEach(function(q){box(0.18,2.1+hgt*0.4,0.18,postC,q*(s.W/2-0.3),(2.1+hgt*0.4)/2,-0.2,s.pv);ball(0.16,postC,q*(s.W/2-0.3),2.2+hgt*0.4,-0.2,s.pv)})}
function monument(p,x,z,maxW,alt){SIGNALT=alt||null;var s=signBoard(p,x,1.35,z,1.5,maxW,0.35);SIGNALT=null;box(s.W+0.8,0.6,1,STONE,0,0.3,-0.2,s.pv);box(s.W+0.4,0.25,0.8,WHITE,0,0.72,-0.2,s.pv)}
// ---------- State, rebuilt in the Miami art deco style (art direction brief, step 2) ----------
// Modelled in Blender (design-src/buildings.blend, built by design-src/state_build.py) at real sizes: 3 m storeys,
// 2.1 m doors, recessed windows, bevelled edges. Shipped as glTF with meshopt compression (assets/models/state.glb),
// read by three.js r128's own GLTFLoader. Four parts: the street wall and the garden wall lift away like the other
// open buildings, the roof lifts away, the side walls stay. Surface detail is drawn here, so no texture files ship.
function loadScript(src){return new Promise(function(ok,no){var sc=document.createElement('script');sc.src=src;sc.onload=ok;sc.onerror=no;document.head.appendChild(sc)})}
function noiseNormal(N,str,cells){ // a tileable bumpy-plaster normal map from a few octaves of value noise
  var h=new Float32Array(N*N),o,x,y;
  for(o=0;o<4;o++){var C=cells<<o,v=new Float32Array(C*C),amp=1/(1<<o);for(x=0;x<C*C;x++)v[x]=rnd();
    for(y=0;y<N;y++)for(x=0;x<N;x++){var fx=x*C/N,fy=y*C/N,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;tx=tx*tx*(3-2*tx);ty=ty*ty*(3-2*ty);
      var a=v[iy%C*C+ix%C],b=v[iy%C*C+(ix+1)%C],c=v[(iy+1)%C*C+ix%C],d=v[(iy+1)%C*C+(ix+1)%C];h[y*N+x]+=amp*(a+(b-a)*tx+(c-a)*ty+(a-b-c+d)*tx*ty)}}
  var cv=document.createElement('canvas');cv.width=cv.height=N;var g=cv.getContext('2d'),im=g.createImageData(N,N);
  for(y=0;y<N;y++)for(x=0;x<N;x++){var dx=(h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N])*str,dy=(h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x])*str,l=Math.sqrt(dx*dx+dy*dy+1),i=(y*N+x)*4;
    im.data[i]=(-dx/l*0.5+0.5)*255;im.data[i+1]=(dy/l*0.5+0.5)*255;im.data[i+2]=(1/l*0.5+0.5)*255;im.data[i+3]=255}
  g.putImageData(im,0,0);var t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
function terrazzoTex(){var N=256,cv=document.createElement('canvas');cv.width=cv.height=N;var g=cv.getContext('2d');g.fillStyle='#e9e2d6';g.fillRect(0,0,N,N);
  var cols=['#b9aa98','#8d8580','#c98f72','#f7f3ec','#6f7a78','#d6c3a5'];
  for(var i=0;i<900;i++){var r=0.6+rnd()*2.6,x=rnd()*N,y=rnd()*N;g.fillStyle=cols[i%cols.length];g.beginPath();
    for(var k=0;k<5;k++){var a=k*1.257+rnd()*0.6,rr=r*(0.6+rnd()*0.6);g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.fill()}
  var t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
function wallStd(o,grime){var m=new THREE.MeshStandardMaterial(o);m.onBeforeCompile=macroCompile;m.defines=Object.assign({},m.defines,grime?{WALL:''}:{});return m}
var DECO={ // per building: wall and accent colours, neon, the sign's [height above ground, size, max width, offset from the wall], pin height, camera clearance, wall height
  state:{stucco:0x35cfe0,accent:0x2f4a66,sign:[7.42,1.05,3.0],top:10.2,block:9.1,H:6.6},
  taste:{stucco:0xff86b4,accent:0x5a2f4a,interior:0x4a3344,neonA:0xff5fb0,neonB:0x5fe0ff,posterA:0x2f5fa8,posterB:0xc94f3a,sign:[7.9,1.35,4.6],top:11,block:9.9,H:7,k:0.68,F:0.62},
  health:{stucco:0x9af2cc,accent:0x2f7d5b,neonA:0x2fae6a,sign:[4.69,0.62,3.2],top:7.6,block:6.3,H:4.2,k:0.68,F:0.62},
  post:{stucco:0xff9d8c,accent:0x2f5fa8,sign:[5.0,0.62,3.9],top:8.4,block:7.2,H:4.4,k:0.68,F:0.62},
  arcade:{stucco:0xb596ff,accent:0x4a3f8a,interior:0x5a4d94,neonA:0xff5fb0,neonB:0x5fe0ff,sign:[4.84,0.56,4.2],top:7.3,block:5.9,H:4.4},
  hall:{stucco:0xfff0c4,accent:0x8a4b3a,sign:[8.0,1.0,3.1,-0.2],top:14.8,block:13.5,H:7},
  library:{stucco:0xffc3a8,accent:0x2f6f73,sign:[7.3,1.0,6.6],top:9.6,block:8.5,H:6.6,k:0.68,F:0.42},
  cases:{stucco:0xc8a6ff,accent:0x5e4f7a,sign:[7.12,0.7,4.3],top:9.7,block:8.5,H:6.6,k:0.68,F:0.42}
};
var DSH=null;
function decoShared(){if(DSH)return DSH;var bump=noiseNormal(256,2.2,8),fine=noiseNormal(128,1.2,16),env=SKYENV||ENV;
  var glass=shiny(new THREE.MeshStandardMaterial({color:0x2d4652,metalness:0.1,roughness:0.06,envMap:env,envMapIntensity:1.1}),1.1);glass.emissive=GLASSM.emissive; // lit with the other windows at night
  return DSH={bump:bump,fine:fine,
    trim:wallStd({color:0xf5f1e8,roughness:0.8,normalMap:fine,normalScale:new THREE.Vector2(0.35,0.35)},0),
    base:wallStd({color:0x9aa1a3,roughness:0.85,normalMap:bump,normalScale:new THREE.Vector2(0.8,0.8)},1),
    frame:shiny(new THREE.MeshStandardMaterial({color:0xd3d7db,metalness:0.85,roughness:0.28,envMap:env,envMapIntensity:0.9}),0.9),
    metal:shiny(new THREE.MeshStandardMaterial({color:0xa3a9ad,metalness:0.6,roughness:0.45,envMap:env,envMapIntensity:0.6}),0.6),
    glass:glass,glassblock:glass,
    terrazzo:new THREE.MeshStandardMaterial({color:0xffffff,map:terrazzoTex(),roughness:0.4}),
    roof:new THREE.MeshStandardMaterial({color:0x8b8d8e,roughness:0.9,normalMap:fine,normalScale:new THREE.Vector2(0.12,0.12)}),   // a smooth roofing sheet, not gravel
    dark:new THREE.MeshStandardMaterial({color:0x1f1d24,roughness:0.6}),
    lightbox:new THREE.MeshBasicMaterial({color:0xfff3d9})}}
// Baked shading: each building has one greyscale texture (assets/models/<id>_ao.webp, baked in Blender by design-src/bake.py)
// recording how much open sky each point of its walls sees. It darkens corners, window recesses and the undersides of
// canopies and ledges. Sun and shadows stay live. The materials below get their own copy per building to carry it.
function stuccoUse(m){surfUse(m,SURF.stucco,STUR,STUR,1.5)}
var STUR=1;if(!reduceData)surfLoad('stucco',function(){STUCCOS.forEach(stuccoUse)});
function aoCopy(m){var c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.defines=Object.assign({},m.defines);return c}
function decoMats(p){var c=DECO[p.id],S=decoShared(),m={};for(var k in S)m[k]=S[k];
  ['trim','base','roof','terrazzo','dark'].forEach(function(k){m[k]=aoCopy(S[k])});
  m.stucco=wallStd({color:c.stucco,roughness:0.92,normalMap:S.bump,normalScale:new THREE.Vector2(0.55,0.55)},1);STUCCOS.push(m.stucco);if(SURF.stucco)stuccoUse(m.stucco);
  // Inside an open room the rounded corners showed the outside wall colour as two bands on the back wall: any stucco face that
  // looks in towards the middle of the building takes the room's wall colour instead.
  m.stucco.onBeforeCompile=function(sh){macroCompile(sh);sh.uniforms.uInC={value:new THREE.Vector2(p.x,p.z)};sh.uniforms.uInCol={value:new THREE.Color(c.interior||0xe9e2d4)};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWN=normalize(mat3(modelMatrix)*objectNormal).xz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWN;uniform vec2 uInC;uniform vec3 uInCol;')
      .replace('#include <alphamap_fragment>','{vec2 tc=uInC-vMacro;float inw=dot(normalize(vWN+vec2(1e-4)),normalize(tc))*(gl_FrontFacing?1.0:-1.0);if(length(vWN)>0.5&&inw>0.3)diffuseColor.rgb=uInCol;}\n#include <alphamap_fragment>')};
  m.interior=new THREE.MeshStandardMaterial({color:c.interior||0xe9e2d4,roughness:0.95,normalMap:S.fine,normalScale:new THREE.Vector2(0.2,0.2)});
  m.accent=new THREE.MeshStandardMaterial({color:c.accent,roughness:0.45});m.door=new THREE.MeshStandardMaterial({color:c.accent,roughness:0.35});
  m.neon_a=new THREE.MeshBasicMaterial({color:c.neonA||0xff5fb0});m.neon_b=new THREE.MeshBasicMaterial({color:c.neonB||0x5fe0ff});
  m.poster_a=new THREE.MeshStandardMaterial({color:c.posterA||0x2f5fa8,roughness:0.6});m.poster_b=new THREE.MeshStandardMaterial({color:c.posterB||0xc94f3a,roughness:0.6});
  new THREE.TextureLoader().load('/assets/models/'+p.id+'_ao.webp',function(t){t.flipY=false;t.anisotropy=4;
    ['stucco','interior','accent','door','trim','base','roof','terrazzo','dark'].forEach(function(k){m[k].aoMap=t;m[k].aoMapIntensity=k==='interior'?0.22:0.85;m[k].needsUpdate=true})});
  return m}
var GLTFREADY=null;
function gltfReady(){return GLTFREADY||(GLTFREADY=loadScript('/assets/vendor/three-r128-GLTFLoader.js').then(function(){return loadScript('/assets/vendor/meshopt_decoder-r128.js')}).then(function(){return MeshoptDecoder.ready}))}
// Each model has four parts: <id>_front (street wall), <id>_back (garden wall), <id>_sides, <id>_roof. On buildings you can
// look inside, the two walls and the roof go into the groups that lift away. Buildings on the south side are turned round.
// The loading screen's bar: the first quarter creeps while the page builds the town, and the rest fills as the ground textures, each
// building's model and the people arrive (d of n). Then comes the first drawn frame (s), where the graphics chip compiles the town's
// shaders: the browser can do nothing else during that pause, so the bar waits near the end. The screen lifts when all of it is
// done, so the town appears complete and nothing changes look afterwards (T-029).
var BOOT=BOOT||null;
function bootState(){return BOOT||(BOOT={n:0,d:0,s:0,end:0,t0:performance.now()})}
// While the shader warm-up (WARM, #770) is running, the arrivals fill the bar to 65% and the warm-up's own progress takes it on to
// 95%, so the bar keeps moving through the wait that used to look like a hang at the end. It never moves backwards, and it is
// full once the first frame has been drawn and everything has arrived (see Dec 21, below).
// Paige, Dec 11: the bar was jumpy, then jerky after a first fix that restarted an animation from "where the bar is now".
// While the page is busy unpacking models it only knows where the bar was when it got busy, so the bar lurched forward and
// snapped back. Now every move, the opening creep included (town.html), is a plain transition: this only names the target and
// the browser carries the bar there from wherever it is really drawn. The target sits 3% ahead of the real progress, capped at
// 95%, so the bar keeps easing forward between updates. Only the last step (first frame drawn, everything in) fills it.
// The target is only ever handed over at the start of a drawn frame (barSet): that is the one moment the browser's idea of
// where the bar is matches the screen. Handing it over in the middle of a busy stretch made Safari's engine snap the bar back.
// Dec 21 (QA C-05): the bar is full only when the screen is about to lift, which needs the first frame drawn AND every arrival in
// (bootCheck, below). It used to fill on the first drawn frame alone. On a slow connection that frame is drawn after the 6 second
// limit (frame(), 06-play.js) with most files still to come, so the bar sat at 100% for another 5 to 15 seconds. Until both are
// true the bar goes on showing the arrivals, as before the first frame, with the warm-up's share counted as done once it is.
function barSet(){BOOT.raf=0;var b=document.getElementById('boot'),e=b&&b.querySelector('em');if(!e||BOOT.fin)return;
  if(BOOT.s&&BOOT.d>=BOOT.n){BOOT.fin=1;e.style.transitionDuration='.4s';e.style.transform='scaleX(1)';return}
  var to=Math.max(BOOT.to||0,Math.min(0.95,BOOT.bar+0.03));if(BOOT.to&&to-BOOT.to<0.01)return;
  BOOT.to=to;e.style.transitionDuration='';e.style.transform='scaleX('+to+')'}
function bootBar(){if(BOOT.fin)return;
  var k=BOOT.n?BOOT.d/BOOT.n:1,v=BOOT.s&&k>=1?1:WARM||BOOT.warm?0.25+0.4*k+0.3*(WARM?WARM.prog():1):0.25+0.65*k;BOOT.bar=Math.max(BOOT.bar||0,v);
  if(!BOOT.raf)BOOT.raf=requestAnimationFrame(barSet)}
// Dec 10: how long the town took to be ready, reported from here rather than from the Explore click. Returning
// visitors skip the intro and never click it, so the old town_load could not see them at all.
var BOOTSAID=0;
function bootSaid(){if(BOOTSAID)return;BOOTSAID=1;
  var w=LOADMS||0,b=w<3000?'0-3s':w<6000?'3-6s':w<12000?'6-12s':w<30000?'12-30s':'30s+';
  // Dec 11: the same band is sent a second time under `first` or `repeat` (FIRSTLOAD, in 06-play.js), so the load times of
  // browsers meeting this build for the first time can be read apart from repeat loads. `wait` stays first and unchanged.
  // __townReady tells the leave-while-loading watcher in town.html that this load finished.
  window.__townReady=1;
  try{if(window.siteTrack){if(FIRSTLOAD)window.siteTrack('town_ready',{wait:b,first:b});else window.siteTrack('town_ready',{wait:b,repeat:b})}}catch(_){}}
function bootStep(add){bootState();if(add){BOOT.n++;return}BOOT.d++;bootBar();bootCheck()}
function bootCheck(){if(BOOT.end||BOOT.d<BOOT.n||!BOOT.s)return;BOOT.end=1;requestAnimationFrame(function(){requestAnimationFrame(bootDone)})}   // two frames on, so the last arrivals have been drawn once
function bootDone(){if(!LOADMS)LOADMS=performance.now();bootSaid();var b=document.getElementById('boot');if(!b||b.className)return;b.className='done';setTimeout(function(){b.remove()},600)}
function decoModel(p){bootStep(1);var c=DECO[p.id],open=p.inside||p.interior;p.model=true;p.blockTop=c.block;p.top=c.top;
  if(open){p.cut=new THREE.Group();p.cutN=new THREE.Group();p.roofG=new THREE.Group();[p.cut,p.cutN,p.roofG].forEach(function(g){scene.add(g)})}
  // the painted sign sits on the stepped parapet; it turns with the view, so two short posts carry it on the garden side
  var sz=p.z+p.d/2+(c.sign[3]==null?0.28:c.sign[3]),sg=signBoard(p,p.x,c.sign[0],sz,c.sign[1],c.sign[2],0,p.roofG||null,p.x,p.z),ph=c.sign[0]-c.H;
  [-1,1].forEach(function(q){box(0.1,ph,0.1,0x2b2f36,q*sg.W*0.3,c.H+ph/2,sz-0.3-p.z,sg.pv)});
  gltfReady().then(function(){return new Promise(function(ok,no){var L=new THREE.GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);L.load('/assets/models/'+p.id+'.glb',ok,null,no)})}).then(function(gl){
    var MT=decoMats(p),root=gl.scene;root.position.set(p.x,0,p.z);root.rotation.y=p.s>0?0:Math.PI;scene.add(root);root.updateMatrixWorld(true);
    var into={};into[p.id+'_front']=open?(p.s>0?p.cut:p.cutN):scene;into[p.id+'_back']=open?(p.s>0?p.cutN:p.cut):scene;into[p.id+'_roof']=open?p.roofG:scene;into[p.id+'_sides']=scene;
    Object.keys(into).forEach(function(n){var o=root.getObjectByName(n);if(!o)return;into[n].attach(o);
      o.traverse(function(m){if(!m.isMesh)return;var nm=m.material&&m.material.name;m.material=MT[nm]||MT.stucco;m.castShadow=nm!=='glass'&&nm.indexOf('neon')<0&&nm!=='lightbox';m.receiveShadow=true;
        if(n.slice(-5)!=='_roof'||!open)tag(m,p)})});
    scene.remove(root);applyCut();renderer.shadowMap.needsUpdate=true;bootStep();
  }).catch(function(e){ // fall back to a plain shell so the stop still works
    console.warn('Model for '+p.id,e);if(open)[p.cut,p.cutN,p.roofG].forEach(function(g){scene.remove(g)});var sv=CUR;CUR=null;
    if(open){shellOpen(p,'stucco',2.5);door(p.x,p.z+p.s*p.d/2,p.s>0?0:Math.PI,p.roof,p.s>0?p.cut:p.cutN)}else{shell(p,'stucco',2.5);door(p.x,p.z+p.s*p.d/2,p.s>0?0:Math.PI,p.roof)}CUR=sv;applyCut();bootStep()});
}
// Interiors and a few props were drawn for the old oversized figures. Until each is redrawn, they are built as before
// inside a group that shrinks them to real sizes about a floor point.
function shrink(x,z,k,fn,F0,F1){var g=new THREE.Group();g.scale.setScalar(k);g.position.set(x*(1-k),(F1||0)-(F0||0)*k,z*(1-k));scene.add(g);var sv=CUR;CUR=g;fn();CUR=sv;return g}
function libraryInside(p){ // one long case, so every book shows from either side (Paige, Dec 8); a reading table, a desk and two armchairs
      var F=0.42,K=kit(F),x=p.x,z=p.z,plain=[0xd2562f,0x4f7cac,0x5fa37a,0xc96f8e,0x7a5fa8],n=p.items.length,pit=Math.min(1.1,21.5/n),W=n*pit+0.5,cz=z+3.4;
      tag(box(W,1.6,0.9,DARKWOOD,x,F+0.8,cz),p);box(W+0.3,0.14,1.1,WOOD,x,F+1.65,cz);
      [1,-1].forEach(function(f){for(var r=0;r<2;r++){box(W-0.3,0.05,0.02,WOOD,x,F+0.3+r*0.72,cz+f*0.46,null,true);var bx=x-W/2+0.2,t=0,SP=[0x7a2f2a,0x2f4a66,0x355f45,0xb08a4a,0x5a3d6b,0xe6dcc6,0x8a4b3a,0x2f6f73,0xd2562f,0x4f7cac];while(bx<x+W/2-0.3){var k=(t*7+r*5+(f>0?3:0))%11,th=0.1+(k%4)*0.03,bh=0.42+((t*3+r)%5)*0.035;t++;if(k===10){bx+=0.22;continue}box(th,bh,0.1,SP[(t*3+r*4+(t>>1)+(f>0?5:0))%10],bx+th/2,F+0.345+r*0.72+bh/2,cz+f*0.43);bx+=th+0.012}}});
      // each page is a book stood face-out on the case: cream pages between two cover boards, a darker spine, a title band on both covers
      p.items.forEach(function(it,bk){var gd=it[2]===G,w=pit-0.22,h=gd?1.3:0.98,t=0.3,col=gd?0xe0b84a:plain[bk%5],bx=x-(n-1)*pit/2+bk*pit,y0=F+1.72,ink=gd?0x3a2e22:0xf6e7c1;
        tag(box(w-0.07,h-0.07,t-0.08,0xf3ecdc,bx+0.02,y0+h/2,cz),p,it);box(0.07,h,t,new THREE.Color(col).multiplyScalar(0.72).getHex(),bx-w/2+0.035,y0+h/2,cz);
        [1,-1].forEach(function(f){box(w,h,0.04,col,bx,y0+h/2,cz+f*(t/2-0.02));box(w*0.6,0.11,0.012,ink,bx+0.03,y0+h*0.7,cz+f*(t/2+0.003),null,true);box(w*0.34,0.05,0.012,ink,bx+0.03,y0+h*0.58,cz+f*(t/2+0.003),null,true);
          if(gd)box(w*0.6,0.03,0.012,ink,bx+0.03,y0+h*0.16,cz+f*(t/2+0.003),null,true)})});
      // reading table on a rug
      var tz=z-1.7;box(8,0.02,3.6,0x2f6f73,x-2.5,F+0.01,tz,null,true);box(7.4,0.025,3,0xd9b98a,x-2.5,F+0.015,tz,null,true);
      box(4.6,0.09,1.5,WOOD,x-2.5,F+1.06,tz);K.legs(x-2.5,tz,4.6,1.5,1.02);
      [-1.4,0,1.4].forEach(function(q,i){K.chair(x-2.5+q,tz-1.25,i%2?0x2f6f73:0xc9a24a,-1);K.chair(x-2.5+q,tz+1.25,i%2?0xc9a24a:0x2f6f73,1)});
      K.lamp(x-2.5,F+1.105,tz,0x2f6f73);K.books(x-3.7,F+1.105,tz+0.2);K.mug(x-1.5,F+1.105,tz-0.3,0xf6f1e4);box(0.62,0.03,0.44,0xfffdf8,x-1.1,F+1.12,tz+0.25).rotation.y=0.2;
      // the librarian's desk, a globe, and two armchairs with a side table
      var dx=x+6.2,dz=z-5.4;box(3,1.3,0.9,WOOD,dx,F+0.65,dz);box(3.2,0.08,1.1,DARKWOOD,dx,F+1.34,dz);K.lamp(dx+1.1,F+1.38,dz,0xc9a24a);K.books(dx-0.9,F+1.38,dz+0.1);K.chair(dx-2.6,dz,0x2f6f73,1);
      cyl(0.32,0.4,0.08,12,DARKWOOD,x+10.6,F+0.04,z-4);cyl(0.05,0.07,1.3,8,DARKWOOD,x+10.6,F+0.7,z-4);ball(0.5,0x5fa3c9,x+10.6,F+1.75,z-4);var rg=new THREE.Mesh(new THREE.TorusGeometry(0.56,0.025,5,20),smat(0xc9a24a));rg.position.set(x+10.6,F+1.75,z-4);rg.rotation.x=1.2;(CUR||scene).add(rg);
      K.chair(x-9.6,z-2.2,0x9a4a3a,1);K.chair(x-9.6,z-5,0x9a4a3a,-1);cyl(0.42,0.42,0.05,14,WOOD,x-9.6,F+0.72,z-3.6);cyl(0.05,0.2,0.7,8,DARKWOOD,x-9.6,F+0.35,z-3.6);K.books(x-9.6,F+0.745,z-3.6);
      // on the door side of the case: a book trolley and a step stool
      box(1.4,0.06,0.6,0x8a8f96,x+7,F+0.95,z+5.7);box(1.4,0.06,0.6,0x8a8f96,x+7,F+0.4,z+5.7);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){cyl(0.025,0.025,1.1,6,0x8a8f96,x+7+q[0]*0.65,F+0.6,z+5.7+q[1]*0.25)});
      [0,1,2,3,4].forEach(function(b){box(0.16,0.42,0.34,plain[b],x+6.55+b*0.2,F+1.19,z+5.7)});box(0.7,0.3,0.5,WOOD,x-6,F+0.15,z+5.6);box(0.5,0.3,0.4,WOOD,x-6,F+0.45,z+5.6);
      K.plant(x+11.6,z-5.6);K.plant(x-11.6,z+5.6);
}
function casesInside(p){ // the pinboard wall with the four case files, a working desk in front, a meeting table behind
      var F=0.42,K=kit(F),x=p.x,z=p.z,bc=[0xd2562f,0x4f7cac,0x5fa37a,0xe0b84a];
      box(7.4,0.02,3.4,0x5e4f7a,x,F+0.01,z+1.9,null,true);box(6.8,0.025,2.8,0xcfc2ea,x,F+0.015,z+1.9,null,true);
      var pz0=z-1.6;box(11,3.4,0.24,0xe9dfc8,x,2.7,pz0);box(11.2,0.2,0.5,WOOD,x,0.9,pz0);[-5,5].forEach(function(q){box(0.3,0.8,0.8,DARKWOOD,x+q,0.7,pz0)});
      p.items.forEach(function(it,k){var bx=x-4.05+k*2.7;[1,-1].forEach(function(f){
        tag(box(2.3,2.6,0.1,bc[k],bx,2.75,pz0+f*0.17),p,it);box(1.8,1.7,0.04,0xfffdf8,bx,2.6,pz0+f*0.24,null,true);
        for(var ln=0;ln<3;ln++)box(1.3-ln*0.25,0.1,0.02,0x9aa3ab,bx-f*0.1,3.1-ln*0.4,pz0+f*0.27,null,true);ball(0.1,0x22262b,bx,3.85,pz0+f*0.25)})});
      // desk: monitor, lamp, mug, a stack of files; a chair behind it and two for visitors
      var dz=z+1.7;box(3.4,0.09,1.4,WOOD,x,F+1.06,dz);K.legs(x,dz,3.4,1.4,1.02);box(0.9,0.9,1.2,0x7d8791,x+1.15,F+0.5,dz);
      box(0.4,0.03,0.26,0x22262b,x-0.3,F+1.12,dz-0.3);box(0.07,0.34,0.06,0x22262b,x-0.3,F+1.28,dz-0.32);box(1.2,0.72,0.06,0x22262b,x-0.3,F+1.75,dz-0.32);
      [1,-1].forEach(function(f){box(1.1,0.62,0.02,glow(0xb9c8ff),x-0.3,F+1.75,dz-0.32+f*0.035,null,true)});box(0.6,0.03,0.2,0x3a4048,x-0.3,F+1.12,dz+0.2);
      K.lamp(x-1.35,F+1.105,dz-0.3,0x5e4f7a);K.mug(x+0.6,F+1.105,dz+0.3,0xf6f1e4);[0,1,2].forEach(function(i){box(0.5,0.06,0.36,bc[i],x+1.2,F+1.14+i*0.065,dz-0.1).rotation.y=(i-1)*0.12});
      K.chair(x-0.3,dz+1.25,0x5e4f7a,1);K.chair(x-1.1,dz-1.25,0xe6c35c,-1);K.chair(x+0.6,dz-1.25,0xe6c35c,-1);
      // filing cabinets with drawers, a coat stand, plants
      [-1,1].forEach(function(q){var cx=x+q*7.3,cz=z+2.4;box(1,2.3,0.9,0x7d8791,cx,F+1.15,cz);[1,-1].forEach(function(f){for(var d=0;d<4;d++){box(0.86,0.5,0.02,0x8d97a1,cx,F+0.33+d*0.55,cz+f*0.46,null,true);box(0.3,0.05,0.03,0x3a4048,cx,F+0.42+d*0.55,cz+f*0.48,null,true)}});K.books(cx,F+2.3,cz)});
      cyl(0.3,0.36,0.06,10,DARKWOOD,x+7.4,F+0.03,z+4.6);cyl(0.035,0.045,2.6,6,DARKWOOD,x+7.4,F+1.3,z+4.6);[0,1,2,3].forEach(function(i){var a=i*1.57,h=cyl(0.02,0.02,0.4,5,DARKWOOD,x+7.4+Math.cos(a)*0.14,F+2.45,z+4.6+Math.sin(a)*0.14);h.rotation.set(Math.sin(a)*0.8,0,-Math.cos(a)*0.8)});
      K.plant(x-7.6,z+4.8);
      // behind the board: a round meeting table, four chairs, a whiteboard strip of sticky notes on the board's back is the case files themselves
      var mz=z-4;cyl(1.3,1.3,0.08,20,WOOD,x-2.5,F+1.06,mz);cyl(0.1,0.5,1.02,10,DARKWOOD,x-2.5,F+0.51,mz);K.books(x-2.5,F+1.1,mz);K.mug(x-2,F+1.1,mz+0.4,0xd2562f);
      K.chair(x-2.5,mz-1.6,0x5e4f7a,-1);K.chair(x-2.5,mz+1.4,0x5e4f7a,1);K.chair(x-4.4,mz,0xe6c35c,1);K.chair(x-0.6,mz,0xe6c35c,-1);
      box(2.6,0.9,0.9,0x5e4f7a,x+4.6,F+0.45,mz);box(2.6,0.9,0.22,0x6e5f8a,x+4.6,F+1,mz-0.4);[-1,1].forEach(function(q){box(0.24,0.6,0.9,0x6e5f8a,x+4.6+q*1.3,F+0.95,mz)});K.plant(x+7.6,z-4.9);
}
function decoPlace(p,s,fz,bz){var c=DECO[p.id];p.accent=c.accent;
  lot(p,p.id==='library'?2:p.id==='cases'?5.5:s<0?7:2.5);decoModel(p);
  if(p.id==='state'||p.id==='arcade'){furnish(p);dressRoom(p)}
  else if(p.inside){shrink(p.x,p.z,c.k,function(){furnish(p)},c.F,0.3);dressRoom(p)}
  else if(p.id==='library'){shrink(p.x,p.z,c.k,function(){libraryInside(p)},c.F,0.3);dressRoom(p)}
  else if(p.id==='cases'){shrink(p.x,p.z,c.k,function(){casesInside(p)},c.F,0.3);dressRoom(p)}
  if(p.id==='taste'){ // the name in black letters on the canopy's three lit faces, cinema style, so it reads from along the street
    var mqc=document.createElement('canvas');mqc.width=1024;mqc.height=176;var mqg=mqc.getContext('2d');mqg.fillStyle='#15101a';mqg.font='900 150px '+DECOF;mqg.textAlign='center';mqg.textBaseline='middle';
    var mqt='TASTEMAKE',mqw=mqg.measureText(mqt).width;mqg.save();mqg.translate(512,92);mqg.scale(Math.min(1,980/mqw),1);mqg.fillText(mqt,0,0);mqg.restore();
    var mqx=new THREE.CanvasTexture(mqc);mqx.anisotropy=8;var mqm=new THREE.MeshBasicMaterial({map:mqx,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8});
    [[0,5.47,3.0,0],[-2.19,4.5,1.75,-1],[2.19,4.5,1.75,1]].forEach(function(f){var q=new THREE.Mesh(new THREE.PlaneGeometry(f[2],f[2]*0.172),mqm);q.position.set(p.x+f[0],3.35,p.z+f[1]);q.rotation.y=f[3]*Math.atan2(1.85,0.9);(p.cut||scene).add(q)});
    // the name again, one letter above the next, down both faces of the tall blade sign
    var blc=document.createElement('canvas');blc.width=128;blc.height=1024;var blg=blc.getContext('2d');blg.fillStyle='#15101a';blg.font='900 96px '+DECOF;blg.textAlign='center';blg.textBaseline='middle';
    mqt.split('').forEach(function(ch,i){blg.fillText(ch,64,62+i*112)});var blx=new THREE.CanvasTexture(blc);blx.anisotropy=8;var blm=new THREE.MeshBasicMaterial({map:blx,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8});
    [-1,1].forEach(function(q){var bl=new THREE.Mesh(new THREE.PlaneGeometry(0.62,5.8),blm);bl.position.set(p.x-2.78+q*0.153,6.6,p.z+3.92);bl.rotation.y=q*Math.PI/2;(p.cut||scene).add(bl)});
    [-1,1].forEach(function(q){cyl(0.05,0.05,1,6,0xe0b84a,p.x+q*1.7,0.5,fz+1.6);ell(0.1,0.1,0.1,0xe0b84a,p.x+q*1.7,1.05,fz+1.6);cyl(0.18,0.2,0.06,8,0xe0b84a,p.x+q*1.7,0.03,fz+1.6);box(0.06,0.06,1.2,0xa8243a,p.x+q*1.7,0.85,fz+1.0)});
    var cx=p.x+3.1,cz=fz+2.2;shrink(cx,cz,0.7,function(){box(1.1,0.8,0.7,0xc9302f,cx,0.75,cz);box(1,0.7,0.6,new THREE.MeshLambertMaterial({color:0xdff1f7,transparent:true,opacity:0.5}),cx,1.5,cz,null,true);
      blob(0.36,0xf7e39a,cx,1.35,cz,null,0.7);box(1.3,0.12,0.9,0xc9302f,cx,1.92,cz);box(1.3,0.06,0.9,WHITE,cx,2,cz);
      [-1,1].forEach(function(q){M(new THREE.TorusGeometry(0.28,0.04,6,14),smat(0x22262b),cx+q*0.4,0.3,cz+0.38)})})}
  if(p.id==='health'){var G=0x2fae6a;cyl(0.05,0.06,2.6,8,0x8a8f96,p.x+4.7,1.3,-7.2);box(0.9,0.9,0.2,WHITE,p.x+4.7,2.9,-7.2);
    box(0.18,0.62,0.04,glow(G),p.x+4.7,2.9,-7.08,null,true);box(0.62,0.18,0.04,glow(G),p.x+4.7,2.9,-7.08,null,true)}
  if(p.id==='library'){bed(p.x-7.4,fz+1,3,0);bed(p.x+7.4,fz+1,3,2);monument(p,p.x-8.4,fz+4.6,4.4,{shape:'pill',bg:'#2f6f73',fg:'#fdf6e3',line:'#f0d9a0',font:'italic 700 66px '+SERIF})}   // the low sign by the path: teal with serif lettering, unlike the roof sign
  if(p.id==='cases'){bench(p.x-4.6,p.z+p.d/2+2.4,Math.PI);bush(p.x+5.6,p.z+p.d/2+2.4,1.1,2);groundSign(p,p.x+1.5,p.z+p.d/2+5,1.2,7,WHITE)}
  if(p.id==='hall'){
    cyl(0.09,0.12,7,8,0x8a8f96,p.x+4,3.5,bz+4.5);box(1.9,1.1,0.06,0xd2562f,p.x+5,6.3,bz+4.5);ball(0.16,0xe0b84a,p.x+4,7.05,bz+4.5);
    bed(p.x-3,bz+1,3.4,0);bed(p.x+3,bz+1,3.4,2);bench(p.x-3,bz+4.6,Math.PI);bush(p.x+0.5,bz+5,1.2,1);
  }
  if(p.id==='post'){
    patio(p.x-1.5,bz+3.2,0x2f5fa8);
    [[2.8,2],[3.7,2.3],[3.2,3.2]].forEach(function(c,k){box(0.9,0.8,0.9,0xc19a6b,p.x+c[0],0.4,bz+c[1]);if(k===0)box(0.8,0.7,0.8,0xc19a6b,p.x+c[0]+0.2,1.15,bz+c[1])});
    [-1,1].forEach(function(q){box(0.9,1.2,0.8,0x2f5fa8,p.x+p.w/2+1.4,0.75,p.z+q*1.2);cyl(0.45,0.45,0.8,10,0x2f5fa8,p.x+p.w/2+1.4,1.35,p.z+q*1.2).rotation.x=Math.PI/2});
    cyl(0.08,0.1,6,8,0x8a8f96,p.x-p.w/2-1.2,3,bz+1);box(1.6,1,0.06,0x2f5fa8,p.x-p.w/2-0.3,5.4,bz+1);
  }
  if(p.id==='arcade')shrink(p.x,fz+s*1.2,0.8,function(){
    box(1.1,2.1,1,0x2b2540,p.x+p.w*0.38,1.05,fz+s*1);box(0.85,0.65,0.1,glow(0x5fe0ff),p.x+p.w*0.38,1.55,fz+s*1.52,null,true);box(1.1,0.3,0.1,glow(0xff5fb0),p.x+p.w*0.38,2.2,fz+s*1.52,null,true);
    box(2.6,1.3,0.7,DARKWOOD,p.x-p.w*0.3,0.65,fz+s*1.2);
    for(var tp=0;tp<4;tp++){var tx=p.x-p.w*0.3-0.9+tp*0.6;box(0.46,0.8,0.32,0x1c1c22,tx,1.7,fz+s*1.2);box(0.3,0.22,0.03,0xfffdf8,tx,1.8,fz+s*1.37,null,true)}
  });
}

// ---------- Buildings ----------
places.forEach(function(p){
  var s=p.s,fz=p.z+s*p.d/2,bz=p.z-s*p.d/2,fr=s>0?0:Math.PI,br=s>0?Math.PI:0;
  if(p.id==='exp'){
    M(new THREE.BoxGeometry(12,0.1,3),tmat('pavers',WALK,6,1.5),p.x,0.07,p.z-0.3,null,true);
    // The plaques face the path (the visitor arrives on the road side) and read oldest first from left to right in that view.
    p.items.forEach(function(it,k){
      var px=p.x-(k-1)*3.6;
      cyl(0.16,0.2,1.5,8,0x5a5348,px,0.75,p.z);
      var pg=new THREE.Group();pg.position.set(px,2,p.z-0.1);pg.rotation.order='YXZ';pg.rotation.x=-0.35;pg.userData.z0=p.z;scene.add(pg);PLAQ.push(pg);
      tag(box(2.5,1.6,0.25,0xc9a85c,0,0,0,pg),p,it);box(2.62,1.72,0.12,0x6b5a2e,0,0,0.08,pg).userData.item=it;
      var c=document.createElement('canvas');c.width=500;c.height=320;var g=c.getContext('2d');g.fillStyle='#d8b96a';g.fillRect(0,0,500,320);g.strokeStyle='#6b5a2e';g.lineWidth=6;g.strokeRect(14,14,472,292);
      g.fillStyle='#3a2e16';g.textAlign='center';g.font='700 26px '+DECOF;g.fillText(String(k+1),250,62);g.font='700 44px '+DECOF;
      var words=it[0].split(' '),lines=[''],li=0;words.forEach(function(w){var t=lines[li]?lines[li]+' '+w:w;if(g.measureText(t).width>430&&lines[li]){lines.push(w);li++}else lines[li]=t});
      lines.forEach(function(l,i){g.fillText(l,250,128+i*50)});
      g.font='600 22px '+SANS;var dw=(it[3]||'').split(' '),dl=[''],di=0;dw.forEach(function(w){var t=dl[di]?dl[di]+' '+w:w;if(g.measureText(t).width>420&&dl[di]){dl.push(w);di++}else dl[di]=t});
      dl.forEach(function(l,i){g.fillText(l,250,150+lines.length*50+i*30)});
      var tx=new THREE.CanvasTexture(c);tx.anisotropy=8;var fm=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.5),new THREE.MeshLambertMaterial({map:tx,emissive:0xffffff,emissiveMap:tx,emissiveIntensity:0.3}));fm.position.set(0,0,-0.13);fm.rotation.y=Math.PI;pg.add(fm);tag(fm,p,it);
    });
    hedgeBox(11.5,1.2,0.9,p.x,0.6,p.z+1.6);bed(p.x,p.z+2.6,10,1);
    pot(p.x-6.2,p.z,0);pot(p.x+6.2,p.z,3);
    colliders.push({x:p.x,z:p.z+0.8,w:11.5,d:2.6});p.top=3;archSign(p);return;
  }
  if(p.id==='park'){
    var pv=M(new THREE.CylinderGeometry(5.2,5.2,0.1,20),tmat('pavers',WALK,5,5),p.x,0.06,p.z,null,true);
    tag(cyl(2.6,2.8,0.7,18,STONE,p.x,0.35,p.z),p);tag(cyl(2.25,2.25,0.72,18,0x6fc3e0,p.x,0.36,p.z),p);
    cyl(0.3,0.45,1.6,10,STONE,p.x,0.8,p.z);cyl(1.1,0.5,0.25,14,STONE,p.x,1.7,p.z);cyl(0.95,0.95,0.26,14,0x6fc3e0,p.x,1.72,p.z);
    cyl(0.14,0.2,0.9,8,STONE,p.x,2.2,p.z);cyl(0.05,0.12,0.9,6,glow(0xbfe9f7,0.8),p.x,3,p.z,null,true);
    bench(p.x+4.2,p.z+1.5,-Math.PI/2);bench(p.x-4.2,p.z+1.5,Math.PI/2);
    bed(p.x,p.z+4.4,5,0);bed(p.x,p.z-4.4,5,2);bush(p.x-4.6,p.z-3.6,1.1,1);bush(p.x+4.6,p.z-3.6,1.1,3);
    colliders.push({x:p.x,z:p.z,w:p.w,d:p.d});p.top=2.6;groundSign(p,p.x-7.6,p.z+4.6,1.2,5.5,DARKWOOD);return;
  }
  colliders.push({x:p.x,z:p.z,w:p.w,d:p.d});
  decoPlace(p,s,fz,bz);
});

// trees, bushes, street furniture, cars, hills
// ---------- palms ----------
// Coconut and royal palms. Each is one mesh: a ringed trunk and a crown of arching fronds, the fronds being folded strips
// that carry a drawn leaflet pattern. A few shapes are built once and drawn many times; the crowns sway a little.
var PALMS=[],PALMN={coco:0,royal:0},PALMU={uT:{value:0},uCut:{value:0},uFy:{value:0},uPl:{value:new THREE.Vector3(0,0,1)}};
function palm(x,z,k,kind){PALMS.push([x,z,k,kind,rnd()*6.28,PALMN[kind]++%(kind==='coco'?3:2)])}
function palmTexture(){var c=document.createElement('canvas');c.width=512;c.height=256;var g=c.getContext('2d'),i;g.lineCap='round';
  for(i=0;i<74;i++){var x=12+i*6.5,t=i/73,L=(58*Math.pow(Math.sin(Math.PI*Math.min(1,0.1+t*0.9)),0.5)*(1-0.5*t*t)+5);
    [-1,1].forEach(function(q){var v=195+Math.floor(rnd()*60);g.strokeStyle='rgb('+v+','+v+','+v+')';g.lineWidth=4.6-1.8*t;g.beginPath();g.moveTo(x,64);g.quadraticCurveTo(x+8,64+q*L*0.55,x+15+rnd()*5,64+q*L);g.stroke()})}
  g.strokeStyle='rgb(240,228,170)';g.lineWidth=5;g.beginPath();g.moveTo(0,64);g.lineTo(498,64);g.stroke();
  g.fillStyle='#fff';g.fillRect(0,128,512,128);for(i=1;i<6;i++){g.fillStyle='rgba(0,0,0,'+(0.12+rnd()*0.1).toFixed(2)+')';g.fillRect(0,128+i*21,512,3)}
  for(i=0;i<500;i++){g.fillStyle='rgba(0,0,0,.05)';g.fillRect(rnd()*512,134+rnd()*120,2,6)}
  var t2=new THREE.CanvasTexture(c);t2.anisotropy=4;return t2}
function palmGeo(kind,vi){var P=[],N=[],U=[],C=[],S=[],r=(vi+1)*7919+(kind==='coco'?13:101);function R(){r=(r*9301+49297)%233280;return r/233280}
  function v(q){P.push(q[0],q[1],q[2]);N.push(q[3],q[4],q[5]);U.push(q[6],q[7]);C.push(q[8][0],q[8][1],q[8][2]);S.push(q[9])}
  function quad(a,b,c,d){[a,b,c,a,c,d].forEach(v)}
  var coco=kind==='coco',H=coco?7+R()*1.8:9.6+R()*1.6,lean=coco?0.8+R()*1.5:0.12,la=R()*6.28,rings=7,seg=6,i,j,k;
  var TR=coco?[0.62,0.54,0.45]:[0.78,0.76,0.72],GS=[0.3,0.56,0.27];
  function ctr(t){var b=lean*Math.pow(t,1.7);return [Math.cos(la)*b,H*t,Math.sin(la)*b]}
  function rad(t){return coco?0.17-0.05*t+0.08*Math.exp(-t*14):(t>0.86?0.17-0.25*(t-0.86):0.19+0.06*Math.sin(Math.min(1,t/0.62)*Math.PI)+0.05*Math.exp(-t*20))}
  for(i=0;i<rings;i++){var t0=i/rings,t1=(i+1)/rings,c0=ctr(t0),c1=ctr(t1),r0=rad(t0),r1=rad(t1),shaft=!coco&&t0>=0.85,col=shaft?[0.42,0.62,0.34]:TR,va=shaft?0.49:0.02,vb=shaft?0.49:0.48;
    for(j=0;j<seg;j++){var a0=j/seg*6.2832,a1=(j+1)/seg*6.2832,x0=Math.cos(a0),z0=Math.sin(a0),x1=Math.cos(a1),z1=Math.sin(a1);
      quad([c0[0]+x0*r0,c0[1],c0[2]+z0*r0,x0,0,z0,j/seg,va,col,0.25*t0*t0],[c1[0]+x0*r1,c1[1],c1[2]+z0*r1,x0,0,z0,j/seg,vb,col,0.25*t1*t1],
           [c1[0]+x1*r1,c1[1],c1[2]+z1*r1,x1,0,z1,(j+1)/seg,vb,col,0.25*t1*t1],[c0[0]+x1*r0,c0[1],c0[2]+z1*r0,x1,0,z1,(j+1)/seg,va,col,0.25*t0*t0])}}
  (palmGeo.T=palmGeo.T||{})[kind+vi]={H:H,ctr:ctr,rad:rad,top:coco?0.9:0.83};   // the trunk's line, for anything wound round it (Christmas lights)
  var T=ctr(1),n=coco?15:13,m=5;
  for(i=0;i<n;i++){var az=i*2.39996+R()*0.5,age=Math.pow(i/(n-1),0.85),e0=1.3-1.7*age,Lf=(coco?4.3:3.7)*(0.85+R()*0.3),droop=(coco?1.35:1.1)+R()*0.5+age*0.35,hw=coco?0.66:0.58,hang=0.16+0.3*age;
    var ca=Math.cos(az),sa=Math.sin(az),g0=0.82+R()*0.3,col2=[GS[0]*g0+0.16*age,GS[1]*g0+0.04*age,GS[2]*g0*(1-0.3*age)],pos=[T[0],T[1]-0.15,T[2]],rows=[];
    for(k=0;k<=m;k++){var sf=k/m,pitch=e0-droop*Math.pow(sf,1.4);rows.push([pos[0],pos[1],pos[2],sf]);pos=[pos[0]+Math.cos(pitch)*ca*Lf/m,pos[1]+Math.sin(pitch)*Lf/m,pos[2]+Math.cos(pitch)*sa*Lf/m]}
    for(k=0;k<m;k++){var A=rows[k],B=rows[k+1],ua=0.02+0.95*A[3],ub=0.02+0.95*B[3],sA=0.3+0.7*A[3],sB=0.3+0.7*B[3],hA=hang*(0.4+0.6*A[3]),hB=hang*(0.4+0.6*B[3]);
      [-1,1].forEach(function(q){var nx=ca*0.45-sa*q*0.4,nz=sa*0.45+ca*q*0.4,l=Math.sqrt(nx*nx+0.64+nz*nz),ve=q<0?0.52:0.98;nx/=l;nz/=l;
        quad([A[0],A[1],A[2],nx,0.8/l,nz,ua,0.75,col2,sA],[B[0],B[1],B[2],nx,0.8/l,nz,ub,0.75,col2,sB],
             [B[0]-sa*q*hw,B[1]-hB,B[2]+ca*q*hw,nx,0.8/l,nz,ub,ve,col2,sB],[A[0]-sa*q*hw,A[1]-hA,A[2]+ca*q*hw,nx,0.8/l,nz,ua,ve,col2,sA])})}}
  if(coco){var sg=new THREE.SphereGeometry(0.13,5,3).toNonIndexed(),sp=sg.attributes.position,sn=sg.attributes.normal;
    for(i=0;i<4;i++){var a=i*1.6,ox=T[0]+Math.cos(a)*0.24,oy=T[1]-0.45-(i%2)*0.12,oz=T[2]+Math.sin(a)*0.24,cc=i%2?[0.42,0.5,0.2]:[0.5,0.38,0.22];
      for(j=0;j<sp.count;j++)v([ox+sp.getX(j),oy+sp.getY(j),oz+sp.getZ(j),sn.getX(j),sn.getY(j),sn.getZ(j),0.5,0.49,cc,0.25])}}
  var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));geo.setAttribute('sway',new THREE.Float32BufferAttribute(S,1));return geo}
// A palm between the camera and the visitor is hidden whole, the way games do it (Paige, Dec 9: the grainy fade looked wrong).
// It comes back once it is clear of the line of sight; the two distances differ so it does not flicker at the edge.
var PALMI=[],PALM0=new THREE.Matrix4().makeScale(0,0,0);
function palmHide(cx,cy,cz,vx,vz,off){
  var sx=vx-cx,sz=vz-cz,L2=sx*sx+sz*sz||1;
  for(var g=0;g<PALMI.length;g++){var G=PALMI[g],ch=false;
    for(var i=0;i<G.list.length;i++){var p=G.list[i],t=((p[0]-cx)*sx+(p[1]-cz)*sz)/L2,want=false;
      // a trunk right in front of the camera fills the view even when it is not on the line to the visitor
      if(!off&&(p[0]-cx)*(p[0]-cx)+(p[1]-cz)*(p[1]-cz)<2.9)want=true;
      else if(!off&&t>0.04&&t<0.96){var dx=cx+sx*t-p[0],dz=cz+sz*t-p[1],d=Math.sqrt(dx*dx+dz*dz),h=cy*(1-t)+1.2*t,top=9.5*(0.78+0.24*p[2]);
        // low on the trunk only the trunk is in the way; near the top the whole crown is
        if(h<top+1){var r=(h>top-3.5?3.4:1.1)+(G.hid[i]?0.6:0);want=d<r}}
      if(want!==!!G.hid[i]){G.hid[i]=want;G.im.setMatrixAt(i,want?PALM0:G.M[i]);ch=true}}
    if(ch){G.im.instanceMatrix.needsUpdate=true;renderer.shadowMap.needsUpdate=true}}
  for(var q=0;q<TREEG.length;q++){var T=TREEG[q],tt=((T.x-cx)*sx+(T.z-cz)*sz)/L2,w2=false;
    if(!off&&(T.x-cx)*(T.x-cx)+(T.z-cz)*(T.z-cz)<2.9)w2=true;
    else if(!off&&tt>0.04&&tt<0.97){var ex=cx+sx*tt-T.x,ez=cz+sz*tt-T.z,dd=Math.sqrt(ex*ex+ez*ez),hh=cy*(1-tt)+1.2*tt,kk=T.k,lo=T.low?1.0*kk:2.0*kk,hi=T.low?3.4*kk:6.2*kk;
      if(hh<hi){w2=dd<(hh>lo?(T.low?3.1:2.9)*kk:0.9)+(T.g.visible?0:0.6)}}
    if(w2===T.g.visible){T.g.visible=!w2;renderer.shadowMap.needsUpdate=true}}}
function buildPalms(){if(!PALMS.length)return;var tex=palmTexture(),mt=new THREE.MeshLambertMaterial({map:tex,alphaTest:0.4,side:THREE.DoubleSide,vertexColors:true});
  function sway(sh){sh.uniforms.uT=PALMU.uT;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float sway;uniform float uT;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*0.37+instanceMatrix[3].z*0.21;\n#else\nfloat ph=0.0;\n#endif\ntransformed.x+=sin(uT*1.1+ph+position.y*0.25)*0.14*sway;transformed.z+=cos(uT*0.85+ph*1.3)*0.1*sway;transformed.y+=sin(uT*1.6+ph+position.x*0.8)*0.07*sway*sway;')}
  // palms standing between the camera and the visitor thin out to a see-through screen, so a crown never fills the view
  mt.onBeforeCompile=function(sh){sway(sh);sh.uniforms.uCut=PALMU.uCut;sh.uniforms.uPl=PALMU.uPl;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 vClip;').replace('#include <fog_vertex>','#include <fog_vertex>\nvClip=gl_Position;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uCut;uniform vec3 uPl;varying vec4 vClip;')};var dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex,alphaTest:0.4});dm.onBeforeCompile=sway;
  var d=new THREE.Object3D();[['coco',0],['coco',1],['coco',2],['royal',0],['royal',1]].forEach(function(q){
    var geo=palmGeo(q[0],q[1]);[true,false].forEach(function(nearTown){ // only palms in and around town cast shadows
      var list=PALMS.filter(function(p){return p[3]===q[0]&&p[5]===q[1]&&(Math.abs(p[0])<62&&p[1]>-40&&p[1]<42)===nearTown});if(!list.length)return;
      var im=new THREE.InstancedMesh(geo,mt,list.length);
      list.forEach(function(p,i){var sc=0.78+0.24*p[2];d.position.set(p[0],0,p[1]);d.rotation.set(0,p[4],0);d.scale.set(sc,sc*(0.94+(i%5)*0.03),sc);d.updateMatrix();im.setMatrixAt(i,d.matrix)});
      im.castShadow=nearTown;im.customDepthMaterial=dm;im.frustumCulled=false;scene.add(im);
      if(nearTown){var Ms=[];list.forEach(function(p,i){var m4=new THREE.Matrix4();im.getMatrixAt(i,m4);Ms.push(m4)});PALMI.push({im:im,list:list,M:Ms,hid:[]})}})});
  critters.push(function(t){PALMU.uT.value=reduce?0:t})}
var TREEG=[];   // each leafy tree is its own group, so one that blocks the view can be hidden whole (Paige, Dec 9)
// Dec 9: a trunk stood in front of the Fountain Park sign and a frond across the Welcome sign. Trees planted inside
// these boxes are pushed out to the nearest edge, so both faces of a sign stay readable.
var SIGNCLEAR=[{x:-33.6,z:7.6,w:4.4,d:4.4},{x:-51.6,z:17.6,w:3.9,d:4.8}];
function offSigns(x,z){SIGNCLEAR.forEach(function(s){var dx=x-s.x,dz=z-s.z;
  if(Math.abs(dx)<s.w&&Math.abs(dz)<s.d){
    if(s.w-Math.abs(dx)<s.d-Math.abs(dz))x=s.x+(dx<0?-s.w:s.w);else z=s.z+(dz<0?-s.d:s.d)}});return [x,z]}
function tree(x,z,k,sp){var _o=offSigns(x,z);x=_o[0];z=_o[1]; // sp: 0 = a royal palm, 1 = a mix of palms and sea grape, or a name: coco, royal, grape, poinciana, trumpet
  if(sp===0||sp==='pine'||sp==='spruce'||sp==='poplar')sp='royal';
  if(sp===1){var r=rnd();sp=r<0.5?'coco':r<0.7?'royal':'grape'}
  if(sp==='birch')sp='coco';
  if(sp==='coco'||sp==='royal'){palm(x,z,k,sp);colliders.push({x:x,z:z,w:0.6,d:0.6});return}
  var TG=new THREE.Group();(CUR||scene).add(TG);var i,c=leaf(),c2=leaf();k*=0.82;TREEG.push({g:TG,x:x,z:z,k:k,low:sp==='grape'}); // sea grape by default; poinciana flames orange-red, the trumpet tree blooms pink
  {if(sp==='maple'||sp==='poinciana'){c=rnd()>0.5?0xe8642a:0xd9432c;c2=0xf08a2e}if(sp==='cherry'||sp==='trumpet'){c=0xf2a6c2;c2=0xf7c4d6}if(sp==='jacaranda'){c=0x9a7fd6;c2=0xb9a4e8}if(sp==='gold'){c=0xf2c230;c2=0xf7d960}
    if(sp==='grape'){ // sea grape: low and spreading, several leaning stems under a broad, flat crown
      var s1=cyl(0.16*k,0.26*k,1.9*k,7,BARK,x+0.35*k,0.85*k,z,TG);s1.rotation.z=-0.45;var s2=cyl(0.14*k,0.22*k,1.8*k,7,BARK,x-0.4*k,0.8*k,z+0.15*k,TG);s2.rotation.z=0.5;var s3=cyl(0.12*k,0.2*k,1.6*k,6,BARK,x,0.75*k,z-0.35*k,TG);s3.rotation.x=-0.45;
      blob(1.7*k,c,x,2.1*k,z,TG,0.55,1.15);blob(1.3*k,c2,x+1.6*k,1.85*k,z+0.3*k,TG,0.55,1.1);blob(1.25*k,c2,x-1.55*k,1.9*k,z-0.2*k,TG,0.55,1.1);
      blob(1.2*k,c,x+0.2*k,1.8*k,z+1.5*k,TG,0.55,1.1);blob(1.1*k,c2,x-0.2*k,1.95*k,z-1.45*k,TG,0.55,1.1);colliders.push({x:x,z:z,w:0.8,d:0.8});return}
    cyl(0.3*k,0.5*k,2.3*k,8,BARK,x,1.15*k,z,TG);
    var b1=cyl(0.13*k,0.2*k,1.6*k,6,BARK,x+0.6*k,2.5*k,z,TG);b1.rotation.z=-0.8;var b2=cyl(0.12*k,0.18*k,1.5*k,6,BARK,x-0.55*k,2.4*k,z+0.2*k,TG);b2.rotation.z=0.85;
    blob(1.9*k,c,x,3.9*k,z,TG,0.85);blob(1.35*k,c2,x+1.4*k,3.3*k,z+0.4*k,TG,0.85);blob(1.3*k,c2,x-1.35*k,3.4*k,z-0.2*k,TG,0.85);
    blob(1.2*k,c,x+0.2*k,3.5*k,z+1.3*k,TG,0.8);blob(1.15*k,c2,x-0.1*k,4.9*k,z,TG,0.8)}
  colliders.push({x:x,z:z,w:0.8,d:0.8});
}
[[-38,-10,1.1,1],[-36,25,1.1,1],[-14.5,25,1.2,0],[3,-10.5,1,1],[6,25,1.1,0],[18,23,1,1],[30,-9.5,1,0],[35,26,1,0],[50,-22,1.3,0],[-42,-24,1.2,0],[-22,-25,1,1],[0,-27,1.1,0],[53,24,1.2,1],[-53,25,1.1,0],[14,-28,1.2,1],[46,-26,1,0],[-12,-24,1.1,0],[-53,8,1,1],[53,-8,1,1],[38,11,1.2,1],[-36,9,0.9,'birch']]
 .forEach(function(t){tree(t[0],t[1],t[2],t[3])});
[[36,9,1.2,0],[44,10,1,2],[-50,-8,1.1,1],[48,-9,1.2,3],[-37,-18,1,0],[0.5,22,1.1,4],[-33,-8.5,0.9,2]].forEach(function(b){bush(b[0],b[1],b[2],b[3])});
[[-50,1],[-34,-1],[-11,1],[2,-1],[22,1],[33,-1],[50,1]].forEach(function(l){var z=l[1]*5.75,q=l[1];solid(l[0],z,0.3,0.3);
  cyl(0.1,0.16,5,8,0x3a4048,l[0],2.5,z);cyl(0.22,0.22,0.3,8,0x3a4048,l[0],0.15,z);box(0.12,0.12,2.2,0x3a4048,l[0],4.95,z-q*1.05);
  box(0.5,0.16,0.7,0x3a4048,l[0],4.9,z-q*2.2);box(0.36,0.08,0.5,glow(0xfff1b8),l[0],4.8,z-q*2.2,null,true);
  var pm=glow(0xffe2a0,0);pm.alphaMap=POOLT();pm.depthWrite=false;var pool=M(new THREE.CircleGeometry(5.6,28),pm,l[0],0.22,z-q*2.2,null,true);pool.rotation.x=-Math.PI/2;pool.receiveShadow=false;POOLS.push(pm);
  if(NLIGHTS.length<4&&Math.abs(l[0])<40){var pl=new THREE.PointLight(0xffd9a0,0,20,2);pl.position.set(l[0],4.4,z-q*2.2);scene.add(pl);NLIGHTS.push(pl)}});
[[-14,5.75],[26,-5.75]].forEach(function(h){solid(h[0],h[1],0.45,0.45);cyl(0.2,0.24,0.7,8,0xd23c2f,h[0],0.35,h[1]);ball(0.2,0xd23c2f,h[0],0.75,h[1]);box(0.6,0.14,0.14,0xd23c2f,h[0],0.5,h[1])});
cyl(0.36,0.3,0.9,10,0x4a6a5a,22,0.45,-5.75);cyl(0.38,0.38,0.08,10,0x33483e,22,0.94,-5.75);
// ---------- cars ----------
// A sedan built from side profiles: a lower body with wheel arches cut into it, a narrower glass cabin
// (real cars taper above the doors), and a painted roof and pillars framing the glass. Paint, glass and
// rims reflect a small sky picture, the way game engines light shiny surfaces.
var ENV=(function(){var c=document.createElement('canvas');c.width=256;c.height=128;var g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);
  gr.addColorStop(0,'#5d8fd0');gr.addColorStop(0.42,'#cfe0ee');gr.addColorStop(0.5,'#f3d2ae');gr.addColorStop(0.53,'#6d7468');gr.addColorStop(1,'#2e3430');
  g.fillStyle=gr;g.fillRect(0,0,256,128);g.fillStyle='rgba(255,250,235,.95)';g.beginPath();g.ellipse(70,54,14,6,0,0,7);g.fill(); // the sun's highlight
  var t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;
  try{var pm=new THREE.PMREMGenerator(renderer),e=pm.fromEquirectangular(t).texture;pm.dispose();return e}catch(err){return null}})();
var SHINY=[],SKYENV=null;function shiny(m,k){m.userData.env=k;SHINY.push(m);return m}
// clear-coat paint: a slightly rough coloured base under a glossy lacquer layer that mirrors the sky
// Sunset sky: pink and peach at the horizon to teal overhead, a warm glow around a sun 4° up and a band of haze,
// generated as an equirectangular image (assets/sky/sunset.jpg, see ASSETS.md). It sits on a dome that follows the camera, fades to the night colours, and also
// becomes the picture that paint, glass and puddles reflect. The canvas gradient above stays as the fallback.
var SKYDOME=null,SKYU={map:{value:null},night:{value:0},top:{value:new THREE.Color()},hor:{value:new THREE.Color()},fogC:{value:new THREE.Color()},sunAz:{value:Math.atan2(36,56)}};
new THREE.TextureLoader().load('/assets/sky/sunset.jpg',function(t){
  var m=new THREE.ShaderMaterial({uniforms:SKYU,side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform sampler2D map;uniform float night,sunAz;uniform vec3 top,hor,fogC;varying vec3 vD;void main(){vec3 d=normalize(vD);float az=atan(d.z,d.x);'+
      'float el=max(asin(clamp(d.y,-1.,1.))/1.5708,0.);vec2 uv=vec2(fract(0.5+(az-sunAz)/6.28318),0.503+0.497*pow(el,0.55));vec3 day=texture2D(map,uv).rgb;'+
      'day=clamp((day-0.42)*1.25+0.42,0.,1.);float lum=dot(day,vec3(0.3,0.59,0.11));day=mix(vec3(lum),day,1.18);'+   // more contrast and colour in the photographed sky, and brighter than before (was a flat 0.78)
      'day*=vec3(1.07,0.9,1.1);day=mix(day,vec3(1.0,0.36,0.6),0.16*smoothstep(0.45,0.0,d.y));day=mix(fogC,day*0.96,smoothstep(-0.02,0.07,d.y));vec3 nt=mix(fogC,top,smoothstep(0.,0.6,d.y));gl_FragColor=vec4(mix(day,nt,night),1.);}'});
  SKYU.map.value=t;SKYDOME=new THREE.Mesh(new THREE.SphereGeometry(300,32,16),m);SKYDOME.renderOrder=-1;SKYDOME.frustumCulled=false;scene.add(SKYDOME);
  function envFrom(img,tone,photo){var W=512,H=256,c=document.createElement('canvas');c.width=W;c.height=H;var g=c.getContext('2d'),sh=Math.round(SKYU.sunAz.value/6.28318*W);
    g.drawImage(img,sh,0,W,H);g.drawImage(img,sh-W,0,W,H);
    if(tone){var row=g.getImageData(0,Math.round(H*0.47),W,1).data,r=0,gg=0,b=0;for(var i=0;i<W;i++){r+=row[i*4];gg+=row[i*4+1];b+=row[i*4+2]}
      DAYL.sky.setRGB(r/W/255*0.76,gg/W/255*0.64,b/W/255*0.8)}
    // the photo adds its light and shade (cloud bands, the bright patch round the sun) over the town's own sky colours
    if(photo){g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=0.75;if('filter' in g)g.filter='grayscale(1) contrast(1.5)';var pw=photo.width,ph=photo.height/2;g.drawImage(photo,0,0,pw,ph,sh,0,W,H*0.5);g.drawImage(photo,0,0,pw,ph,sh-W,0,W,H*0.5);g.restore()}
    var gr=g.createLinearGradient(0,H*0.5,0,H);gr.addColorStop(0,'#6d7468');gr.addColorStop(0.1,'#4a5248');gr.addColorStop(1,'#2e3430');g.fillStyle=gr;g.fillRect(0,H*0.5,W,H*0.5);
    var et=new THREE.CanvasTexture(c);et.mapping=THREE.EquirectangularReflectionMapping;
    try{var pm=new THREE.PMREMGenerator(renderer),e=pm.fromEquirectangular(et).texture;pm.dispose();SKYENV=e;SHINY.forEach(function(mm){mm.envMap=e;mm.needsUpdate=true})}catch(err){}}
  envFrom(t.image,true);
  // reflections come from a photographed sunset sky (assets/sky/reflect.jpg, Poly Haven, CC0), which has real cloud and sun detail; blended so the colours stay the town's own; the sky you see is unchanged
  if(!reduceData)new THREE.TextureLoader().load('/assets/sky/reflect.jpg',function(rt){envFrom(t.image,false,rt.image);applyNight()});
  applyNight()});
var BEAMMAT=(function(){var c=document.createElement('canvas');c.width=64;c.height=128;var g=c.getContext('2d');
  for(var q=-1;q<=1;q+=2){var gr=g.createRadialGradient(32+q*9,118,2,32+q*5,70,64);gr.addColorStop(0,'rgba(255,240,205,0.9)');gr.addColorStop(0.35,'rgba(255,236,196,0.38)');gr.addColorStop(1,'rgba(255,230,190,0)');g.fillStyle=gr;g.fillRect(0,0,64,128)}
  g.globalCompositeOperation='destination-in';var e=g.createLinearGradient(0,0,64,0);e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(0.3,'#000');e.addColorStop(0.7,'#000');e.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=e;g.fillRect(0,0,64,128);
  e=g.createLinearGradient(0,0,0,128);e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(0.35,'#000');g.fillStyle=e;g.fillRect(0,0,64,128);
  return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false})})();
var CONTACT=(function(){var c=document.createElement('canvas');c.width=c.height=128;var g=c.getContext('2d');g.shadowColor='#000';g.shadowBlur=13;g.fillStyle='#000';g.fillRect(18,18,92,92);g.fillRect(18,18,92,92);
  return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),color:0x0c1016,transparent:true,opacity:0.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})})();
var PAINT={};function paint(c){return PAINT[c]||(PAINT[c]=shiny(new THREE.MeshPhysicalMaterial({color:c,metalness:0.35,roughness:0.3,clearcoat:1,clearcoatRoughness:0.03,envMap:ENV,envMapIntensity:0.95}),0.95))}
var TINT=shiny(new THREE.MeshStandardMaterial({color:0x10171e,metalness:0.2,roughness:0.06,envMap:ENV,envMapIntensity:1.4}),1.4);
var CHROME=shiny(new THREE.MeshStandardMaterial({color:0xc9ced4,metalness:1,roughness:0.22,envMap:ENV,envMapIntensity:1}),1);
var RUBBER=new THREE.MeshLambertMaterial({color:0x17181a}),TRIM=new THREE.MeshLambertMaterial({color:0x1b1e22});
function carShape(f){var s=new THREE.Shape();f(s);return s}
function sideways(geo,w){geo.rotateY(Math.PI/2);geo.translate(-w/2,0,0);geo.computeVertexNormals();return geo}
function ext(shape,w,bev){return sideways(new THREE.ExtrudeGeometry(shape,bev?{depth:w,bevelEnabled:true,bevelThickness:bev,bevelSize:bev*0.8,bevelSegments:3,curveSegments:10}:{depth:w,bevelEnabled:false,curveSegments:10}),w)}
var WB=1.36,WR=0.36,AR=0.45; // wheel base half, wheel radius, arch radius
var CAR={
  body:ext(carShape(function(s){s.moveTo(2.06,0.3);s.lineTo(WB+AR,0.3);s.lineTo(WB+AR,0.36);s.absarc(WB,0.36,AR,0,Math.PI,false);s.lineTo(WB-AR,0.3);
    s.lineTo(-WB+AR,0.3);s.lineTo(-WB+AR,0.36);s.absarc(-WB,0.36,AR,0,Math.PI,false);s.lineTo(-WB-AR,0.3);s.lineTo(-2.08,0.32);
    s.quadraticCurveTo(-2.22,0.56,-2.14,0.86);s.quadraticCurveTo(-2.06,0.98,-1.85,0.99);s.lineTo(-1.2,1.0);s.lineTo(1.12,1.02);
    s.quadraticCurveTo(1.75,1.0,2.02,0.9);s.quadraticCurveTo(2.2,0.82,2.18,0.56);s.quadraticCurveTo(2.16,0.36,2.06,0.3)}),1.72,0.11),
  glass:ext(carShape(function(s){s.moveTo(-1.24,0.98);s.quadraticCurveTo(-0.98,1.36,-0.66,1.5);s.lineTo(0.3,1.53);s.quadraticCurveTo(0.64,1.5,1.14,1.0);s.closePath()}),1.5),
  roof:ext(carShape(function(s){s.moveTo(-0.7,1.49);s.lineTo(0.32,1.52);s.quadraticCurveTo(0.6,1.5,0.7,1.46);s.lineTo(0.66,1.56);s.lineTo(0.3,1.6);s.lineTo(-0.7,1.58);s.quadraticCurveTo(-0.82,1.53,-0.76,1.47);s.closePath()}),1.5,0.04),
  apil:ext(carShape(function(s){s.moveTo(1.14,1.0);s.quadraticCurveTo(0.64,1.5,0.3,1.53);s.lineTo(0.28,1.47);s.quadraticCurveTo(0.6,1.44,1.04,1.0);s.closePath()}),0.07),
  cpil:ext(carShape(function(s){s.moveTo(-1.24,0.98);s.quadraticCurveTo(-0.98,1.36,-0.66,1.5);s.lineTo(-0.6,1.44);s.quadraticCurveTo(-0.86,1.3,-1.06,0.98);s.closePath()}),0.07),
  tire:new THREE.CylinderGeometry(WR,WR,0.26,20).rotateZ(Math.PI/2),rim:new THREE.CylinderGeometry(0.22,0.22,0.28,14).rotateZ(Math.PI/2),
  spoke:new THREE.BoxGeometry(0.29,0.05,0.34)};
function cm(geo,mat,x,y,z,g,shadow){var m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=!!shadow;m.receiveShadow=true;g.add(m);return m}
var ALLCARS=[];
function parkedCar(x,z,c,model,lit){model=model||'sedan';var g=new THREE.Group();ALLCARS.push(g);g.userData.lit=!!lit;g.userData.col=c;g.position.set(x,0,z);g.rotation.y=Math.PI/2;scene.add(g);var P=paint(c);
  cm(CAR.body,P,0,0,0,g,true);cm(CAR.glass,TINT,0,0,0,g,true);cm(CAR.roof,P,0,0,0,g);
  [-0.74,0.74].forEach(function(q){cm(CAR.apil,P,q,0,0,g);cm(CAR.cpil,P,q,0,0,g)});
  box(1.52,0.5,0.09,P,0,1.25,0.1,g,true);                                                                // B pillar
  [-1,1].forEach(function(q){
    box(0.16,0.1,0.26,P,q*0.95,1.05,-0.96,g,true);box(0.05,0.12,0.22,TINT,q*1.02,1.05,-0.96,g,true);      // mirrors
    box(0.02,0.56,0.02,TRIM,q*0.995,0.66,0.12,g,true);box(0.02,0.5,0.02,TRIM,q*0.995,0.68,-0.95,g,true);   // door seams
    box(0.03,0.04,0.16,CHROME,q*1.0,0.86,-0.28,g,true);box(0.03,0.04,0.16,CHROME,q*1.0,0.86,0.86,g,true); // handles
    box(0.32,0.12,0.06,glow(0xfff6d8),q*0.62,0.76,-2.17,g,true);                                         // headlights
    box(0.38,0.13,0.06,glow(0xc8261c),q*0.6,0.78,2.17,g,true);box(0.05,0.13,0.2,glow(0xc8261c),q*0.96,0.78,2.06,g,true); // tail lights wrap round
  });
  box(0.7,0.16,0.05,TRIM,0,0.6,-2.18,g,true);box(0.72,0.03,0.06,CHROME,0,0.69,-2.18,g,true);             // grille
  box(1.9,0.14,0.14,TRIM,0,0.36,-2.12,g,true);box(1.9,0.14,0.14,TRIM,0,0.38,2.12,g,true);                 // bumpers
  box(0.36,0.11,0.02,0xf0eee6,0,0.52,2.2,g,true);cyl(0.04,0.04,0.12,8,CHROME,0.5,0.3,2.14,g).rotation.x=Math.PI/2; // plate, exhaust
  var wheels=[];
  [[-0.86,-WB],[0.86,-WB],[-0.86,WB],[0.86,WB]].forEach(function(w){var wg=new THREE.Group();wg.position.set(w[0],WR,-w[1]);g.add(wg);
    cm(CAR.tire,RUBBER,0,0,0,wg,true);cm(CAR.rim,CHROME,0,0,0,wg);
    for(var k=0;k<5;k++){var sp=cm(CAR.spoke,TRIM,0,0,0,wg);sp.scale.set(1,1,1.25);sp.rotation.x=k*Math.PI*2/5;sp.position.x=w[0]>0?0.02:-0.02}
    wheels.push(wg)});
  g.userData.wheels=wheels;var und=new THREE.Mesh(new THREE.PlaneGeometry(2.7,6.1),CONTACT);und.rotation.x=-Math.PI/2;und.position.y=0.106;und.renderOrder=1;g.add(und);g.userData.und=und;g.userData.model=model;CARS.push([g,c,model]);if(MODELS[model])useModel(g,c,model);
  colliders.push({x:x,z:z,w:({muscle:4.8,hatch:4.1,pickup:5.4,convert:4.6})[model]||4.4,d:2.1});if(lit){colliders.pop();var bm=new THREE.Mesh(new THREE.PlaneGeometry(5.5,11),BEAMMAT);bm.rotation.x=-Math.PI/2;bm.position.set(0,0.112,-7.6);bm.renderOrder=2;g.add(bm);g.userData.beam=bm}return g}
// Cars modelled in Blender (assets/models/<name>.json; source in design-src/cars.blend, which is not deployed):
// a sedan and an original late-60s-style fastback coupe. Each replaces the built-in car once its file loads;
// if a file is missing or fails, the built-in car above stays.
var CARS=[],MODELS={};
function decodePart(d){var pb=atob(d.p),nb=atob(d.n),n=pb.length/2,pos=new Float32Array(n),nor=new Float32Array(n),dv=new DataView(new ArrayBuffer(pb.length));
  for(var i=0;i<pb.length;i++)dv.setUint8(i,pb.charCodeAt(i));for(i=0;i<n;i++)pos[i]=dv.getInt16(i*2,true)/1000;
  for(i=0;i<n;i++){var b=nb.charCodeAt(i);nor[i]=(b>127?b-256:b)/127}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.computeBoundingSphere();return g}
var RIMDARK=new THREE.MeshLambertMaterial({color:0x2a2c30}),SEAT=new THREE.MeshLambertMaterial({color:0xd9c9a8}),PLATE=new THREE.MeshLambertMaterial({color:0xe9e6dc});
var STRIPE=shiny(new THREE.MeshStandardMaterial({color:0xf2f0ea,metalness:0.1,roughness:0.35,envMap:ENV,envMapIntensity:0.5}),0.5);
var LENS=shiny(new THREE.MeshStandardMaterial({color:0xe6eaec,metalness:0.3,roughness:0.12,envMap:ENV,envMapIntensity:1}),1),TAILOFF=shiny(new THREE.MeshStandardMaterial({color:0x8f1d16,metalness:0.1,roughness:0.2,envMap:ENV,envMapIntensity:0.6}),0.6),HEADON=glow(0xfff6d8),TAILON=glow(0xb82218),BRAKEON=glow(0xff4a36),BEAMS=[];
function sedanMat(k,c,lit){return k==='paint'?paint(c):k==='stripe'?STRIPE:k==='glass'?CGLASS:k==='chrome'?CHROME:k==='trim'?TRIM:k==='tire'?RUBBER:k==='rimdark'?RIMDARK:
  k==='headlight'?(lit?HEADON:LENS):k==='taillight'?(lit?TAILON:TAILOFF):k==='seat'?SEAT:k==='plate'?PLATE:TRIM}
// Cabins: the glass is tinted but see-through, so each car gets a dark cabin floor, dashboard, steering wheel and seats.
// Moving cars also get a driver: one of the modelled townspeople, shown from the window line up (the rest is cut away,
// since it would be hidden by the doors). Sizes per car: window line, roof, windscreen base, back of the cabin, where
// the driver's head is, and half the cabin width.
var CGLASS=shiny(new THREE.MeshStandardMaterial({color:0x101c22,metalness:0.2,roughness:0.05,envMap:ENV,envMapIntensity:1.6,transparent:true,opacity:0.66,depthWrite:false}),1.6);
var LINING=new THREE.MeshLambertMaterial({color:0x15171a,side:THREE.BackSide});   // the inside of the bodywork, so glass never shows the road beyond the car
var CABM=new THREE.MeshLambertMaterial({color:0x15171a}),SEATD=new THREE.MeshLambertMaterial({color:0x1d2025});
var CAB={sedan:{belt:1.01,roof:1.49,z0:-0.95,z1:1.4,head:0.08,w:0.84,bench:0.98},muscle:{belt:0.95,roof:1.34,z0:-0.6,z1:1.38,head:0.3,w:0.86,bench:0.95},
  hatch:{belt:0.99,roof:1.5,z0:-0.95,z1:1.75,head:0.1,w:0.76,bench:1.0},pickup:{belt:1.2,roof:1.82,z0:-1.2,z1:0.5,head:-0.3,w:0.82}};
var DRIVERS=[['m1','m1a'],['f3','f3a'],['m2','m2b']];
function cabin(g,name){var C=CAB[name];if(!C)return;var k=new THREE.Group();g.add(k);g.userData.cab=C;
  box(C.w*2,0.02,C.z1-C.z0-0.1,CABM,0,C.belt+0.012,(C.z0+C.z1)/2,k,true);
  box(C.w*2-0.1,0.09,0.34,CABM,0,C.belt+0.05,C.z0+0.3,k,true);
  var sw=new THREE.Mesh(new THREE.TorusGeometry(0.17,0.017,6,18),CABM);sw.position.set(-0.38,C.belt+0.11,C.z0+0.56);sw.rotation.x=-0.4;k.add(sw);
  var hy=Math.min(C.belt+0.36,C.roof-0.17);
  [-0.38,0.38].forEach(function(x){box(0.46,0.5,0.1,SEATD,x,C.belt+0.03,C.head+0.25,k,true).rotation.x=0.14;box(0.22,0.15,0.09,SEATD,x,hy,C.head+0.3,k,true)});
  if(C.bench)box(C.w*2-0.3,0.3,0.1,SEATD,0,C.belt+0.1,C.bench,k,true).rotation.x=0.2;
  k.traverse(function(m){m.castShadow=false});driver(g)}
function driver(g){var D=g.userData.driver,C=g.userData.cab;if(!D||!C||g.userData.drv)return;g.userData.drv=1;
  Promise.all([personFile(D[0]),personLook(D[1])]).then(function(r){var mt=r[1].clone();mt.skinning=false;mt.clippingPlanes=[new THREE.Plane(new THREE.Vector3(0,1,0),-(C.belt+0.015))];
    r[0].geo.computeBoundingBox();var H=r[0].geo.boundingBox.max.y,m=new THREE.Mesh(r[0].geo,mt);m.position.set(-0.38,C.roof-0.075-H,C.head);m.rotation.y=Math.PI;
    renderer.localClippingEnabled=true;g.add(m);g.userData.drvM=m})['catch'](function(){g.userData.drv=0})}
function useModel(g,c,name){var SEDAN=MODELS[name],lit=g.userData.lit,keep=g.userData.beam;
  for(var i=g.children.length-1;i>=0;i--)if(g.children[i]!==keep&&g.children[i]!==g.userData.und&&!g.children[i].userData.car)g.remove(g.children[i]);
  Object.keys(SEDAN.body).forEach(function(k){var m=new THREE.Mesh(SEDAN.body[k],sedanMat(k,c,lit));m.castShadow=k!=='headlight'&&k!=='taillight'&&k!=='glass';m.receiveShadow=true;g.add(m);if(k==='taillight'&&lit)g.userData.tail=m;if(k==='glass')g.userData.glass=m});
  if(SEDAN.body.paint){var ln=new THREE.Mesh(SEDAN.body.paint,LINING);ln.castShadow=false;g.add(ln)}
  var wheels=[];SEDAN.wheels.forEach(function(w){var wg=new THREE.Group();wg.position.set(w[0],w[1],w[2]);if(w[0]<0)wg.rotation.y=Math.PI;g.add(wg);
    var spin=new THREE.Group();wg.add(spin);Object.keys(SEDAN.wheel).forEach(function(k){var m=new THREE.Mesh(SEDAN.wheel[k],sedanMat(k,c,lit));m.castShadow=k==='tire';spin.add(m)});wheels.push(spin)});
  g.userData.wheels=wheels;g.userData.drvM=null;g.userData.drv=0;cabin(g,name)}
['sedan','muscle','hatch','pickup','convert'].forEach(function(name){fetch('/assets/models/'+name+'.json').then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(d){
  var b={},w={};Object.keys(d.body).forEach(function(k){b[k]=decodePart(d.body[k])});Object.keys(d.wheel).forEach(function(k){w[k]=decodePart(d.wheel[k])});
  MODELS[name]={body:b,wheel:w,wheels:d.wheels};CARS.forEach(function(x){if(x[2]===name)useModel(x[0],x[1],name)});renderer.shadowMap.needsUpdate=true}).catch(function(){})});
// ---------- more cars, built in code: a hatchback, a pickup and a convertible ----------
// Generic shapes of my own (no make, no badge, plain slot grilles), lofted from cross-sections at real sizes:
// hatchback 4.05 m, pickup 5.3 m, convertible 4.5 m. They use the same part layout as the Blender cars above.
(function(){
  function keyf(K){return function(z){if(z<=K[0][0])return K[0][1];for(var i=1;i<K.length;i++)if(z<=K[i][0]){var t=(z-K[i-1][0])/(K[i][0]-K[i-1][0]);t=t*t*(3-2*t);return K[i-1][1]+(K[i][1]-K[i-1][1])*t}return K[K.length-1][1]}}
  function put(B,k,p,n){var b=B[k]||(B[k]={p:[],n:[]});b.p.push(p[0],p[1],p[2]);b.n.push(n[0],n[1],n[2])}
  function fnorm(p,q,r){var ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];return [uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]}
  function unit(n){var l=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])||1;return [n[0]/l,n[1]/l,n[2]/l]}
  function loft(B,R,wrap,key){var ns=R.length,nr=R[0].length,N=[],T=[],i,j,nj=wrap?nr:nr-1;
    for(i=0;i<ns;i++){N.push([]);for(j=0;j<nr;j++)N[i].push([0,0,0])}
    for(i=0;i<ns-1;i++)for(j=0;j<nj;j++){var j2=(j+1)%nr,k=key(i,j);[[[i,j],[i+1,j2],[i+1,j]],[[i,j],[i,j2],[i+1,j2]]].forEach(function(t){
      var n=fnorm(R[t[0][0]][t[0][1]],R[t[1][0]][t[1][1]],R[t[2][0]][t[2][1]]);t.forEach(function(v){var m=N[v[0]][v[1]];m[0]+=n[0];m[1]+=n[1];m[2]+=n[2]});T.push([t,k])})}
    T.forEach(function(q){q[0].forEach(function(v){put(B,q[1],R[v[0]][v[1]],unit(N[v[0]][v[1]]))})})}
  function tri(B,k,p,q,r,want){var n=fnorm(p,q,r);if(n[0]*want[0]+n[1]*want[1]+n[2]*want[2]<0){var s=q;q=r;r=s;n=[-n[0],-n[1],-n[2]]}n=unit(n);put(B,k,p,n);put(B,k,q,n);put(B,k,r,n)}
  var M4=new THREE.Matrix4(),E=new THREE.Euler(),Q=new THREE.Quaternion(),V=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1),NM=new THREE.Matrix3();
  function add(B,k,geo,x,y,z,rx,ry,rz){geo=geo.index?geo.toNonIndexed():geo;M4.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx||0,ry||0,rz||0)),ONE);geo.applyMatrix4(M4);
    var p=geo.attributes.position.array,n=geo.attributes.normal.array;for(var i=0;i<p.length;i+=3)put(B,k,[p[i],p[i+1],p[i+2]],[n[i],n[i+1],n[i+2]])}
  function bx(B,k,w,h,d,x,y,z,rx,ry,rz){add(B,k,new THREE.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)}
  function done(B){var o={};Object.keys(B).forEach(function(k){var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(B[k].p),3));
    g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(B[k].n),3));g.computeBoundingSphere();o[k]=g});return o}
  function wheel(r,w){var B={},h=w/2,P=function(a){return a.map(function(q){return new THREE.Vector2(q[0],q[1])})};
    function lathe(k,pts){var g=new THREE.LatheGeometry(P(pts),28);g.rotateZ(-Math.PI/2);add(B,k,g,0,0,0)}
    lathe('tire',[[0.64*r,-h],[0.9*r,-h],[0.985*r,-h+0.022],[r,-h+0.05],[r,h-0.05],[0.985*r,h-0.022],[0.9*r,h],[0.64*r,h]]);
    lathe('rimdark',[[0.64*r,h-0.01],[0.62*r,h-0.07],[0.001,h-0.07]]);
    lathe('chrome',[[0.64*r,h-0.02],[0.66*r,h+0.004],[0.58*r,h-0.05]]);lathe('chrome',[[0.17*r,h-0.05],[0.15*r,h-0.014],[0.001,h-0.012]]);
    for(var i=0;i<5;i++){var a=i*Math.PI*2/5;bx(B,'chrome',0.022,0.5*r,0.11*r,h-0.045,Math.cos(a)*0.36*r,Math.sin(a)*0.36*r,a)}
    return done(B)}
  function build(S){var B={},hw=keyf(S.hw),y0=keyf(S.y0),yb=keyf(S.yb),zf=S.hw[0][0],zr=S.hw[S.hw.length-1][0],Z=[],i,n=Math.round((zr-zf)/0.06);
    for(i=0;i<=n;i++)Z.push(zf+(zr-zf)*i/n);
    S.ax.forEach(function(za){for(var k=0;k<=18;k++)Z.push(za-S.ra*Math.cos(k*Math.PI/18))});
    (S.xz||[]).forEach(function(z){Z.push(z-0.004,z+0.004)});
    Z.sort(function(a,b){return a-b});Z=Z.filter(function(z,i){return z>=zf&&z<=zr&&(!i||z-Z[i-1]>0.003)});
    function dep(z){return S.dep&&z>S.dep[0]&&z<S.dep[1]}
    function arch(z){var a=0;S.ax.forEach(function(za){var d=Math.abs(z-za);if(d<S.ra)a=Math.max(a,S.wy+Math.sqrt(S.ra*S.ra-d*d))});return a}
    function ring(z){var w=hw(z),b=yb(z),a=arch(z),l=Math.max(y0(z),a),d=dep(z),yd=d?S.dep[2]:b,h=b-l;
      var H=[[0,l],[w-0.12,l],[w-0.012,l+(a>y0(z)?0.004:0.05)],[w+0.014,l+h*0.4],[w+0.02,l+h*0.68],[w+0.004,l+h*0.9],[w-0.045,b-0.004],[w-0.12,b+0.01],
        d?[w-0.14,yd]:[w-0.24,b+0.02],[w*0.45,yd+(d?0:0.032)],[0,yd+(d?0:0.038)]];
      return H.concat(H.slice(1,-1).reverse().map(function(p){return [-p[0],p[1]]})).map(function(p){return [p[0],p[1],z]})}
    var R=Z.map(ring);
    loft(B,R,true,function(i,j){var s=j<10?j:19-j,zm=(Z[i]+Z[i+1])/2;
      if(s<2)return 'trim';if(s>=8&&dep(zm))return S.depKey||'trim';
      if((s===4||s===5)&&zm<zf+S.hl)return 'headlight';if((s===4||s===5)&&zm>zr-S.tl)return 'taillight';return 'paint'});
    [[0,[0,0,-1]],[R.length-1,[0,0,1]]].forEach(function(e){var r=R[e[0]],c=[0,(r[0][1]+r[10][1])/2,r[0][2]];for(var j=0;j<20;j++)tri(B,'paint',c,r[j],r[(j+1)%20],e[1])});
    // greenhouse: glass with painted roof, rails and pillars
    if(S.yr){var yr=keyf(S.yr),c0=S.yr[0][0],c1=S.yr[S.yr.length-1][0],G=[],m=Math.round((c1-c0)/0.05),hm=0;for(i=0;i<=m;i++)G.push(c0+(c1-c0)*i/m);
      S.yr.forEach(function(k){G.push(k[0]);hm=Math.max(hm,k[1]-yb(k[0]))});G.sort(function(a,b){return a-b});G=G.filter(function(z,i){return !i||z-G[i-1]>0.003});
      var GR=G.map(function(z){var b=yb(z),h=Math.max(0,yr(z)-b),w=hw(z)-0.06,t=S.tum*h/hm,wt=w-t,up=h>0.05?1:0;
        var H=[[w,b-0.03],[w-t*0.45,b+h*0.5],[wt+0.012,b+h*0.9],[wt-0.07,b+h*0.985],[wt*0.5,b+h+0.014*up],[0,b+h+0.018*up]];
        return H.concat(H.slice(0,-1).reverse().map(function(p){return [-p[0],p[1]]})).map(function(p){return [p[0],p[1],z]})});
      loft(B,GR,false,function(i,j){var s=j<5?j:9-j,zm=(G[i]+G[i+1])/2,roof=zm>S.roof[0]&&zm<S.roof[1];
        if(s===2)return 'paint';if(s>2)return roof?'paint':'glass';
        for(var k=0;k<S.pil.length;k++)if(zm>S.pil[k][0]&&zm<S.pil[k][1])return 'paint';return 'glass'})}
    // lamps on the nose and tail, a plain slot grille, dark valances, plate, mirrors, seams and handles
    var wf=hw(zf),wr=hw(zr),yf=yb(zf),yt=yb(zr),lf=y0(zf),lr=y0(zr);
    [-1,1].forEach(function(q){bx(B,'headlight',wf*0.42,S.lh,0.05,q*wf*0.72,yf-S.lh*0.5-0.05,zf-0.004);bx(B,'taillight',wr*0.4,S.lh,0.05,q*wr*0.74,yt-S.lh*0.5-0.06,zr+0.004);
      var zm=c0!=null?c0+0.36:S.mir,xs=hw(zm);bx(B,'paint',0.15,0.09,0.2,q*(xs+0.09),yb(zm)+0.07,zm);bx(B,'glass',0.13,0.075,0.01,q*(xs+0.09),yb(zm)+0.07,zm+0.102);
      S.seams.forEach(function(z){var l=Math.max(y0(z),arch(z))+0.07,b=yb(z)-0.04;bx(B,'trim',0.014,b-l,0.014,q*(hw(z)+0.014),(l+b)/2,z)});
      S.handles.forEach(function(z){bx(B,'chrome',0.022,0.03,0.15,q*(hw(z)+0.012),yb(z)-0.1,z)});
      // a dark lip round each wheel arch
      S.ax.forEach(function(za){for(var k=0;k<=12;k++){var an=0.12+k*(Math.PI-0.24)/12,zz=za+Math.cos(an)*(S.ra+0.012),yy=S.wy+Math.sin(an)*(S.ra+0.012);if(yy<y0(zz)-0.02||zz<zf+0.05||zz>zr-0.05)continue;
        bx(B,'trim',0.035,0.03,(S.ra+0.012)*0.27,q*(hw(zz)+0.008),yy,zz,-(an+Math.PI/2))}})});
    bx(B,'trim',wf*0.62,S.lh*0.8,0.04,0,yf-S.lh*0.5-0.05,zf-0.002);bx(B,'trim',wf*1.5,0.1,0.06,0,lf+0.07,zf+0.004);bx(B,'trim',wr*1.5,0.1,0.06,0,lr+0.07,zr-0.004);
    bx(B,'plate',0.34,0.11,0.02,0,yt-S.lh-0.2,zr+0.012);
    if(S.extra)S.extra(B,{hw:hw,yb:yb,bx:bx,add:add,tri:tri});
    var body=done(B),wx=hw(S.ax[0])-S.tw/2-0.015;
    return {body:body,wheel:wheel(S.wy,S.tw),wheels:[[wx,S.wy,S.ax[0]],[-wx,S.wy,S.ax[0]],[wx,S.wy,S.ax[1]],[-wx,S.wy,S.ax[1]]]}}
  MODELS.hatch=build({hw:[[-2,0.68],[-1.72,0.84],[-1.2,0.88],[1.5,0.88],[1.88,0.84],[2.05,0.74]],y0:[[-2,0.36],[-1.72,0.2],[1.8,0.2],[2.05,0.38]],
    yb:[[-2,0.7],[-1.86,0.76],[-0.75,0.92],[0,0.95],[1.7,0.98],[2.05,0.94]],ax:[-1.22,1.33],ra:0.37,wy:0.31,tw:0.2,hl:0.26,tl:0.2,lh:0.12,
    yr:[[-0.86,0.9],[-0.12,1.43],[0.3,1.48],[1.4,1.44],[1.98,0.97]],roof:[-0.1,1.42],pil:[[0.27,0.37],[1.24,1.5]],tum:0.16,seams:[-0.74,0.32,1.02],handles:[0.16,0.9]});
  MODELS.pickup=build({hw:[[-2.6,0.84],[-2.38,0.95],[-1.8,0.97],[2.55,0.97],[2.7,0.94]],y0:[[-2.6,0.52],[-2.34,0.34],[2.5,0.34],[2.7,0.5]],
    yb:[[-2.6,1],[-2.44,1.09],[-1,1.17],[0.6,1.2],[2.7,1.2]],ax:[-1.65,1.72],ra:0.455,wy:0.39,tw:0.25,hl:0.2,tl:0.1,lh:0.15,
    yr:[[-1.06,1.15],[-0.46,1.78],[-0.2,1.82],[0.44,1.82],[0.55,1.8],[0.62,1.19]],roof:[-0.45,0.56],pil:[[0.0,0.1],[0.4,0.64]],tum:0.13,seams:[-0.94,0.05,0.68],handles:[-0.08],
    dep:[0.74,2.6,0.92],xz:[0.74,2.6],
    extra:function(B,u){[-1,1].forEach(function(q){u.bx(B,'trim',0.2,0.05,0.28,q*1.0,0.42,-0.3)});u.bx(B,'chrome',1.7,0.09,0.1,0,0.56,2.74);u.bx(B,'trim',0.012,0.2,0.012,0,1.08,2.705,0,0,Math.PI/2)}});
  MODELS.convert=build({hw:[[-2.2,0.68],[-1.9,0.86],[-1.3,0.9],[1.6,0.9],[2.1,0.84],[2.3,0.72]],y0:[[-2.2,0.34],[-1.94,0.18],[2.04,0.18],[2.3,0.36]],
    yb:[[-2.2,0.63],[-2.05,0.7],[-0.7,0.84],[0,0.86],[1.2,0.88],[2.3,0.8]],ax:[-1.35,1.32],ra:0.38,wy:0.325,tw:0.22,hl:0.3,tl:0.24,lh:0.1,
    mir:-0.34,seams:[-0.6,0.5],handles:[0.34],dep:[-0.46,0.86,0.52],xz:[-0.46,0.86],
    extra:function(B,u){var w0=0.82,w1=0.74,z0=-0.66,z1=-0.26,y0=0.84,y1=1.25,a=Math.atan2(z1-z0,y1-y0),len=Math.sqrt((z1-z0)*(z1-z0)+(y1-y0)*(y1-y0));
      [[0,0,-1],[0,0,1]].forEach(function(n){u.tri(B,'glass',[-w0,y0,z0],[w0,y0,z0],[w1,y1,z1],n);u.tri(B,'glass',[-w0,y0,z0],[w1,y1,z1],[-w1,y1,z1],n)});
      u.bx(B,'chrome',w1*2+0.04,0.035,0.035,0,y1,z1);[-1,1].forEach(function(q){u.bx(B,'chrome',0.035,len,0.035,q*(w0+w1)/2,(y0+y1)/2,(z0+z1)/2,a,0,q*-0.19)});
      u.bx(B,'trim',1.5,0.2,0.22,0,0.76,-0.38);                                                              // dashboard
      var t=new THREE.TorusGeometry(0.17,0.018,6,18);u.add(B,'trim',t,-0.38,0.86,-0.2,-0.35,0,0);
      [-0.38,0.38].forEach(function(x){u.bx(B,'seat',0.5,0.14,0.5,x,0.59,0.12);u.bx(B,'seat',0.48,0.6,0.13,x,0.86,0.42,0.2);u.bx(B,'seat',0.24,0.16,0.09,x,1.2,0.5,0.2)});
      u.bx(B,'seat',1.3,0.34,0.14,0,0.7,0.8,0.15);                                                           // rear bench back
      u.bx(B,'trim',1.5,0.09,0.42,0,0.89,1.08)}});                                                           // folded top
})();
// ---------- street clutter: puddles, storm drains, utility poles and wires, bins, a bus stop ----------
// Puddles: irregular patches of standing water near the gutters that mirror the sky (and pick up lamp glints at night).
(function(){var A=document.createElement('canvas');A.width=A.height=64;var g=A.getContext('2d'),gr=g.createRadialGradient(32,32,8,32,32,31);
  gr.addColorStop(0,'#fff');gr.addColorStop(0.75,'#fff');gr.addColorStop(1,'#000');g.fillStyle=gr;g.fillRect(0,0,64,64);var at=new THREE.CanvasTexture(A);
  var W=shiny(new THREE.MeshStandardMaterial({color:0x1d2024,metalness:0,roughness:0.04,envMap:ENV,envMapIntensity:1.0,transparent:true,alphaMap:at,depthWrite:false}),1.0);
  [[-41,3.7,2.6,0.9],[-19.5,-3.6,1.8,0.7],[-2,3.4,1.4,0.6],[13,-3.7,2.8,1],[29,3.6,2,0.8],[45,-3.4,1.6,0.7],[-30,1.2,1.1,0.5],[6,-1.1,0.9,0.45]].forEach(function(q,i){
    var sh=new THREE.Shape();for(var k=0;k<=24;k++){var a=k/24*Math.PI*2,r=1+0.22*Math.sin(a*3+i)+0.12*Math.sin(a*5+i*2);var x=Math.cos(a)*r*q[2]/2,y=Math.sin(a)*r*q[3]/2;k?sh.lineTo(x,y):sh.moveTo(x,y)}
    var geo=new THREE.ShapeGeometry(sh),uv=geo.attributes.uv,ps=geo.attributes.position;for(var v=0;v<uv.count;v++)uv.setXY(v,ps.getX(v)/(q[2]*1.3)+0.5,ps.getY(v)/(q[3]*1.3)+0.5);
    var m=new THREE.Mesh(geo,W);m.rotation.x=-Math.PI/2;m.rotation.z=(i%3-1)*0.15;m.position.set(q[0],0.104,q[1]);m.renderOrder=1;m.receiveShadow=true;scene.add(m)})})();
// storm drains along the gutters
(function(){var c=document.createElement('canvas');c.width=64;c.height=32;var g=c.getContext('2d');g.fillStyle='#55595e';g.fillRect(0,0,64,32);g.fillStyle='#0d0f11';
  for(var i=0;i<7;i++)g.fillRect(5+i*8.3,5,4.5,22);var t=new THREE.CanvasTexture(c),mt=new THREE.MeshLambertMaterial({map:t});
  [[-46,1],[-20,1],[8,1],[34,1],[-31,-1],[12,-1],[43,-1],[-8,-1]].forEach(function(d){var m=box(1,0.02,0.5,mt,d[0],0.106,d[1]*3.98,null,true);box(1.2,0.21,0.08,0x8d877c,d[0],0.105,d[1]*4.28,null,true)})})();
// utility poles with sagging wires along the north side; a pole hides while it stands between the camera and you
var POLES=[],WIRES=[];
(function(){var X=[-160,-140,-120,-100,-80,-57,-41,-23,-12,0,13,28,45,58,80,100,120,140,160],Z=-5.85,H=8.6,POLE=0x6b5a48,tops=[];
  X.forEach(function(x,i){solid(x,Z,0.3,0.3);var pg=new THREE.Group();pg.position.set(x,0,Z);scene.add(pg);POLES.push(pg);
    cyl(0.13,0.18,H,8,POLE,0,H/2,0,pg);box(0.12,0.14,2.4,POLE,0,H-0.55,0,pg);
    [-0.95,0,0.95].forEach(function(o){cyl(0.05,0.05,0.16,6,0xd8d4c8,0,H-0.4,o,pg)});
    if(i%2)cyl(0.32,0.32,0.9,10,0x8a8f94,0.35,H-1.6,0.3,pg);tops.push(x)});
  var wm=new THREE.MeshLambertMaterial({color:0x1c1d1f});
  for(var i=0;i<tops.length-1;i++)[-0.95,0,0.95].forEach(function(o){var a=new THREE.Vector3(tops[i],H-0.3,Z+o),b=new THREE.Vector3(tops[i+1],H-0.3,Z+o),pts=[];
    for(var k=0;k<=12;k++){var t=k/12;pts.push(new THREE.Vector3(a.x+(b.x-a.x)*t,a.y-Math.sin(t*Math.PI)*0.75,a.z))}
    var w=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,0.025,4,false),wm);w.castShadow=true;w.userData.x0=tops[i];w.userData.x1=tops[i+1];WIRES.push(w);scene.add(w)})})();
// litter bins and a bus stop
[[2.6,5.55],[30,-5.55],[-40,-5.55],[3.6,-5.55]].forEach(function(b){solid(b[0],b[1],0.6,0.6);cyl(0.3,0.26,0.95,12,0x2f4a3a,b[0],0.68,b[1]);cyl(0.33,0.33,0.08,12,0x24382c,b[0],1.18,b[1])});
(function(){var x=-50,z=-5.75,G=0x3a4048; // at the west end by the garden, clear of every sign, pole and lamp
  [-1.5,1.5].forEach(function(o){box(0.1,2.5,0.1,G,x+o,1.45,z-0.35);box(0.1,2.5,0.1,G,x+o,1.45,z+0.35)});
  box(3.4,0.1,1.1,G,x,2.75,z);box(3.4,0.04,1.0,0xb8c4c8,x,2.68,z,null,true);
  var gl=new THREE.MeshStandardMaterial({color:0xcfe3ea,transparent:true,opacity:0.28,roughness:0.05,envMap:ENV,depthWrite:false});box(3,2,0.04,gl,x,1.35,z-0.4);
  box(2.4,0.08,0.4,WOOD,x,0.62,z-0.15);box(0.08,0.5,0.35,G,x-1,0.38,z-0.15);box(0.08,0.5,0.35,G,x+1,0.38,z-0.15);
  cyl(0.05,0.05,2.3,6,G,x+2.2,1.15,z+0.4);var c=document.createElement('canvas');c.width=64;c.height=64;var g=c.getContext('2d');g.fillStyle='#1f6fb2';g.fillRect(0,0,64,64);
  g.fillStyle='#fff';g.font='700 26px system-ui,sans-serif';g.textAlign='center';g.fillText('BUS',32,42);
  var sm=new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(c)});var bsg=box(0.14,0.6,0.6,sm,x+2.2,2.58,z+0.4),bse=new THREE.MeshLambertMaterial({color:0x1f6fb2});bsg.material=[sm,sm,bse,bse,bse,bse]})();
parkedCar(-37,3.2,0xb8261c,'muscle');parkedCar(24,3.2,0x4f7cac);parkedCar(-8,3.2,0x3f9a8f,'hatch');parkedCar(40,3.2,0xf2efe6,'pickup');parkedCar(-52,3.2,0xe86a5c,'convert');var DRVS=[parkedCar(70,-2.6,0xe0b84a,'sedan',1),parkedCar(-50,-2.6,0xf2efe6,'hatch',1),parkedCar(150,-2.6,0x4f9fb0,'pickup',1)];
// Dec 21 (QA C-03): the third post on the south kerb stood at x=20.8, where it, the street lamp at x=22 and the car parked at x=24
// left no way along the pavement between them: every walk past the Post Office went by the road or round the back of the buildings.
// It now stands 0.6 m further west, which leaves a gap she can walk through.
var FESTOON={A:[[-23,-5.85],[-17.5,4.7],[-12,-5.85],[-1,4.7],[13,-5.85],[20.2,4.7],[28,-5.85]],Y:6.3};   // where the festoon strings hang (the Christmas garland follows them)
// ---------- more street touches (Paige, Dec 8): festoon lights over Main St, a welcome sign, a postcard rack, coin binoculars ----------
(function(){
  // festoon lights zigzag across the street between the utility poles on the north side and slim posts on the south kerb
  var A=FESTOON.A,Y=FESTOON.Y,COL=[0xffd27a,0xff7ab8,0x7fe8dc,0xfff1c4],pts=[],N=0,per=13;
  A.forEach(function(q){if(q[1]>0){solid(q[0],q[1],0.3,0.3);cyl(0.06,0.08,Y+0.1,8,0x3a4048,q[0],(Y+0.1)/2,q[1]);ell(0.1,0.1,0.1,0x3a4048,q[0],Y+0.15,q[1])}});
  var bm=new THREE.InstancedMesh(new THREE.SphereGeometry(0.085,8,6),new THREE.MeshBasicMaterial({fog:false}),(A.length-1)*per),m4=new THREE.Matrix4(),c=new THREE.Color();
  for(var i=0;i<A.length-1;i++){var a=A[i],b=A[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),sag=L*0.075;
    for(var k=0;k<=24;k++){var t=k/24;pts.push(new THREE.Vector3(a[0]+(b[0]-a[0])*t,Y-sag*4*t*(1-t),a[1]+(b[1]-a[1])*t));if(k<24)pts.push(new THREE.Vector3(a[0]+(b[0]-a[0])*(k+1)/24,Y-sag*4*((k+1)/24)*(1-(k+1)/24),a[1]+(b[1]-a[1])*(k+1)/24))}
    for(var j=0;j<per;j++){var u=(j+0.5)/per;m4.makeTranslation(a[0]+(b[0]-a[0])*u,Y-sag*4*u*(1-u)-0.1,a[1]+(b[1]-a[1])*u);bm.setMatrixAt(N,m4);bm.setColorAt(N,c.setHex(COL[N%4]));N++}}
  bm.frustumCulled=false;scene.add(bm);scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x22252b})));
  // a welcome sign at the west end of the street, lettered on both faces
  (function(x,z){var cv=document.createElement('canvas');cv.width=1024;cv.height=420;var g=cv.getContext('2d');
    g.fillStyle='#f6ecd4';g.beginPath();g.moveTo(20,400);g.lineTo(20,150);g.quadraticCurveTo(512,-70,1004,150);g.lineTo(1004,400);g.closePath();g.fill();g.lineWidth=14;g.strokeStyle='#2f6f73';g.stroke();
    g.fillStyle='#d2562f';g.textAlign='center';g.font='700 58px '+DECOF;g.fillText('WELCOME TO',512,170);g.fillStyle='#1f3a44';g.font='900 112px '+DECOF;g.fillText('CONTEXT SWITCH',512,310,940);
    var tx=new THREE.CanvasTexture(cv);tx.anisotropy=8;var mt=new THREE.MeshLambertMaterial({map:tx,transparent:true,alphaTest:0.5});
    [0,Math.PI].forEach(function(r){var f=new THREE.Mesh(new THREE.PlaneGeometry(5.2,2.13),mt);f.position.set(x,2.55,z+(r?-0.04:0.04));f.rotation.y=r;f.castShadow=true;scene.add(f)});
    [-2.7,2.7].forEach(function(q){cyl(0.1,0.12,2.6,8,0xf2efe6,x+q,1.3,z);ell(0.16,0.16,0.16,0x2f6f73,x+q,2.7,z)});solid(x,z,5.8,0.4)})(-33.6,7.6);
  // a spinner rack of postcards outside the Post Office
  (function(x,z){solid(x,z,0.6,0.6);cyl(0.28,0.3,0.06,10,0x3a4048,x,0.03,z);cyl(0.03,0.03,1.7,6,0x3a4048,x,0.88,z);ell(0.06,0.06,0.06,0xd2562f,x,1.76,z);
    var PC=[0x4fb6d8,0xff8a5c,0xf6ecd4,0xff7ab8,0x7fd8a0,0xffd27a];
    for(var t=0;t<3;t++)for(var k=0;k<6;k++){var an=k/6*6.2832+t*0.5,b=box(0.2,0.15,0.012,PC[(k+t*2)%6],x+Math.sin(an)*0.2,0.72+t*0.36,z+Math.cos(an)*0.2);b.rotation.set(-0.18,an,0);b.rotation.order='YXZ'}
    for(var t2=0;t2<3;t2++)cyl(0.21,0.21,0.02,10,0x3a4048,x,0.6+t2*0.36,z)})(31.8,5.5);
  // coin binoculars on the edge of the lawn, looking out to sea
  [-12,20].forEach(function(x){var z=-29.9;solid(x,z,0.5,0.5);cyl(0.2,0.24,0.08,10,0x8a8f96,x,0.04,z);cyl(0.07,0.09,1.15,8,0x8a8f96,x,0.62,z);box(0.18,0.2,0.16,0x6f7780,x,1.0,z+0.12);
    var hd=box(0.42,0.24,0.5,0x9aa3ad,x,1.36,z-0.05);hd.rotation.x=0.12;[-0.11,0.11].forEach(function(q){var l=cyl(0.085,0.085,0.16,10,0x3a4048,x+q,1.33,z-0.36);l.rotation.x=Math.PI/2+0.12;var e=cyl(0.05,0.05,0.08,8,0x22252b,x+q,1.4,z+0.22);e.rotation.x=Math.PI/2+0.12})});
})();
// Inland: rolling hills close behind the town, a paler ridge behind those, and a hazy mountain range on the horizon.
// Each is one curved band wrapped round the landward side; the sea side (north) stays open. No random numbers are drawn here.
(function(){function wave(a,f){var h=0,w=0;f.forEach(function(q){h+=q[1]*(0.5+0.5*Math.sin(a*q[0]+q[2]));w+=q[1]});return h/w}
  function smooth(e0,e1,x){var t=Math.max(0,Math.min(1,(x-e0)/(e1-e0)));return t*t*(3-2*t)}
  function band(o){var N=o.n,R=5,pos=[],col=[],idx=[],lo=new THREE.Color(o.lo),hi=new THREE.Color(o.hi),c=new THREE.Color();
    for(var i=0;i<=N;i++){var a=-0.12*Math.PI+1.24*Math.PI*i/N,cx=Math.cos(a),sz=Math.sin(a),h=(o.h0+(o.h1-o.h0)*Math.pow(wave(a,o.f),o.pw||1))*smooth(o.z0,o.z1,o.rz*sz);
      for(var r=0;r<=R;r++){var t=r/R,k=1+o.depth*t;pos.push(o.rx*cx*k,h*smooth(0,1,t)-0.6,o.rz*sz*k);c.copy(lo).lerp(hi,t*(0.55+0.45*wave(a*3.1,o.f)));col.push(c.r,c.g,c.b);
        if(i<N&&r<R){var q=i*(R+1)+r;idx.push(q,q+1,q+R+1,q+1,q+R+2,q+R+1)}}}
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
    var m=o.lit?new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}):new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false});
    if(!o.lit)HAZE.push({m:m,n:new THREE.Color(o.night)});var mesh=new THREE.Mesh(g,m);mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;scene.add(mesh)}
  var F1=[[5,1,0.4],[11,0.6,1.9],[23,0.3,4.1]],F2=[[4,1,2.2],[9,0.7,0.3],[19,0.35,5.0]],F3=[[7,1,1.1],[15,0.8,3.3],[31,0.5,0.7],[61,0.25,2.4]];
  band({n:96,rx:128,rz:76,depth:0.34,h0:3,h1:15,f:F1,z0:26,z1:52,lo:dark?0x29412f:0x5fa055,hi:dark?0x35543a:0x86bd6c,lit:1});      // near hills, lit and fogged like the town
  band({n:96,rx:185,rz:128,depth:0.3,h0:12,h1:34,f:F2,z0:20,z1:60,lo:0x8fae8c,hi:0xa9bf9c,night:0x3a3358});                          // a paler ridge behind
  band({n:160,rx:262,rz:232,depth:0.16,h0:28,h1:92,f:F3,pw:1.6,z0:-10,z1:70,lo:0xb89ac4,hi:0x8f86c2,night:0x2c2748});                // far mountains in haze
})();
// ---------- nature: woods, gardens, a pond, and wildlife ----------
var critters=[],SPOTS=[],TUFTS=[];
function free(x,z,r){for(var i=0;i<colliders.length;i++){var c=colliders[i];if(Math.abs(x-c.x)<c.w/2+r&&Math.abs(z-c.z)<c.d/2+r)return false}return true}
function meadow(x,z,r,n){for(var i=0;i<n;i++){var a=rnd()*6.283,d=Math.sqrt(rnd())*r;SPOTS.push([x+Math.cos(a)*d,z+Math.sin(a)*d,i%5,0.3+rnd()*0.25])}
  var q=Math.round(x*31+z*17)+999;function R(){q=(q*9301+49297)%233280;return q/233280}for(i=0;i<n*1.4;i++){a=R()*6.283;d=Math.sqrt(R())*r;SPOTS.push([x+Math.cos(a)*d,z+Math.sin(a)*d,(i*3)%5,0.24+R()*0.3])}
  for(i=0;i<n*1.5;i++){a=rnd()*6.283;d=Math.sqrt(rnd())*(r+1);TUFTS.push([x+Math.cos(a)*d,z+Math.sin(a)*d])}}
function rock(x,z,k){var m=M(blobGeo(),mat(rnd()>0.5?0x8f9499:0x7d8388),x,0.25*k,z);m.scale.set(0.7*k,0.45*k,0.6*k);m.rotation.y=x}

// Still water (pond, birdbath): glossy, slightly see-through, with fine ripples that drift and mirror the sky.
var WATERN=[];
function waterMat(c,rep,op){var n=noiseNormal(128,2.4,5);n.repeat.set(rep,rep);WATERN.push(n);
  return shiny(new THREE.MeshStandardMaterial({color:c,roughness:0.07,metalness:0,envMap:ENV,envMapIntensity:0.55,normalMap:n,normalScale:new THREE.Vector2(0.45,0.45),transparent:op<1,opacity:op}),0.55)}
critters.push(function(t){if(reduce)return;for(var i=0;i<WATERN.length;i++)WATERN[i].offset.set(t*0.011+i*0.3,t*0.007)});
// pond with reeds, lily pads, rocks and a bench
var POND={x:45,z:19,r:5.4};
[[0.4,0.55],[1.5,0.5],[2.7,0.6],[3.9,0.5],[5.2,0.55]].forEach(function(q,i){plant(i%2?'Plant_1_Big':'Fern_1',POND.x+Math.cos(q[0])*(POND.r+0.9),0.03,POND.z+Math.sin(q[0])*(POND.r+0.9),q[1]*(i%2?0.8:1.2))});
(function(){var p=POND;
  var sh=cyl(p.r+0.7,p.r+0.7,0.08,28,0xcabf96,p.x,0.05,p.z,null,true);sh.scale.z=0.8;
  // a dark, weedy bed that shallows to sand at the rim, under clear water
  var bedG=new THREE.CircleGeometry(p.r,40,0,Math.PI*2),bp=bedG.attributes.position,bc=new Float32Array(bp.count*3),q1=new THREE.Color(dark?0x0f2a2e:0x1d4a48),q2=new THREE.Color(dark?0x4d5648:0xb5a67c),qq=new THREE.Color(),bi;
  for(bi=0;bi<bp.count;bi++){var br=Math.hypot(bp.getX(bi),bp.getY(bi))/p.r;qq.copy(q1).lerp(q2,Math.pow(br,3));bc[bi*3]=qq.r;bc[bi*3+1]=qq.g;bc[bi*3+2]=qq.b}
  bedG.setAttribute('color',new THREE.BufferAttribute(bc,3));var bedM=new THREE.Mesh(bedG,new THREE.MeshLambertMaterial({vertexColors:true}));bedM.rotation.x=-Math.PI/2;bedM.scale.y=0.8;bedM.position.set(p.x,0.095,p.z);bedM.receiveShadow=true;scene.add(bedM);
  var w=new THREE.Mesh(new THREE.CircleGeometry(p.r,40),waterMat(dark?0x163f50:0x1c6a82,5,0.84));w.rotation.x=-Math.PI/2;w.scale.y=0.8;w.position.set(p.x,0.125,p.z);w.receiveShadow=true;w.renderOrder=1;scene.add(w);
  [[-3,1.5],[2.2,-1.8],[0.5,2.4],[-1.2,-2.2],[3.4,1]].forEach(function(l,i){cyl(0.5,0.5,0.04,10,0x3f7a44,p.x+l[0],0.15,p.z+l[1],null,true);if(i%2===0){ell(0.2,0.1,0.2,0xf7a8c4,p.x+l[0],0.24,p.z+l[1]);ell(0.08,0.08,0.08,0xf2c230,p.x+l[0],0.3,p.z+l[1])}});
  // cattails: thin leaning stalks with a velvety brown head and a spike above it, in a fan of long strap leaves
  var STALK=smat(0x6f9648),HEAD=smat(0x5b3d28),BLADE=new THREE.MeshLambertMaterial({color:0x5f8f45,side:THREE.DoubleSide}),rr=77;function RR(){rr=(rr*9301+49297)%233280;return rr/233280}
  [[-5.2,-1.5],[-4.6,2.6],[5,-2.4],[4.4,3],[0,-4.4]].forEach(function(rd){var cxr=p.x+rd[0],czr=p.z+rd[1],i;
    for(i=0;i<7;i++){var G=new THREE.Group(),h=1.15+RR()*0.75,a=RR()*6.283,rdv=RR()*0.42;G.position.set(cxr+Math.cos(a)*rdv,0.08,czr+Math.sin(a)*rdv);G.rotation.set((RR()-0.5)*0.22,RR()*6.283,(RR()-0.5)*0.22);scene.add(G);
      cyl(0.011,0.018,h,5,STALK,0,h/2,0,G);
      if(i<5){var hd=cyl(0.034,0.034,0.2,8,HEAD,0,h-0.22,0,G);ell(0.034,0.03,0.034,HEAD,0,h-0.12,0,G);ell(0.034,0.03,0.034,HEAD,0,h-0.32,0,G);cyl(0.003,0.008,0.16,4,STALK,0,h-0.02,0,G).castShadow=false}}
    for(i=0;i<11;i++){var L=1+RR()*0.8,la=RR()*6.283,lr=RR()*0.45,lean=0.12+RR()*0.4,P=[],k,g2=new THREE.BufferGeometry(),ca=Math.cos(la),sa=Math.sin(la),wd=0.022+RR()*0.012;
      for(k=0;k<5;k++){var t0=k/5,t1=(k+1)/5,o0=lean*L*t0*t0,o1=lean*L*t1*t1,w0=wd*(1-t0*0.85),w1=wd*(1-t1*0.85),y0=L*t0*(1-0.15*lean*t0),y1=L*t1*(1-0.15*lean*t1);
        var A=[ca*o0-sa*w0,y0,sa*o0+ca*w0],B=[ca*o0+sa*w0,y0,sa*o0-ca*w0],C=[ca*o1-sa*w1,y1,sa*o1+ca*w1],D=[ca*o1+sa*w1,y1,sa*o1-ca*w1];P.push.apply(P,A.concat(B,C,B,D,C))}
      g2.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g2.computeVertexNormals();var bm=new THREE.Mesh(g2,BLADE);bm.position.set(cxr+Math.cos(la)*lr*0.6,0.08,czr+Math.sin(la)*lr*0.6);bm.castShadow=true;scene.add(bm)}});
  rock(p.x-5.6,p.z+0.6,1.4);rock(p.x+5.9,p.z+0.4,1.1);rock(p.x+1.5,p.z+4.8,1);rock(p.x-2.2,p.z-4.9,0.9);rock(p.x-6.3,p.z+1.5,0.7);
  bench(p.x-1,p.z-6.6,0);colliders.push({x:p.x,z:p.z,w:p.r*2-1,d:p.r*1.6-1});
  // picnic table
  var tx=36.5,tz=17.5;box(2.6,0.14,1.1,WOOD,tx,1,tz);box(2.6,0.12,0.4,WOOD,tx,0.6,tz-0.95);box(2.6,0.12,0.4,WOOD,tx,0.6,tz+0.95);
  [-1,1].forEach(function(q){box(0.14,1,0.14,DARKWOOD,tx+q*1,0.5,tz-0.4);box(0.14,1,0.14,DARKWOOD,tx+q*1,0.5,tz+0.4);box(0.12,0.12,2.2,DARKWOOD,tx+q*1,0.55,tz)});
  box(0.5,0.3,0.4,0xd23c2f,tx+0.4,1.22,tz);colliders.push({x:tx,z:tz,w:2.6,d:2.4});
})();

// community garden with vegetable rows, a shed and a scarecrow
(function(){var x=-47,z=-17;
  M(new THREE.BoxGeometry(11,0.06,8),macro(tmat('grass',LAWN,3,2)),x,0.04,z,null,true);fence(x-5.5,x-1,z+4);fence(x+1,x+5.5,z+4);fence(x-5.5,x+5.5,z-4);
  [-2.4,0,2.4].forEach(function(rz,r){box(9,0.25,1.3,0x4a3526,x,0.13,z+rz);
    for(var i=0;i<9;i++){var vx=x-4+i;
      if(r===0){blob(0.3,0x5b8c42,vx,0.42,z+rz,null,0.75)}
      else if(r===1){cyl(0.03,0.03,1.1,4,0x8a6a4a,vx,0.65,z+rz);blob(0.3,0x4a7c3a,vx,0.8,z+rz,null,1.3,0.8);ell(0.1,0.1,0.1,0xd23c2f,vx+0.18,0.7,z+rz+0.14);ell(0.09,0.09,0.09,0xd23c2f,vx-0.14,0.98,z+rz+0.12)}
      else{if(i%2){ell(0.34,0.25,0.34,0xe8862e,vx,0.36,z+rz);cyl(0.04,0.05,0.14,5,0x4f8f4a,vx,0.64,z+rz)}else{for(var lf=0;lf<3;lf++){var cn=M(new THREE.ConeGeometry(0.09,0.55,5),smat(0x5b8c42),vx+(lf-1)*0.12,0.5,z+rz);cn.rotation.z=(lf-1)*-0.35}}}}});
  cyl(0.07,0.07,2.4,6,0x8a6a4a,x+5,1.2,z-2.6);box(1.7,0.1,0.1,0x8a6a4a,x+5,1.8,z-2.6);box(0.7,0.8,0.3,0xa8463a,x+5,1.6,z-2.6);ell(0.26,0.28,0.26,0xdcc28a,x+5,2.3,z-2.6);
  cyl(0.5,0.55,0.06,10,0x8a6a4a,x+5,2.5,z-2.6);M(new THREE.ConeGeometry(0.3,0.4,8),smat(0x8a6a4a),x+5,2.7,z-2.6);
  wallBox(2.2,1.9,1.7,'batten',0x9a5a44,x-4.2,0.95,z-2.6);roofOn(2.6,2.2,0.8,0x9a5a44,0x4a4038,x-4.2,1.9,z-2.6);box(0.7,1.4,0.06,0x6b4a32,x-4.2,0.7,z-1.72);
  cyl(0.3,0.25,0.5,10,0x8a8f96,x-2.6,0.25,z-3);
  colliders.push({x:x,z:z-0.4,w:10.6,d:7});
})();

// flower garden with a birdbath behind the Career Path
(function(){var x=11,z=20.5;
  cyl(3.4,3.4,0.08,20,tmat('pavers',WALK,3,3),x,0.05,z,null,true);
  cyl(0.5,0.6,0.2,10,STONE,x,0.1,z);cyl(0.14,0.2,1,8,STONE,x,0.6,z);cyl(0.7,0.3,0.2,12,STONE,x,1.15,z);cyl(0.6,0.6,0.21,16,waterMat(0x2f86a2,1.6,1),x,1.17,z);
  ell(0.13,0.12,0.18,0x4f7cac,x+0.5,1.42,z);ell(0.08,0.08,0.09,0x4f7cac,x+0.5,1.55,z+0.14);box(0.04,0.03,0.1,0xe8862e,x+0.5,1.54,z+0.25);ell(0.04,0.07,0.14,0x3a5f8a,x+0.5,1.46,z-0.16);
  bed(x,z-4,7,0);bed(x,z+4,7,2);[-4.6,4.6].forEach(function(q,i){bush(x+q,z-1.5,1,i);bush(x+q,z+1.8,1,i+2)});
  colliders.push({x:x,z:z,w:1.6,d:1.6});
})();
[[-45,-29,5,110],[27,30,4.5,95],[-25,31,4.5,95],[51,-14,4,70],[6,-32,4.5,95],[-52,22,3.2,55],[36,24,3,55],[2,22,2.5,45],[47,8,2.5,45]].forEach(function(m){meadow(m[0],Math.max(m[1],-22.8),Math.min(m[2],3.6),m[3]*0.6|0)});

// street-side and garden touches
function aframe(x,z,c){[-1,1].forEach(function(q){var b=box(0.9,1.3,0.06,WHITE,x,0.62,z+q*0.25);b.rotation.x=q*-0.35;var i=box(0.7,0.8,0.02,c,x,0.68,z+q*0.29);i.rotation.x=q*-0.35})}
function bike(x,z,rot,c){var g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);
  [-0.55,0.55].forEach(function(q){var w=M(new THREE.TorusGeometry(0.36,0.04,6,16),smat(0x22262b),q,0.4,0,g)});
  var a=box(0.06,0.06,1,c,0,0.62,0,g);a.rotation.y=Math.PI/2;var b=box(0.06,0.7,0.06,c,-0.2,0.7,0,g);b.rotation.z=0.3;var d=box(0.06,0.75,0.06,c,0.5,0.75,0,g);d.rotation.z=-0.3;
  box(0.3,0.06,0.14,0x22262b,-0.32,1.06,0,g);box(0.06,0.06,0.5,0x22262b,0.62,1.1,0,g)}
aframe(-25.4,-6.9,0x2f4a66);aframe(-8.6,-6.9,0x356148);
[0,1,2].forEach(function(i){var r=M(new THREE.TorusGeometry(0.45,0.05,6,12,Math.PI),smat(0x8a8f96),-32.4,0.05,-8-i*0.7);r.rotation.y=Math.PI/2});
bike(-32.4,-8.35,0.15,0xd2562f);bike(-32.4,-9.05,-0.1,0x4f7cac);
// bus stop
(function(){var x=-15,z=8.2;[-1.4,1.4].forEach(function(q){box(0.1,2.6,0.1,0x3a4048,x+q,1.3,z-0.7);box(0.1,2.6,0.1,0x3a4048,x+q,1.3,z+0.7)});
  box(3.2,0.12,1.8,0x3a4048,x,2.65,z);box(2.8,1.8,0.05,new THREE.MeshLambertMaterial({color:0x9fd4ea,transparent:true,opacity:0.45}),x,1.5,z+0.7,null,true);
  box(2.4,0.12,0.5,WOOD,x,0.6,z+0.3);box(0.1,0.6,0.4,0x3a4048,x-1,0.3,z+0.3);box(0.1,0.6,0.4,0x3a4048,x+1,0.3,z+0.3);
  cyl(0.05,0.05,3,6,0x8a8f96,x+2.2,1.5,z-0.9);box(0.7,0.7,0.06,0x2f5fa8,x+2.2,2.8,z-0.9);colliders.push({x:x,z:z,w:3,d:1.6})})();
// swing set
(function(){var x=-54.5,z=11.5;[-1.6,1.6].forEach(function(q){[-1,1].forEach(function(f){var l=cyl(0.07,0.07,3.3,6,0xd2562f,x+q,1.55,z+f*0.6);l.rotation.x=f*-0.36})});
  var t=cyl(0.07,0.07,3.4,6,0xd2562f,x,3.1,z);t.rotation.z=Math.PI/2;
  [-0.7,0.7].forEach(function(q){box(0.03,2.1,0.03,0x8a8f96,x+q-0.25,2.05,z);box(0.03,2.1,0.03,0x8a8f96,x+q+0.25,2.05,z);box(0.6,0.06,0.25,0x22262b,x+q,1,z)});
  colliders.push({x:x,z:z,w:3.4,d:1.6})})();
// birdhouse, logs, stumps, mushrooms, boulders
cyl(0.06,0.08,2.6,6,DARKWOOD,-10.8,1.3,21.5);box(0.6,0.55,0.5,0xe9dfc8,-10.8,2.85,21.5);roofOn(0.8,0.8,0.35,0xe9dfc8,0xa8463a,-10.8,3.12,21.5);ell(0.09,0.09,0.03,0x22262b,-10.8,2.9,21.76);
function logAt(x,z,rot){var l=cyl(0.35,0.4,2.6,9,BARK,x,0.38,z);l.rotation.z=Math.PI/2;l.rotation.y=rot;colliders.push({x:x,z:z,w:2,d:1})}
function stump(x,z){cyl(0.45,0.55,0.6,9,BARK,x,0.3,z);cyl(0.42,0.42,0.04,9,0xc9a876,x,0.61,z);
  [[0.8,0.3],[1,-0.2],[0.6,-0.6]].forEach(function(m,i){cyl(0.05,0.06,0.22,5,0xe9e6dc,x+m[0],0.11,z+m[1]);ell(0.16,0.09,0.16,i%2?0xc94f3a:0xb07a4a,x+m[0],0.25,z+m[1])})}
logAt(-10,-35,0.4);logAt(40,34,-0.5);logAt(-52,-36,1.1);stump(22,34);stump(-30,35);stump(54,12);
rock(-18,-35,1.6);rock(-16.8,-34.2,0.9);rock(33,-33,1.4);rock(10,36,1.3);rock(-44,33,1.5);rock(56,-25,1.2);
tree(-50.5,7.5,1,'trumpet');tree(-37.5,19.5,0.95,'trumpet');tree(-47,23,1.05,'poinciana');tree(31.5,12,0.8,'coco');


// ---------- the coast: a beach walk, sand, and the sea along the north edge of town ----------
(function(){var i,SAND=dark?0x8d8672:0xecdcb8;
  // sand: level where you can walk, then sloping under the water
  var sc=document.createElement('canvas');sc.width=sc.height=128;var g=sc.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,128,128);
  for(i=0;i<1600;i++){g.fillStyle=rnd()>0.5?'rgba(120,90,40,.07)':'rgba(255,255,255,.1)';g.fillRect(rnd()*128,rnd()*128,1+rnd()*2,1)}
  for(i=0;i<14;i++){g.strokeStyle='rgba(110,85,40,.05)';g.lineWidth=2;g.beginPath();var y=rnd()*128;g.moveTo(0,y);g.bezierCurveTo(40,y+6,90,y-6,128,y);g.stroke()}
  var st2=new THREE.CanvasTexture(sc);st2.wrapS=st2.wrapT=THREE.RepeatWrapping;st2.anisotropy=4;
  var prof=[[SHORE+0.1,0.03],[-41,0.03],[-47,-0.34],[-60,-1.2],[-300,-3]],P=[],N=[],U=[];
  for(i=0;i<prof.length-1;i++){var a=prof[i],b=prof[i+1];[[-320,a],[320,a],[320,b],[-320,a],[320,b],[-320,b]].forEach(function(q){P.push(q[0],q[1][1],q[1][0]);N.push(0,1,0);U.push(q[0]/5,q[1][0]/5)})}
  var sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));sg.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));sg.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  var sandM=detile(macro(new THREE.MeshStandardMaterial({color:SAND,map:st2,roughness:1,metalness:0,side:THREE.DoubleSide}))),sand=new THREE.Mesh(sg,sandM);
  if(!reduceData)surfLoad('sand',function(S){surfUse(sandM,S,2.2,2.2,0.45)});sand.receiveShadow=true;scene.add(sand);
  // the sea: turquoise in the shallows, deeper teal further out, mirroring the sky; small waves drift across it
  var wn=noiseNormal(256,3.2,6);wn.repeat.set(70,36);
  var wg=new THREE.PlaneGeometry(900,420,1,24),wp=wg.attributes.position,wc=new Float32Array(wp.count*3),c1=new THREE.Color(dark?0x1d5f6a:0x2fd0c8),c2=new THREE.Color(dark?0x0e2f42:0x145a8c),cc=new THREE.Color();
  for(i=0;i<wp.count;i++){var d=(210-wp.getY(i))/420;cc.copy(c1).lerp(c2,Math.min(1,Math.pow(d*7,0.7)));wc[i*3]=cc.r;wc[i*3+1]=cc.g;wc[i*3+2]=cc.b}
  wg.setAttribute('color',new THREE.BufferAttribute(wc,3));
  var wm=shiny(new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.13,metalness:0.1,envMap:ENV,envMapIntensity:1.15,normalMap:wn,normalScale:new THREE.Vector2(1.1,1.1)}),1.15);
  var sea=new THREE.Mesh(wg,wm);sea.rotation.x=-Math.PI/2;sea.position.set(0,-0.2,-42-210);sea.receiveShadow=true;scene.add(sea);
  // surf: two bands of foam that slide up the sand and back
  var fc=document.createElement('canvas');fc.width=256;fc.height=64;g=fc.getContext('2d');
  for(var x=0;x<256;x++){var e=30+9*Math.sin(x/256*6.283*3)+5*Math.sin(x/256*6.283*7+1),gr=g.createLinearGradient(0,e-26,0,e+8);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(0.75,'rgba(255,255,255,.75)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,0,1,64)}
  var foams=[0,1].map(function(k){var ft=new THREE.CanvasTexture(fc);ft.wrapS=THREE.RepeatWrapping;ft.repeat.set(26,1);ft.offset.x=k*0.37;
    var fm=new THREE.MeshBasicMaterial({map:ft,transparent:true,depthWrite:false,opacity:0.8}),f=new THREE.Mesh(new THREE.PlaneGeometry(640,3.2),fm);f.rotation.x=-Math.PI/2;f.renderOrder=2;scene.add(f);return f});
  critters.push(function(t){if(reduce)t=0;wn.offset.set(t*0.006,t*0.011);foams.forEach(function(f,k){var w=Math.sin(t*0.5+k*2.4);f.position.set(0,-0.17+k*0.01,-44.3-k*1.7+w*0.9);f.material.opacity=(night?0.25:0.5)*(0.55+0.45*w);f.material.map.offset.x=k*0.37+t*0.004*(k?1:-1)})});
  // beach walk: a coral-concrete path along the top of the sand, with a low kerb
  M(new THREE.BoxGeometry(STREETL,0.1,2.6),macro(tmat('pavers',WALK,172,1.2)),0,0.07,SHORE+1.5,null,true);box(STREETL,0.22,0.3,CURB,0,0.11,SHORE+0.05,null,true);
  for(i=-56;i<=56;i+=16)bench(i+4,SHORE+2.3,0);
  // sea oats on the low dune behind the kerb
  var oats=[];for(i=0;i<300;i++)oats.push([-110+rnd()*220,SHORE-0.5-rnd()*rnd()*2.6]);
  var d=new THREE.Object3D(),om=new THREE.InstancedMesh(new THREE.ConeGeometry(0.05,0.9,4),mat(dark?0x6f7a4a:0xb9b36a),oats.length*3);
  oats.forEach(function(o,k){for(var b=0;b<3;b++){d.position.set(o[0]+(b-1)*0.09,0.4,o[1]+(b%2)*0.08);d.rotation.set((b-1)*0.22,k,(b-1)*-0.26);d.scale.set(1,0.7+((k+b)%4)*0.18,1);d.updateMatrix();om.setMatrixAt(k*3+b,d.matrix)}});om.receiveShadow=true;scene.add(om);
  // lifeguard hut on stilts, in the town's pastels
  (function(x,z){var Mi=0x6fc4ae,Pk=0xe98aa0,Yl=0xeebb4a,WHITE=0xddd6c6;[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){cyl(0.07,0.07,1.5,6,WHITE,x+q[0]*1.1,0.75,z+q[1]*1)});
    box(3,0.12,2.8,WHITE,x,1.5,z);box(2.2,1.9,1.9,Mi,x,2.5,z-0.3);box(2.3,0.16,2,Pk,x,2.2,z-0.3);box(2.3,0.16,2,Yl,x,2.75,z-0.3);
    box(3.1,0.12,3,Pk,x,3.52,z-0.1);box(2.6,0.1,2.4,WHITE,x,3.62,z-0.1);box(0.9,1.1,0.05,0x8fd3e8,x,2.6,z+0.67);
    [-1.45,1.45].forEach(function(q){box(0.06,0.06,2.8,WHITE,x+q,2.3,z)});box(3,0.06,0.06,WHITE,x,2.3,z+1.37);[-1.45,0,1.45].forEach(function(q){box(0.06,0.8,0.06,WHITE,x+q,1.9,z+1.37)});
    var rp=box(1,0.08,2.4,WHITE,x,0.76,z-2.3);rp.rotation.x=-0.62;cyl(0.03,0.03,1.6,5,WHITE,x+1.2,4.4,z-0.9);box(0.6,0.4,0.03,0xd23c2f,x+1.52,4.95,z-0.9);
    colliders.push({x:x,z:z-0.6,w:3.2,d:4.6})})(9,-36.5);
  // umbrellas and loungers
  [[-44,-36.2,0xf7a8b8],[-33,-37.4,0x8fd3e8],[-12,-36.4,0xffd76a],[22,-37,0xf2845c],[36,-36,0x9fe0cf],[49,-37.3,0xf7a8b8]].forEach(function(u,k){var x=u[0],z=u[1];
    var pl=cyl(0.03,0.03,2.3,6,WHITE,x,1.15,z);pl.rotation.z=0.08;var cn=M(new THREE.ConeGeometry(1.25,0.45,12),smat(u[2]),x-0.09,2.3,z);cn.rotation.z=0.08;
    M(new THREE.ConeGeometry(1.27,0.1,12,1,true),smat(WHITE),x-0.08,2.1,z).rotation.z=0.08;
    [-0.9,0.9].forEach(function(q){box(0.6,0.07,1.6,WHITE,x+q,0.3,z+0.2);var bk=box(0.6,0.07,0.7,WHITE,x+q,0.52,z+1.2);bk.rotation.x=-0.75;box(0.5,0.02,1.1,u[2],x+q,0.345,z+0.1);
      [[-0.25,-0.5],[0.25,-0.5],[-0.25,0.8],[0.25,0.8]].forEach(function(l){box(0.04,0.28,0.04,WHITE,x+q+l[0],0.14,z+l[1])})});
    colliders.push({x:x,z:z+0.3,w:2.6,d:2})});
  // the posts of an old jetty, where pelicans sit
  function pelican(x,y,z,rot){var g2=new THREE.Group();g2.position.set(x,y,z);g2.rotation.y=rot;scene.add(g2);var B=0x8d8273,Wt=0xf1ede2;
    var Dk=0x5f574c;bodyTube([[0.2,-0.44,0.003,0.003,Dk],[0.2,-0.36,0.07,0.03,Dk],[0.2,-0.16,0.155,0.13,B],[0.21,0.03,0.17,0.16,B],[0.27,0.12,0.11,0.11,B],[0.38,0.14,0.058,0.058,Wt],[0.5,0.11,0.048,0.05,Wt],[0.59,0.14,0.062,0.062,0xf2e4a8],[0.6,0.21,0.045,0.04,Wt],[0.59,0.25,0.003,0.003,Wt]],B,null,g2,10);
    [-1,1].forEach(function(q){var w=ell(0.03,0.1,0.24,Dk,q*0.15,0.23,-0.06,g2);w.rotation.x=-0.12;ell(0.008,0.008,0.008,0x15181b,q*0.05,0.615,0.19,g2)});
    var bl=box(0.045,0.04,0.36,0xd9b25a,0,0.5,0.33,g2);bl.rotation.x=0.6;var po=ell(0.035,0.07,0.15,0xc98f4a,0,0.45,0.3,g2);po.rotation.x=0.6;
    [-0.06,0.06].forEach(function(q){cyl(0.015,0.015,0.1,4,0x4a4a48,q,0.03,0,g2)});return g2}
  [[27,-47.5,1.5],[29.4,-49.2,1.2],[31.2,-51.4,1.6],[26.2,-51,0.9],[32.8,-54,1.3],[28.6,-55,1],[-38,-48,1.3],[-36.4,-50.4,1.1]].forEach(function(q,k){
    cyl(0.14,0.16,q[2]+1.6,8,0x6b5a48,q[0],(q[2]-1.6)/2,q[1]);if(k%3===0)pelican(q[0],q[2],q[1],k*1.3+0.6)});
  // ---- seaside touches (Dec 8). Nothing here draws from the seeded random sequence. ----
  // a timber pier out over the water, with pelicans on its end posts
  (function(x){var z0=SHORE-2.4,z1=-70,L=z0-z1,Tm=0x8a6f52,Dk2=0x6b5a48;box(2.8,0.14,L,Tm,x,1.15,(z0+z1)/2);
    for(var z=z0-0.6;z>z1;z-=4.2)[-1,1].forEach(function(q){cyl(0.13,0.15,3.6,7,Dk2,x+q*1.3,-0.1,z);cyl(0.05,0.05,0.95,5,Dk2,x+q*1.36,1.68,z)});
    [-1,1].forEach(function(q){box(0.07,0.07,L,Dk2,x+q*1.36,2.12,(z0+z1)/2);box(0.05,0.05,L,Dk2,x+q*1.36,1.68,(z0+z1)/2)});
    for(var k=0;k<4;k++)box(2.6,0.14,0.42,Tm,x,1.0-k*0.27,z0+0.3+k*0.42);
    box(4.6,0.14,4.6,Tm,x,1.15,z1);[[-2.2,-2.2],[2.2,-2.2],[-2.2,2.2],[2.2,2.2]].forEach(function(q){cyl(0.15,0.17,4.4,7,Dk2,x+q[0],0.1,z1+q[1])});
    pelican(x-2.2,2.3,z1-2.2,2.2);pelican(x+2.2,2.3,z1+2.2,-0.6);
    [[-1,z0-9],[1,z0-21]].forEach(function(q){cyl(0.04,0.04,2.2,5,0x3a4048,x+q[0]*1.36,3.2,q[1]);ball(0.14,glow(0xffe2a0),x+q[0]*1.36,4.35,q[1])});
    // you can walk out along it (Paige, Dec 9): the rails are the obstacles, the deck is open. See PIER in the route-finding code.
    [-1,1].forEach(function(q){colliders.push({x:x+q*1.55,z:(z0-0.2+(z1+2.3))/2,w:0.1,d:(z0-0.2)-(z1+2.3)})})})(-22);
  (function(x,z){var b=cyl(0.09,0.09,0.3,10,0x4f9a7a,x,0.1,z);b.rotation.z=1.25;var n=cyl(0.035,0.06,0.14,8,0x4f9a7a,x-0.2,0.17,z);n.rotation.z=1.25;cyl(0.04,0.04,0.05,8,0xb08a5a,x-0.28,0.2,z).rotation.z=1.25;box(0.16,0.012,0.1,0xf3ead6,x+0.02,0.1,z+0.04)})(38,-39.3);   // a bottle with a note in it (see eggTick)
  EGGPEL=pelican(0,-40,0,0);(MOVERS=MOVERS||[]).push(EGGPEL);   // the pelican that lands by a bench (see eggTick)
  // a marker buoy, and a lighthouse on the point far down the coast
  cyl(0.45,0.6,0.5,10,0xd23c2f,6,-0.05,-63);cyl(0.1,0.3,1.3,8,0xd23c2f,6,0.8,-63);ball(0.12,glow(0xffe08a),6,1.55,-63);
  (function(x,z){ell(9,2.2,7,0x7d7a74,x,-0.6,z);ell(5,1.6,4,0x8a877f,x+5,-0.5,z+3);cyl(1.25,1.9,11,16,0xf3efe6,x,6.6,z);cyl(1.62,1.72,2.2,16,0xd23c2f,x,5.2,z);
    cyl(1.7,1.7,0.22,16,0x3a4048,x,12.2,z);cyl(0.9,0.9,1.5,10,glow(0xfff0b0),x,13.05,z);M(new THREE.ConeGeometry(1.25,1.1,10),smat(0xd23c2f),x,14.35,z);box(0.7,1.4,0.1,0x3a4048,x,1.9,z+1.86)})(104,-63);
  // beach kiosk with two café tables, on the sand side of the beach walk
  (function(x,z){var Mi=0x6fc4ae,Pk=0xe98aa0,Cr=0xf3ead6;box(2.6,1.05,1.9,Mi,x,0.55,z);box(2.7,0.1,2.1,Cr,x,1.12,z);[[-1.2,-0.85],[1.2,-0.85],[-1.2,0.85],[1.2,0.85]].forEach(function(q){box(0.1,1.2,0.1,Cr,x+q[0],1.75,z+q[1])});
    box(2.5,1.2,0.08,Mi,x,1.75,z-0.9);for(var k=0;k<7;k++)box(0.44,0.12,2.9,k%2?Cr:Pk,x-1.32+k*0.44,2.42,z).rotation.z=0;box(3.1,0.06,2.92,Cr,x,2.34,z);
    cyl(0.16,0.02,0.4,8,0xe8c79a,x-0.7,2.75,z+1.2);ball(0.2,0xf7a8b8,x-0.7,3.05,z+1.2);ball(0.17,0xfff3d9,x-0.7,3.28,z+1.2);
    colliders.push({x:x,z:z,w:2.8,d:2.2});
    [[x+3.4,z-0.9,Pk],[x-3.5,z+0.1,0x8fd3e8]].forEach(function(t){cyl(0.5,0.5,0.05,12,Cr,t[0],0.8,t[1]);cyl(0.04,0.04,0.78,6,0x8a8f96,t[0],0.4,t[1]);cyl(0.25,0.25,0.03,10,0x8a8f96,t[0],0.04,t[1]);
      [-1,1].forEach(function(q){box(0.4,0.05,0.4,t[2],t[0]+q*0.78,0.5,t[1]);box(0.05,0.5,0.4,t[2],t[0]+q*0.96,0.76,t[1]);[[-0.16,-0.16],[0.16,-0.16],[-0.16,0.16],[0.16,0.16]].forEach(function(l){box(0.04,0.5,0.04,0x8a8f96,t[0]+q*0.78+l[0],0.25,t[1]+l[1])})});
      colliders.push({x:t[0],z:t[1],w:2.1,d:1})})})(-8,-33.6);
  // surfboards in a rack, an outdoor shower, towels, a volleyball net and a sandcastle
  (function(x,z){[-1.1,1.1].forEach(function(q){box(0.1,1.3,0.1,0x8a6f52,x+q,0.65,z)});box(2.4,0.1,0.1,0x8a6f52,x,1.25,z);box(2.4,0.1,0.3,0x8a6f52,x,0.1,z+0.2);
    [0xf2845c,0x8fd3e8,0xffd76a,0xf7a8b8].forEach(function(c,i){var b=ell(0.26,1.05,0.045,c,x-0.8+i*0.54,1.1,z+0.2);b.rotation.x=-0.13;ell(0.03,1.0,0.05,0xfbfaf5,x-0.8+i*0.54,1.1,z+0.215).rotation.x=-0.13});
    colliders.push({x:x,z:z+0.1,w:2.6,d:0.7})})(13,-33.4);
  (function(x,z){box(0.9,0.08,0.9,0xc9c2b4,x,0.06,z);cyl(0.05,0.05,2.3,6,0xb8bcc0,x,1.15,z);var a=cyl(0.035,0.035,0.4,6,0xb8bcc0,x,2.26,z+0.18);a.rotation.x=Math.PI/2;cyl(0.1,0.06,0.08,8,0xb8bcc0,x,2.2,z+0.38);colliders.push({x:x,z:z,w:0.5,d:0.5})})(5,-33.1);
  [[-27,-38.2,0xf2845c,0.3],[-4,-39,0x8fd3e8,-0.2],[16,-38.8,0xf7a8b8,0.5],[43,-39.2,0xffd76a,-0.4]].forEach(function(t){var b=box(1,0.03,1.9,t[2],t[0],0.05,t[1]);b.rotation.y=t[3];var c=box(0.2,0.031,1.9,0xfbfaf5,t[0],0.052,t[1]);c.rotation.y=t[3]});
  (function(x,z){[-3.4,3.4].forEach(function(q){cyl(0.06,0.06,2.5,6,0xf3efe6,x+q,1.25,z)});box(6.8,0.07,0.03,0xf3efe6,x,2.42,z);box(6.8,0.05,0.03,0xf3efe6,x,1.5,z);
    var nm=new THREE.MeshLambertMaterial({color:0xfbfaf5,transparent:true,opacity:0.4,side:THREE.DoubleSide});var n=new THREE.Mesh(new THREE.PlaneGeometry(6.8,0.9),nm);n.position.set(x,1.96,z);scene.add(n);
    ball(0.2,0xfbfaf5,x+1.7,0.22,z+1.6);colliders.push({x:x,z:z,w:7,d:0.3})})(29.5,-39);
  (function(x,z){cyl(0.55,0.75,0.45,10,0xe0c896,x,0.22,z);cyl(0.3,0.4,0.4,8,0xe0c896,x,0.62,z);M(new THREE.ConeGeometry(0.3,0.3,8),smat(0xe0c896),x,0.96,z);
    [[-0.6,0.3],[0.6,0.3],[0,-0.65]].forEach(function(q){cyl(0.16,0.2,0.5,7,0xe0c896,x+q[0],0.25,z+q[1]);M(new THREE.ConeGeometry(0.17,0.2,7),smat(0xe0c896),x+q[0],0.6,z+q[1])});
    cyl(0.01,0.01,0.3,4,0x8a6f52,x,1.2,z);box(0.16,0.1,0.01,0xd23c2f,x+0.08,1.3,z);box(0.3,0.3,0.34,0xd2562f,x+1,0.17,z+0.5);cyl(0.02,0.02,0.6,4,0x2f5fa8,x+1.3,0.08,z-0.2).rotation.z=1.4})(-6.4,-38);
  // coconut palms leaning over the sand
  [[-52,-33],[-41,-34.6],[-27,-33.4],[-15.5,-34.2],[-2,-33],[16,-34],[28.5,-33.2],[42,-34.4],[55,-33.4],[-47,-32.4],[38,-32.6],[2.5,-35.2]].forEach(function(q,k){tree(q[0],q[1],0.9+(k%4)*0.15,'coco')});
  // bougainvillea spilling over the kerb here and there
  [[-34,0xe0409a],[-6,0xf0558c],[19,0xe0409a],[45,0xff7a45]].forEach(function(q){blob(0.7,q[1],q[0],0.45,SHORE+0.4,null,0.7,1.5);blob(0.5,q[1],q[0]+1.1,0.35,SHORE+0.3,null,0.7,1.3);blob(0.45,leaf(),q[0]-1,0.3,SHORE+0.5,null,0.7,1.2)});
})();

// Past the last stops the town carries on: plain pastel buildings, hedges, palms and street lamps, fading into the haze.
(function(){var COL=[0xf2a9bd,0xbfe6cf,0xf6e7c1,0xf6b79c,0xc9b8ee,0x9fd6e0,0xf7d9bd],k=0;
  [-1,1].forEach(function(sx){for(var x=70;x<=170;x+=12.5)[-1,1].forEach(function(sz){k++;var w=7+(k%3)*1.5,h=4+(k*7%4)*1.1,d=7,cx=sx*(x+(k%2)*1.5),cz=sz*13.2,c=COL[k%COL.length];
    box(w,h,d,c,cx,h/2,cz);box(w+0.3,0.3,d+0.3,WHITE,cx,h+0.15,cz);box(w+0.12,0.18,d+0.12,WHITE,cx,h*0.52,cz);box(w*0.62,0.5,d*0.7,c,cx,h+0.55,cz);
    for(var i=-1;i<=1;i++){box(1.1,1.2,0.08,0x7fb4c8,cx+i*w*0.3,h*0.28+0.4,cz-sz*(d/2+0.02));if(h>5)box(1.1,1.1,0.08,0x7fb4c8,cx+i*w*0.3,h*0.76,cz-sz*(d/2+0.02))}
    hedgeBox(w+2,0.9,0.8,cx,0.45,sz*7.2);
    if(k%2)tree(cx+w/2+2.2,sz*(8.5+(k%3)),0.9+(k%4)*0.15,k%4?'royal':'coco')})});
  [-158,-134,-110,-86,-68,68,86,110,134,158].forEach(function(x,i){var q=i%2?1:-1,z=q*5.75;cyl(0.1,0.16,5,8,0x3a4048,x,2.5,z);box(0.12,0.12,1.5,0x3a4048,x,4.95,z-q*0.7);box(0.5,0.16,0.7,0x3a4048,x,4.9,z-q*1.5)});
})();

// The ends of the walk: a town gateway at each end of the street. Two stepped pylons carry a slim beam over the road (cars
// drive through), a planter closes the pavement and a low planted wall runs out to the lawns and the beach, so the place you
// can walk has a made edge instead of an invisible one.
(function(){var CREAM=0xf6e7c1,CORAL=0xf2a08a,TEAL=0x5fbfb5,LAMP=glow(0xfff0c8);
  [-1,1].forEach(function(sx){var x=sx*61.5;
    [-1,1].forEach(function(sz){var z=sz*6.9;
      box(1.9,0.5,1.9,0xd9cdb0,x,0.25,z);box(1.5,4.6,1.5,CREAM,x,2.8,z);box(1.1,1.5,1.1,CREAM,x,5.6,z);box(0.7,1,0.7,CREAM,x,6.7,z);
      [-1,1].forEach(function(q){box(0.2,4.2,1.62,CORAL,x+q*0.42,2.8,z);box(1.62,4.2,0.2,CORAL,x,2.8,z+q*0.42)});            // flutes
      box(1.62,0.22,1.62,TEAL,x,5.0,z);box(1.22,0.16,1.22,TEAL,x,6.3,z);box(0.82,0.12,0.82,TEAL,x,7.2,z);
      ball(0.3,LAMP,x,7.52,z);
      box(0.9,0.5,2.3,0xd9cdb0,x,0.45,sz*4.75);hedgeBox(0.8,0.75,2.1,x,0.98,sz*4.75);                                       // planter across the pavement
      var z1=sz>0?40:-30.5,len=Math.abs(z1-z)-0.95,zc=z+sz*(0.95+len/2);
      box(0.5,1.05,len,CREAM,x,0.52,zc);box(0.66,0.12,len+0.1,0xd9cdb0,x,1.1,zc);hedgeBox(0.9,0.8,len,x+sx*0.75,0.4,zc);        // low wall with a hedge behind it
      for(var k=1;k*7<len;k++)box(0.62,1.35,0.62,CORAL,x,0.67,z+sz*(0.95+k*7))});
    box(0.5,0.42,12.4,CREAM,x,5.55,0);box(0.56,0.12,12.6,TEAL,x,5.82,0);box(0.56,0.1,12.6,TEAL,x,5.3,0);                     // beam over the road
    [-1,0,1].forEach(function(q){box(0.6,0.6-Math.abs(q)*0.18,1.4-Math.abs(q)*0.3,CORAL,x,6.15-Math.abs(q)*0.09,q*1.5)})});
})();

var preDeer=scene.children.length;
// wading birds: great egrets (white) and a great blue heron; they dip their heads to feed
// Shared bird parts: a smooth body turned from a profile, a neck or tail that tapers along a curve, a leg bone between two points and a shaped wing.
function bmat(c){return bmat[c]||(bmat[c]=new THREE.MeshLambertMaterial({color:c,side:THREE.DoubleSide}))}
function spindle(prof,c,x,y,z,parent,seg){var g=new THREE.LatheGeometry(prof.map(function(p){return new THREE.Vector2(p[0],p[1])}),seg||12);g.rotateX(Math.PI/2);return M(g,bmat(c),x,y,z,parent)}
function taperTube(pts,rad,seg,c,parent){var cv=new THREE.CatmullRomCurve3(pts.map(function(p){return new THREE.Vector3(p[0],p[1],p[2])})),n=pts.length*4,P=[],N=[],U=[],I=[],fr=cv.computeFrenetFrames(n,false),i,j;
  for(i=0;i<=n;i++){var t=i/n,p=cv.getPointAt(t),ri=Math.min(t*(rad.length-1),rad.length-1.001),r0=Math.floor(ri),r=rad[r0]+(rad[r0+1]-rad[r0])*(ri-r0),A=fr.normals[i],B=fr.binormals[i];
    for(j=0;j<=seg;j++){var a=j/seg*6.2832,ca=Math.cos(a),sa=Math.sin(a),nx=ca*A.x+sa*B.x,ny=ca*A.y+sa*B.y,nz=ca*A.z+sa*B.z;P.push(p.x+nx*r,p.y+ny*r,p.z+nz*r);N.push(nx,ny,nz);U.push(j/seg,t)}}
  for(i=0;i<n;i++)for(j=0;j<seg;j++){var a0=i*(seg+1)+j,b0=a0+seg+1;I.push(a0,a0+1,b0,b0,a0+1,b0+1)}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return M(g,bmat(c),0,0,0,parent)}
// One smooth skin for an animal's body: oval cross-sections (half-width, half-height) set along a spine that runs through the centre plane, from tail to nose.
// pts: [height, forward, half-width, half-height, colour (optional)]; belly: a lighter colour for the underside, chest and chin.
function bodyTube(pts,c,belly,parent,seg){seg=seg||10;var V3=THREE.Vector3,n=(pts.length-1)*4,P=[],N=[],C=[],I=[],i,j,k;
  var cv=new THREE.CatmullRomCurve3(pts.map(function(p){return new V3(0,p[0],p[1])}),false,'centripetal'),rc=new THREE.CatmullRomCurve3(pts.map(function(p,q){return new V3(p[2],p[3],q)}),false,'centripetal');
  var cols=pts.map(function(p){return new THREE.Color(p[4]!=null?p[4]:c)}),bc=belly!=null?new THREE.Color(belly):null,cc=new THREE.Color();
  for(i=0;i<=n;i++){var t=i/n,p=cv.getPoint(t),tg=cv.getTangent(t),r=rc.getPoint(t),rx=Math.max(0.0005,r.x),ry=Math.max(0.0005,r.y),uy=tg.z,uz=-tg.y,f=Math.min(t*(pts.length-1),pts.length-1.001),k0=Math.floor(f);
    for(j=0;j<=seg;j++){var a=j/seg*6.2832,ca=Math.cos(a),sa=Math.sin(a),nx=ca/rx,nu=sa/ry,nl=Math.sqrt(nx*nx+nu*nu);P.push(ca*rx,p.y+uy*sa*ry,p.z+uz*sa*ry);N.push(nx/nl,uy*nu/nl,uz*nu/nl);
      cc.copy(cols[k0]).lerp(cols[k0+1],f-k0);if(bc){var w=Math.max(0,Math.min(1,(-sa-0.25)/0.45));cc.lerp(bc,w*w*(3-2*w))}C.push(cc.r,cc.g,cc.b)}}
  for(i=0;i<n;i++)for(j=0;j<seg;j++){var a0=i*(seg+1)+j,b0=a0+seg+1;I.push(a0,a0+1,b0,b0,a0+1,b0+1)}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return M(g,bodyTube.m||(bodyTube.m=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})),0,0,0,parent)}
// Modelled animals (assets/models/animals, built by design-src/animals.py): one smooth mesh on a small skeleton. Each animal in town gets its own copy,
// its coat coloured from the model's masks (red = dark markings, green = pale underside), and the page moves its bones. Until a model has
// loaded, or if it fails to, the simple shape built in code stays.
var ANIMALBUF={},AX=new THREE.Vector3(1,0,0),AY=new THREE.Vector3(0,1,0),AZ=new THREE.Vector3(0,0,1),AV=new THREE.Vector3(),AQ=new THREE.Quaternion(),AQ2=new THREE.Quaternion();
function animal(name,coat,pale,mats,done,mark2,mark3){(ANIMALBUF[name]||(ANIMALBUF[name]=gltfReady().then(function(){return fetch('/assets/models/animals/'+name+'.glb')}).then(function(r){if(!r.ok)throw new Error(name);return r.arrayBuffer()})))
  .then(function(buf){var L=new THREE.GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);L.parse(buf.slice(0),'',function(gl){var root=gl.scene,C=new THREE.Color(coat),P=new THREE.Color(pale),M2=new THREE.Color(mark2!=null?mark2:coat),M3=new THREE.Color(mark3!=null?mark3:coat),cc=new THREE.Color(),rig={};
    root.traverse(function(o){if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false;var nm=o.material.name;
      if(nm==='fur'){var ca=o.geometry.attributes.color,k=ca.array instanceof Uint8Array?255:ca.array instanceof Uint16Array?65535:1,n=ca.count,out=new Float32Array(n*3);
        for(var i=0;i<n;i++){var dk=ca.getX(i)/k,pl=ca.getY(i)/k,m2=ca.getZ(i)/k,m3=ca.itemSize>3?1-ca.getW(i)/k:0;cc.copy(C).lerp(M3,m3).lerp(M2,m2).multiplyScalar(1-0.42*dk).lerp(P,pl);out[i*3]=cc.r;out[i*3+1]=cc.g;out[i*3+2]=cc.b}
        o.geometry.setAttribute('color',new THREE.BufferAttribute(out,3));o.material=new THREE.MeshLambertMaterial({vertexColors:true,skinning:true})}
      else o.material=new THREE.MeshLambertMaterial({color:mats[nm]!=null?mats[nm]:0x888888,skinning:true})});
    root.updateMatrixWorld(true);var inv=new THREE.Quaternion();root.getWorldQuaternion(inv);inv.invert();
    root.traverse(function(o){if(o.isBone){var pq=new THREE.Quaternion();o.parent.getWorldQuaternion(pq);pq.premultiply(inv);rig[o.name]={b:o,rest:o.quaternion.clone(),pi:pq.invert()}}});
    done(root,rig)},function(e){console.warn('Animal '+name,e)})}).catch(function(e){console.warn('Animal '+name,e)})}
// (the masks: red = dark markings, green = pale, blue = a second marking colour, alpha upside down = a third)
// turn a bone away from its resting pose about the animal's own axes: x = nod (positive swings a leg back or a head down), y = turn, z = roll
function bend(r,x,y,z){if(!r)return;AQ.set(0,0,0,1);if(y){AV.copy(AY).applyQuaternion(r.pi);AQ.multiply(AQ2.setFromAxisAngle(AV,y))}if(x){AV.copy(AX).applyQuaternion(r.pi);AQ.multiply(AQ2.setFromAxisAngle(AV,x))}
  if(z){AV.copy(AZ).applyQuaternion(r.pi);AQ.multiply(AQ2.setFromAxisAngle(AV,z))}r.b.quaternion.copy(AQ).multiply(r.rest)}
function limb(a,b,r,c,parent){var va=new THREE.Vector3(a[0],a[1],a[2]),vb=new THREE.Vector3(b[0],b[1],b[2]),m=cyl(r*0.8,r,va.distanceTo(vb),5,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,parent,true);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vb.sub(va).normalize());return m}
// a wing lying flat, root at the origin, reaching out along +x with its leading edge towards +z; tip: a pointed, swept outer wing with feathered trailing edge
function wingGeo(span,chord,tip){var s=new THREE.Shape(),c=chord;
  if(tip){s.moveTo(0,c*0.46);s.quadraticCurveTo(span*0.6,c*0.5,span,-c*0.34);s.quadraticCurveTo(span*0.86,-c*0.4,span*0.74,-c*0.3);s.quadraticCurveTo(span*0.66,-c*0.5,span*0.5,-c*0.36);s.quadraticCurveTo(span*0.4,-c*0.52,span*0.25,-c*0.4);s.quadraticCurveTo(span*0.15,-c*0.5,0,-c*0.44)}
  else{s.moveTo(0,c*0.42);s.quadraticCurveTo(span*0.5,c*0.56,span,c*0.46);s.lineTo(span,-c*0.44);s.quadraticCurveTo(span*0.75,-c*0.56,span*0.5,-c*0.46);s.quadraticCurveTo(span*0.25,-c*0.58,0,-c*0.4)}
  var g=new THREE.ShapeGeometry(s,5);g.rotateX(Math.PI/2);return g}
function wing(q,inner,outer,chord,c,tipC,parent){var a=new THREE.Group();parent.add(a);var m=M(wingGeo(inner,chord,false),bmat(c),0,0,0,a,true);m.scale.x=q;
  var o=new THREE.Group();o.position.x=q*inner;a.add(o);var m2=M(wingGeo(outer,chord*0.92,true),bmat(tipC),0,0,0,o,true);m2.scale.x=q;a.userData.out=o;return a}
function wader(x,z,rot,k,blue){var g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;g.scale.set(k,k,k);scene.add(g);var C=blue?0x7d8fa3:0xf6f4ee,C2=blue?0x55667a:0xe6e2d6,Lg=blue?0x6b6a52:0x23262a,Bl=blue?0xd9a441:0xf2b632;
  var bd=spindle([[0,-0.46],[0.028,-0.42],[0.07,-0.3],[0.118,-0.12],[0.138,0.05],[0.122,0.19],[0.075,0.29],[0,0.33]],C,0,0.75,0,g);bd.scale.x=0.86;bd.rotation.x=-0.16;
  [-1,1].forEach(function(q){var w=ell(0.03,0.085,0.25,C2,q*0.105,0.77,-0.08,g);w.rotation.x=-0.2;w.rotation.z=q*0.12;                      // folded wings and their dark tips
    var tp=ell(0.014,0.035,0.13,blue?0x2f3a47:C2,q*0.07,0.7,-0.34,g);tp.rotation.x=-0.3;
    limb([q*0.05,0.66,-0.03],[q*0.05,0.34,-0.07],0.013,Lg,g);limb([q*0.05,0.34,-0.07],[q*0.05,0.012,0],0.011,Lg,g);ell(0.016,0.016,0.016,Lg,q*0.05,0.34,-0.07,g,true);
    [[-0.035,0.085],[0,0.1],[0.035,0.085],[0,-0.05]].forEach(function(t){limb([q*0.05,0.012,0],[q*0.05+t[0],0.006,t[1]],0.006,Lg,g)})});
  var nk=new THREE.Group();nk.position.set(0,0.78,0.22);g.add(nk);
  taperTube([[0,-0.06,-0.04],[0,0.08,0.1],[0,0.25,0.1],[0,0.42,0.02],[0,0.56,0.04]],[0.058,0.04,0.028,0.023,0.026],8,C,nk);
  ell(0.03,0.032,0.058,C,0,0.585,0.07,nk);if(blue)ell(0.026,0.012,0.08,0x2b3440,0,0.612,0.03,nk);
  var b=M(new THREE.ConeGeometry(0.014,0.2,6),smat(Bl),0,0.578,0.22,nk);b.rotation.x=Math.PI/2;
  [-1,1].forEach(function(q){ell(0.007,0.007,0.007,0x15181b,q*0.027,0.593,0.095,nk)});
  var ph=rnd()*6,W=[-1,1].map(function(q){var w=wing(q,0.5,0.46,0.34,C,blue?0x4f5f72:C,g);w.position.set(q*0.08,0.82,0.02);w.visible=false;return w});
  // They take off when you walk up to them, circle out of reach, and come back to the same spot once you have moved away.
  var fly=0,ft=0,dir=[0,-1],FH=6.5,A=[x,z];
  critters.push(function(t,dt){var d=Math.hypot(st.x-x,st.z-z),e,p,a;
    if(!fly){var c=Math.sin(t*0.4+ph);nk.rotation.x=c>0.35?Math.min(1.5,(c-0.35)*3.2):0;
      if(d<5.5){var ax=x-st.x,az=z-st.z;if(z<SHORE)az=-Math.abs(az)-3;var l=Math.hypot(ax,az)||1;dir=[ax/l,az/l];A=[x+dir[0]*16+5,z+dir[1]*16];fly=1;ft=0;W.forEach(function(w){w.visible=true});nk.rotation.x=0.9}return}
    ft+=dt;var f=Math.sin(t*7+ph)*0.75,f2=Math.sin(t*7+ph-0.9)*0.55;W[0].rotation.z=-f;W[1].rotation.z=f;W[0].userData.out.rotation.z=-f2;W[1].userData.out.rotation.z=f2;
    if(fly===1){p=Math.min(1,ft/3.2);e=p*p*(3-2*p);g.position.set(x+(A[0]-x)*e,FH*Math.sin(e*Math.PI/2),z+(A[1]-z)*e);g.rotation.y=Math.atan2(A[0]-x,A[1]-z);if(p>=1){fly=2;ft=0}}
    else if(fly===2){a=ft*0.7;g.position.set(A[0]-5+Math.cos(a)*5,FH+Math.sin(ft)*0.4,A[1]+Math.sin(a)*5);g.rotation.y=Math.atan2(-Math.sin(a),Math.cos(a));if(ft>5&&d>11&&Math.cos(a)>0.985){fly=3;ft=0}}
    else{p=Math.min(1,ft/3.6);e=p*p*(3-2*p);g.position.set(A[0]+(x-A[0])*e,FH*Math.cos(e*Math.PI/2),A[1]+(z-A[1])*e);g.rotation.y=Math.atan2(x-A[0],z-A[1]);
      if(p>=1){fly=0;g.position.set(x,0,z);g.rotation.y=rot;W.forEach(function(w){w.visible=false})}}});
}
wader(-22,-39.4,2.6,1,false);wader(-19.6,-40.1,-2.9,0.9,false);wader(39.3,20.2,1.4,1.25,true);wader(33,-39.8,3.4,1,false);

var DEER=scene.children.slice(preDeer);
// more trees: woods around the edge of town, clear of buildings and gardens
function scatter(n,x0,x1,z0,z1){for(var i=0,tries=0;i<n&&tries<n*8;tries++){var x=x0+rnd()*(x1-x0),z=z0+rnd()*(z1-z0);
  if(!free(x,z,3.2))continue;tree(x,z,0.85+rnd()*0.7,rnd()>0.42?1:0);i++;if(rnd()>0.6)TUFTS.push([x+1.2,z+0.8],[x-1,z+1.1],[x+0.3,z-1.3])}}
scatter(7,-58,58,-28.5,-24);scatter(14,-58,58,27,40);scatter(3,-58,-51,-12,-7);scatter(4,50,58,-12,-7);scatter(2,-58,-52,16,24);
// Planting (Paige, Dec 8): the leafy, flowering trees are gathered into a garden round Fountain Park; the rest of town keeps palms and
// sea grape, with saw palmetto and agave, the other things that grow on this kind of coast. Its own random numbers, so nothing else moves.
(function(){var keep=seed,r=90210;function R(){r=(r*9301+49297)%233280;return r/233280}seed=4243;
  tree(-52,-9,1.05,'coco');tree(-40.4,24.4,0.95,'jacaranda');tree(-52.6,21.6,0.9,'gold');tree(-36.4,14.4,0.8,'jacaranda');
  bush(-48.6,19.2,0.9,1);bush(-39.4,9.4,0.8,3);bush(-49.6,12.2,0.75,0);bush(-40.2,18.4,0.8,4);
  M(new THREE.BoxGeometry(1.5,0.1,4),tmat('pavers',WALK,1,2.7),-41.8,0.06,19.5,null,true);M(new THREE.BoxGeometry(5.2,0.1,2),tmat('pavers',WALK,3.5,1.35),-43.6,0.06,22.3,null,true);bench(-44.2,22.8,Math.PI);bed(-45.4,20.3,2.4,1);bed(-39.3,21,2.4,3);
  [[-29,-31.2,0.9],[-8,-31.6,1],[9,-31.4,0.95],[24,-31.8,0.9],[47,-31.3,1],[-36,-31.5,0.85]].forEach(function(q){tree(q[0],q[1],q[2],'grape')});
  // saw palmetto: a low clump of pleated fans on short stalks
  var fan=(function(){var n=11,P=[],U=[],i;function tri(a,b,c){[a,b,c,a,c,b].forEach(function(q){P.push(q[0],q[1],q[2]);U.push(q[3],q[4])})}
    for(i=0;i<n;i++){var a=-2+4*i/(n-1),sa=Math.sin(a),ca=Math.cos(a),L=0.82+0.18*Math.cos(a*0.8),w=0.085,u0=i*0.137,O=[0,0,0,u0,0.5],T=[sa*L,-0.16*L,ca*L,u0+0.3,0.5],ml=[sa*L*0.5-ca*w,0.05,ca*L*0.5+sa*w,u0+0.15,0.56],mr=[sa*L*0.5+ca*w,0.05,ca*L*0.5-sa*w,u0+0.15,0.44],md=[sa*L*0.5,-0.02,ca*L*0.5,u0+0.15,0.5];
      tri(O,ml,md);tri(O,md,mr);tri(ml,T,md);tri(md,T,mr)}
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.computeVertexNormals();return g})();
  var PG=dark?[0x4f7347,0x5c7f4a,0x476a44]:[0x5f9450,0x6ea356,0x558a4c],AG=dark?0x5d8478:0x79a898,spike=new THREE.ConeGeometry(0.085,1,4);spike.translate(0,0.5,0);
  function palmetto(x,z,k){var n=9+Math.floor(R()*3),i;for(i=0;i<n;i++){var a=i/n*6.283*1.62+R()*0.6,d=(0.1+R()*0.3)*k,h=(0.3+0.75*(i/n)+R()*0.2)*k,px=x+Math.sin(a)*d,pz=z+Math.cos(a)*d;
      var st=cyl(0.025*k,0.035*k,h,4,0x6b7a3e,px,h/2,pz,null,true);st.rotation.set(Math.cos(a)*0.25,0,-Math.sin(a)*0.25);
      var f=M(fan,lmat(PG[i%3]),px+Math.sin(a)*h*0.25,h,pz+Math.cos(a)*h*0.25);f.rotation.order='YXZ';f.rotation.set(1.15-0.75*(i/n)+R()*0.25,a,0);f.scale.setScalar((0.6+R()*0.2)*k)}
    colliders.push({x:x,z:z,w:0.9*k,d:0.9*k})}
  function agave(x,z,k){for(var i=0;i<11;i++){var a=i*2.399,t=0.25+0.95*(i/11),sp=M(spike,AG,x,0.02,z);sp.rotation.order='YXZ';sp.rotation.set(t,a,0);sp.scale.set(k*(1.5-0.5*t),k*(0.75+0.25*t),k*0.6)}
    colliders.push({x:x,z:z,w:0.8*k,d:0.8*k})}
  function sow(n,x0,x1,z0,z1,fn,k0){for(var i=0,tr=0;i<n&&tr<n*10;tr++){var x=x0+R()*(x1-x0),z=z0+R()*(z1-z0);if(!free(x,z,1.6))continue;fn(x,z,k0*(0.85+R()*0.4));i++}}
  sow(9,-58,58,-27.3,-23.5,palmetto,1.1);sow(11,-58,58,26.5,39,palmetto,1.15);sow(3,-58,-50,-12,-7,palmetto,1);sow(3,50,58,-12,-7,palmetto,1);
  sow(5,-58,58,-27.3,-24,agave,0.9);sow(6,-58,58,27,38,agave,0.95);sow(2,49,58,16,24,agave,0.9);
  [[-33.2,8.3],[-13.6,8.2],[19.6,8.4],[33.4,8.3],[-22.4,-8.4],[-11.6,-8.3],[26.4,-8.4],[43.6,-8.3]].forEach(function(q,i){var sg=q[1]>0?1:-1;[[0,0],[2,0.4],[-2,0.4],[2.2,1.6],[-2.2,1.6]].some(function(o){var x=q[0]+o[0],z=q[1]+sg*o[1];if(!free(x,z,1.25))return false;(i%3?palmetto:agave)(x,z,i%3?0.85:0.75);return true})});
  seed=keep})();
scatter(18,-80,80,43,58);scatter(8,-80,-62,-28,40);scatter(8,62,80,-28,40);
bush(-20,28,1,1);bush(24,-27,1.1,3);bush(-3,-28,1,0);bush(44,-28,1.2,3);bush(-34,34,1.1,2);
for(var gi=0;gi<420;gi++){var gx=-60+rnd()*120,gz=(rnd()>0.5?1:-1)*(22+rnd()*20);if(gz>-29&&free(gx,gz,0.5))TUFTS.push([gx,gz])}

// meadow flowers and grass tufts drawn as instanced meshes to keep the scene light
(function(){var d=new THREE.Object3D(),i;
  var stems=new THREE.InstancedMesh(stemGeo(),FLM,SPOTS.length);
  for(i=0;i<SPOTS.length;i++){var s=SPOTS[i];d.position.set(s[0],0,s[1]);d.scale.set(1,s[3],1);d.rotation.set(0,i*2.1,0);d.updateMatrix();stems.setMatrixAt(i,d.matrix)}scene.add(stems);
  for(var c=0;c<5;c++){var list=SPOTS.filter(function(s){return s[2]===c}),h=new THREE.InstancedMesh(bloomGeo(c),FLM,list.length);
    for(i=0;i<list.length;i++){var sc=1.05+((i*37)%10)*0.045;d.position.set(list[i][0],list[i][3],list[i][1]);d.rotation.set(Math.sin(i*1.7)*0.4,i*2.4,Math.cos(i*2.3)*0.4);d.scale.set(sc,sc,sc);d.updateMatrix();h.setMatrixAt(i,d.matrix)}scene.add(h)}
  // Grass: each clump is a dozen thin curved blades, dark at the root and lighter at the tip, that lean and move a little in the breeze.
  var gm=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  gm.onBeforeCompile=function(sh){sh.uniforms.uT=PALMU.uT;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float sway;uniform float uT;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*1.3+instanceMatrix[3].z*0.9;\n#else\nfloat ph=0.0;\n#endif\ntransformed.x+=sin(uT*1.7+ph)*0.05*sway;transformed.z+=cos(uT*1.3+ph*1.4)*0.035*sway;')
    .replace('#include <lights_lambert_vertex>','#include <lights_lambert_vertex>\n#ifdef DOUBLE_SIDED\nvLightBack=vLightFront;vIndirectBack=vIndirectFront;\n#endif')};   // both faces of a blade take the same light as the lawn
  function grassGeo(v){var P=[],N=[],C=[],S=[],r=v*7919+17;function R(){r=(r*9301+49297)%233280;return r/233280}
    for(var b=0;b<22;b++){var a=R()*6.283,rd=Math.sqrt(R())*0.17,bx=Math.cos(a)*rd,bz=Math.sin(a)*rd,hh=0.1+R()*0.2,w=0.012+R()*0.01,lean=0.05+R()*0.4,la=R()*6.283,dx=Math.cos(la),dz=Math.sin(la),g0=0.88+R()*0.24,dry=R()>0.88?0.4:0,pts=[],k;
      for(k=0;k<=3;k++){var t=k/3,cx=bx+dx*lean*hh*t*t*0.7,cz=bz+dz*lean*hh*t*t*0.7,y=hh*(t-0.22*lean*t*t),ww=w*(1-t*t*0.94);
        pts.push([[cx-dz*ww,y,cz+dx*ww],[cx+dz*ww,y,cz-dx*ww],t,[(0.2+0.2*t+dry*t*0.25)*g0,(0.47+0.25*t+dry*t*0.05)*g0,(0.13+0.1*t)*g0]])}
      for(k=0;k<3;k++){var A=pts[k],B=pts[k+1];[[A,0],[A,1],[B,1],[A,0],[B,1],[B,0]].forEach(function(q){var p=q[0][q[1]];P.push(p[0],p[1],p[2]);N.push(dx*0.25,0.95,dz*0.25);C.push(q[0][3][0],q[0][3][1],q[0][3][2]);S.push(q[0][2]*q[0][2])})}}
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('sway',new THREE.Float32BufferAttribute(S,1));return g}
  [0,1,2].forEach(function(k){var list=TUFTS.filter(function(q,j){var az=Math.abs(q[1]);return j%3===k&&j%5<3&&!(q[1]<SHORE+3.1)&&!(az>3.8&&az<7.3)}),NP=4,gg=grassGeo(k),na=gg.attributes.normal,g=new THREE.InstancedMesh(gg,gm,list.length*NP);var ca=gg.attributes.color;if(na)for(var ni=0;ni<na.count;ni++){na.setXYZ(ni,0,1,0);ca.setXYZ(ni,ca.getX(ni)*1.05,Math.min(1,ca.getY(ni)*1.3),ca.getZ(ni)*1.05)}   // blades take the lawn's light, so a tuft is never a dark patch
    
    for(i=0;i<list.length;i++)for(var b=0;b<NP;b++){var sc=0.8+((i*13+b*5)%9)*0.06,an=i*2.4+b*1.9,rr=b?0.16+((i+b*3)%5)*0.05:0;d.position.set(list[i][0]+rr*Math.cos(an),0,list[i][1]+rr*Math.sin(an));d.rotation.set(0,i*1.9+b*2,0);d.scale.set(sc,sc*(0.85+((i+b)%4)*0.1),sc);d.updateMatrix();g.setMatrixAt(i*NP+b,d.matrix)}
    g.receiveShadow=true;scene.add(g)});
})();

// ---------- street and seaside touches (Dec 8): crossing signals, street name signs, pay stations, newspaper boxes, a bus ----------
var MOVERS=MOVERS||[],SIG=[];
(function(){
  function label(text,w,h,bg,fg,font){var c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2+2);var t=new THREE.CanvasTexture(c);t.anisotropy=8;return new THREE.MeshLambertMaterial({map:t})}
  function blade(text,x,y,z,rot){var gm=new THREE.MeshLambertMaterial({color:0x1f6b45}),tm=label(text,320,64,'#1f6b45','#ffffff','700 40px '+SANS);
    var b=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.3,0.04),[gm,gm,gm,gm,tm,tm]);b.position.set(x,y,z);b.rotation.y=rot;scene.add(b)}
  function lampM(c){return new THREE.MeshBasicMaterial({color:c,transparent:true})}
  // One signal at each crossing. Traffic comes from the east, so the heads face east; a walk light faces each kerb.
  [-24,17].forEach(function(cx){var S={x:cx,red:0,k:0,L:[],W:[]};SIG.push(S);
    [-1,1].forEach(function(q){var px=cx+2.3,pz=q*4.4,G=0x2c3138;
      cyl(0.09,0.12,4.6,8,G,px,2.3,pz);cyl(0.2,0.24,0.3,8,G,px,0.15,pz);
      // walk light, facing across the street
      box(0.36,0.4,0.2,G,px,2.5,pz-q*0.16);var w=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.3,0.02),lampM(0xff5a3c));w.position.set(px,2.5,pz-q*0.27);scene.add(w);S.W.push(w);
      if(q<0){ // the arm and signal head over the lane, and the street names on the pole
        var arm=cyl(0.06,0.06,2.6,6,G,px,4.45,pz+1.3);arm.rotation.x=Math.PI/2;box(0.34,1.0,0.3,G,px,4.0,pz+2.4);box(0.5,1.16,0.04,0x15181b,px-0.17,4.0,pz+2.4);
        [0xff3b2f,0xffc23a,0x3fe07a].forEach(function(c,i){var l=new THREE.Mesh(new THREE.SphereGeometry(0.11,10,8),lampM(c));l.position.set(px+0.17,4.3-i*0.3,pz+2.4);scene.add(l);S.L.push(l)});
        // Dec 9: each blade hangs off the pole. Centred on it, the pole ran straight through the lettering.
        blade('Main St',px+0.9,3.5,pz,0);blade('Palm Ave',px,3.14,pz-0.9,Math.PI/2)}
      solid(px,pz,0.1,0.1)})});
  critters.push(function(t,dt){SIG.forEach(function(S){var on=Math.abs(st.x-S.x)<2.6&&Math.abs(st.z)<6.1;
    S.k=on?Math.min(1.6,S.k+dt):Math.max(0,S.k-dt*1.3);S.red=S.k>0.7?1:0;var amber=S.k>0.05&&S.k<=0.7;
    S.L[0].material.opacity=S.red?1:0.16;S.L[1].material.opacity=amber?1:0.16;S.L[2].material.opacity=(!S.red&&!amber)?1:0.16;
    S.W.forEach(function(w){w.material.color.setHex(S.red?0xeafff2:0xff5a3c)})})});
  // pay stations for the parking lane, and newspaper boxes, at the back edge of the south sidewalk
  var PS=label('P',64,64,'#2f5fa8','#ffffff','700 48px '+SANS);
  [-30,9,46].forEach(function(x){var z=5.78;box(0.34,1.25,0.26,0x3a4048,x,0.82,z);box(0.26,0.2,0.02,0x9fd4ea,x,1.2,z-0.14);box(0.14,0.06,0.02,0xe0b84a,x,0.98,z-0.14);
    cyl(0.03,0.03,2.3,6,0x8a8f96,x+0.5,1.15,z+0.04);var pb=new THREE.Mesh(new THREE.BoxGeometry(0.44,0.44,0.03),[PS.clone(),PS,PS,PS,PS,PS].map(function(m,i){return i>3?PS:new THREE.MeshLambertMaterial({color:0x2f5fa8})}));pb.position.set(x+0.5,2.5,z);scene.add(pb);solid(x+0.1,z,0.7,0.3)});
  [[-12.6,0xd2562f],[-11.95,0x2f5fa8],[33.2,0xe0b84a]].forEach(function(n){var x=n[0],z=5.74;box(0.5,0.62,0.42,n[1],x,0.86,z);box(0.4,0.3,0.02,0xdfe6ea,x,0.92,z-0.215);box(0.06,0.56,0.06,0x2c3138,x-0.18,0.28,z);box(0.06,0.56,0.06,0x2c3138,x+0.18,0.28,z);solid(x,z,0.5,0.4)});
  // The town bus: drives the street with the other traffic and waits at the stop by the garden.
  var g=new THREE.Group();g.position.set(110,0,-2.6);g.rotation.y=Math.PI/2;scene.add(g);MOVERS.push(g);g.userData.len=9;g.userData.bus=1;
  var Cr=paint(0xf3ead6),Te=paint(0x2f9a94),Dk=shiny(new THREE.MeshStandardMaterial({color:0x1f2a33,metalness:0.2,roughness:0.08,envMap:ENV,envMapIntensity:1}),1);
  box(2.4,1.25,8.9,Te,0,1.05,0,g);box(2.42,0.16,8.92,Cr,0,1.62,0,g);box(2.36,1.2,8.86,Cr,0,2.3,0,g);box(2.3,0.14,8.7,Cr,0,2.95,0,g);
  [-1,1].forEach(function(q){box(0.03,0.78,7.2,Dk,q*1.2,2.3,0.3,g)});box(2.1,0.95,0.03,Dk,0,2.22,-4.45,g);box(2.0,0.7,0.03,Dk,0,2.4,4.45,g);
  var ds=new THREE.Mesh(new THREE.PlaneGeometry(1.7,0.3),label('1  MAIN ST',256,48,'#15181b','#ffc23a','700 32px '+SANS));ds.material=new THREE.MeshBasicMaterial({map:ds.material.map});ds.position.set(0,2.78,-4.47);ds.rotation.y=Math.PI;g.add(ds);
  [-1,1].forEach(function(q){box(0.4,0.2,0.04,LENS,q*0.85,0.85,-4.46,g)});var tl=box(2.2,0.16,0.04,TAILON,0,0.9,4.46,g);g.userData.tail=tl;
  box(0.9,1.9,0.03,Dk,-1.2,1.55,-3.2,g).rotation.y=Math.PI/2;
  var wg=new THREE.CylinderGeometry(0.5,0.5,0.32,16);wg.rotateZ(Math.PI/2);var wm=smat(0x1b1d20);g.userData.wheels=[];
  [[-1.08,-2.9],[1.08,-2.9],[-1.08,2.7],[1.08,2.7]].forEach(function(w){var m=new THREE.Mesh(wg,wm);m.position.set(w[0],0.5,w[1]);m.castShadow=true;g.add(m);g.userData.wheels.push(m);
    var hb=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,0.34,10).rotateZ(Math.PI/2),smat(0xb8bcc0));m.add(hb)});
  g.traverse(function(m){if(m.isMesh){m.castShadow=true}});
  DRVS.push(g);
  var lap=0;critters.push(function(t,dt){var x=g.position.x;if(x>60)lap=0;if(!lap&&x<-45.6){lap=1;g.userData.dwell=6}if(g.userData.dwell>0&&x<-49)g.userData.dwell-=dt});
})();

// Everything built so far is still, apart from the driving car and the deer: merge still meshes that share a material
// into one mesh each, so the town draws in far fewer calls. Groups whose visibility or rotation changes
// (lifting roofs and walls, signs that turn to the camera) keep their own merged meshes. Clickable pieces merge per place;
// items (books, case files, plaques) stay separate because they grow on hover.
// Grass tufts: crossed blade cards dropped onto grass only (a ray finds the top surface; anything else there, like a path or a hedge, wins).
buildPalms();
(function grassTufts(){var t0=performance.now(),c=document.createElement('canvas');c.width=128;c.height=64;var g=c.getContext('2d'),i;
  for(i=0;i<46;i++){var x=4+rnd()*120,h=26+rnd()*36,lean=(rnd()-0.5)*22,w=2+rnd()*2.5,v=rnd();
    var gr=g.createLinearGradient(0,64,0,64-h);gr.addColorStop(0,'rgb('+Math.round(70+v*30)+','+Math.round(110+v*30)+',40)');gr.addColorStop(1,'rgb('+Math.round(160+v*50)+','+Math.round(200+v*30)+',90)');
    g.fillStyle=gr;g.beginPath();g.moveTo(x-w,64);g.quadraticCurveTo(x+lean*0.4,64-h*0.6,x+lean,64-h);g.quadraticCurveTo(x+lean*0.4+w*0.3,64-h*0.6,x+w,64);g.fill()}
  var tex=new THREE.CanvasTexture(c),geo=new THREE.BufferGeometry(),P=[],N=[],U=[];
  for(i=0;i<3;i++){var a=i*Math.PI/3,cx=Math.cos(a)*0.32,cz=Math.sin(a)*0.32,q=[[-1,0,0],[1,0,1],[1,1,1],[-1,0,0],[1,1,1],[-1,1,0]];
    q.forEach(function(v){P.push(cx*v[0],v[1]*0.36,cz*v[0]);N.push(0,1,0);U.push(v[2],v[1])})}
  geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  var m=new THREE.MeshLambertMaterial({map:tex,alphaTest:0.5,side:THREE.DoubleSide,color:dark?0x7a9a78:0xffffff});
  m.visible=false;   // Paige, Dec 8: from above these crossed cards read as star-shaped weeds, so they are not drawn. The blade clumps below stay. (The rest of this block still runs so the seeded layout of everything after it is unchanged.)
  m.onBeforeCompile=function(sh){sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vSteep;').replace('#include <lights_lambert_vertex>','#include <lights_lambert_vertex>\n#ifdef DOUBLE_SIDED\nvLightBack=vLightFront;vIndirectBack=vIndirectFront;\n#endif')
      .replace('#include <project_vertex>','#include <project_vertex>\n#ifdef USE_INSTANCING\nvec4 gwp=modelMatrix*instanceMatrix*vec4(transformed,1.0);\n#else\nvec4 gwp=modelMatrix*vec4(transformed,1.0);\n#endif\nvSteep=normalize(cameraPosition-gwp.xyz).y;');
    // seen from overhead, three crossed cards read as a dark star: they thin out and go as the view steepens
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vSteep;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{float sk=smoothstep(0.42,0.62,vSteep);vec2 sq=floor(gl_FragCoord.xy);if(sk>0.0&&fract(sin(dot(sq,vec2(12.9898,78.233)))*43758.5453)<sk)discard;}')};   // both faces take the lawn's light: a back face lit from below showed as a dark star
  // footprints in world space: grass tops, and anything at ground level that should keep the grass off (paths, beds, fences, walls, hedges)
  scene.updateMatrixWorld(true);var grassImg=canvasFor('grass'),G=[],O=[],bb=new THREE.Box3();
  scene.traverse(function(x){if(!x.isMesh||x.isInstancedMesh||!x.visible)return;var mm=Array.isArray(x.material)?x.material[2]||x.material[0]:x.material;
    if(!x.geometry.boundingBox)x.geometry.computeBoundingBox();bb.copy(x.geometry.boundingBox).applyMatrix4(x.matrixWorld);
    var r=[bb.min.x,bb.max.x,bb.min.z,bb.max.z,bb.max.y];if(mm&&mm.map&&mm.map.image===grassImg)G.push(r);else if(bb.min.y<0.5&&bb.max.y>0.02&&!mm.transparent)O.push(r)});
  places.forEach(function(p){if(p.model)O.push([p.x-p.w/2-0.3,p.x+p.w/2+0.3,p.z-p.d/2-0.7,p.z+p.d/2+0.9,1])}); // modelled buildings load later: keep grass off their floors and steps
  function inR(L,x,z){for(var k=0;k<L.length;k++){var r=L[k];if(x>r[0]-0.15&&x<r[1]+0.15&&z>r[2]-0.15&&z<r[3]+0.15)return r}return null}
  var want=4500,pts=[],tries=0;
  while(pts.length<want*3&&tries<want*4){tries++;var px=(rnd()-0.5)*150,pz=(rnd()-0.5)*100,top=-1;
    for(var k=0;k<G.length;k++){var r=G[k];if(px>r[0]&&px<r[1]&&pz>r[2]&&pz<r[3]&&r[4]>top)top=r[4]}
    if(top<-0.5||inR(O,px,pz))continue;pts.push(px,top,pz)}
  var nT=pts.length/3; // no tufts along the curbs: the town is well kept
  var im=new THREE.InstancedMesh(geo,m,pts.length/3),d=new THREE.Object3D(),col=new THREE.Color();im.receiveShadow=true;
  for(i=0;i<pts.length/3;i++){d.position.set(pts[i*3],pts[i*3+1],pts[i*3+2]);d.rotation.y=rnd()*3.14;var s=i<nT?0.7+rnd()*0.8:0.35+rnd()*0.35;s*=0.72;d.scale.set(s,s*(0.8+rnd()*0.5),s);d.updateMatrix();im.setMatrixAt(i,d.matrix);
    if(i<nT)col.setHSL(0.27+rnd()*0.05,0.6,0.5+rnd()*0.1);else col.setHSL(0.17+rnd()*0.06,0.4,0.36+rnd()*0.12);im.setColorAt(i,col)}
  im.count=Math.floor(im.count*0.45);   // fewer of them: the lawns are mown
  scene.add(im);window.__tuftMs=Math.round(performance.now()-t0);window.__tufts=pts.length/3})();
SOLID.forEach(function(c){colliders.push(c)});NAV=null;
(function mergeStatic(){
  scene.updateMatrixWorld(true);
  var PLAINM={leaf:(function(m){m.onBeforeCompile=leafCompile;return seeThru(m)})(new THREE.MeshLambertMaterial({vertexColors:true,map:LEAFT})),flat:seeThru(new THREE.MeshLambertMaterial({vertexColors:true})),smooth:seeThru(new THREE.MeshLambertMaterial({vertexColors:true})),basic:new THREE.MeshBasicMaterial({vertexColors:true})};
  var CONT=new Set([scene]),SKIP=new Set(ALLCARS.concat(DEER,POLES,WIRES,MOVERS)),groups=new Map(),inv=new THREE.Matrix4(),mtx=new THREE.Matrix4();
  SIGNPIV.forEach(function(c){CONT.add(c)});TREEG.forEach(function(t){CONT.add(t.g)});
  places.forEach(function(p){['roofG','cut','cutN'].forEach(function(k){if(p[k])CONT.add(p[k])})});
  var list=[];scene.traverse(function(o){list.push(o)});
  list.forEach(function(o){
    if(!o.isMesh||o.isInstancedMesh||o.userData.item||!o.visible)return;
    var m=o.material;if(Array.isArray(m)||m.transparent)return;
    var c=o.parent,ok=true;for(var a=o;a;a=a.parent)if(SKIP.has(a))ok=false;
    while(c&&!CONT.has(c)){if(!c.visible)ok=false;c=c.parent}
    if(!ok||!c||o.matrixWorld.determinant()<=0)return;
    var g=o.geometry;if(!g.attributes.position||!g.attributes.normal||!g.attributes.uv)return;
    var pl=clickable.indexOf(o)>=0?o.userData.place:null;
    var key=c.uuid+'|'+(m.userData.plain?'P'+m.userData.plain:m.uuid)+'|'+o.castShadow+'|'+o.receiveShadow+'|'+(pl?pl.id:'');
    if(!groups.has(key))groups.set(key,{c:c,m:m,cast:o.castShadow,recv:o.receiveShadow,pl:pl,meshes:[]});
    groups.get(key).meshes.push(o);
  });
  groups.forEach(function(G){
    if(G.meshes.length<2)return;
    inv.copy(G.c.matrixWorld).invert();
    var parts=G.meshes.map(function(o){var g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
      mtx.multiplyMatrices(inv,o.matrixWorld);g.applyMatrix4(mtx);return g});
    var n=0;parts.forEach(function(g){n+=g.attributes.position.count});
    var pk=G.m.userData.plain,pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),col=pk?new Float32Array(n*3):null,off=0;
    parts.forEach(function(g,pi){var cnt=g.attributes.position.count;pos.set(g.attributes.position.array,off*3);nor.set(g.attributes.normal.array,off*3);uv.set(g.attributes.uv.array,off*2);
      if(col){var cc=G.meshes[pi].material.color;for(var v=0;v<cnt;v++){col[(off+v)*3]=cc.r;col[(off+v)*3+1]=cc.g;col[(off+v)*3+2]=cc.b}}
      off+=cnt;g.dispose()});
    var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    if(col)geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    geo.computeBoundingSphere();geo.computeBoundingBox();
    var mm=new THREE.Mesh(geo,pk?PLAINM[pk]:G.m);mm.castShadow=G.cast;mm.receiveShadow=G.recv;G.c.add(mm);
    if(G.pl){mm.userData.place=G.pl;clickable.push(mm)}
    G.meshes.forEach(function(o){o.parent.remove(o);var i=clickable.indexOf(o);if(i>=0)clickable.splice(i,1)});
  });
})();


// rabbits hop about and keep their distance from you
function rabbit(x,z,c){var g=new THREE.Group();g.position.set(x,0,z);scene.add(g);var Lt=0xe9e2d6;
  bodyTube([[0.16,-0.37,0.004,0.004],[0.2,-0.32,0.12,0.13],[0.27,-0.17,0.19,0.215],[0.27,0.01,0.175,0.2],[0.3,0.16,0.125,0.14],[0.41,0.26,0.1,0.105],[0.485,0.33,0.115,0.11],[0.475,0.41,0.082,0.076],[0.452,0.47,0.04,0.034],[0.448,0.487,0.004,0.004]],c,Lt,g,12);
  ell(0.02,0.014,0.012,0xd98a8a,0,0.455,0.484,g);
  [-1,1].forEach(function(q){var e=ell(0.042,0.2,0.022,c,q*0.06,0.78,0.27,g);e.rotation.x=-0.3;e.rotation.z=-q*0.14;var ei=ell(0.024,0.15,0.012,0xe8b4b4,q*0.06,0.78,0.288,g);ei.rotation.x=-0.3;ei.rotation.z=-q*0.14;
    ell(0.022,0.024,0.014,0x1c1410,q*0.1,0.52,0.385,g);ell(0.006,0.006,0.004,0xffffff,q*0.106,0.528,0.397,g);
    ell(0.045,0.035,0.085,c,q*0.09,0.05,0.2,g);ell(0.06,0.05,0.15,c,q*0.15,0.06,-0.1,g);ell(0.08,0.12,0.13,c,q*0.14,0.2,-0.18,g)});
  ell(0.085,0.085,0.08,0xffffff,0,0.27,-0.37,g);
  var s={tx:x,tz:z,wait:1+rnd()*3,hop:0},RG=null;
  animal('rabbit',c,Lt,{pink:0xd9a0a0,dark:0x1c1410,glint:0xffffff},function(root,rig){g.children.slice().forEach(function(k){k.visible=false});root.scale.setScalar(1.6);g.add(root);RG=rig});
  // A hop is one whole movement: gather on the haunches, push off with the hind legs, a low arc with the forelegs reaching,
  // land on the front feet, bring the hind feet up. Grazing rabbits take a hop or two and stop to look about; a startled
  // one runs in longer, flatter bounds without stopping.
  s.u=1;s.rest=0;s.air=0;s.p=0;s.cr=0;s.fast=0;s.face=0;g.rotation.order='YXZ';
  critters.push(function(t){if(!RG)return;var a=s.air,p=s.p,lk=1-Math.max(a,s.cr),push=a*(1-p),reach=a*p,cr=s.cr;
    bend(RG.thighL,0.95*push-0.55*reach-0.25*cr);bend(RG.thighR,0.95*push-0.55*reach-0.25*cr);bend(RG.hockL,0.55*push+0.2*cr);bend(RG.hockR,0.55*push+0.2*cr);bend(RG.htoeL,0.9*push);bend(RG.htoeR,0.9*push);
    bend(RG.elbowL,-0.75*a+0.25*cr);bend(RG.elbowR,-0.75*a+0.25*cr);bend(RG.waist,-0.14*push+0.16*reach+0.1*cr);
    bend(RG.neck,Math.sin(t*0.6+x)*0.1*lk-0.12*a+0.1*cr);bend(RG.head,Math.sin(t*0.9+x*3)*0.08*lk,Math.sin(t*0.37+x)*0.45*lk,0)});
  critters.push(function(t,dt){
    var px=g.position.x,pz=g.position.z,ddx=px-st.x,ddz=pz-st.z,dp=Math.sqrt(ddx*ddx+ddz*ddz);
    if(dp<4.5&&dp>0.01){var fx=px+ddx/dp*5,fz=pz+ddz/dp*5;if(free(fx,fz,0.6)&&Math.abs(fz)>8){s.tx=fx;s.tz=fz;s.wait=0;s.rest=0}}
    var dx=s.tx-px,dz=s.tz-pz,d=Math.sqrt(dx*dx+dz*dz),fast=dp<6;
    if(s.u>=1){s.air=0;s.p=0;s.cr+=(0-s.cr)*Math.min(1,dt*8);g.position.y=0;g.rotation.x+=(0-g.rotation.x)*Math.min(1,dt*10);
      if(d<0.2){s.wait-=dt;if(s.wait<=0){var a=Math.random()*6.283,r=1.5+Math.random()*4,nx=x+Math.cos(a)*r,nz=z+Math.sin(a)*r;
        if(free(nx,nz,0.6)&&Math.abs(nz)>8){s.tx=nx;s.tz=nz}s.wait=1+Math.random()*4}return}
      if(s.rest>0&&!fast){s.rest-=dt;return}
      s.u=0;s.fast=fast?1:0;s.len=Math.min(d,fast?0.95:0.4+Math.random()*0.2);s.hx=dx/d;s.hz=dz/d;s.face=Math.atan2(dx,dz);s.rest=Math.random()<0.4?0.5+Math.random()*1.6:0.08}
    var T=s.fast?0.36:0.6,c0=s.fast?0.12:0.24,c1=0.8,H=s.fast?0.2:0.12,u0=s.u;s.u=Math.min(1,s.u+dt/T);
    var da=Math.atan2(Math.sin(s.face-g.rotation.y),Math.cos(s.face-g.rotation.y));g.rotation.y+=da*Math.min(1,dt*12);
    function P(u){return Math.max(0,Math.min(1,(u-c0)/(c1-c0)))}
    var p0=P(u0),p=P(s.u),e0=p0*p0*(3-2*p0),e1=p*p*(3-2*p);g.position.x+=s.hx*s.len*(e1-e0);g.position.z+=s.hz*s.len*(e1-e0);
    s.p=p;s.air=s.u>c0&&s.u<c1?Math.sin(p*Math.PI):0;s.cr=s.u<c0?Math.sin(s.u/c0*Math.PI/2):s.u>=c1?Math.sin((1-(s.u-c1)/(1-c1))*Math.PI/2)*0.7:0;
    g.position.y=H*4*p*(1-p)-0.02*s.cr;g.rotation.x=s.air*(p-0.45)*0.6;
  });
}
[[-50,23,0x8f7458],[-41,-27,0xb5a892],[29,29,0x8f7458],[-24,31,0x7d6248],[52,-15,0xb5a892],[7,-31,0x8f7458],[37,25,0x7d6248]].forEach(function(r){rabbit(r[0],r[1],r[2])});

// ducks on the pond
function duck(ph,rad,drake,spd,k){var g=new THREE.Group();g.scale.set(k,k,k);scene.add(g);
  var body=drake?0xb9b3a6:0x8a6f4f,head=drake?0x1f5d43:0x7a5f44,chest=drake?0x6b4a32:0x8a6f4f;if(k<0.7){body=head=chest=0xe8cf6a}
  var tc=drake?0x2b2f36:0x6b5238,ring=drake&&k>0.7?0xffffff:head;
  bodyTube([[0.36,-0.47,0.004,0.004,tc],[0.33,-0.41,0.06,0.03,tc],[0.24,-0.26,0.18,0.12,body],[0.2,-0.03,0.235,0.185,body],[0.21,0.15,0.205,0.18,chest],[0.27,0.26,0.125,0.14,chest],[0.37,0.28,0.082,0.084,ring],[0.47,0.27,0.074,0.08,head],[0.59,0.3,0.105,0.1,head],[0.595,0.39,0.068,0.06,head],[0.585,0.43,0.004,0.004,head]],body,null,g,12);
  ell(0.055,0.022,0.11,drake?0xe6c13c:0xd98a3a,0,0.565,0.46,g);
  [-1,1].forEach(function(q){var w=ell(0.045,0.11,0.25,drake?0x8f8a80:0x6b5238,q*0.2,0.27,-0.06,g);w.rotation.x=-0.15;w.rotation.z=q*0.12;ell(0.02,0.02,0.014,0x1c1410,q*0.085,0.625,0.375,g)});
  var RG=null;animal('duck',body,ring,{bill:drake?0xe6c13c:0xd98a3a,dark:0x1c1410},function(root,rig){g.children.slice().forEach(function(c){c.visible=false});root.scale.setScalar(1.35);g.add(root);RG=rig},k<0.7?0xc9a94e:head,chest);
  function place(t){var a=ph+t*spd;g.position.set(POND.x+Math.cos(a)*rad,0.1+Math.sin(t*2+ph)*0.03,POND.z+Math.sin(a)*rad*0.8);g.rotation.y=Math.atan2(-Math.sin(a),Math.cos(a)*0.8)+(spd<0?Math.PI:0)}
  place(0);critters.push(function(t){place(t);if(RG){var pk=Math.max(0,Math.sin(t*0.5+ph*3)-0.8)*5;   // paddling along, looking about, and now and then a dip of the head and a waggle of the tail
    bend(RG.neck1,Math.sin(t*2.2+ph)*0.06+pk*0.5);bend(RG.neck2,pk*0.5);bend(RG.head,Math.sin(t*0.7+ph)*0.1+pk*0.3,Math.sin(t*0.43+ph*2)*0.5*(1-pk),0);bend(RG.tail,0,Math.sin(t*9+ph)*0.3*Math.max(0,Math.sin(t*0.5+ph*3+2)-0.7)*3)}});
}
duck(0,3.2,true,0.2,1);duck(2.4,2.3,false,-0.26,1);duck(2.75,1.9,false,-0.26,0.55);duck(3.05,2.1,false,-0.26,0.55);

// butterflies over the flowers
function butterfly(cx,cz,col){var g=new THREE.Group();scene.add(g);var wm=new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide});
  var L=new THREE.Group(),R=new THREE.Group();g.add(L);g.add(R);var em=butterfly.e||(butterfly.e=new THREE.MeshBasicMaterial({color:0x22262b,side:THREE.DoubleSide})),wg=butterfly.g||(butterfly.g=(function(){var a=new THREE.Shape(),b=new THREE.Shape();
    a.moveTo(0,0.03);a.quadraticCurveTo(0.08,0.2,0.25,0.21);a.quadraticCurveTo(0.29,0.1,0.16,0.02);a.lineTo(0,0.005);b.moveTo(0,0);b.quadraticCurveTo(0.19,0.02,0.19,-0.1);b.quadraticCurveTo(0.12,-0.2,0.03,-0.11);b.lineTo(0,-0.03);
    var q=new THREE.ShapeGeometry([a,b],5);q.rotateX(Math.PI/2);return q})());
  [[L,-1],[R,1]].forEach(function(q){var w=M(wg,wm,0,0,0,q[0],true);w.scale.x=q[1];var e=M(wg,em,q[1]*-0.004,-0.004,0.002,q[0],true);e.scale.set(q[1]*1.1,1,1.1)});ell(0.014,0.014,0.13,0x22262b,0,0,0.02,g,true);
  var a=rnd()*6,b=0.5+rnd()*0.5;g.position.set(cx,1.2,cz);
  critters.push(function(t){var px=cx+Math.sin(t*b+a)*2.6,pz=cz+Math.cos(t*b*0.8+a*2)*2.2;g.rotation.y=Math.atan2(px-g.position.x,pz-g.position.z);
    g.position.set(px,1.2+Math.sin(t*2.3+a)*0.4,pz);var f=Math.sin(t*16+a)*0.9;L.rotation.z=f;R.rotation.z=-f});
}
[[11,20.5,0xe8a23a],[11,17,0xffffff],[-44,17,0xf2c230],[-47,-17,0xffffff],[27,30,0xe8a23a],[-25,31,0x9fc4e8],[17,-8,0xf2c230],[-24,23,0xffffff],[6,-32,0xe8a23a]].forEach(function(b){butterfly(b[0],b[1],b[2])});

// Cats: each has a favourite spot. Walk up to one and it comes over and winds round your legs, tail up; it follows for
// a little way if you stroll off, then goes home. My own simple shapes; no collisions, so they never block the way.
function cat(x,z,c,c2){var g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rnd()*6.28;scene.add(g);var b=new THREE.Group();g.add(b);
  bodyTube([[0.215,-0.215,0.003,0.003],[0.215,-0.195,0.04,0.045],[0.212,-0.13,0.062,0.07],[0.208,-0.03,0.052,0.06],[0.196,0.07,0.06,0.078],[0.208,0.135,0.052,0.066],[0.245,0.18,0.038,0.044],[0.272,0.208,0.034,0.038],[0.28,0.224,0.003,0.003]],c,c2,b,10); // rump, waist, deep chest, neck
  [-1,1].forEach(function(q){ell(0.027,0.05,0.062,c,q*0.04,0.203,-0.125,b);ell(0.021,0.044,0.04,c,q*0.04,0.2,0.115,b)});                                           // haunches and shoulders
  var hd=new THREE.Group();hd.position.set(0,0.28,0.22);b.add(hd);
  bodyTube([[0,-0.064,0.003,0.003],[0.002,-0.042,0.05,0.046],[0.004,-0.002,0.064,0.056],[-0.005,0.038,0.047,0.04],[-0.016,0.064,0.027,0.022],[-0.018,0.077,0.003,0.003]],c,c2,hd,10);ell(0.008,0.006,0.006,0xd98a8a,0,-0.012,0.075,hd);
  [-1,1].forEach(function(q){var e=M(new THREE.ConeGeometry(0.027,0.058,3),smat(c),q*0.04,0.064,-0.012,hd);e.rotation.z=-q*0.28;e.scale.z=0.45;var ei=M(new THREE.ConeGeometry(0.016,0.04,3),smat(0xe8b4b4),q*0.04,0.06,-0.004,hd);ei.rotation.z=-q*0.28;ei.scale.z=0.3;
    ell(0.011,0.012,0.006,0xb9c44a,q*0.028,0.012,0.047,hd);ell(0.004,0.01,0.004,0x101010,q*0.0285,0.012,0.0515,hd)});
  var legs=[[-0.045,0.13],[0.045,0.13],[-0.045,-0.13],[0.045,-0.13]].map(function(q){var l=new THREE.Group();l.position.set(q[0],0.14,q[1]);b.add(l);cyl(0.02,0.012,0.14,7,c,0,-0.07,0,l);ell(0.017,0.011,0.026,c2,0,-0.135,0.008,l);return l});
  var tl=new THREE.Group();tl.position.set(0,0.23,-0.19);b.add(tl);var t1=cyl(0.014,0.02,0.16,7,c,0,0.08,0,tl),t2=new THREE.Group();t2.position.set(0,0.16,0);tl.add(t2);cyl(0.011,0.014,0.14,7,c,0,0.07,0,t2);ell(0.011,0.011,0.011,c,0,0.14,0,t2);
  g.traverse(function(m){m.receiveShadow=false});
  var s={mode:0,ph:rnd()*6,th:rnd()*6,purr:0},RG=null,sit=1;
  animal('cat',c,c2,{pink:0xd98a8a,eye:0xb9c44a,dark:0x101010},function(root,rig){b.children.slice().forEach(function(k){k.visible=false});b.add(root);RG=rig});
  critters.push(function(t,dt){var px=g.position.x,pz=g.position.z,dv=Math.hypot(st.x-px,st.z-pz),dh=Math.hypot(st.x-x,st.z-z),tx,tz,sp=0,up=0;
    if(s.mode===0&&dv<4.2&&dh<7)s.mode=1;if(s.mode&&dh>9.5)s.mode=3;if(s.mode===3&&Math.hypot(px-x,pz-z)<0.15){s.mode=0;if(dh<7)s.mode=dv<4.2?1:0}
    if(s.mode===1||s.mode===2){
      if(dv>0.7&&s.mode===1||dv>1.1){s.mode=1;tx=st.x;tz=st.z;sp=dv>2.5?3.4:2.2}
      else{if(s.mode!==2)s.th=Math.atan2(px-st.x,pz-st.z);   // start the circle from where it is, so it never jumps
        s.mode=2;s.th+=dt*1.05;tx=st.x+Math.sin(s.th)*0.58;tz=st.z+Math.cos(s.th)*0.58;sp=1.5;up=1;   // a steady circle just outside your feet
       s.purr-=dt;if(s.purr<=0&&soundOn&&AC){s.purr=1.6;tone(48,44,0.9,0.03,'sawtooth')}}}
    else if(s.mode===3){tx=x;tz=z;sp=2.2}
    var mv=0;if(sp){var dx=tx-px,dz=tz-pz,d=Math.hypot(dx,dz);if(d>0.03){mv=Math.min(sp*dt,d);g.position.x+=dx/d*mv;g.position.z+=dz/d*mv}
      // circling, it faces along the circle (not at a point centimetres ahead, which made it twitch); otherwise where it is going
      var hdg=s.mode===2&&d<0.25?Math.atan2(Math.cos(s.th),-Math.sin(s.th)):d>0.03?Math.atan2(dx,dz):g.rotation.y;g.rotation.y+=angDiff(hdg,g.rotation.y)*Math.min(1,dt*(s.mode===2?5:9))}
    g.position.y=groundY(g.position.x,g.position.z)-0.005;
    var walking=s.mode===2||mv>0.002;s.ph+=dt*(walking?(s.mode===2?8:14):0);legs.forEach(function(l,i){l.rotation.x=walking?Math.sin(s.ph+(i===0||i===3?0:Math.PI))*0.55:0;l.visible=!!s.mode});
    b.position.y+=((s.mode?0:-0.085)-b.position.y)*Math.min(1,dt*6);b.rotation.z+=((up?0.16:0)-b.rotation.z)*Math.min(1,dt*5);   // loafing at home; leaning in while it rubs
    tl.rotation.x+=((s.mode?-0.15:-1.35)-tl.rotation.x)*Math.min(1,dt*5);t2.rotation.x=(s.mode?0.5:-0.2)+Math.sin(t*1.7+s.ph*0+x)*0.35;tl.rotation.z=Math.sin(t*1.1+x)*0.25;
    hd.rotation.x=up?-0.35:Math.sin(t*0.5+x)*0.08;
    if(RG){legs.forEach(function(l){l.visible=false});sit+=((s.mode?0:1)-sit)*Math.min(1,dt*5);b.position.y=-0.125*sit;var w=walking?1:0,A=Math.sin(s.ph)*0.5*w,Bq=Math.sin(s.ph+Math.PI)*0.5*w,k1=Math.max(0,Math.cos(s.ph))*0.5*w,k2=Math.max(0,Math.cos(s.ph+Math.PI))*0.5*w;
      // walking: diagonal pairs swing together and the lower leg folds as it comes forward; sitting at home: legs tucked under, tail curled round
      bend(RG.elbowL,A-1.4*sit);bend(RG.wristL,k1);bend(RG.elbowR,Bq-1.4*sit);bend(RG.wristR,k2);
      bend(RG.thighR,A*0.8);bend(RG.hockR,-0.5*sit);bend(RG.hpawR,-k1*1.2+0.5*sit);bend(RG.thighL,Bq*0.8);bend(RG.hockL,-0.5*sit);bend(RG.hpawL,-k2*1.2+0.5*sit);
      var tu=s.mode?(up?0.55:0.2):-0.45,wag=Math.sin(t*1.1+x)*0.22*(1-sit);bend(RG.tail1,tu,wag);bend(RG.tail2,(s.mode?0.1:-0.55)+Math.sin(t*1.7+x)*0.12*(1-sit),wag+0.5*sit);bend(RG.tail3,Math.sin(t*1.7+x+1)*0.2*(1-sit)-0.5*sit,wag*1.3+0.6*sit);bend(RG.tail4,Math.sin(t*1.7+x+2)*0.25,0.7*sit+Math.sin(t*0.9+x)*0.3*sit);
      bend(RG.neck,(up?-0.15:0)-0.2*sit);bend(RG.head,up?-0.3:Math.sin(t*0.5+x)*0.08,Math.sin(t*0.31+x*2)*0.3*(walking?0:1),0);bend(RG.waist,0,Math.sin(s.ph)*0.06*w)}});
}
[[-33.5,5.35,0xd98a3d,0xf3e6d2],[2.5,-5.35,0x7d8187,0xe9e7e2],[22.5,5.35,0x25252a,0xf2f0ea]].forEach(function(q){cat(q[0],q[1],q[2],q[3])});
// birds crossing the sky
var GULLS=[];function bird(off,zc,spd){var g=new THREE.Group();scene.add(g);GULLS.push(g);var Wh=0xf1efe9,Gr=0x9aa3ad; // gulls: white body, grey wings with dark tips
  spindle([[0,-0.3],[0.026,-0.27],[0.072,-0.1],[0.088,0.04],[0.07,0.17],[0.046,0.24],[0.05,0.29],[0.032,0.34],[0,0.36]],Wh,0,0,0,g,10);
  var bk=M(new THREE.ConeGeometry(0.013,0.09,5),smat(0xe9b23a),0,-0.004,0.39,g,true);bk.rotation.x=Math.PI/2;
  var tl=M(wingGeo(0.2,0.2,false),bmat(Gr),0,0.01,-0.26,g,true);tl.rotation.y=Math.PI/2;
  var L=wing(-1,0.36,0.4,0.24,Gr,0x33383f,g),R=wing(1,0.36,0.4,0.24,Gr,0x33383f,g);L.position.set(-0.05,0.03,0.04);R.position.set(0.05,0.03,0.04);g.rotation.y=Math.PI/2;g.position.set(-200,14,zc);
  critters.push(function(t){var x=((t*spd+off)%190)-95;g.position.set(x,14+Math.sin(t+off)*0.6,zc+Math.sin(t*0.3+off)*4);
    var am=0.25+0.75*Math.max(0,Math.sin(t*0.45+off)),f=Math.sin(t*6.5+off)*0.6*am+0.12,f2=Math.sin(t*6.5+off-0.9)*0.5*am-0.1; // a few beats, then a glide on held wings
    L.rotation.z=-f;R.rotation.z=f;L.userData.out.rotation.z=-f2;R.userData.out.rotation.z=f2});
}
bird(0,-8,7);bird(4,-6.5,7);bird(7.5,-9.8,7);bird(90,14,6);bird(30,-52,5);bird(33.5,-54,5);bird(37,-56,5);
// small lizards (anoles) sun themselves on the paving and dart off when you come close
function lizard(x,z,c){var g=new THREE.Group();g.position.set(x,0.21,z);g.rotation.y=rnd()*6.28;scene.add(g);
  bodyTube([[0.008,-0.21,0.0012,0.0012],[0.01,-0.11,0.006,0.005],[0.016,-0.04,0.014,0.011],[0.02,0.01,0.02,0.014],[0.021,0.05,0.016,0.012],[0.025,0.075,0.011,0.009],[0.027,0.094,0.014,0.01],[0.025,0.112,0.008,0.005],[0.024,0.118,0.001,0.001]],c,new THREE.Color(c).lerp(new THREE.Color(0xf2ecd2),0.55).getHex(),g,6);
  [[-1,0.045],[1,0.045],[-1,-0.03],[1,-0.03]].forEach(function(q){limb([q[0]*0.012,0.018,q[1]],[q[0]*0.036,0.02,q[1]+0.006],0.004,c,g);limb([q[0]*0.036,0.02,q[1]+0.006],[q[0]*0.046,0.002,q[1]+0.022],0.003,c,g)});
  [-1,1].forEach(function(q){ell(0.003,0.003,0.003,0x15181b,q*0.011,0.034,0.098,g)});
  var hx=x,hz=z,tx=x,tz=z,lt=0;
  critters.push(function(t){var dt=Math.min(0.1,t-lt);lt=t;var dx=g.position.x-st.x,dz=g.position.z-st.z,dd=Math.hypot(dx,dz);
    if(dd<2&&Math.hypot(tx-g.position.x,tz-g.position.z)<0.05){var a=Math.atan2(dz,dx)+(rnd()-0.5);tx=hx+Math.cos(a)*1.6;tz=hz+Math.sin(a)*0.5}
    else if(dd>6){tx=hx;tz=hz}
    var mx=tx-g.position.x,mz=tz-g.position.z,ml=Math.hypot(mx,mz);if(ml>0.03){var sp=Math.min(ml,dt*(dd<3?4:0.6));g.position.x+=mx/ml*sp;g.position.z+=mz/ml*sp;g.rotation.y=Math.atan2(mx,mz)}});
}
[[-30,4.6,0x6fae4a],[-9,-4.7,0x8a7a52],[4,5,0x6fae4a],[20,-4.9,0x6fae4a],[41,4.7,0x8a7a52],[-46,-4.8,0x6fae4a],[-20,-29.4,0x8a7a52],[14,-29.6,0x6fae4a]].forEach(function(l){lizard(l[0],l[1],l[2])});
// ---------- Christmas decorations (Paige, Dec 13) ----------
// Up from the day after Thanksgiving until January 2, every year, on Pacific time: one moment for every visitor.
// Paige's choices: an aqua tree with pink and gold lights on the lawn between the fountain and Town Hall; on every building,
// lights along the roofline, a wreath, garland with bows, and lights round the door; down Main St, lights wound up the palm
// trunks, wreaths on the street lamps, garland on the festoon strings, and lit shapes on the utility poles; on the beach,
// lights along the pier, on the beach palms, the lifeguard hut and the kiosk, a sand snowman and a small tree; and a wreath
// on the front of the bus. The lights twinkle
// gently (and hold still for a visitor who asks for reduced motion), and they sit close together on their strings.
// Out of season nothing below is built: no objects, no shaders, no work per frame.
// Cost, by design: every light is one instance of a 24-triangle bulb drawn with an unlit material, so there are no real
// lights (each real light would rebuild every lit shader, see the warm-up in 06-play.js). Each group of decorations is one
// merged mesh, parented to the thing it hangs on, so it hides when that thing does (a lifted roof, a pole in the way).
// No random numbers are drawn from the town's rnd(): the rest of the town is built exactly as it is without decorations.
// xmasSeason(ms) is the whole rule and depends on nothing else (tools/town/test/town-xmas.test.js runs it on its own).
function xmasSeason(ms){var y,m,d;
  try{new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date(ms)).forEach(function(q){if(q.type==='year')y=+q.value;if(q.type==='month')m=+q.value;if(q.type==='day')d=+q.value})}catch(e){y=0}
  if(!y||!m||!d){var t=new Date(ms-8*3600000);y=t.getUTCFullYear();m=t.getUTCMonth()+1;d=t.getUTCDate()}   // no time zone data: Pacific standard time
  if(m===12||(m===1&&d===1))return true;
  if(m!==11)return false;
  var thanks=22+(4-new Date(Date.UTC(y,10,1)).getUTCDay()+7)%7;   // the fourth Thursday of November
  return d>thanks}
// For testing only: ?xmas=on, ?xmas=off or ?xmas=2027-01-02 (noon Pacific on that day). Ignored on the live site: it works on
// a local server and on Vercel's branch previews (staging), nowhere else.
var XMASQ=(function(){var h=location.hostname,m=/[?&]xmas=([\w-]+)/.exec(location.search);return m&&(h==='localhost'||h==='127.0.0.1'||/-git-/.test(h))?m[1]:null})();
var XMAS=XMASQ==='on'?true:XMASQ==='off'?false:/^\d{4}-\d\d-\d\d$/.test(XMASQ||'')?xmasSeason(Date.parse(XMASQ+'T20:00:00Z')):xmasSeason(Date.now());
var XINFO={on:XMAS,bulbs:0,meshes:0},XTICK=null;
if(XMAS)(function(){
  var PINK=0xff7ab8,GOLD=0xffd27a,CREAM=0xfff1c4,AQUA=0x7fe8dc,ALL=[GOLD,PINK,AQUA,CREAM],WARM2=[GOLD,CREAM],TREEL=[PINK,GOLD,PINK,GOLD,CREAM],GREEN=0x1fa79c,BOW=0xff5fa2,SP=0.14;
  var xr=20261213;function XR(){xr=(xr*9301+49297)%233280;return xr/233280}
  var d3=new THREE.Object3D(),m4=new THREE.Matrix4(),v3=new THREE.Vector3(),col=new THREE.Color(),ID=new THREE.Matrix4();
  function TM(x,y,z,rx,ry,rz,sx,sy,sz){d3.position.set(x,y,z);d3.rotation.set(rx||0,ry||0,rz||0);d3.scale.set(sx==null?1:sx,sy==null?(sx==null?1:sx):sy,sz==null?(sx==null?1:sx):sz);d3.updateMatrix();return d3.matrix.clone()}
  // the bulbs: one small shape drawn many times; brightness drifts per bulb in the shader
  var XU={uT:{value:100}},BMAT=new THREE.MeshBasicMaterial({fog:false,vertexColors:true});
  // an old-fashioned bulb (Paige, Dec 13): a teardrop of coloured glass hanging tip down from a dark socket. 24 triangles.
  var BGEO=(function(){var g=new THREE.LatheGeometry([[0.022,0.03],[0.05,-0.028],[0.054,-0.092],[0.0005,-0.18]].map(function(q){return new THREE.Vector2(q[0],q[1])}),4),p=g.attributes.position,c=[];
    for(var i=0;i<p.count;i++){if(p.getY(i)>0.01)c.push(0.1,0.17,0.14);else c.push(1,1,1)}g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.rotateY(Math.PI/4);return g})();
  if(!reduce){BMAT.onBeforeCompile=function(sh){sh.uniforms.uT=XU.uT;
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;varying float vTw;').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat xph=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.9898,78.233,37.719)))*43758.5453);\nvTw=0.72+0.28*sin(uT*(0.8+xph*1.5)+xph*6.2832);\n#else\nvTw=1.0;\n#endif');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vTw;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vTw;')};
    critters.push(function(t){XU.uT.value=t})}
  function Bulbs(parent){var L=[],o={n:0,
    add:function(x,y,z,c,s){L.push(x,y,z,c,s||1);o.n++},
    // bulbs every sp metres along a line of points; cols repeat along it
    line:function(pts,sp,cols,s,mtx){var acc=0,k=0;for(var i=0;i<pts.length-1;i++){var a=pts[i],b=pts[i+1],len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(len<1e-6)continue;
        while(acc<=len){var t=acc/len;v3.set(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t);if(mtx)v3.applyMatrix4(mtx);o.add(v3.x,v3.y,v3.z,cols[k++%cols.length],s);acc+=sp}acc-=len}},
    done:function(){if(!o.n)return null;var im=new THREE.InstancedMesh(BGEO,BMAT,o.n);for(var i=0;i<o.n;i++){var s=L[i*5+4];m4.makeScale(s,s,s).setPosition(L[i*5],L[i*5+1],L[i*5+2]);im.setMatrixAt(i,m4);im.setColorAt(i,col.setHex(L[i*5+3]))}
      im.frustumCulled=false;im.matrixAutoUpdate=false;parent.add(im);XINFO.bulbs+=o.n;XINFO.meshes++;return im}};return o}
  // everything solid (greenery, bows, the tree): shapes gathered into one mesh per parent, coloured per corner
  var LMAT=new THREE.MeshLambertMaterial({vertexColors:true}),GMAT=new THREE.MeshBasicMaterial({vertexColors:true,fog:false});
  function Solid(parent,mat,cast){var P=[],N=[],C=[],o={
    add:function(geo,mtx,c,jit){var g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(mtx||ID);var p=g.attributes.position.array,n=g.attributes.normal.array,k=1;col.setHex(c);
      for(var i=0;i<p.length;i+=3){if(i%9===0)k=jit?1+(XR()-0.5)*jit:1;P.push(p[i],p[i+1],p[i+2]);N.push(n[i],n[i+1],n[i+2]);C.push(col.r*k,col.g*k,col.b*k)}g.dispose()},
    done:function(){if(!P.length)return null;var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
      var m=new THREE.Mesh(g,mat);m.castShadow=!!cast;m.receiveShadow=false;m.matrixAutoUpdate=false;parent.add(m);XINFO.meshes++;return m}};return o}
  var SPH=new THREE.SphereGeometry(1,8,6),BOX=new THREE.BoxGeometry(1,1,1);
  function starGeo(R){var sh=new THREE.Shape();for(var i=0;i<10;i++){var a=Math.PI/2+i*Math.PI/5,r=i%2?R*0.42:R;if(i)sh.lineTo(Math.cos(a)*r,Math.sin(a)*r);else sh.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
    var g=new THREE.ExtrudeGeometry(sh,{depth:R*0.24,bevelEnabled:false});g.translate(0,0,-R*0.12);return g}
  // a bow: two loops, a knot and two tails. mtx places it; it faces +z before that
  function bow(S,mtx,k){k=k||1;function A(geo,x,y,z,rz,sx,sy,sz){S.add(geo,new THREE.Matrix4().multiplyMatrices(mtx,TM(x*k,y*k,z*k,0,0,rz,sx*k,sy*k,sz*k)),BOW,0.12)}
    A(SPH,-0.2,0.03,0,0.35,0.2,0.12,0.07);A(SPH,0.2,0.03,0,-0.35,0.2,0.12,0.07);A(SPH,0,0,0.02,0,0.08,0.08,0.08);A(BOX,-0.1,-0.24,0,-0.3,0.1,0.36,0.03);A(BOX,0.1,-0.24,0,0.3,0.1,0.36,0.03)}
  // a wreath with a bow at the foot and a ring of lights. It faces +z before mtx
  function wreath(S,B,mtx,R){var g=new THREE.TorusGeometry(R,R*0.27,6,18);S.add(g,mtx,GREEN,0.4);bow(S,new THREE.Matrix4().multiplyMatrices(mtx,TM(0,-R,R*0.3)),R/0.55);
    var n=Math.round(6.2832*R/0.11);for(var i=0;i<n;i++){var a=i/n*6.2832;v3.set(Math.cos(a)*R,Math.sin(a)*R,R*0.3).applyMatrix4(mtx);B.add(v3.x,v3.y,v3.z,WARM2[i%2],0.8)}}
  // a garland hanging between two points, with lights along it. Returns the points it passes through
  function swag(S,B,a,b,sag,r,cols,off){var pts=[],V=[];for(var k=0;k<=10;k++){var t=k/10;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t]);V.push(new THREE.Vector3(pts[k][0],pts[k][1],pts[k][2]))}
    S.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V),20,r,5,false),ID,GREEN,0.45);
    if(B)B.line(pts.map(function(q){return [q[0]+(off?off[0]:0),q[1]+(off?off[1]:0),q[2]+(off?off[2]:0)]}),SP,cols||WARM2);return pts}

  // ----- the tree -----
  (function(){var TX=-32.4,TZ=13.2,NT=7,TG=new THREE.Group();TG.position.set(TX,0,TZ);scene.add(TG);
    var S=Solid(TG,LMAT,true),G=Solid(TG,GMAT),B=Bulbs(TG),tiers=[];
    for(var i=0;i<NT;i++)tiers.push({y:1.0+i*1.1,h:i===NT-1?2.3:2.0,r:2.35-0.3*i});
    var TOP=tiers[NT-1].y+tiers[NT-1].h;
    function env(y){var r=0;tiers.forEach(function(t){if(y>=t.y&&y<=t.y+t.h)r=Math.max(r,t.r*(1-(y-t.y)/t.h))});return r}
    S.add(new THREE.CylinderGeometry(0.26,0.34,1.3,8),TM(0,0.65,0),0x6b4a32,0.1);
    tiers.forEach(function(t,i){col.setHex(0x17a99d).lerp(new THREE.Color(0x58e2d2),i/(NT-1));S.add(new THREE.ConeGeometry(t.r,t.h,18,1),TM(0,t.y+t.h/2,0,0,i*0.4,0),col.getHex(),0.22)});
    // a string of lights wound round it from the ground to the tip, and more scattered between the turns
    var turns=15,sp=[],k,y,a,r;for(k=0;k<=1500;k++){var f=k/1500;y=1.02+(TOP-1.25)*f;a=f*turns*6.2832;r=env(y)+0.05;sp.push([Math.cos(a)*r,y,Math.sin(a)*r])}
    B.line(sp,0.125,TREEL,1.15);
    for(k=0;k<520;k++){var u=1-Math.sqrt(1-(k+0.5)/520);y=1.03+(TOP-1.3)*u;a=k*2.39996;r=env(y)+0.04;B.add(Math.cos(a)*r,y,Math.sin(a)*r,TREEL[(k*3)%5],1)}
    // ornaments, a star, and presents round the foot
    for(k=0;k<54;k++){var u2=1-Math.sqrt(1-(k+0.5)/54);y=1.1+(TOP-2.0)*u2;a=k*2.39996+1.1;r=env(y)+0.05;S.add(SPH,TM(Math.cos(a)*r,y-0.08,Math.sin(a)*r,0,0,0,0.17),[0xff5fa2,0xf2b632,0xfff1c4][k%3],0.06)}
    G.add(starGeo(0.72),TM(0,TOP+0.5,0),0xffd766);G.add(starGeo(0.72),TM(0,TOP+0.5,0,0,Math.PI/2,0),0xffd766);
    [[1.7,0.4,0.8,0.55,0xff86b4,0xfff1c4],[-1.5,1.0,0.7,0.7,0xffd27a,0xff5fa2],[0.5,-1.8,0.95,0.5,0xfff1c4,0x1fa79c],[-1.0,-1.5,0.6,0.6,0xff5fa2,0xffd27a],[1.3,1.5,0.6,0.45,0x7fe8dc,0xff5fa2],[-1.9,-0.3,0.55,0.4,0xfff1c4,0xff5fa2]].forEach(function(q,i){
      S.add(BOX,TM(q[0],q[3]/2+0.02,q[1],0,i*0.7,0,q[2],q[3],q[2]),q[4],0.05);S.add(BOX,TM(q[0],q[3]/2+0.03,q[1],0,i*0.7,0,q[2]*1.03,q[3]*1.02,q[2]*0.16),q[5]);S.add(BOX,TM(q[0],q[3]/2+0.03,q[1],0,i*0.7,0,q[2]*0.16,q[3]*1.02,q[2]*1.03),q[5])});
    S.done();G.done();B.done();
    // a soft pool of pink light on the grass after dark, like the street lamps' pools
    var pm=glow(0xff9ad0,0);pm.alphaMap=POOLT();pm.depthWrite=false;var pool=new THREE.Mesh(new THREE.CircleGeometry(6.5,28),pm);pool.rotation.x=-Math.PI/2;pool.position.set(0,0.2,0);pool.renderOrder=1;TG.add(pool);POOLS.push(pm);
    TREEG.push({g:TG,x:TX,z:TZ,k:1.45,low:false});   // like the town's other trees, it steps aside when it would hide the visitor
    colliders.push({x:TX,z:TZ,w:3.6,d:3.6})})();

  // ----- the buildings -----
  // Per building, where its own shape needs it: dw/dh the door's width and height, wy the wreath's height, gy the garland's,
  // out how far the front trim stands off the wall line, in how far the roofline lights sit inside the plan (rounded corners),
  // win the front windows to outline as [centre x from the middle, centre y, width, height].
  var FRONT={
    hall:{dw:2.3,dh:3.0,wy:4.0,win:[[-3.9,4.7,1.1,1.75],[-2.2,4.7,1.1,1.75],[2.2,4.7,1.1,1.75],[3.9,4.7,1.1,1.75],[-3.9,1.65,1.1,1.6],[-2.2,1.65,1.1,1.6],[2.2,1.65,1.1,1.6],[3.9,1.65,1.1,1.6]]},
    state:{dw:1.5,dh:2.9,wy:3.75,win:[[-2.0,4.5,1.3,1.5],[2.0,4.5,1.3,1.5],[-1.9,1.5,1.4,1.85],[1.9,1.5,1.4,1.85]]},
    taste:{dw:1.6,dh:2.6,wy:5.4},health:{dw:2.6,dh:2.6,wy:3.5},
    library:{dw:2.4,dh:3.3,wy:4.55,wout:1.45},
    cases:{dw:1.5,dh:2.9,wy:3.8,win:[[-3.1,4.3,3.1,1.45],[3.1,4.3,3.1,1.45],[-3.1,1.35,3.1,1.6],[3.1,1.35,3.1,1.6]]},
    post:{dw:2.2,dh:2.8,wy:3.6,win:[[-2.7,1.7,1.7,1.45],[2.7,1.7,1.7,1.45]]},
    arcade:{dw:2.2,dh:2.7,wy:3.5}};
  places.forEach(function(p){if(!p.h||!DECO[p.id])return;var c=DECO[p.id],o=FRONT[p.id]||{},H=o.H||c.H,s=p.s,fz=p.z+s*p.d/2,bz=p.z-s*p.d/2,F=(s>0?p.cut:p.cutN)||scene,RG=p.roofG||scene;
    var S=Solid(F,LMAT),B=Bulbs(F),R=Bulbs(RG),inn=o['in']||0,x0=p.x-p.w/2+inn,x1=p.x+p.w/2-inn,z=fz+s*(0.14+(o.out||0)),ry=s>0?0:Math.PI;
    // lights along the roofline: both sides and the front
    R.line([[x0-0.06,H+0.07,bz],[x0-0.06,H+0.07,fz-s*inn+s*0.06],[x1+0.06,H+0.07,fz-s*inn+s*0.06],[x1+0.06,H+0.07,bz]],SP,ALL,1.1);
    // garland in swags under the roofline, with a bow at every join
    var n=Math.max(2,Math.round((x1-x0)/2.3)),gy=o.gy||H-0.5,i;
    for(i=0;i<n;i++)swag(S,B,[x0+(x1-x0)*i/n,gy,z],[x0+(x1-x0)*(i+1)/n,gy,z],0.34,0.1,WARM2,[0,0,s*0.1]);
    for(i=0;i<=n;i++)bow(S,TM(x0+(x1-x0)*i/n,gy+0.02,z+s*0.12,0,ry,0),0.95);
    // a wreath over the door, and lights round the door and the front windows
    wreath(S,B,TM(p.x+(o.wx||0),o.wy||3.75,z+s*(0.06+(o.wout||0)),0,ry,0),0.55);
    var dw=o.dw||1.9,dh=o.dh||3;B.line([[p.x-dw/2,0.25,z],[p.x-dw/2,dh,z],[p.x+dw/2,dh,z],[p.x+dw/2,0.25,z]],SP,ALL);
    (o.win||[]).forEach(function(w){var a=p.x+w[0]-w[2]/2,b=p.x+w[0]+w[2]/2,lo=w[1]-w[3]/2,hi=w[1]+w[3]/2;B.line([[a,lo,z],[a,hi,z],[b,hi,z],[b,lo,z],[a,lo,z]],SP,ALL)});
    S.done();B.done();R.done()});

  // ----- Main St -----
  (function(){var S=Solid(scene,LMAT),G=Solid(scene,GMAT),B=Bulbs(scene),A=FESTOON.A,Y=FESTOON.Y;
    // garland along the festoon strings, with a star and a bow hanging at the middle of each
    for(var i=0;i<A.length-1;i++){var a=A[i],b=A[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),pts=swag(S,null,[a[0],Y+0.02,a[1]],[b[0],Y+0.02,b[1]],L*0.075,0.06),mid=pts[5];
      G.add(starGeo(0.42),TM(mid[0],mid[1]-0.62,mid[2],0,Math.PI/2,0),0xffd766);bow(S,TM(mid[0],mid[1]-0.12,mid[2],0,Math.PI/2,0),1.1);bow(S,TM(mid[0],mid[1]-0.12,mid[2],0,-Math.PI/2,0),1.1)}
    // a bow on each festoon post, and a wreath on each street lamp, facing the road
    A.forEach(function(q){if(q[1]>0){bow(S,TM(q[0],5.5,q[1]-0.12,0,Math.PI,0),1.3)}});
    [[-50,1],[-34,-1],[-11,1],[2,-1],[22,1],[33,-1],[50,1]].forEach(function(l){var z=l[1]*5.75;wreath(S,B,TM(l[0],3.55,z-l[1]*0.2,0,l[1]>0?Math.PI:0,0),0.46)});
    // lights wound up the trunks of the palms beside the street and along the beach walk
    var WRAP=[];PALMI.forEach(function(P){P.list.forEach(function(p,i){var T=palmGeo.T&&palmGeo.T[p[3]+p[5]];if(!T||Math.abs(p[0])>58||!(Math.abs(p[1])<12||(p[1]<-24&&p[1]>-40)))return;   // beside the street, and along the beach walk
        var pts=[],N=Math.round(T.H*60),start=B.n;for(var k=0;k<=N;k++){var t=0.03+(T.top-0.03)*k/N,c=T.ctr(t),r=T.rad(t)+0.045,an=t*T.H/0.42*6.2832;pts.push([c[0]+Math.cos(an)*r,c[1],c[2]+Math.sin(an)*r])}
        B.line(pts,0.15,WRAP.length%2?[PINK,GOLD]:[GOLD,CREAM],1,P.M[i]);WRAP.push({P:P,i:i,a:start,b:B.n,hid:false})})});
    S.done();G.done();var im=B.done(),keep=im?im.instanceMatrix.array.slice():null,Z=new THREE.Matrix4().makeScale(0,0,0);
    // a palm that steps aside for the camera takes its lights with it
    XTICK=function(){if(!im)return;var ch=false;for(var w=0;w<WRAP.length;w++){var W=WRAP[w],h=!!W.P.hid[W.i];if(h===W.hid)continue;W.hid=h;ch=true;
        for(var j=W.a;j<W.b;j++){if(h)im.setMatrixAt(j,Z);else im.instanceMatrix.array.set(keep.subarray(j*16,j*16+16),j*16)}}if(ch)im.instanceMatrix.needsUpdate=true};
    // lit shapes on the utility poles: a star, then a snowflake, and so on down the street
    var n=0;POLES.forEach(function(pg){if(Math.abs(pg.position.x)>60)return;var PB=Bulbs(pg),cy=5.5,cz=0.5,R=0.85,pts=[],k;
      if(n++%2===0){for(k=0;k<=10;k++){var a=Math.PI/2+k*Math.PI/5,r=k%2?R*0.42:R;pts.push([Math.cos(a)*r,cy+Math.sin(a)*r,cz])}PB.line(pts,0.1,[GOLD],1)}
      else for(k=0;k<6;k++){var a2=k*Math.PI/3,cx=Math.cos(a2),sy=Math.sin(a2);PB.line([[0,cy,cz],[cx*R,cy+sy*R,cz]],0.1,[CREAM,AQUA],1);
        [-1,1].forEach(function(q){var b2=a2+q*0.8;PB.line([[cx*R*0.6,cy+sy*R*0.6,cz],[cx*R*0.6+Math.cos(b2)*R*0.3,cy+sy*R*0.6+Math.sin(b2)*R*0.3,cz]],0.1,[AQUA],1)})}
      PB.line([[0,cy,0.12],[0,cy,cz]],0.1,[CREAM],0.9);PB.done()})})();
  // ----- the beach, and the bus (Paige, Dec 13) -----
  (function(){var S=Solid(scene,LMAT,true),G=Solid(scene,GMAT),B=Bulbs(scene),px=-22,z0=SHORE-2.4,z1=-70,SANDC=0xecdcb8,k;
    // the pier: lights down both rails and round the end, a wreath on each lamp post, a star on a post at the far end
    [-1,1].forEach(function(q){B.line([[px+q*1.36,2.2,z0-0.3],[px+q*1.36,2.2,z1+2.3]],SP,ALL,1.1)});
    B.line([[px-1.36,2.2,z1+2.3],[px-2.2,2.36,z1+2.2],[px-2.2,2.36,z1-2.2],[px+2.2,2.36,z1-2.2],[px+2.2,2.36,z1+2.2],[px+1.36,2.2,z1+2.3]],SP,ALL,1.1);
    [[-1,z0-9],[1,z0-21]].forEach(function(q){wreath(S,B,TM(px+q[0]*1.36,3.35,q[1]+0.1),0.38)});
    S.add(new THREE.CylinderGeometry(0.05,0.06,2.6,6),TM(px,3.6,z1-2.2),0x6b5a48);G.add(starGeo(0.6),TM(px,5.3,z1-2.2),0xffd766);
    var sp=[];for(k=0;k<=10;k++){var a=Math.PI/2+k*Math.PI/5,r=k%2?0.3:0.72;sp.push([px+Math.cos(a)*r,5.3+Math.sin(a)*r,z1-2.2+0.12])}B.line(sp,0.09,[GOLD],1.1);
    // the lifeguard hut: lights round the roof, a wreath on the rail facing town, bows at the corners
    (function(x,z){B.line([[x-1.56,3.66,z-1.6],[x-1.56,3.66,z+1.4],[x+1.56,3.66,z+1.4],[x+1.56,3.66,z-1.6],[x-1.56,3.66,z-1.6]],SP,ALL,1.1);
      wreath(S,B,TM(x,2.0,z+1.44),0.4);[-1.45,1.45].forEach(function(q){bow(S,TM(x+q,2.36,z+1.43),0.9)})})(9,-36.5);
    // the kiosk: lights round the awning, a wreath on the counter, bows on the front posts
    (function(x,z){B.line([[x-1.56,2.52,z-1.47],[x-1.56,2.52,z+1.47],[x+1.56,2.52,z+1.47],[x+1.56,2.52,z-1.47],[x-1.56,2.52,z-1.47]],SP,ALL,1.1);
      wreath(S,B,TM(x,0.62,z+1.0),0.34);[-1.2,1.2].forEach(function(q){bow(S,TM(x+q,2.1,z+0.93),0.8)})})(-8,-33.6);
    // in the sand: a snowman made of sand, in a scarf, and a small lit tree in a bucket
    (function(x,z){S.add(SPH,TM(x,0.42,z,0,0,0,0.52,0.46,0.52),SANDC,0.06);S.add(SPH,TM(x,1.08,z,0,0,0,0.38,0.36,0.38),SANDC,0.06);S.add(SPH,TM(x,1.62,z,0,0,0,0.27),SANDC,0.06);
      S.add(new THREE.TorusGeometry(0.25,0.07,6,14),TM(x,1.4,z,Math.PI/2,0,0),BOW,0.1);S.add(BOX,TM(x+0.16,1.2,z+0.26,0,0,0.25,0.12,0.42,0.04),BOW,0.1);
      S.add(new THREE.ConeGeometry(0.045,0.26,6),TM(x,1.62,z+0.36,Math.PI/2,0,0),0xff8a5c);[-0.1,0.1].forEach(function(q){S.add(SPH,TM(x+q,1.7,z+0.24,0,0,0,0.03),0x2c2a28)});
      [0.95,1.15,0.6].forEach(function(y){S.add(SPH,TM(x,y,z+(y<0.8?0.5:0.37),0,0,0,0.035),0xff8a5c)});
      [-1,1].forEach(function(q){S.add(new THREE.CylinderGeometry(0.02,0.025,0.7,5),TM(x+q*0.6,1.2,z,0,0,q*-1.1),0x6b4a32)});
      S.add(new THREE.CylinderGeometry(0.2,0.24,0.06,10),TM(x,1.88,z),0x1f3a44);S.add(new THREE.CylinderGeometry(0.14,0.14,0.26,10),TM(x,2.02,z),0x1f3a44);
      colliders.push({x:x,z:z,w:1,d:1})})(1.4,-36.8);
    (function(x,z){var tiers=[[0.55,0.95,1.2],[1.2,0.72,1.1],[1.85,0.5,1.0]],TOP=2.85;
      S.add(new THREE.CylinderGeometry(0.3,0.24,0.5,10),TM(x,0.27,z),BOW,0.05);
      tiers.forEach(function(t,i){S.add(new THREE.ConeGeometry(t[1],t[2],12,1),TM(x,t[0]+t[2]/2,z,0,i*0.5,0),[0x17a99d,0x35c8ba,0x58e2d2][i],0.22)});
      function env(y){var r=0;tiers.forEach(function(t){if(y>=t[0]&&y<=t[0]+t[2])r=Math.max(r,t[1]*(1-(y-t[0])/t[2]))});return r}
      var pts=[];for(var j=0;j<=400;j++){var f=j/400,y=0.58+(TOP-0.75)*f,an=f*9*6.2832,r=env(y)+0.04;pts.push([x+Math.cos(an)*r,y,z+Math.sin(an)*r])}B.line(pts,0.11,TREEL,0.9);
      G.add(starGeo(0.26),TM(x,TOP+0.18,z),0xffd766);colliders.push({x:x,z:z,w:1,d:1})})(3.6,-36.0);
    S.done();G.done();B.done();
    // a wreath on the front of the bus
    MOVERS.forEach(function(g){if(!g.userData.bus)return;var BS=Solid(g,LMAT),BB=Bulbs(g);wreath(BS,BB,TM(0,1.28,-4.5,0,Math.PI,0),0.44);BS.done();BB.done()})})();
  renderer.shadowMap.needsUpdate=true;
})();
// ---------- Player ----------
// People at real adult size (1.75 m). Each is one jointed figure: a body built from smooth cross-sections (so the chest,
// waist, hips, calves and forearms have real shapes), dressed in a short-sleeved shirt and trousers or shorts, with a
// face, hands, shoes and one of a few hairstyles. Fifteen joints carry it: knees and elbows bend, the hips and
// shoulders counter-turn as it walks, and it shifts its weight and looks about when it stands. Built in code, no files.
var PBONES=['hips','spine','chest','neck','head','armL','foreL','armR','foreR','thighL','shinL','footL','thighR','shinR','footR'];
var PPARENT={spine:'hips',chest:'spine',neck:'chest',head:'neck',armL:'chest',foreL:'armL',armR:'chest',foreR:'armR',thighL:'hips',shinL:'thighL',footL:'shinL',thighR:'hips',shinR:'thighR',footR:'shinR'};
var PGEO={},PMATS={},PEOPLE=[];
function pmat(c){return PMATS[c]||(PMATS[c]=new THREE.MeshLambertMaterial({color:c,skinning:true,side:THREE.DoubleSide}))}
function personGeo(fem,shorts){
  var A=[],bi={},i,sx=fem?0.166:0.188,hx=fem?0.092:0.088;for(i=0;i<7;i++)A.push({p:[],n:[],si:[],sw:[]});PBONES.forEach(function(b,k){bi[b]=k});
  var bind={hips:[0,0.93,0],spine:[0,1.08,0],chest:[0,1.28,0],neck:[0,1.49,0],head:[0,1.55,0],armL:[-sx,1.41,0],foreL:[-sx-0.02,1.12,0],armR:[sx,1.41,0],foreR:[sx+0.02,1.12,0],
    thighL:[-hx,0.92,0],shinL:[-hx+0.004,0.5,0],footL:[-hx+0.006,0.085,0],thighR:[hx,0.92,0],shinR:[hx-0.004,0.5,0],footR:[hx-0.006,0.085,0]};
  function vtx(m,p,n,w){var a=A[m];a.p.push(p[0],p[1],p[2]);a.n.push(n[0],n[1],n[2]);a.si.push(bi[w[0]],w.length>2?bi[w[2]]:0,0,0);a.sw.push(w[1],w.length>2?w[3]:0,0,0)}
  function mix(a,b,t){t=Math.max(0,Math.min(1,t));return t<=0?[a,1]:t>=1?[b,1]:[a,1-t,b,t]}
  function loft(m,R,seg,capA,capB){var k,j;
    function pt(r,j){var a=j/seg*6.2832,ca=Math.cos(a),sa=Math.sin(a),e=r.e||1,x=(ca<0?-1:1)*Math.pow(Math.abs(ca),e),y=(sa<0?-1:1)*Math.pow(Math.abs(sa),e);
      var lu=Math.hypot(r.u[0],r.u[1],r.u[2])||1e-6,lv=Math.hypot(r.v[0],r.v[1],r.v[2])||1e-6,n=[r.u[0]*ca/(lu*lu)+r.v[0]*sa/(lv*lv),r.u[1]*ca/(lu*lu)+r.v[1]*sa/(lv*lv),r.u[2]*ca/(lu*lu)+r.v[2]*sa/(lv*lv)],l=Math.hypot(n[0],n[1],n[2])||1;
      return [[r.c[0]+r.u[0]*x+r.v[0]*y,r.c[1]+r.u[1]*x+r.v[1]*y,r.c[2]+r.u[2]*x+r.v[2]*y],[n[0]/l,n[1]/l,n[2]/l]]}
    for(k=0;k<R.length-1;k++)for(j=0;j<seg;j++){var a=pt(R[k],j),b=pt(R[k],j+1),c=pt(R[k+1],j+1),d=pt(R[k+1],j);
      [[a,R[k]],[d,R[k+1]],[c,R[k+1]],[a,R[k]],[c,R[k+1]],[b,R[k]]].forEach(function(q){vtx(m,q[0][0],q[0][1],q[1].w)})}
    [[capA,R[0],R[1]],[capB,R[R.length-1],R[R.length-2]]].forEach(function(q){if(!q[0])return;var r=q[1],o=q[2],n=[r.c[0]-o.c[0],r.c[1]-o.c[1],r.c[2]-o.c[2]],l=Math.hypot(n[0],n[1],n[2])||1;n=[n[0]/l,n[1]/l,n[2]/l];
      for(j=0;j<seg;j++){vtx(m,r.c,n,r.w);vtx(m,pt(r,j)[0],n,r.w);vtx(m,pt(r,j+1)[0],n,r.w)}})}
  function blobAt(m,c,r,w){var g=personGeo.sp||(personGeo.sp=new THREE.SphereGeometry(1,8,6).toNonIndexed()),P=g.attributes.position;
    for(var k=0;k<P.count;k++){var x=P.getX(k),y=P.getY(k),z=P.getZ(k),n=[x/r[0],y/r[1],z/r[2]],l=Math.hypot(n[0],n[1],n[2])||1;vtx(m,[c[0]+x*r[0],c[1]+y*r[1],c[2]+z*r[2]],[n[0]/l,n[1]/l,n[2]/l],w)}}
  function tw(y){return y<0.98?['hips',1]:y<1.14?mix('hips','spine',(y-0.98)/0.16):y<1.3?mix('spine','chest',(y-1.14)/0.16):y<1.47?['chest',1]:y<1.515?mix('chest','neck',(y-1.47)/0.045):y<1.555?mix('neck','head',(y-1.515)/0.04):['head',1]}
  function V(y,rx,rz,zc,xc,w,e){return {c:[xc||0,y,zc||0],u:[rx,0,0],v:[0,0,rz],w:w||tw(y),e:e||1}}
  // torso: [height, half-width, half-depth, forward offset]
  var T=fem?[[0.8,0.09,0.085,0],[0.86,0.162,0.108,0],[0.93,0.18,0.118,-0.008],[1.0,0.166,0.108,0],[1.08,0.128,0.092,0.004],[1.18,0.14,0.1,0.012],[1.29,0.156,0.124,0.028],[1.38,0.168,0.106,0.008],[1.435,0.165,0.092,0],[1.46,0.126,0.08,-0.002],[1.478,0.09,0.07,-0.005]]
          :[[0.8,0.09,0.085,0],[0.86,0.152,0.104,0],[0.93,0.168,0.112,-0.005],[1.0,0.163,0.108,0],[1.08,0.148,0.1,0.005],[1.18,0.16,0.108,0.008],[1.3,0.18,0.12,0.012],[1.39,0.19,0.112,0.005],[1.435,0.186,0.098,0],[1.46,0.142,0.086,-0.002],[1.478,0.1,0.075,-0.005]];
  function at(y){for(var k=0;k<T.length-1;k++)if(y<=T[k+1][0]){var f=(y-T[k][0])/(T[k+1][0]-T[k][0]);return T[k].map(function(v,q){return v+(T[k+1][q]-v)*f})}return T[T.length-1]}
  loft(2,T.filter(function(r){return r[0]<=1.0}).map(function(r){return V(r[0],r[1],r[2],r[3],0,null,0.9)}),14,true,false);               // hips and seat, in the trousers' colour
  var sh=[at(0.975)].concat(T.filter(function(r){return r[0]>=1.0})).map(function(r,k){return V(r[0],r[1]+(k?0.008:0.014),r[2]+(k?0.008:0.014),r[3],0,null,0.9)});
  sh.push(V(1.492,0.07,0.064,-0.004));loft(1,sh,14,false,false);                                                                          // shirt, hanging just over the waistband
  // neck and head
  var hs=fem?1.02:1.06,H=[[1.45,0.06,0.058,-0.004],[1.5,0.052,0.054,-0.004],[1.535,0.048,0.052,0],[1.548,0.046,0.052,0.012],[1.565,0.058,0.07,0.016],[1.59,0.066,0.084,0.014],[1.625,0.071,0.092,0.008],[1.66,0.074,0.096,0.004],[1.695,0.074,0.096,0],[1.725,0.068,0.088,-0.004],[1.745,0.052,0.068,-0.006],[1.757,0.026,0.035,-0.006]];
  loft(0,H.map(function(r){return V(r[0]>1.56?1.56+(r[0]-1.56)*hs:r[0],r[1]*(r[0]>1.54?hs:1),r[2]*(r[0]>1.54?hs:1),r[3])}),14,false,true);
  function hy(y){return 1.56+(y-1.56)*hs}
  var hd=['head',1];blobAt(0,[0,hy(1.63),0.1*hs+0.003],[0.011,0.02,0.014],hd);                                                                 // nose
  [-1,1].forEach(function(q){blobAt(0,[q*0.073*hs,hy(1.645),0],[0.008,0.022,0.013],hd);                                                       // ears
    blobAt(5,[q*0.028,hy(1.662),0.0915*hs],[0.012,0.0068,0.004],hd);blobAt(4,[q*0.028,hy(1.662),0.0935*hs],[0.0072,0.0056,0.0035],hd);            // eyes
    blobAt(4,[q*0.028,hy(1.679),0.0915*hs],[0.014,0.0032,0.005],hd)});                                                                         // brows
  blobAt(6,[0,hy(1.597),0.0955*hs],[0.017,0.0045,0.005],hd);                                                                                   // mouth
  // arms: hanging at the sides, palms to the thighs. [distance from the shoulder, radius]
  [-1,1].forEach(function(q){var S=q<0?'L':'R',J=bind['arm'+S],ax=[q*0.07,-1,0],al=Math.hypot(ax[0],ax[1]);ax=[ax[0]/al,ax[1]/al,0];var ux=[-ax[1],ax[0],0];
    function AR(t,rx,rz,grow){var w=t<0.24?['arm'+S,1]:t<0.36?mix('arm'+S,'fore'+S,(t-0.24)/0.12):['fore'+S,1];grow=grow||0;rz=rz||rx;
      return {c:[J[0]+ax[0]*t,J[1]+ax[1]*t,0],u:[ux[0]*(rx+grow),ux[1]*(rx+grow),0],v:[0,0,rz+grow],w:w}}
    loft(0,[[0.1,0.048],[0.17,0.044],[0.26,0.039],[0.3,0.038],[0.34,0.04],[0.42,0.036],[0.52,0.028],[0.565,0.025],[0.59,0.016,0.032],[0.64,0.017,0.038],[0.69,0.013,0.034],[0.725,0.008,0.02]].map(function(r){return AR(r[0],r[1],r[2])}),10,false,true);
    blobAt(0,[J[0]+ax[0]*0.63,J[1]+ax[1]*0.63,0.036],[0.01,0.03,0.011],['fore'+S,1]);                                                      // thumb
    loft(1,[[-0.022,0.016],[-0.01,0.034],[0.015,0.044],[0.06,0.046],[0.12,0.045],[0.165,0.046]].map(function(r){return AR(r[0],r[1],0,0.004)}),10,true,false)}); // sleeve
  // legs: [height, half-width, half-depth, forward offset]
  var LG=[[0.94,0.075,0.085,0],[0.86,0.082,0.09,0],[0.72,0.074,0.082,0],[0.58,0.06,0.066,0],[0.5,0.052,0.057,0.004],[0.44,0.05,0.056,-0.006],[0.36,0.053,0.06,-0.014],[0.26,0.044,0.05,-0.01],[0.16,0.035,0.04,-0.004],[0.085,0.032,0.038,0]];
  [-1,1].forEach(function(q){var S=q<0?'L':'R';
    function lw(y){return y>0.56?['thigh'+S,1]:y>0.44?mix('thigh'+S,'shin'+S,(0.56-y)/0.12):['shin'+S,1]}
    function lx(y){return q*(hx-0.008*(0.94-y))}
    if(shorts){loft(0,LG.filter(function(r){return r[0]<=0.58}).map(function(r){return V(r[0],r[1],r[2],r[3],lx(r[0]),lw(r[0]))}),12,false,true);
      loft(2,[[0.94,0.089,0.099,0],[0.86,0.096,0.104,0],[0.72,0.09,0.097,0],[0.56,0.082,0.088,0]].map(function(r){return V(r[0],r[1],r[2],r[3],lx(r[0]),lw(r[0]))}),12,false,true)}
    else loft(2,[[0.94,0.089,0.099,0],[0.86,0.096,0.104,0],[0.72,0.088,0.096,0],[0.58,0.074,0.08,0],[0.5,0.068,0.073,0.002],[0.4,0.066,0.072,-0.008],[0.26,0.061,0.066,-0.006],[0.1,0.057,0.062,0]].map(function(r){return V(r[0],r[1],r[2],r[3],lx(r[0]),lw(r[0]))}),12,false,true);
    // shoe, lofted from heel to toe
    var f0=A[3].p.length;loft(3,[[-0.075,0.02,0.02,0.045],[-0.06,0.034,0.04,0.05],[-0.01,0.04,0.052,0.055],[0.06,0.044,0.042,0.046],[0.12,0.047,0.032,0.036],[0.17,0.042,0.024,0.028],[0.195,0.025,0.014,0.02]].map(function(r){
      return {c:[lx(0.085),r[3],r[0]],u:[r[1],0,0],v:[0,r[2],0],w:['foot'+S,1]}}),10,true,true);
    for(var k=f0+1;k<A[3].p.length;k+=3)if(A[3].p[k]<0.006)A[3].p[k]=0.006;
    loft(5,[[-0.078,0.022],[-0.06,0.037],[-0.01,0.043],[0.06,0.047],[0.12,0.05],[0.17,0.045],[0.198,0.027]].map(function(r){return {c:[lx(0.085),0.013,r[0]],u:[r[1],0,0],v:[0,0.013,0],w:['foot'+S,1]}}),10,true,true)});   // sole
  var n=0;A.forEach(function(a){n+=a.p.length/3});var P=new Float32Array(n*3),N=new Float32Array(n*3),SI=new Uint16Array(n*4),SW=new Float32Array(n*4),geo=new THREE.BufferGeometry(),off=0;
  A.forEach(function(a,m){var c=a.p.length/3;P.set(a.p,off*3);N.set(a.n,off*3);SI.set(a.si,off*4);SW.set(a.sw,off*4);geo.addGroup(off,c,m);off+=c});
  geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4));
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0.9,0),1.3);return {geo:geo,bind:bind}}
// hair, as a still shape fixed to the head: 0 short, 1 long, 2 a bun, 3 a bob, 4 close-cropped
var HAIRG={};
function hairGeo(style){if(HAIRG[style])return HAIRG[style];var parts=[];
  function add(g,sx,sy,sz,x,y,z,rx){g.scale(sx,sy,sz);if(rx)g.rotateX(rx);g.translate(x,y-1.55,z);g.computeVertexNormals();parts.push(g.toNonIndexed())}
  var th=style===4?0.5:0.56;add(new THREE.SphereGeometry(1,16,10,0,Math.PI*2,0,Math.PI*th),style===4?0.077:0.081,style===4?0.094:0.1,style===4?0.1:0.105,0,1.668,-0.004,-0.42);
  if(style===1){add(new THREE.SphereGeometry(1,12,8),0.078,0.125,0.04,0,1.58,-0.075);[-1,1].forEach(function(q){add(new THREE.SphereGeometry(1,8,6),0.016,0.09,0.034,q*0.07,1.6,-0.046)})}
  if(style===2)add(new THREE.SphereGeometry(1,10,8),0.036,0.034,0.036,0,1.735,-0.085);
  if(style===3){add(new THREE.SphereGeometry(1,12,8),0.084,0.075,0.062,0,1.635,-0.045);[-1,1].forEach(function(q){add(new THREE.SphereGeometry(1,8,6),0.02,0.065,0.05,q*0.075,1.63,-0.012)})}
  var n=0;parts.forEach(function(g){n+=g.attributes.position.count});var P=new Float32Array(n*3),N=new Float32Array(n*3),off=0;
  parts.forEach(function(g){P.set(g.attributes.position.array,off*3);N.set(g.attributes.normal.array,off*3);off+=g.attributes.position.count});
  var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));return HAIRG[style]=geo}
function makePerson(SHIRT,PANTS,HAIR,SKIN,long,opt){opt=opt||{};var fem=opt.fem!=null?opt.fem:!!long,key=(fem?'f':'m')+(opt.shorts?'s':'t'),G=PGEO[key]||(PGEO[key]=personGeo(fem,!!opt.shorts));
  var g=new THREE.Group(),B={},bones=PBONES.map(function(n){var b=new THREE.Bone();b.name=n;B[n]=b;return b});
  PBONES.forEach(function(n){var p=PPARENT[n],a=G.bind[n],q=p?G.bind[p]:[0,0,0];B[n].position.set(a[0]-q[0],a[1]-q[1],a[2]-q[2]);if(p)B[p].add(B[n])});
  var lip=new THREE.Color(SKIN);lip.setRGB(lip.r*0.82,lip.g*0.56,lip.b*0.56);
  var mesh=new THREE.SkinnedMesh(G.geo,[SKIN,SHIRT,PANTS,opt.shoe==null?0x2d2a2a:opt.shoe,0x22262b,0xf4f1ea,lip.getHex()].map(pmat));
  mesh.add(B.hips);mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(bones));mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;g.add(mesh);
  var hm=new THREE.Mesh(hairGeo(opt.hair!=null?opt.hair:(long?1:0)),smat(HAIR));hm.castShadow=true;hm.scale.setScalar(fem?1.06:1.06);hm.position.y=0.004;B.head.add(hm);
  g.scale.setScalar((fem?0.95:1)*(opt.k||1));scene.add(g);
  var o={g:g,B:B,seed:PEOPLE.length*2.1+0.7,hipY:G.bind.hips[1],amt:0};PEOPLE.push(o);posePerson(o,0,0,0,0);return o}
// ph: where the figure is in its stride; go: 1 while walking, 0 standing (eased); t: the clock, for breathing and looking about
// The pier: a deck 1.2 m up, reached by steps at its landward end, with a wider platform at the far end. Beyond the beach (z < -40) it is the only place to stand.
var PIER={x:-22,z0:SHORE-2.4,z1:-70,top:1.22};
function onPier(x,z,m){m=m||0;var dx=Math.abs(x-PIER.x);return (dx<1.4+m&&z<PIER.z0+1.9&&z>PIER.z1-0.1)||(dx<2.2+m&&z<PIER.z1+2.2&&z>PIER.z1-2.2-m)}
function groundY(x,z){if(onPier(x,z))return z>PIER.z0?PIER.top*Math.max(0.1,Math.min(1,(PIER.z0+1.9-z)/1.7)):PIER.top;var a=Math.abs(z);return a<4.12?0.1:a<5.95?0.2:(z>SHORE&&z<SHORE+2.8)?0.12:z<SHORE?0.03:0.06}
function posePerson(o,ph,go,t,dt){var B=o.B;o.amt+=(go-o.amt)*Math.min(1,(dt||1)*7);var a=o.amt,idle=1-a,s=Math.sin(ph),br=Math.sin(t*1.5+o.seed),sway=Math.sin(t*0.45+o.seed);
  [['L',ph,-1],['R',ph+Math.PI,1]].forEach(function(q){var p=q[1],sn=Math.sin(p),kf=Math.max(0,Math.cos(p+0.35)),th=-(0.44*sn+0.05)*a,kn=(0.08+0.95*kf*kf)*a,ap=p+Math.PI,as=Math.sin(ap);
    B['thigh'+q[0]].rotation.x=th+0.02*idle*sway*q[2];B['shin'+q[0]].rotation.x=kn;B['foot'+q[0]].rotation.x=-(th+kn)*0.7+0.18*Math.max(0,-sn)*a;
    B['arm'+q[0]].rotation.x=-0.42*as*a;B['arm'+q[0]].rotation.z=q[2]*(0.02+0.012*idle*br);B['fore'+q[0]].rotation.x=-(0.2+0.26*Math.max(0,as))*a-0.1*idle});
  B.hips.position.y=o.hipY-0.02*a*(0.5-0.5*Math.cos(ph*2))-0.004*idle;B.hips.rotation.y=0.1*s*a;B.hips.rotation.z=0.03*Math.cos(ph)*a+0.02*idle*sway;
  B.spine.rotation.x=0.05*a+0.01*idle*br;B.spine.rotation.z=-0.02*idle*sway;B.chest.rotation.y=-0.2*s*a;B.chest.rotation.x=0.012*idle*br;
  B.neck.rotation.y=0.1*s*a;B.head.rotation.y=0.16*idle*Math.sin(t*0.31+o.seed*2);B.head.rotation.x=0.04*idle*Math.sin(t*0.23+o.seed);
  // townspeople notice the visitor: the head and shoulders turn to look, and the first time you come close they raise a hand
  var lk=o.lk||0;if(lk){B.head.rotation.y+=lk*0.55;B.neck.rotation.y+=lk*0.3;B.chest.rotation.y+=lk*0.15}
  var w=o.wv>0?Math.sin(Math.min(1,(1.9-o.wv)/0.35,o.wv/0.35)*Math.PI/2):0;B.foreR.rotation.z=(0.95+0.3*Math.sin(t*9))*w;if(w){B.armR.rotation.z+=1.75*w;B.armR.rotation.x*=1-w;B.foreR.rotation.x*=1-w}
  // seated (the visitor in a car): thighs forward, knees bent, hands forward, so the legs fold inside the car and do not go down through the floor
  var si=o.sit||0;if(si){['L','R'].forEach(function(q){var T=B['thigh'+q],S2=B['shin'+q],F=B['foot'+q],A=B['arm'+q],E=B['fore'+q];T.rotation.x+=(-1.45-T.rotation.x)*si;S2.rotation.x+=(0.6-S2.rotation.x)*si;F.rotation.x+=(0.35-F.rotation.x)*si;A.rotation.x+=(-0.85-A.rotation.x)*si;E.rotation.x+=(-0.45-E.rotation.x)*si})}}
var PL=makePerson(0x2f8f8a,0x3f6fa8,0x1c1715,0xf0c9a0,1,{hair:1,shoe:0xeeeae0}),person=PL.g;
// Modelled people. Each code-built figure above is a stand-in: once its sculpted figure (body, clothes, hair and shoes
// from the MakeHuman base mesh, see ASSETS.md) has loaded it takes over the same fifteen joints, so the walk, the
// standing sway and everything else that moves a person carries on unchanged. If a file fails, the stand-in stays.
var PFILES={},PLOOKS={};
function b64bytes(s){var b=atob(s),n=b.length,a=new Uint8Array(n);for(var i=0;i<n;i++)a[i]=b.charCodeAt(i);return a}
function personFile(name){return PFILES[name]||(PFILES[name]=fetch('/assets/models/people/'+name+'.json').then(function(r){if(!r.ok)throw new Error(name);return r.json()}).then(function(d){
  var p16=new Int16Array(b64bytes(d.pos).buffer),P=new Float32Array(p16.length),i;for(i=0;i<P.length;i++)P[i]=p16[i]*d.sc;
  var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));
  geo.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b64bytes(d.nor).buffer),3,true));
  geo.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(b64bytes(d.uv).buffer),2,true));
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(b64bytes(d.si)),4));
  geo.setAttribute('skinWeight',new THREE.BufferAttribute(b64bytes(d.sw),4,true));
  var ix=b64bytes(d.idx).buffer;geo.setIndex(new THREE.BufferAttribute(d.i32?new Uint32Array(ix):new Uint16Array(ix),1));
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0.9,0),1.4);return {geo:geo,bind:d.bind}}))}
function personLook(name){return PLOOKS[name]||(PLOOKS[name]=new Promise(function(ok,no){new THREE.TextureLoader().load('/assets/models/people/'+name+'.webp',function(t){
  t.anisotropy=4;ok(new THREE.MeshLambertMaterial({map:t,emissiveMap:t,emissive:0x1c1c1c,skinning:true,side:THREE.DoubleSide,alphaTest:0.5}))},undefined,no)}))}
function dressPerson(o,mesh,look,k){return Promise.all([personFile(mesh),personLook(look)]).then(function(r){var G=r[0],g=o.g,B={},bones=PBONES.map(function(n){var b=new THREE.Bone();b.name=n;B[n]=b;return b});
  PBONES.forEach(function(n){var p=PPARENT[n],a=G.bind[n],q=p?G.bind[p]:[0,0,0];B[n].position.set(a[0]-q[0],a[1]-q[1],a[2]-q[2]);if(p)B[p].add(B[n])});
  var m=new THREE.SkinnedMesh(G.geo,r[1]);m.add(B.hips);var old=g.children.slice();old.forEach(function(c){g.remove(c)});
  var sc=g.scale.x,px=g.position.clone(),ry=g.rotation.y;g.scale.setScalar(1);g.position.set(0,0,0);g.rotation.y=0;g.updateMatrixWorld(true);g.add(m);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(bones));
  g.scale.setScalar(k||1);g.position.copy(px);g.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;o.B=B;o.hipY=G.bind.hips[1];o.model=mesh;posePerson(o,0,o.amt>0.5?1:0,0,0)})['catch'](function(){})}

// floating marker: a map pin with a yellow star, always facing the camera
var icon=(function(){var c=document.createElement('canvas');c.width=128;c.height=168;var g=c.getContext('2d');
  g.beginPath();g.moveTo(64,162);g.bezierCurveTo(22,104,8,84,8,60);g.arc(64,60,56,Math.PI,0);g.bezierCurveTo(120,84,106,104,64,162);g.closePath();
  g.fillStyle='#d2562f';g.fill();g.lineWidth=7;g.strokeStyle='#ffffff';g.stroke();
  g.beginPath();for(var si=0;si<10;si++){var sa=-Math.PI/2+si*Math.PI/5,sr=si%2?17:40;g.lineTo(64+Math.cos(sa)*sr,61+Math.sin(sa)*sr)}g.closePath();
  g.fillStyle='#ffd23f';g.fill();g.lineWidth=4;g.lineJoin='round';g.strokeStyle='#a8401f';g.stroke();
  var t=new THREE.CanvasTexture(c);t.minFilter=THREE.LinearFilter;
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false}));s.scale.set(0.85,1.12,1);s.renderOrder=11;scene.add(s);return s})();

var st={x:-24,z:4.85,th:Math.PI/2,v:0};
var path=[],arriving=null,faceT=null,walkT=0,stuck=0,carWait=0,noProgT=0,noProgD=0,near=null,camSnap=true;
var marker=M(new THREE.RingGeometry(0.32,0.48,24),glow(0xffffff,0.85),0,0.22,0,null,true);marker.rotation.x=-Math.PI/2;marker.receiveShadow=false;marker.visible=false;
// the ring sits just above whatever ground it lands on and is pulled forward in depth, so it never flickers against paving or lawn
marker.material.depthWrite=false;marker.material.polygonOffset=true;marker.material.polygonOffsetFactor=-4;marker.material.polygonOffsetUnits=-60;marker.renderOrder=6;

function blocked(ax,az,bx,bz){
  var n=Math.ceil(Math.hypot(bx-ax,bz-az)/0.6);
  for(var k=1;k<n;k++){var x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n;
    for(var i=0;i<colliders.length;i++){var c=colliders[i];if(Math.abs(x-c.x)<c.w/2+0.65&&Math.abs(z-c.z)<c.d/2+0.65)return true}}
  return false;
}
// Route finding. The town is laid over a half-metre grid; a cell is closed if standing there would touch an obstacle.
// A click finds the shortest open route (A*), then drops every corner that can be skipped with a clear straight line.
// If the place clicked is itself closed (inside a hedge, a wall, the pond) the walk ends at the nearest open spot.
var NAV=null;
// Dec 21 (QA C-01, C-02, C-04): how near she may come to a thing, measured from its edge. Slim street furniture (a lamp, a post, a
// sign pole, a bin: nothing wider than 0.7 m) is given 0.45 m, everything else 0.6 m as before. At 0.6 m a lamp at the back of
// the pavement and a parked car at the kerb left no open cell between them, so routes stepped into the road to get by, and a
// post left a gap too narrow to walk. The walker (step, in 06-play.js) and the route grid below both use this, so the two agree
// about where she fits.
function clearOf(c){return Math.max(c.w,c.d)<=0.7?0.45:0.6}
function navGrid(){if(NAV&&NAV.n===colliders.length)return NAV;var C=0.5,x0=-58,z0=-73,W=233,H=227,g=new Uint8Array(W*H);
  colliders.forEach(function(c){var r=clearOf(c)+0.04,a=Math.max(0,Math.ceil((c.x-c.w/2-r-x0)/C)),b=Math.min(W-1,Math.floor((c.x+c.w/2+r-x0)/C)),d=Math.max(0,Math.ceil((c.z-c.d/2-r-z0)/C)),e=Math.min(H-1,Math.floor((c.z+c.d/2+r-z0)/C));
    for(var k=d;k<=e;k++)for(var i=a;i<=b;i++)g[k*W+i]=1});
  // out past the beach there is only the pier to stand on
  for(var k2=0;k2<H;k2++){var zz=z0+k2*C;if(zz>=-40)break;for(var i2=0;i2<W;i2++){var xx=x0+i2*C,dxp=Math.abs(xx-PIER.x);if(!((dxp<=0.8&&zz>=PIER.z1)||(dxp<=1.7&&zz<=PIER.z1+1.7&&zz>=PIER.z1-1.7)))g[k2*W+i2]=1}}
  // Dec 11 (#760, Paige): planned walks keep to the pavements and cross the street straight over. The rows of the grid that
  // lie on the road (out to where a passing car reaches, |z| < 4.3) are marked here, and navRoute makes them dear to walk on.
  var rd=new Uint8Array(H);for(var k3=0;k3<H;k3++)if(Math.abs(z0+k3*C)<4.3)rd[k3]=1;
  return NAV={n:colliders.length,C:C,x0:x0,z0:z0,W:W,H:H,g:g,rd:rd}}
// how much of a straight line between two cells lies on the road, in cells
function navRoad(N,a,b){var L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L*2)),r=0;for(var k=0;k<=n;k++)if(N.rd[Math.round(a[1]+(b[1]-a[1])*k/n)])r++;return L*r/(n+1)}
function navCell(N,x,z){return [Math.max(0,Math.min(N.W-1,Math.round((x-N.x0)/N.C))),Math.max(0,Math.min(N.H-1,Math.round((z-N.z0)/N.C)))]}
function navOpen(N,c){if(!N.g[c[1]*N.W+c[0]])return c; // nearest open cell, searching outward in rings
  for(var r=1;r<40;r++){var best=null,bd=1e9;for(var dz=-r;dz<=r;dz++)for(var dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
      var i=c[0]+dx,k=c[1]+dz;if(i<0||k<0||i>=N.W||k>=N.H||N.g[k*N.W+i])continue;var d=dx*dx+dz*dz;if(d<bd){bd=d;best=[i,k]}}if(best)return best}return c}
function navClear(N,a,b){var n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*2);for(var k=1;k<n;k++){var i=Math.round(a[0]+(b[0]-a[0])*k/n),j=Math.round(a[1]+(b[1]-a[1])*k/n);if(N.g[j*N.W+i])return false}return true}
function navRoute(N,a,b){var W=N.W,H=N.H,g=N.g,S=a[1]*W+a[0],T=b[1]*W+b[0],cost=new Float32Array(W*H).fill(1e9),from=new Int32Array(W*H).fill(-1),heap=[[0,S]],done=new Uint8Array(W*H);cost[S]=0;
  function push(e){var i=heap.push(e)-1;while(i>0){var p=(i-1)>>1;if(heap[p][0]<=e[0])break;heap[i]=heap[p];i=p}heap[i]=e}
  function pop(){var t=heap[0],e=heap.pop();if(heap.length){var i=0,n=heap.length;for(;;){var l=2*i+1,r=l+1,m=l;if(l>=n)break;if(r<n&&heap[r][0]<heap[l][0])m=r;if(heap[m][0]>=e[0])break;heap[i]=heap[m];i=m}heap[i]=e}return t}
  function hf(n){var dx=Math.abs(n%W-b[0]),dz=Math.abs((n/W|0)-b[1]);return Math.max(dx,dz)+0.414*Math.min(dx,dz)}
  while(heap.length){var cur=pop()[1];if(cur===T)break;if(done[cur])continue;done[cur]=1;
    var cx=cur%W,cz=cur/W|0;for(var dz=-1;dz<=1;dz++)for(var dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;var nx=cx+dx,nz=cz+dz;if(nx<0||nz<0||nx>=W||nz>=H)continue;var n=nz*W+nx;
      if(g[n]||done[n]||(dx&&dz&&(g[cz*W+nx]||g[nz*W+cx])))continue;var c=cost[cur]+(dx&&dz?1.414:1)*(N.rd[nz]?4:1);if(c<cost[n]){cost[n]=c;from[n]=cur;push([c+hf(n),n])}}}
  if(from[T]<0&&T!==S)return null;var cells=[];for(var n2=T;n2>=0;n2=from[n2]){cells.push([n2%W,n2/W|0]);if(n2===S)break}cells.reverse();
  // corners are dropped only where the straight line is clear and puts her on the road no longer than the found route did,
  // so a walk along the pavement is not straightened back into a long diagonal down the street
  var onRd=[0];for(var q=1;q<cells.length;q++)onRd.push(onRd[q-1]+(N.rd[cells[q][1]]?Math.hypot(cells[q][0]-cells[q-1][0],cells[q][1]-cells[q-1][1]):0));
  var out=[],k=0;while(k<cells.length-1){var m=cells.length-1;while(m>k+1&&!(navClear(N,cells[k],cells[m])&&navRoad(N,cells[k],cells[m])<=onRd[m]-onRd[k]+1.5))m--;out.push(cells[m]);k=m}return out}
function walkTo(x,z,place){
  x=Math.max(-55,Math.min(55,x));z=Math.max(onPier(x,z,0.6)?PIER.z1-1.7:-40,Math.min(27,z));
  path=[];arriving=place||null;faceT=null;stuck=0;carWait=0;noProgT=0;noProgD=1e9;
  var N=navGrid(),a=navOpen(N,navCell(N,st.x,st.z)),b0=navCell(N,x,z),b=navOpen(N,b0),moved=b!==b0,r=navRoute(N,a,b);
  if(moved){x=N.x0+b[0]*N.C;z=N.z0+b[1]*N.C}
  if(r&&r.length){r.forEach(function(c,i){path.push(i===r.length-1?{x:x,z:z}:{x:N.x0+c[0]*N.C,z:N.z0+c[1]*N.C})})}
  else if(r)path.push({x:x,z:z});
  else{marker.visible=false;arriving=null;return} // no way there (walled in): stay put rather than push against things
  marker.position.x=x;marker.position.z=z;marker.position.y=groundY(x,z)+0.07;marker.visible=true;
}
walkToPlace=function(p){walkTo(p.door[0],p.door[1],p)};
function stopWalk(){path=[];arriving=null;marker.visible=false}
// Dec 9 (#760): a walk the town could not finish. Only the place's id goes out, never a position, and only on the
// production hosts for a visitor who has not opted out. Nothing is sent when the visitor stops a walk themselves.
function gaveUp(){var pl=arriving,to=pl&&pl.id?pl.id:'spot',dr=pl&&pl.door;stopWalk();
  // Paige, Dec 11 (#760): a walk to a place that cannot finish ends at that place's door, so the trip always ends
  // where she asked. The camera is left to glide there. A walk to a clicked spot has no door, so it still says so.
  if(dr&&free(dr[0],dr[1],0.3)){st.x=dr[0];st.z=dr[1];faceT=Math.atan2(pl.x-st.x,pl.z-st.z)}
  // Paige, Dec 9: say so. It used to stop silently, which looked the same as having arrived.
  else toast('','Couldn’t get there from here.');
  try{if(window.siteTrack)window.siteTrack('town_walk_gave_up',{place:to})}catch(_){}}

var WALKERS=[];
// ---------- townspeople and a car that drives through and yields to you ----------
// [from x, to x, z, shirt, trousers, hair, skin, long hair, {fem, shorts, hair style, shoe, k: height}]
[[-40,30,5.0,0xc94f3a,0x3a3f4a,0x2b2018,0xd9a877,0,{hair:4}],[35,-20,-5.0,0xf2c94c,0xe9e2d0,0x1c1410,0x8d5a3c,1,{shorts:1,hair:2,shoe:0xf4f1ea}],
 [-5,45,5.0,0x7a5fa8,0x2b3a55,0xb08a5a,0xf0c9a0,1,{hair:3}],[-45,5,-5.0,0x4f7cac,0xc9b79a,0x8a8f96,0xe6b894,0,{shorts:1,k:1.03}],
 [20,-50,5.35,0xf7a8b8,0x3a4a5a,0x3a2416,0xc68f6a,1,{hair:1,k:0.97}],[-30,50,-5.35,0xf4f1ea,0x2f5f6a,0x1c1410,0x6f4a34,0,{hair:4,shorts:1,k:1.02}],
 [50,10,-30,0x9fe0cf,0xf2d9b8,0xd9b25a,0xf0c9a0,1,{hair:2,shorts:1,shoe:0xe8642a}],[-52,-8,-29.6,0xe8642a,0x2b3a55,0x4a2f20,0xa9764f,0,{shorts:1,k:0.98}]].forEach(function(n,i){
  var P=makePerson(n[3],n[4],n[5],n[6],n[7],n[8]),x=n[0],dir=n[1]>n[0]?1:-1,a=Math.min(n[0],n[1]),b=Math.max(n[0],n[1]),wt=0,ph=i*1.7,sp=1.25+(i%3)*0.12,face=0;
  P.g.position.set(x,0,n[2]);
  critters.push(function(t,dt){
    if(wt>0)wt-=dt;
    else{x+=dir*sp*dt;ph+=dt*sp*4.4;if(x>b||x<a){dir=-dir;wt=1+Math.random()*3}if(Math.random()<dt*0.04)wt=2+Math.random()*4}
    var dxp=st.x-x,dzp=st.z-n[2],dpl=Math.hypot(dxp,dzp),lw=0;
    if(dpl<5.5){var la=Math.atan2(dxp,dzp)-face;la=Math.atan2(Math.sin(la),Math.cos(la));if(Math.abs(la)<2)lw=Math.max(-1.15,Math.min(1.15,la));if(!P.met){P.met=1;P.wv=1.9;wt=Math.max(wt,2.2)}}else if(dpl>10)P.met=0;
    P.lk=(P.lk||0)+(lw-(P.lk||0))*Math.min(1,dt*5);if(P.wv>0)P.wv-=dt;
    posePerson(P,ph,wt>0?0:1,t,dt);var want=dir>0?Math.PI/2:-Math.PI/2;face+=(want-face)*Math.min(1,dt*5);
    // step aside for the visitor instead of walking through them
    var zt=(Math.abs(dxp)<1.7&&Math.abs(dzp)<0.95)?(dzp>=0?-0.6:0.6):0;
    WALKERS[i]={x:x,z:n[2]};if(!zt)WALKERS.forEach(function(o,j){if(o&&j!==i&&Math.abs(o.x-x)<1.5&&Math.abs(o.z-n[2])<0.8)zt=i<j?0.42:-0.42});   // and for each other: one goes left, one right
P.zo=(P.zo||0)+(zt-(P.zo||0))*Math.min(1,dt*4);
    P.g.position.set(x,groundY(x,n[2]),n[2]+P.zo);P.g.rotation.y=face});
  P.dress=[['m1','m1a'],['f2','f2a'],['f3','f3a'],['m3','m3a'],['f4','f4a'],['m2','m2a'],['f2','f2b'],['m2','m2b']][i];P.k=(n[8]&&n[8].k)||1;
});
// fetch the modelled people once the town is up, the visitor first; skipped for visitors who asked their browser to save data
// The loading screen waits for them (they would otherwise each cost a pause after the town appears), but for no more than 12 seconds.
var PEOPLEIN=0;function peopleIn(){if(!PEOPLEIN){PEOPLEIN=1;bootStep()}}
if(!(navigator.connection&&navigator.connection.saveData)){bootStep(1);setTimeout(peopleIn,12000)}
if(!(navigator.connection&&navigator.connection.saveData))setTimeout(function(){dressPerson(PL,'f1','visitor',1).then(function(){
  Promise.all(PEOPLE.filter(function(o){return o.dress}).map(function(o,i){return new Promise(function(ok){setTimeout(function(){dressPerson(o,o.dress[0],o.dress[1],o.k).then(ok,ok)},bootState().s?i*120:0)})})).then(peopleIn);
  setTimeout(function(){DRVS.forEach(function(g,i){g.userData.driver=DRIVERS[i];driver(g)})},1200)})},400);
(function(){var C=DRVS.map(function(g,i){return g.userData.sim={g:g,x:g.position.x,wait:i?0:4,r:g.userData.bus?0.5:i===2?0.39:i===1?0.31:WR}});
  critters.push(function(t,dt){C.forEach(function(c){if(c.wait>0){c.wait-=dt;return}
    var ahead=c.x-st.x,stop=((st.z>-4.1&&st.z<-0.7)&&ahead>0&&ahead<8)||!!c.g.userData.hold||(Math.abs(ahead)<(c.g.userData.len||4.6)/2+1.1&&Math.abs(c.g.position.z-st.z)<2.1);   // also when she is right beside it, so a car never shoves her along
    if(stop){c.held=(c.held||0)+dt;if(c.held>(c.honk||0.5)){c.honk=c.held+2.6+Math.random()*2;honk(c.r>0.37?300:c.r<0.33?430:370)}}else{c.held=0;c.honk=0}
    if(c.g.userData.dwell>0)stop=true;SIG.forEach(function(S){var d=c.x-S.x;if(S.red&&d>4&&d<10)stop=true});   // waiting at the bus stop, or at a red light: no horn
    C.forEach(function(o){var d=c.x-o.x;if(o!==c&&d>0&&d<(o.g.userData.bus||c.g.userData.bus?13.5:11))stop=true});
    // cars ease to a stop and pull away again; the nose dips under braking and the brake lights come on
    var v0=c.v==null?9:c.v,v=stop?Math.max(0,v0-11*dt):Math.min(9,v0+3.2*dt),acc=dt>0?(v-v0)/dt:0;c.v=v;c.pitch=(c.pitch||0)+(Math.max(-0.03,Math.min(0.012,acc*0.0028))-(c.pitch||0))*Math.min(1,dt*6);
    c.g.rotation.order='YXZ';c.g.rotation.x=c.pitch;var tl=c.g.userData.tail;if(tl)tl.material=(stop||v<0.05)?BRAKEON:TAILON;
    c.x-=v*dt;(c.g.userData.wheels||[]).forEach(function(w){w.rotation.x-=v*dt/c.r});
    if(c.x<-170){var far=170;C.forEach(function(o){if(o!==c)far=Math.max(far,o.x+14)});c.x=far;c.wait=3+Math.random()*8}c.g.position.x=c.x})})})();

// ---------- trying a car door: it is not yours, and the town's one officer walks you back to Town Hall ----------
var CARHIT=[],GAG=null,OFF=null,fadeEl=document.createElement('div');fadeEl.id='fade';document.body.appendChild(fadeEl);
ALLCARS.forEach(function(g){if(DRVS.indexOf(g)>=0)return;var b=new THREE.Mesh(new THREE.BoxGeometry(2,1.5,g.userData.len||4.6),new THREE.MeshBasicMaterial({visible:false}));b.position.y=0.8;b.userData.car=g;g.add(b);CARHIT.push(b)});
function carPick(){var h=ray.intersectObjects(CARHIT,false);return h.length?h[0]:null}
function takeCar(g){if(GAG)return;if(reduce){toast('',"This isn't your car.");return}mkOfficer();GAG={g:g,ph:0,t:0,side:st.z>=g.position.z?1:-1};g.userData.hold=1;walkTo(g.position.x,g.position.z+GAG.side*1.9)}
function cap(o){var c=new THREE.Group(),m=smat(0x1b2338),a=new THREE.Mesh(new THREE.CylinderGeometry(0.118,0.104,0.065,18),m),b=new THREE.Mesh(new THREE.CylinderGeometry(0.106,0.106,0.03,18),smat(0x10141f)),v=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,0.012,14,1,false,-0.9,1.8),smat(0x10141f)),bd=new THREE.Mesh(new THREE.SphereGeometry(0.017,8,6),smat(0xd9b25a));
  a.position.y=0.05;b.position.y=0.005;v.position.set(0,0,0.075);v.scale.z=0.8;bd.position.set(0,0.045,0.112);bd.scale.z=0.4;[a,b,v,bd].forEach(function(x){x.castShadow=true;c.add(x)});c.position.set(0,o.model?0.105:0.1,o.model?0.012:0);o.B.head.add(c)}
function whistle(){if(!soundOn||!AC)return;tone(2350,2550,0.16,0.05,'square');setTimeout(function(){if(soundOn&&AC)tone(2350,2600,0.3,0.05,'square')},230)}
function mkOfficer(){if(!OFF){OFF=makePerson(0x26365f,0x1b2338,0x2b2018,0xc68f6a,0,{hair:4,shoe:0x15161a,k:1.03});OFF.g.visible=false;cap(OFF);dressPerson(OFF,'m1','officer',1.03).then(function(){if(OFF.model)cap(OFF)})}}
function officer(G){mkOfficer();G.ox=st.x+(st.x>40?-11:11);G.oz=st.z>0?5.2:-5.2;G.oph=0;OFF.g.position.set(G.ox,groundY(G.ox,G.oz),G.oz);OFF.g.rotation.y=Math.atan2(st.x-G.ox,st.z-G.oz);OFF.g.visible=true;whistle()}   // placed before he shows, and built while you walk to the car, so he never pops in
function thunk(){if(soundOn&&AC)tone(150,60,0.13,0.09,'sine')}
// where the driver sits, in town coordinates, and how far to sink so only head and shoulders show through the glass
function seatOf(g){var C=CAB[g.userData.model]||{roof:1.3,head:0.3},v=new THREE.Vector3(-0.38,0,C.head).applyMatrix4(g.matrixWorld);return {x:v.x,z:v.z,dy:-(1.74*(PL.k||1)+0.06-(C.roof-0.2)),th:g.rotation.y+Math.PI}}
function ease(k){k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)}
// the steps, each long enough to read: walk to the door, get in, sit a moment, whistle, the officer walks over, you are helped out, a word, then back to Town Hall
var CLEARGL=new THREE.MeshStandardMaterial({color:0x9fc4d0,transparent:true,opacity:0.22,roughness:0.05,metalness:0.1,depthWrite:false}),CLEARED=null;   // the windows of the car you are sitting in go clear, so you can be seen in the seat
critters.push(function(t,dt){var G=GAG;if(!G||G.ph<1){if(CLEARED){CLEARED.material=CLEARED.userData.m0;CLEARED=null}if(!G)return}
  else if(!CLEARED&&G.g.userData.glass){CLEARED=G.g.userData.glass;CLEARED.userData.m0=CLEARED.material;CLEARED.material=CLEARGL}
  G.t+=dt;var cx=G.g.position.x,cz=G.g.position.z,d=Math.hypot(st.x-cx,st.z-cz);
  if(G.ph===0){
    // close enough to any part of the car counts (a long pickup blocks the way to its door from either end)
    if(d<4.3){G.ph=1;G.t=0;stopWalk();G.seat=seatOf(G.g);G.th0=st.th;G['in']=1;
      G.from={x:st.x,z:st.z};G.door={x:G.seat.x+0.5,z:G.seat.z+G.side*1.5};st.x=G.door.x;st.z=G.door.z}
    else if(!path.length&&G.t>0.6){if(!G.re&&d<12){G.re=1;walkTo(cx,cz+G.side*1.9)}else{G.g.userData.hold=0;GAG=null}}   // the visitor went somewhere else instead
    else if(G.t>16){G.g.userData.hold=0;GAG=null}
    return}
  stopWalk();keys={};var S=G.seat,gy=groundY(st.x,st.z);
  // u 0..1 walks round to the door, 1..2 climbs in and sits
  function sit(u,out){var D=G.door,F=G.from,a=Math.min(1,u),b=ease(u-1),by=ease((u-1)*2.2),bl=ease((u-1)*2.2-1.2);if(out){bl=ease(u-1);by=bl*bl*bl}var L1=Math.abs(D.z-F.z),L2=Math.abs(D.x-F.x),sd=a*(L1+L2),x=sd<L1?F.x:F.x+(D.x-F.x)*((sd-L1)/(L2||1)),z=sd<L1?F.z+(D.z-F.z)*(sd/(L1||1)):D.z,dth=G.side>0?Math.PI:0;   // down first, then across: the head stays under the roof line
    person.position.set(x+(S.x-x)*bl,gy+S.dy*by,z+(S.z-z)*bl);person.rotation.y=u<1?(L1+L2>0.3?(sd<L1?Math.atan2(0,D.z-F.z):Math.atan2(D.x-F.x,0)):dth):dth+Math.atan2(Math.sin(S.th-dth),Math.cos(S.th-dth))*b;
    PL.sit=by;posePerson(PL,G.t*9,u<1&&u>0?1:0,t,dt);icon.visible=u<1.5}
  function cop(go){OFF.g.position.set(G.ox,groundY(G.ox,G.oz),G.oz);posePerson(OFF,G.oph,go?1:0,t,dt)}
  // the officer opens your door: a door panel on the side you got in, hinged at its front edge (the car models have no separate doors)
  function door(k){if(!G.dr){var C=CAB[G.g.userData.model]||{belt:1,head:0.2},bg=(MODELS[G.g.userData.model]||MODELS.sedan).body.paint;if(!bg.boundingBox)bg.computeBoundingBox();var hwB=bg.boundingBox.max.x-0.165,bp=bg.attributes.position,bi,z0d=C.head-0.55,hm=0;for(bi=0;bi<bp.count;bi++){var by_=bp.getY(bi),bz_=bp.getZ(bi);if(by_>0.45&&by_<C.belt&&bz_>z0d&&bz_<z0d+1.05)hm=Math.max(hm,Math.abs(bp.getX(bi)))}if(hm>hwB)hwB=hm;var xs=-G.side*(hwB+0.03),pv=new THREE.Group();pv.position.set(xs,0,C.head-0.55);G.g.add(pv);
      var h=C.belt-0.38,pn=new THREE.Mesh(new THREE.BoxGeometry(0.05,h,1.05),paint(G.g.userData.col)),inr=new THREE.Mesh(new THREE.BoxGeometry(0.03,h-0.06,0.98),CABM);pn.position.set(0,0.38+h/2,0.525);inr.position.set(-Math.sign(xs)*0.035,0.38+h/2,0.525);pn.castShadow=true;pv.add(pn);pv.add(inr);G.dr=pv;G.drs=Math.sign(xs);
      var dw=new THREE.Mesh(new THREE.BoxGeometry(0.06,h-0.02,1.03),CABM),st2=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.3,0.5),SEATD);dw.position.set(Math.sign(xs)*(hwB-0.012),0.38+h/2,C.head-0.025);st2.position.set(Math.sign(xs)*(hwB+0.018),0.62,C.head+0.1);G.g.add(dw);G.g.add(st2);G.dw=[dw,st2]}
    G.dr.visible=k>0.01;G.dw.forEach(function(m){m.visible=k>0.01});G.dr.rotation.y=G.drs*1.15*ease(k)}
  function doorOff(){if(G.dr){G.g.remove(G.dr);G.dw.forEach(function(m){G.g.remove(m)});G.dr=null}}
  G.g.rotation.z=0;
  if(G.ph===1){var wk=Math.max(0.25,(Math.abs(G.door.x-G.from.x)+Math.abs(G.door.z-G.from.z))/3.2),ti=G.t-wk-0.4;sit(ti<0?Math.min(1,G.t/wk):1+ti/1.1);if(G.t>wk)door(Math.min(1,(G.t-wk)/0.4,(1.5-ti)/0.35));   // round to the door, then in: the car dips to that side
    if(ti>0){if(!G.th1){G.th1=1;thunk()}G.g.rotation.z=Math.sin(Math.min(1,ti/1.1)*Math.PI)*0.025*G.side}
    if(ti>1.5){door(0);G.ph=2;G.t=0;thunk();toast('',"This isn't your car.")}return}
  if(G.ph===2){sit(2);if(G.t>1.7){G.ph=3;G.t=0;officer(G)}return}                                   // sitting in it
  if(G.ph===3){sit(2);var dx=st.x-G.ox,dz=st.z-G.oz,l=Math.hypot(dx,dz)||1,go=l>1.3;                   // the officer walks to the door
    if(go){var sp=(reduce?40:3.6)*dt;G.ox+=dx/l*sp;G.oz+=dz/l*sp;G.oph+=dt*8}
    OFF.g.rotation.y=go?Math.atan2(dx,dz):Math.atan2(S.x-G.ox,S.z-G.oz);cop(go);if(!go){G.ph=4;G.t=0}return}
  if(G.ph===4){sit(2);cop(0);door(G.t/0.8);if(G.t>1.0){G.ph=5;G.t=0;thunk()}return}                                // a look through the window
  if(G.ph===5){sit(2-G.t/1.2,1);cop(0);door(1);G.g.rotation.z=Math.sin(Math.min(1,G.t/1.2)*Math.PI)*0.025*G.side; // out you come
    if(G.t>1.2){G.ph=6;G.t=0;st.th=Math.atan2(G.ox-st.x,G.oz-st.z);say('Officer',"Nice try. I'm taking you back to Town Hall.")}return}
  if(G.ph===6){G['in']=0;PL.sit=0;icon.visible=true;OFF.g.rotation.y=Math.atan2(st.x-G.ox,st.z-G.oz);cop(0);door(1-(G.t-0.5)/0.7);if(G.t>1.9){G.ph=7;G.t=0;fadeEl.className='on'}return}
  if(G.ph===7){cop(0);
    if(G.t>0.6){st.x=-24;st.z=4.85;st.th=Math.PI/2;fol.x=st.x;fol.z=st.z;camSnap=true;OFF.g.visible=false;doorOff();G.g.userData.hold=0;G.ph=8;G.t=0;fadeEl.className='';
      if(!prog.car){prog.car=1;saveProg();toast('Secret mission','Joyrider')}}return}   // Paige, Dec 10: awarded once the officer has walked you back, not on getting in
  if(G.t>0.8)GAG=null});
// fireflies for night time
var FLIES=new THREE.Group();FLIES.visible=false;scene.add(FLIES);
[[-45,-29],[27,30],[-25,31],[11,20.5],[45,19],[-44,13],[6,-32]].forEach(function(c,ci){for(var i=0;i<6;i++){(function(){
  var m=ell(0.07,0.07,0.07,glow(0xfff29a),c[0],1,c[1],FLIES,true),a=rnd()*6,b=0.4+rnd()*0.6,r=1+rnd()*3;m.receiveShadow=false;
  critters.push(function(t){m.position.set(c[0]+Math.sin(t*b+a)*r,0.8+Math.sin(t*1.3+a)*0.5,c[1]+Math.cos(t*b*0.7+a)*r);m.visible=Math.sin(t*2+a*3)>-0.3})})()}});
// ---------- view, day and night ----------
// zoom: 1 is the default distance; ZMIN..ZMAX is how far the wheel, pinch or +/- keys can go. side: which side of the street the camera is on.
var ZMIN=0.5,ZMAX=3.2,zoom=1,zoomT=1,south=true;
// Camera: you set the turn (drag sideways) and the tilt (drag up or down, from near street level to overhead);
// zoom sets the distance. The camera never changes your tilt on its own (Paige, Dec 7: it has to feel fully in your control).
var CAMR=12.5,WALKV=6,TILT0=0.66,TMIN=0.02,TMAX=1.3,tilt=TILT0,tiltT=TILT0,dragHold=0,lift=0;
// Camera collision: if a building sits between the camera and you, the camera rises and moves in (towards an
// overhead view) just far enough to see over it, then settles back once the way is clear.
var BLOCKS=null;
function segHits(ax,ay,az,bx,by,bz){
  if(!BLOCKS)BLOCKS=places.filter(function(p){return p.w&&p.d&&p.h}).map(function(p){var top=p.blockTop||p.h+(p.rf==='flat'?0.8:p.h*0.55+0.6);
    return [p.x-p.w/2-0.3,p.x+p.w/2+0.3,top,p.z-p.d/2-0.3,p.z+p.d/2+0.3,p]});
  var dx=bx-ax,dy=by-ay,dz=bz-az;
  for(var i=0;i<BLOCKS.length;i++){var b=BLOCKS[i],t0=0,t1=0.94,ok=true;if(b[5]===near&&near.cut)continue; // the opened building does not block the view // stop short of you, so the building you stand at does not count
    var ax3=[ax,ay,az],d3=[dx,dy,dz],lo=[b[0],-1,b[3]],hi=[b[1],b[2],b[4]];
    for(var k=0;k<3&&ok;k++){if(Math.abs(d3[k])<1e-6){if(ax3[k]<lo[k]||ax3[k]>hi[k])ok=false;continue}
      var u=(lo[k]-ax3[k])/d3[k],v=(hi[k]-ax3[k])/d3[k];if(u>v){var tt=u;u=v;v=tt}t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)ok=false}
    if(ok)return true}
  return false}
// t (0 = no change) brings the camera in and up over whatever is in the way, so it looks down past it at you.
var back=0,backD=10;
var flatK=1,tiltX=0,liftBlocked=false,leanK=1,leanKey='',leanRec=true;   // tiltX: extra tilt when even the full lift cannot see past a building; leanK: how far the view may lean into a room
function camAt(t,ca,far,out){var tl=Math.min(TMAX,tilt+tiltX),d=CAMR*far*(1-0.4*t),hz=Math.cos(tl)*d*(1-0.35*t);out.x=fol.x+Math.sin(ca)*hz;out.y=Math.max(1,1.4+Math.sin(tl)*d+7*t);out.z=fol.z+Math.cos(ca)*hz;out.d=d;return out}
var CAMV={x:0,y:0,z:0};
function liftNeeded(ca,far){liftBlocked=false;for(var t=0;t<=1.001;t+=0.125){camAt(t,ca,far,CAMV);if(!segHits(CAMV.x,CAMV.y,CAMV.z,st.x,1.55,st.z))return t}liftBlocked=true;return 1}
var wide=0,wideGo=0,signK=0;   // a first-time visitor sees the street before the door (Paige, Dec 8)
var ROOML=new THREE.PointLight(0xffe6c0,0,15,1.6);scene.add(ROOML);
var EDGE={x0:-55,x1:55,z1:27},edgeSaid=-1e9,goV=0,keyAng=null,leaned=false,fol={x:st.x,z:st.z},camAng=0,camAngT=0,sweep=0,night=0,nightK=0,frameN=0,ql=0,qAcc=0,qCnt=0,t0=performance.now();
var DAYL={hi:hemi.intensity,si:sun.intensity,hc:hemi.color.clone(),hg:hemi.groundColor.clone(),sc:sun.color.clone(),sky:new THREE.Color(SKY),top:new THREE.Color(SKYTOP),ge:GLASSM.emissive.clone(),gc:GLASSM.color.clone()};
var NIGHTL={hi:0.62,si:0.42,hc:new THREE.Color(0x9c92e6),hg:new THREE.Color(0x33294f),sc:new THREE.Color(0xb0a6ff),sky:new THREE.Color(0x1a1540),top:new THREE.Color(0x0a0622),ge:new THREE.Color(0xd9a040),gc:new THREE.Color(0xffe2a0)};
// Night: the road looks wet. Its surface turns glossy (see applyNight) and each lit front, neon sign and street lamp leaves a
// smeared streak of its colour across the asphalt. Soft dark patches sit where buildings meet the ground, day and night.
var WETS=[];
(function(){var c=document.createElement('canvas');c.width=64;c.height=128;var g=c.getContext('2d'),i;
  for(i=0;i<22;i++){var x=4+rnd()*56,w=1.5+rnd()*5,gr=g.createLinearGradient(0,0,0,128),a=0.25+rnd()*0.6,m=0.2+rnd()*0.6;
    gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(m,'rgba(255,255,255,'+a+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,0,w,128)}
  g.globalCompositeOperation='destination-in';var e=g.createLinearGradient(0,0,64,0);e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(0.3,'#000');e.addColorStop(0.7,'#000');e.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=e;g.fillRect(0,0,64,128);
  var tx=new THREE.CanvasTexture(c);
  function streak(x,w,col,o){var m=new THREE.MeshBasicMaterial({map:tx,color:col,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});m.userData.o=o;WETS.push(m);
    var q=new THREE.Mesh(new THREE.PlaneGeometry(w,8.1),m);q.rotation.x=-Math.PI/2;q.position.set(x,0.107,0);q.renderOrder=1;scene.add(q)}
  places.forEach(function(p){if(!p.h)return;streak(p.x,p.w*0.9,0xffc98a,0.2);var d=DECO[p.id];if(d&&d.neonA){streak(p.x-p.w*0.2,p.w*0.5,d.neonA,0.42);if(d.neonB)streak(p.x+p.w*0.22,p.w*0.4,d.neonB,0.34)}});
  [-50,-34,-11,2,22,33,50].forEach(function(x){streak(x,2.6,0xffe2a0,0.5)});
  places.forEach(function(p){if(!p.model)return;var q=new THREE.Mesh(new THREE.PlaneGeometry(p.w/0.72,p.d/0.72),CONTACT);q.rotation.x=-Math.PI/2;q.position.set(p.x,0.082,p.z);q.renderOrder=1;scene.add(q)})})();
function applyNight(){var k=nightK;HAZE.forEach(function(h){h.m.color.setRGB(1,1,1).lerp(h.n,k*0.82)});hemi.intensity=DAYL.hi+(NIGHTL.hi-DAYL.hi)*k;sun.intensity=DAYL.si+(NIGHTL.si-DAYL.si)*k;
  hemi.color.copy(DAYL.hc).lerp(NIGHTL.hc,k);hemi.groundColor.copy(DAYL.hg).lerp(NIGHTL.hg,k);sun.color.copy(DAYL.sc).lerp(NIGHTL.sc,k);
  scene.fog.color.copy(DAYL.sky).lerp(NIGHTL.sky,k);SKYU.night.value=k;SKYU.top.value.copy(NIGHTL.top);SKYU.fogC.value.copy(scene.fog.color);drawSky(DAYL.top.clone().lerp(NIGHTL.top,k),scene.fog.color);
  GLASSM.emissive.copy(DAYL.ge).lerp(NIGHTL.ge,k);GLASSM.color.copy(DAYL.gc).lerp(NIGHTL.gc,k);
  POOLS.forEach(function(m){m.opacity=k*0.5});BEAMMAT.opacity=k*0.65;ROADM.roughness=0.94-0.66*k;ROADM.envMapIntensity=0.2*(1-k);ROADM.color.copy(ROADC).multiplyScalar(1-0.3*k);WETS.forEach(function(m){m.opacity=k*m.userData.o});LEAFU.day.value=1-k;NLIGHTS.forEach(function(l){l.intensity=k*1.1});FLIES.visible=k>0.5;SHINY.forEach(function(m){m.envMapIntensity=m.userData.env*(1-0.8*k)})}
// At the building you stand at, the roof and the wall nearest the camera lift away. If you flip the view while at its door,
// the camera is on the garden side, so the street wall lifts too and you are seen through the open room.
function applyCut(){places.forEach(function(p){if(!p.cut)return;var on=p===near,far=on&&(south?p.s<0:p.s>0);p.roofG.visible=!on;p.cut.visible=!(on&&(south||far));p.cutN.visible=!(on&&(!south||far))})}
// the places on the south side whose fronts (or plaques) face the street are seen from the street side
function viewFor(p){return p.id==='hall'||p.id==='cases'||p.id==='post'||p.id==='exp'||p.id==='park'?-1:1}   // the park too, so you arrive facing the fountain (Paige, Dec 8)
function setView(dir){camAngT=dir>0?0:Math.PI;syncSide(true)}
function flipView(){setView(south?-1:1)}
function resetView(){setView(near?viewFor(near):south?1:-1);tiltT=TILT0;zoomT=1;leaned=false}
// Called whenever the camera angle changes. Signs and the lifted wall only change when the camera passes to the
// other side of the street: signs then flip to face it, and hold still while you turn (Paige, Dec 6).
function syncSide(force){var cc=Math.cos(camAngT),s2=force?cc>=0:(cc>0.3?true:cc<-0.3?false:south);
  if(s2!==south||force){south=s2;SIGNPIV.forEach(function(pv){pv.rotation.y=south?0:Math.PI});
    // the Career Path plaques turn on their posts to face a flipped view too (T-040)
    PLAQ.forEach(function(pg){pg.rotation.y=south?Math.PI:0;pg.position.z=pg.userData.z0+(south?0.1:-0.1)});
    applyCut();$('rot').setAttribute('aria-pressed',south?'false':'true')}}
function setZoom(z){zoomT=Math.max(ZMIN,Math.min(ZMAX,z))}
$('zin').onclick=function(){setZoom(zoomT/1.3)};$('zout').onclick=function(){setZoom(zoomT*1.3)};
function save(){try{localStorage.setItem('cs-town',JSON.stringify({seen:1,x:Math.round(st.x*10)/10,z:Math.round(st.z*10)/10,night:night}))}catch(e){}}
$('rot').addEventListener('click',flipView);$('rst').addEventListener('click',resetView);
$('nite').addEventListener('click',function(){night=night?0:1;this.textContent=night?'☀':'☾';this.setAttribute('aria-label',night?'Switch to day':'Switch to night');save()});
$('go').addEventListener('click',function(){save();
  // Dec 9: how many of the people who open /town actually go in. The wait itself is reported from bootDone as
  // town_ready, because returning visitors skip the intro and never click this.
  try{if(window.siteTrack)window.siteTrack('town_entered',null)}catch(_){}});
try{var sv=JSON.parse(localStorage.getItem('cs-town')||'null');if(!(sv&&sv.seen))wide=1;if(sv&&sv.seen){$('intro').style.display='none';
  if(typeof sv.x==='number'&&typeof sv.z==='number'&&free(sv.x,sv.z,0.3)){st.x=sv.x;st.z=sv.z;fol.x=sv.x;fol.z=sv.z}
  if(sv.night){night=1;nightK=1;applyNight();$('nite').textContent='☀';$('nite').setAttribute('aria-label','Switch to day')}}}catch(e){}
setInterval(function(){if($('intro').style.display==='none')save()},4000);

// ---------- optional sound: footsteps, birdsong or crickets, water near the pond and fountain, surf near the beach ----------
// Every sound is made here from filtered noise and simple tones, so no sound files ship.
var AC=null,NB=null,soundOn=false,stepPh=0,nextChirp=0,waterG=null,surfG=null,surfF=null;
function tone(f0,f1,dur,vol,type){var o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+dur+0.05)}
// a car horn: two notes a third apart, for a driver held up by the visitor
function honk(f){if(!soundOn||!AC)return;tone(f,f,0.32,0.05,'square');tone(f*1.26,f*1.26,0.32,0.04,'square')}
function startSound(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume();
  if(!waterG){NB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);var d=NB.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    var s=AC.createBufferSource();s.buffer=NB;s.loop=true;var f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=1400;f.Q.value=0.6;
    waterG=AC.createGain();waterG.gain.value=0;s.connect(f);f.connect(waterG);waterG.connect(AC.destination);s.start();
    // surf: the same noise through a low-pass filter that opens as each wave breaks and closes as it draws back
    var s2=AC.createBufferSource();s2.buffer=NB;s2.loop=true;s2.playbackRate.value=0.83;surfF=AC.createBiquadFilter();surfF.type='lowpass';surfF.frequency.value=400;surfF.Q.value=0.3;
    surfG=AC.createGain();surfG.gain.value=0;s2.connect(surfF);surfF.connect(surfG);surfG.connect(AC.destination);s2.start()}return true}catch(e){AC=null;return false}}
function stepSound(){var s=AC.createBufferSource();s.buffer=NB;var f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=520;var g=AC.createGain(),t=AC.currentTime;
  g.gain.setValueAtTime(0.1,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.09);s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t,Math.random()*0.5,0.1)}
function surfWave(p){return p<0.38?0.12+0.88*Math.pow(p/0.38,3):0.12+0.88*Math.exp(-(p-0.38)*4.5)}
function soundTick(t,moving){if(!soundOn||!AC||!waterG)return;
  var dw=Math.min(Math.hypot(st.x-POND.x,st.z-POND.z),Math.hypot(st.x+44,st.z-13));waterG.gain.value=Math.max(0,0.05*(1-dw/16));
  // waves roll in every eight seconds or so, with a slower second set so no two sound alike; loudest on the beach walk, gone by the far side of the street
  var w1=surfWave((t%8.3)/8.3),w2=surfWave(((t+3.1)%11.7)/11.7)*0.7,we=Math.max(w1,w2),sn=Math.max(0,Math.min(1,(14-st.z)/(14-SHORE)));
  surfG.gain.setTargetAtTime(0.11*Math.pow(sn,1.5)*(0.3+0.7*we),AC.currentTime,0.15);surfF.frequency.setTargetAtTime(320+2400*we*we,AC.currentTime,0.15);
  if(moving){var ph=Math.floor(walkT/Math.PI);if(ph!==stepPh){stepPh=ph;stepSound()}}
  if(t>nextChirp){if(night){nextChirp=t+0.45+Math.random()*0.5;tone(4200,4100,0.06,0.01,'square')}
    else{nextChirp=t+1.5+Math.random()*4;var f=2200+Math.random()*1800;tone(f,f*1.35,0.09,0.028);if(Math.random()>0.4)setTimeout(function(){if(soundOn&&AC)tone(f*1.2,f*0.95,0.1,0.022)},130)}}}
$('snd').addEventListener('click',function(){
  if(!soundOn){if(!startSound()){this.title='Sound is not available here';return}soundOn=true}else{soundOn=false;if(waterG)waterG.gain.value=0;if(surfG)surfG.gain.value=0;try{AC.suspend()}catch(e){}}
  this.setAttribute('aria-pressed',soundOn?'true':'false');this.textContent=soundOn?'♫':'♪';this.style.opacity=soundOn?1:0.6});

// ---------- Input ----------
var keys={};
var MAP={ArrowUp:'f',w:'f',W:'f',ArrowDown:'b',s:'b',S:'b',ArrowLeft:'l',a:'l',A:'l',ArrowRight:'r',d:'r',D:'r'};
window.addEventListener('keydown',function(e){
  if(e.key==='Escape'){var hadItem=itemCard.style.display&&itemCard.style.display!=='none';hideItem();if(sheetOpen)closeSheet();else if(!hadItem&&path.length&&!GAG){path.length=0;arriving=null;marker.visible=false}return}   // with nothing open, Escape stops a walk
  if(sheetOpen||$('intro').style.display!=='none'||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='q'||e.key==='Q'||e.key==='e'||e.key==='E'){flipView();return}
  if(e.key==='r'||e.key==='R'){resetView();return}
  if(e.key==='+'||e.key==='='){setZoom(zoomT/1.3);e.preventDefault();return}
  if(e.key==='-'||e.key==='_'){setZoom(zoomT*1.3);e.preventDefault();return}
  var k=MAP[e.key];if(k){keys[k]=true;stopWalk();faceT=null;e.preventDefault()}
});
window.addEventListener('keyup',function(e){var k=MAP[e.key];if(k)keys[k]=false});
window.addEventListener('blur',function(){keys={}});

var ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),PIERPLANE=new THREE.Plane(new THREE.Vector3(0,1,0),-PIER.top),hov=null,downAt=null;
function aim(e){var r=canvas.getBoundingClientRect();ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera)}
function pick(){var hs=ray.intersectObjects(clickable,false);
  for(var i=0;i<hs.length;i++){var o=hs[i].object,hidden=false;for(var a=o;a;a=a.parent)if(!a.visible)hidden=true;if(!hidden)return o}return null}
function live(o){return o&&o.userData.item&&o.userData.place===near}
function setHover(m,x,y){
  if(hov!==m){if(hov)hov.scale.set(1,1,1);hov=m;if(m)m.scale.set(1.12,1.2,1.12);canvas.style.cursor=m?'pointer':''}
  if(m){tip.textContent=m.userData.item[0];tip.style.display='block';
    tip.style.left=Math.max(8,Math.min(x+14,window.innerWidth-tip.offsetWidth-8))+'px';tip.style.top=(y+18)+'px'}
  else tip.style.display='none';
}
function hideItem(){itemCard.style.display='none'}
function showItem(it,x,y){
  setHover(null);itemCard.textContent='';
  itemCard.appendChild(el('div',it[2],'kind'));itemCard.appendChild(el('strong',it[0]));
  if(it[3])itemCard.appendChild(el('p',it[3]));
  var a=null;if(it[1]){a=link(arrow(itemVerb(it[1]),it[1]),it[1],'pill');itemCard.appendChild(a)}
  itemCard.style.display='block';
  itemCard.style.left=Math.max(8,Math.min(x-132,window.innerWidth-272))+'px';
  itemCard.style.top=Math.max(64,y-itemCard.offsetHeight-14)+'px';
  if(a)a.focus();
}
// A press that moves less than 12px is a click (walk / open). More than that with one pointer spins the view
// around you; two fingers pinch to zoom. The wheel zooms too.
var ptrs=new Map(),dragging=false,lastX=0,lastY=0,pinch0=0,zoom0=1;
function pinchDist(){var a=Array.from(ptrs.values());return Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}
canvas.addEventListener('pointerdown',function(e){
  ptrs.set(e.pointerId,[e.clientX,e.clientY]);try{canvas.setPointerCapture(e.pointerId)}catch(_){}
  if(ptrs.size===1){downAt=[e.clientX,e.clientY];lastX=e.clientX;lastY=e.clientY;dragging=false}
  else if(ptrs.size===2){dragging=true;downAt=null;pinch0=pinchDist();zoom0=zoomT}
});
function endPointer(e){ptrs.delete(e.pointerId);if(ptrs.size===0){dragging=false;canvas.style.cursor=''}else if(ptrs.size===1){var r=ptrs.values().next().value;lastX=r[0];lastY=r[1]}}
canvas.addEventListener('pointercancel',function(e){endPointer(e);downAt=null});
canvas.addEventListener('pointerup',function(e){
  var wasDrag=dragging||ptrs.size>1;endPointer(e);
  if(wasDrag||!downAt||Math.abs(e.clientX-downAt[0])+Math.abs(e.clientY-downAt[1])>12){downAt=null;return}
  downAt=null;
  if(sheetOpen){closeSheet();return}   // a click on the town with a panel open only closes the panel
  hideItem();aim(e);var o=pick();
  if(o&&o.userData.place&&o.userData.place.id==='hall'){var hp=ray.intersectObject(o,false)[0];if(hp&&hp.point.y>9.6){chime();return}}   // the clock tower: it strikes the hour
  if(live(o)){showItem(o.userData.item,e.clientX,e.clientY);return}
  var ch=carPick();if(ch){var ho=o?ray.intersectObject(o,false)[0]:null;if(!ho||ch.distance<ho.distance){takeCar(ch.object.userData.car);return}}
  if(o){walkToPlace(o.userData.place);return}
  var pt=new THREE.Vector3();
  // a click on the pier's deck means the deck, not the sand or water seen past it
  if(ray.ray.intersectPlane(PIERPLANE,pt)&&onPier(pt.x,pt.z)&&pt.z<PIER.z0+0.4){walkTo(pt.x,pt.z);return}
  if(ray.ray.intersectPlane(groundPlane,pt)&&Math.hypot(pt.x-st.x,pt.z-st.z)<70)walkTo(pt.x,pt.z); // a click near the horizon lands far away: ignore it
});
canvas.addEventListener('pointermove',function(e){
  if(ptrs.has(e.pointerId)){
    ptrs.set(e.pointerId,[e.clientX,e.clientY]);
    if(ptrs.size>=2){var d=pinchDist();if(pinch0>0&&d>0)setZoom(zoom0*pinch0/d);return}
    if(downAt&&!dragging&&Math.abs(e.clientX-downAt[0])+Math.abs(e.clientY-downAt[1])>12){dragging=true;setHover(null);hideItem();canvas.style.cursor='grabbing'}
    if(dragging){dragHold=8;leaned=false;camAngT-=(e.clientX-lastX)*0.008;camAngT=Math.atan2(Math.sin(camAngT),Math.cos(camAngT));camAng=camAngT;syncSide();
      tiltT=Math.max(TMIN,Math.min(TMAX,tiltT+(e.clientY-lastY)*0.005));lastX=e.clientX;lastY=e.clientY;return}
    lastX=e.clientX;lastY=e.clientY;
  }
  if(e.pointerType!=='mouse'||dragging)return;
  aim(e);var o=pick();
  if(live(o))setHover(o,e.clientX,e.clientY);else{setHover(null);canvas.style.cursor=(o||carPick())?'pointer':''}
});
canvas.addEventListener('wheel',function(e){e.preventDefault();var dy=e.deltaMode===1?e.deltaY*16:e.deltaY;// Trackpad (Paige, Dec 8): two fingers up and down tilt, pinch zooms (a pinch arrives as a wheel event with ctrlKey). A mouse wheel still zooms:
  // it comes in whole notches (line mode, or steps of 50 or more with no sideways part). Shift + scroll tilts with either.
  var notch=e.deltaMode===1||(Math.abs(e.deltaY)>=50&&e.deltaX===0&&e.deltaY===Math.round(e.deltaY));
  if(e.shiftKey||(!e.ctrlKey&&!notch)){tiltT=Math.max(TMIN,Math.min(TMAX,tiltT+(dy||e.deltaX)*0.004));return}
  if(e.ctrlKey)dy*=3;   // pinch deltas are small
  setZoom(zoomT*Math.exp(dy*0.003))},{passive:false});

// minimap
var mini=$('mini'),mg=mini.getContext('2d'),MS=312,MSC=3.1; // canvas size, pixels per world unit
// Round map centred on you and turned with the camera, so up on the map is the way the camera faces.
var MAPC={x:0,z:0};
function toMap(x,z){var ca=camAng,dx=x-st.x,dz=z-st.z,c=Math.cos(ca),s=Math.sin(ca);
  MAPC.x=MS/2+(dx*c-dz*s)*MSC;MAPC.z=MS/2+(dx*s+dz*c)*MSC;return MAPC}
function fromMap(px,py){var ca=camAng,c=Math.cos(ca),s=Math.sin(ca),sx=(px-MS/2)/MSC,sy=(py-MS/2)/MSC;
  return {x:st.x+sx*c+sy*s,z:st.z-sx*s+sy*c}}
function mapRect(x,z,w,d){var a=[[-1,-1],[1,-1],[1,1],[-1,1]];mg.beginPath();a.forEach(function(k,i){var q=toMap(x+k[0]*w/2,z+k[1]*d/2);if(i)mg.lineTo(q.x,q.z);else mg.moveTo(q.x,q.z)});mg.closePath()}
function drawMini(){
  mg.clearRect(0,0,MS,MS);mg.save();mg.beginPath();mg.arc(MS/2,MS/2,MS/2,0,7);mg.clip();
  mg.fillStyle=dark?'#24342a':'#41583f';mg.fillRect(0,0,MS,MS);
  mapRect(0,-38,400,14);mg.fillStyle=dark?'#6f6a58':'#d9c9a3';mg.fill();mapRect(0,-145,400,200);mg.fillStyle=dark?'#1f4f5c':'#3f9aa6';mg.fill(); // beach and sea
  mapRect(0,0,400,11.9);mg.fillStyle=dark?'#565d66':'#8f9389';mg.fill();          // sidewalks
  mapRect(0,0,400,8.4);mg.fillStyle=dark?'#2c3138':'#3a3f45';mg.fill();           // street
  places.forEach(function(p){if(!p.w||!p.d)return;mapRect(p.x,p.z,p.w,p.d);mg.fillStyle=p===near?'#e9e2d0':(dark?'#6c7178':'#a9aaa2');mg.fill()});
  places.forEach(function(p){var q=toMap(p.x,p.z);mg.beginPath();mg.arc(q.x,q.z,p.fun?8:12,0,7);mg.fillStyle=p.fun?'#9aa3ab':'#d2562f';mg.fill();
    mg.lineWidth=3;mg.strokeStyle='#fff';mg.stroke()});
  // north marker on the rim
  var n=toMap(st.x,st.z-1000),ang=Math.atan2(n.z-MS/2,n.x-MS/2),nx=MS/2+Math.cos(ang)*(MS/2-20),ny=MS/2+Math.sin(ang)*(MS/2-20);
  mg.fillStyle='rgba(0,0,0,.55)';mg.beginPath();mg.arc(nx,ny,15,0,7);mg.fill();mg.fillStyle='#fff';mg.font='bold 18px system-ui,sans-serif';mg.textAlign='center';mg.textBaseline='middle';mg.fillText('N',nx,ny+1);
  // you: an arrow pointing the way you face
  var h=st.th-camAng;mg.translate(MS/2,MS/2);mg.rotate(-h+Math.PI);
  mg.beginPath();mg.moveTo(0,-17);mg.lineTo(12,13);mg.lineTo(0,6);mg.lineTo(-12,13);mg.closePath();mg.fillStyle='#fff';mg.fill();mg.lineWidth=3;mg.strokeStyle='#22303a';mg.stroke();
  mg.restore();
}
mini.addEventListener('click',function(e){
  var r=mini.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*MS,py=(e.clientY-r.top)/r.height*MS,best=null,bd=30;
  places.forEach(function(p){var q=toMap(p.x,p.z),d=Math.hypot(q.x-px,q.z-py);if(d<bd){bd=d;best=p}});
  if(best)walkToPlace(best);else{var w=fromMap(px,py);walkTo(Math.max(-58,Math.min(58,w.x)),Math.max(-40,Math.min(40,w.z)))}
});
// The stop's name fades in at the top of the screen as you arrive, then fades out.
var titleEl=$('placeTitle'),titleFor=null,titleTimer=0,goingEl=$('going'),goingFor='';
function showTitle(p){if(!p||p===titleFor)return;titleFor=p;titleEl.querySelector('small').textContent=p.kind||'';titleEl.querySelector('b').textContent=p.name;
  titleEl.classList.add('on');clearTimeout(titleTimer);titleTimer=setTimeout(function(){titleEl.classList.remove('on')},2600)}

// ---------- Loop ----------
function angDiff(a,b){var d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d}
function setNear(p){
  near=p;setHover(null);hideItem();if(p)showTitle(p);else titleFor=null;
  applyCut();
  if(p){fillCard(p);classic.href=SITE;classic.title='Leave the town for the main site';classic.textContent='Exit town';   // always the main site (Paige, Dec 8)
    hintEl.textContent=p.itemWord?(TOUCH?('Tap a '+p.itemWord+' to see its title, or pick one from the list.'):('Hover a '+p.itemWord+' to see its title. Click one to open it.')):HINT}
  else{card.style.display='none';classic.href=SITE;classic.title='Leave the town for the main site';classic.textContent='Exit town';hintEl.textContent=HINT}
}
var v3=new THREE.Vector3();
function placeCard(){
  // the card waits until the welcome box is closed, and until the arrival title has faded (Paige, Dec 9: title first, then card)
  var wasHid=card.style.visibility==='hidden';   // hidden until this frame: it opens where it belongs now, with no glide from where it would have been (QA C-06)
  if(near)card.style.visibility=introOpen()||(titleFor===near&&titleEl.classList.contains('on'))?'hidden':'';
  if(!near||window.innerWidth<=640)return;
  var p=near,W=window.innerWidth,H=window.innerHeight,cw=card.offsetWidth,ch=card.offsetHeight,x,y;
  v3.set(p.x+p.w/2+0.8,p.top*0.5,p.z).project(camera);var xr=(v3.x+1)/2*W,yc=(1-v3.y)/2*H;
  v3.set(p.x-p.w/2-0.8,p.top*0.5,p.z).project(camera);var xl=(v3.x+1)/2*W;
  var xa=Math.max(xr,xl),xb=Math.min(xr,xl);if(xa+14+cw<=W-8)x=xa+14;else if(xb-14-cw>=8)x=xb-14-cw;else x=W-cw-8;
  if(p.id==='hall'&&!south&&xb-14-cw>=8)x=xb-14-cw;   // the welcome sign stands on the other side of Town Hall in the arrival view: keep the card off it
  y=yc-ch/2;
  if(p.id==='exp'||p.id==='library'){x=W-cw-16;y=H-ch-24}   // clear of the three plaques, and of the library's shelves
  x=Math.max(8,Math.min(x,W-cw-8));y=Math.max(64,Math.min(y,H-ch-16));
  v3.set(st.x,1,st.z).project(camera);var vx=(v3.x+1)/2*W,vy=(1-v3.y)/2*H;   // the visitor on screen
  if(vx>x-30&&vx<x+cw+30&&vy>y-90&&vy<y+ch+30){if(vx+50+cw<=W-8)x=vx+50;else if(vx-50-cw>=8)x=vx-50-cw;else y=vy+40+ch<=H-16?vy+40:Math.max(64,vy-110-ch)}
  // keep the card off the round buttons down the right edge: sit below them, or beside them when there is no room below
  var tr=$('tools').getBoundingClientRect();if(tr.width&&x+cw>tr.left-8&&y<tr.bottom+8)x=tr.left-cw-10;   // always beside them, so opening the menu never moves the card
  // Dec 21 (QA C-06): and off the prompt at the top left while it is showing. On first entry the Town Hall card opens to the left
  // of the building, which is where the how-to-move prompt is, and covered it for the whole time it showed. The card sits just
  // below the prompt, or beside it when there is no room below, unless that would put it on the visitor or the round buttons.
  // The 13 px is the card's label tab, which stands that far above its top edge (#card .kind, town.html).
  if(hintEl.classList.contains('on')){var hr=hintEl.getBoundingClientRect();
    if(hr.width&&x<hr.right+8&&x+cw>hr.left-8&&y-13<hr.bottom+8&&y+ch>hr.top-8){var hy=hr.bottom+2+13,hx=hr.right+12,onV=function(cx,cy){return vx>cx-30&&vx<cx+cw+30&&vy>cy-90&&vy<cy+ch+30};
      if(hy+ch<=H-16&&!onV(x,hy))y=hy;else if(hx+cw<=(tr.width?tr.left-10:W-8)&&!onV(hx,y))x=hx}}
  // the card glides to a new spot instead of jumping (T-016); it snaps only when it first opens for a place
  if(CARDP.p!==p||reduce||card.style.display==='none'||card.style.visibility==='hidden'||wasHid){CARDP.p=p;CARDP.x=x;CARDP.y=y}else{CARDP.x+=(x-CARDP.x)*0.16;CARDP.y+=(y-CARDP.y)*0.16;if(Math.abs(x-CARDP.x)<0.5)CARDP.x=x;if(Math.abs(y-CARDP.y)<0.5)CARDP.y=y}
  card.style.left=Math.round(CARDP.x)+'px';card.style.top=Math.round(CARDP.y)+'px';
}
var CARDP={p:null,x:0,y:0};
function step(dt){
  var mvx=0,mvz=0;
  // a walk already under way carries on behind an open panel (T-045); the keys only steer with no panel open
  if(!sheetOpen||path.length){
    if(path.length){
      var t=path[0],dx=t.x-st.x,dz=t.z-st.z,dist=Math.sqrt(dx*dx+dz*dz);
      // Paige, Dec 8: the camera keeps the side you were on. It turns only at places with no open room to look into (Town Hall, Career Path, the park), where the far side would hide you or the place
      if(dist<0.5){path.shift();if(!path.length){marker.visible=false;if(arriving){
        // Dec 9 (#760): a route that runs out short of the door is a walk that failed, not an arrival. It used to be
        // treated as one, so the visitor was left standing wherever the path ended and nothing recorded it.
        var dr=arriving.door,away=dr?Math.hypot(st.x-dr[0],st.z-dr[1]):0;
        if(away>2.5)gaveUp();else{faceT=Math.atan2(arriving.x-st.x,arriving.z-st.z);arriving=null}}}}   // Paige, Dec 9: the view you set is kept through walks and arrivals; only Reset view and Flip change it
      else{mvx=dx/dist;mvz=dz/dist}
    }else{
      var kf=(keys.f?1:0)-(keys.b?1:0),kr=(keys.r?1:0)-(keys.l?1:0);if(!kf&&!kr)keyAng=null;else if(keyAng===null)keyAng=camAngT;   // the heading is fixed when the key goes down: the camera's lean must not bend the walk
      var ka=keyAng===null?camAngT:keyAng;mvx=-Math.sin(ka)*kf+Math.cos(ka)*kr;mvz=-Math.cos(ka)*kf-Math.sin(ka)*kr;
      var n=Math.sqrt(mvx*mvx+mvz*mvz);if(n>0){mvx/=n;mvz/=n}
    }
  }
  var moving=(mvx!==0||mvz!==0);
  st.v+=((moving?WALKV:0)-st.v)*Math.min(1,10*dt);
  if(moving)st.th+=angDiff(Math.atan2(mvx,mvz),st.th)*Math.min(1,12*dt);
  // Paige, Dec 9: the camera does not lean or turn by itself while you walk. Only a drag, Flip or Reset view turns it.
  if(dragHold>0)dragHold-=dt;
  if(!moving&&faceT!==null)st.th+=angDiff(faceT,st.th)*Math.min(1,8*dt);
  var nx=st.x+mvx*st.v*dt,nz=st.z+mvz*st.v*dt,bumped=false,carHold=false,carBlock=false;
  var CL=colliders.concat(DRVS.map(function(g){return {x:g.position.x,z:g.position.z,w:g.userData.len||4.6,d:2.0}})); // moving cars are solid too
  for(var i=0;i<CL.length;i++){
    var c=CL[i],cg=clearOf(c),hw=c.w/2+cg,hd=c.d/2+cg,ox=nx-c.x,oz=nz-c.z;   // clearOf: 05-people.js
    if(Math.abs(ox)<hw&&Math.abs(oz)<hd){var px=hw-Math.abs(ox),pz=hd-Math.abs(oz);
      var sl=path.length?st.v*dt:(Math.max(c.w,c.d)<1.7?st.v*dt*0.7:0); // slide round the obstacle on a click-walk; with the keys only round small things (a bin, a post), never along a fence or wall
      // a driving car in the way (a click on one lands on the road under it): stop beside it; pushing on against it made her shake
      if(i>=colliders.length&&path.length){carBlock=true;if(carWait<1.5){sl=0;carHold=true}}
      var sz=(mvz||oz)>=0?1:-1,sx=(mvx||ox)>=0?1:-1;
      // Dec 11 (#760): round a car in her way she goes by its back, and keeps to that. Traffic all drives toward -x, so the
      // back is the +x end. Following her heading instead flipped her from side to side when her next point lay straight
      // beyond the car, and neither she nor the car that had stopped for her ever moved.
      if(i>=colliders.length&&path.length)sx=1;
      // Dec 21 (QA C-01): a fixed thing with her next point straight beyond it (a post in the middle of the pavement). Sliding
      // the way she is heading brought her level with that point, where the heading flipped, and she walked on the spot until
      // the watchdog ended the walk. In that one case the side is taken from where the point lies across the thing itself,
      // which does not change as she slides, so she carries on round its corner. Every other slide is as before.
      else if(path.length){var tw=path[0];if(Math.abs(tw.z-c.z)<hd)sz=tw.z>=c.z?1:-1;if(Math.abs(tw.x-c.x)<hw)sx=tw.x>=c.x?1:-1}
      // with the keys, slide to the side that is open beyond the thing (not into the gap between it and a fence); if neither is, stand
      if(!path.length&&sl){var az=Math.abs(nz);if(az>4.12&&az<5.95)sz=(nz>0?5.03:-5.03)>=c.z?1:-1;   // on a pavement, pass on the pavement's side of the thing, not the garden's
        if(px<pz){if(!free(c.x,c.z+sz*(hd+0.1),0.55)){sz=-sz;if(!free(c.x,c.z+sz*(hd+0.1),0.55))sl=0}}else{if(!free(c.x+sx*(hw+0.1),c.z,0.55)){sx=-sx;if(!free(c.x+sx*(hw+0.1),c.z,0.55))sl=0}}}
      if(px<pz){nx=c.x+(ox<0?-hw:hw);nz+=sz*sl}else{nz=c.z+(oz<0?-hd:hd);nx+=sx*sl}bumped=true}
  }
  // Dec 9: a car across the route holds the walk rather than cancelling it (that lost the arcade on a long walk).
  // She stands still for a moment so a passing car goes by without shoving her about; a car still there after that
  // is one waiting for her, so she walks round it as she would any obstacle, and the stuck timer still ends a walk
  // that gets nowhere.
  carWait=carBlock?carWait+dt:0;
  if(carHold){nx=st.x;nz=st.z}
  var px0=st.x,pz0=st.z;
  st.x=Math.max(EDGE.x0,Math.min(EDGE.x1,nx));st.z=Math.max(-40,Math.min(EDGE.z1,nz));
  if(moving&&!path.length&&(st.x!==nx||(st.z!==nz&&nz>0))&&performance.now()-edgeSaid>9000){edgeSaid=performance.now();toast('','That’s the edge of town.')}
  // Dec 9 (#760): one watchdog for a walk that is getting nowhere, whatever is in the way — a car, a kerb, or a
  // route that ran short. She keeps going while she is making ground, and gives up only when she has stopped
  // making any. The old per-cause timers cancelled a good walk at the first passing car and let other walks loop
  // for ever.
  // Dec 21 (QA C-03): the ground she has left to cover is measured along the route, not straight to the destination. A route
  // that has to start by going the other way (round a hedge, out of a garden) is still a walk that is getting somewhere.
  if(path.length){var rem=Math.hypot(st.x-path[0].x,st.z-path[0].z);for(var pi=1;pi<path.length;pi++)rem+=Math.hypot(path[pi].x-path[pi-1].x,path[pi].z-path[pi-1].z);
    if(rem<noProgD-0.5){noProgD=rem;noProgT=0}
    else{noProgT+=dt;if(noProgT>6)gaveUp()}}
  else{noProgD=1e9;noProgT=0}
  // out on the pier: past the beach line, kept between the rails and on the end platform
  if(nz<-40&&onPier(st.x,-40.5)&&onPier(nx,nz)){st.z=Math.max(PIER.z1-1.7,nz);var hw=st.z<PIER.z1+1.7?1.7:0.8;st.x=Math.max(PIER.x-hw,Math.min(PIER.x+hw,nx))}
  if(!(GAG&&GAG['in'])){person.position.set(st.x,person.position.y+(groundY(st.x,st.z)-person.position.y)*Math.min(1,dt*12),st.z);person.rotation.y=st.th;}
  // she only runs when she is actually getting somewhere: pushed against a wall or the edge of town she stands (no running on the spot)
  var adv=dt>0?Math.hypot(st.x-px0,st.z-pz0)/dt:st.v;goV+=((moving?Math.min(st.v,adv):0)-goV)*Math.min(1,(adv<goV?6:14)*dt);var going=moving&&goV>0.9;
  if(going)walkT+=dt*(3.2+goV*1.25);
  posePerson(PL,walkT,going?Math.min(1.25,0.5+goV/8):0,performance.now()/1000,reduce?1:dt);
  if(POSET!=null)posePerson(PL,POSET,1,0,1); // test hook only
  icon.position.set(st.x,2.6+person.position.y+(reduce?0:Math.sin(performance.now()/450)*0.14),st.z);var pk=Math.max(0.4,Math.min(1,camera.position.distanceTo(icon.position)/13));icon.scale.set(0.85*pk,1.12*pk,1);   // the pin shrinks as the camera closes in, so it never fills the screen
  if(!reduce){var tn=STILL?100:performance.now()/1000;for(var ci=0;ci<critters.length;ci++)critters[ci](tn,dt)}
  soundTick(performance.now()/1000,going);
  var best=null,bd=6.5;
  places.forEach(function(p){var d=Math.hypot(p.door[0]-st.x,p.door[1]-st.z);if(d<bd){bd=d;best=p}});
  if(arriving&&best&&best!==arriving)best=null;   // on the way to a named stop, the stops you pass stay quiet
  if(best!==near)setNear(best);
  var gw=arriving&&near!==arriving?arriving.name:'';if(gw!==goingFor){goingFor=gw;goingEl.querySelector('strong').textContent=gw?'Walking to '+gw+'…':'';goingEl.classList.toggle('on',!!gw)}   // cleared on arrival, so a screen reader is not told you are still walking
}
var last=performance.now();
// ---------- post-processing ----------
// The frame is drawn to an offscreen image, then one full-screen pass adds what game engines layer on top:
// ambient occlusion (soft shading where things meet, worked out from the depth image), bloom (light spilling
// from bright windows, lamps and neon), a colour grade and vignette, and FXAA edge smoothing.
// Written here rather than taken from three.js's add-ons, so the page is still one file plus the core library.
// If the device lacks depth textures, or the frame rate stays low, it switches off and the town draws directly.
var POST=(function(){
  var gl2=renderer.capabilities.isWebGL2;
  if(!gl2&&!renderer.extensions.get('WEBGL_depth_texture'))return null;
  var L=THREE.LinearFilter,o={minFilter:L,magFilter:L,format:THREE.RGBAFormat,depthBuffer:false};
  // half-float where the browser can render to it, so highlights keep their range for the AgX curve below
  var hdr=gl2&&!!renderer.extensions.get('EXT_color_buffer_float');
  var main=new THREE.WebGLRenderTarget(2,2,{minFilter:L,magFilter:L,format:THREE.RGBAFormat,type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType});
  main.depthTexture=new THREE.DepthTexture(2,2);main.depthTexture.type=THREE.UnsignedIntType;
  var bA=new THREE.WebGLRenderTarget(2,2,o),bB=new THREE.WebGLRenderTarget(2,2,o),aoT=new THREE.WebGLRenderTarget(2,2,o);
  var qcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qscene=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));
  quad.frustumCulled=false;qscene.add(quad);
  var V='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  function sh(f,u,ext){return new THREE.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader:f,depthTest:false,depthWrite:false,extensions:ext||{}})}
  // bright parts only, at quarter size
  var bright=sh('uniform sampler2D t;uniform vec2 px;uniform float th;varying vec2 vUv;'+
    'void main(){vec3 c=(texture2D(t,vUv+px*vec2(-1.,-1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px).rgb)*.25;'+
    'float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.18,l),1.);}',{t:{value:null},px:{value:new THREE.Vector2()},th:{value:.8}});
  var blur=sh('uniform sampler2D t;uniform vec2 d;varying vec2 vUv;'+
    'void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;'+
    'c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new THREE.Vector2()}});
  var HEAD=['uniform sampler2D tD;uniform vec2 dp,rs;uniform float near,far,pX,pY;varying vec2 vUv;',
    'float lz(vec2 u){float d=texture2D(tD,u).x;return near*far/(far-d*(far-near));}',
    'vec3 vp(vec2 u){u=(floor(u*rs)+.5)/rs;float z=lz(u);return vec3((u*2.-1.)*z/vec2(pX,pY),-z);}'];   // read each depth at the centre of its own pixel: half-size samples sit on pixel corners, and a corner read flips between rows, which striped flat ground
  var aoM=sh(HEAD.concat([
    'float ao(vec2 u){vec3 P=vp(u);vec3 l=vp(u-vec2(dp.x,0.))-P,rr=vp(u+vec2(dp.x,0.))-P,dn=vp(u-vec2(0.,dp.y))-P,up=vp(u+vec2(0.,dp.y))-P;'+
    'vec3 X=abs(l.z)<abs(rr.z)?-l:rr,Y=abs(dn.z)<abs(up.z)?-dn:up;vec3 N=normalize(cross(X,Y));float z=-P.z,R=2.6,occ=0.;',
    ' vec2 h=fract(gl_FragCoord.xy*vec2(.1031,.1030));h+=dot(h,h.yx+33.33);float ang=fract((h.x+h.y)*h.x)*6.2832;vec2 sc=vec2(pX,pY)*.5*R/z;',
    ' for(int i=0;i<12;i++){float f=(float(i)+.5)/12.;float a=ang+float(i)*2.3999;vec2 o=vec2(cos(a),sin(a))*sc*f;',
    '  vec3 v=vp(u+o)-P;float vv=dot(v,v);occ+=max(0.,dot(v,N)-.003*z)/(vv+.1)*max(0.,1.-vv/(R*R*4.));}',
    ' return clamp(occ*2.2/12.,0.,1.);}',
    'void main(){gl_FragColor=vec4(texture2D(tD,vUv).x<.9999?ao(vUv):0.);}']).join('\n'),
    {tD:{value:null},dp:{value:new THREE.Vector2()},rs:{value:new THREE.Vector2(2,2)},near:{value:camera.near},far:{value:camera.far},pX:{value:1},pY:{value:1}});
  var fin=sh([
    'uniform sampler2D tC,tA,tB;uniform vec2 px,apx;uniform float bloom,aoK,expo;varying vec2 vUv;',
    // AgX (after Troy Sobotka's AgX, polynomial fit by Benjamin Wrensch): highlights roll off and lose saturation
    // the way film does, instead of clipping to flat colour. The look is a medium-high contrast punch.
    'vec3 agxC(vec3 x){vec3 x2=x*x,x4=x2*x2;return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;}',
    'vec3 agx(vec3 v){const mat3 M=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);',
    ' const mat3 Mi=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);',
    ' v=M*max(v,vec3(1e-6));v=clamp(log2(v),-12.47393,4.026069);v=agxC((v+12.47393)/16.499999);',
    ' float l=dot(v,vec3(.2126,.7152,.0722));v=pow(max(v,vec3(0.)),vec3(1.38));v=l+1.4*(v-l);return clamp(Mi*v,0.,1.);}',
    'const vec3 LU=vec3(.299,.587,.114);',
    'vec3 fxaa(vec2 u){vec3 nw=texture2D(tC,u+vec2(-1.,-1.)*px).rgb,ne=texture2D(tC,u+vec2(1.,-1.)*px).rgb,sw=texture2D(tC,u+vec2(-1.,1.)*px).rgb,se=texture2D(tC,u+px).rgb,m=texture2D(tC,u).rgb;',
    ' float a=dot(nw,LU),b=dot(ne,LU),c=dot(sw,LU),d=dot(se,LU),e=dot(m,LU),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));',
    ' vec2 dir=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float red=max((a+b+c+d)*.03125,1./128.);dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+red),-8.,8.)*px;',
    ' vec3 A=.5*(texture2D(tC,u-dir/6.).rgb+texture2D(tC,u+dir/6.).rgb),B=A*.5+.25*(texture2D(tC,u-dir*.5).rgb+texture2D(tC,u+dir*.5).rgb);',
    ' float l=dot(B,LU);return (l<lo||l>hi)?A:B;}',
    'void main(){vec3 c=fxaa(vUv);',
    ' float a=(texture2D(tA,vUv+apx*vec2(-.75,-.75)).r+texture2D(tA,vUv+apx*vec2(.75,-.75)).r+texture2D(tA,vUv+apx*vec2(-.75,.75)).r+texture2D(tA,vUv+apx*.75).r)*.25;',
    ' c*=1.-aoK*a;',
    ' c=c+texture2D(tB,vUv).rgb*bloom;',
    ' c=agx(pow(c,vec3(2.2))*expo);float l=dot(c,LU);',
    ' c*=mix(vec3(.88,.95,1.1),vec3(1.1,1.02,.88),smoothstep(.1,.8,l));',    // cool shadows, warm highlights
    ' vec2 q=vUv-.5;c*=1.-smoothstep(.35,.95,length(q*vec2(1.,.85)))*.3;', // vignette
    '\n gl_FragColor=vec4(clamp(c,0.,1.),1.);}'].join('\n'),
    {tC:{value:main.texture},tA:{value:null},tB:{value:bA.texture},px:{value:new THREE.Vector2()},apx:{value:new THREE.Vector2()},
     bloom:{value:.2},aoK:{value:.5},expo:{value:1.85}});
  var W=0,H=0;
  var R=renderer;   // the renderer drawing this pass: the town's own, or the shader warm-up's (WARM, below)
  function pass(m,target){quad.material=m;R.setRenderTarget(target);R.render(qscene,qcam)}
  return {render:function(other){R=other||renderer;
    var w=canvas.width,h=canvas.height;
    if(w!==W||h!==H){W=w;H=h;main.setSize(w,h);var qw=Math.max(2,w>>2),qh=Math.max(2,h>>2);bA.setSize(qw,qh);bB.setSize(qw,qh);var hw=Math.max(2,w>>1),hh=Math.max(2,h>>1);aoT.setSize(hw,hh);
      fin.uniforms.px.value.set(1/w,1/h);fin.uniforms.apx.value.set(1/hw,1/hh);aoM.uniforms.dp.value.set(1/hw,1/hh);aoM.uniforms.rs.value.set(w,h);bright.uniforms.px.value.set(1/w,1/h);}
    var e=camera.projectionMatrix.elements;aoM.uniforms.near.value=camera.near;aoM.uniforms.pX.value=e[0];aoM.uniforms.pY.value=e[5];
    fin.uniforms.bloom.value=0.2+0.8*nightK+(dark?0.3:0);bright.uniforms.th.value=0.92-0.3*Math.max(nightK,dark?1:0);   // less glare off pale sunlit walls by day
    R.setRenderTarget(main);R.render(scene,camera);
    aoM.uniforms.tD.value=main.depthTexture;pass(aoM,aoT);fin.uniforms.tA.value=aoT.texture;
    bright.uniforms.t.value=main.texture;pass(bright,bA);
    var qw=bA.width,qh=bA.height;
    for(var i=0;i<2;i++){blur.uniforms.t.value=bA.texture;blur.uniforms.d.value.set(1/qw,0);pass(blur,bB);
      blur.uniforms.t.value=bB.texture;blur.uniforms.d.value.set(0,1/qh);pass(blur,bA);}
    pass(fin,null);R=renderer;
  }};
})();
if(POST)$('grade').style.display='none';
// ---------- shader warm-up (#770) ----------
// The first time a browser draws with a shader it has to compile it. three.js r128 asks for each program's result straight after
// linking it, so the first frame's ~58 programs compiled one after another with the page frozen: about 7-10 s in Safari's engine
// on a fast laptop on a first-ever visit, and every iPhone browser uses that engine. The browser keeps what it compiled, so later
// visits never showed it. Measured: about two thirds of that is compiling the shader text, the rest is the graphics chip building
// each program's drawing state the first time something is drawn with it.
// WARM does both ahead of time, in the background, while the files are still arriving, on two hidden 1x1 canvases:
//   A  a renderer that "draws" the same scene with the same camera, except that drawing and uploading do nothing and three.js is
//      never allowed to ask a program for anything. That makes it link the same programs without waiting for them, so the browser
//      compiles them on its own time (KHR_parallel_shader_compile) and the loading screen keeps moving.
//   B  once those are compiled, a second renderer set up like the town's own really draws the scene, but three vertices of each
//      object into 1x1 targets. That makes the graphics chip build the drawing states. Safari's engine makes the page wait for
//      that (its fence call does not return until the drawing is done), so B draws a few objects per frame: many short waits
//      under the loading screen instead of one long one.
// When the town's own renderer then draws its first frame, the same work is already done and kept by the browser. The first
// frame waits for the warm-up (the gate in frame()), within a limit. Browsers without the extension, and any failure in here,
// fall back to the old behaviour.
// A returning visitor's browser already has all of it, and the warm-up would only cost them about a second, so the first drawn
// frame leaves a note (cs-town-warm) and the warm-up is skipped while the note matches. The note is a fingerprint of this script (TOWN_BUILD, stamped by tools/town/build.js), so a
// release that changes the town warms up once more. It holds nothing about the visitor.
// FIRSTLOAD is read once, before anything rewrites the note: 1 when this browser has not finished a load of this build (so the
// shaders may be uncompiled), 0 when it has. It is also 1 when storage is unavailable. town_ready reports it (02-buildings.js).
var WARMSIG=TOWN_BUILD;var FIRSTLOAD=1;try{if(localStorage.getItem('cs-town-warm')===WARMSIG)FIRSTLOAD=0}catch(e){}
var WARM=(function(){
  try{
    if(!renderer.capabilities.isWebGL2)return null;
    if(!FIRSTLOAD)return null;
    var NOP=function(){},dead=false;
    function ctx(attrs){var cv=document.createElement('canvas');cv.width=cv.height=1;return {cv:cv,g:cv.getContext('webgl2',attrs)}}
    function lose(g){try{var e=g&&g.getExtension('WEBGL_lose_context');if(e)e.loseContext()}catch(_){}}
    // everything that changes the shader text or the drawing state has to match the town's renderer
    function draw(r){
      r.shadowMap.enabled=renderer.shadowMap.enabled;r.shadowMap.type=renderer.shadowMap.type;r.shadowMap.needsUpdate=true;
      r.outputEncoding=renderer.outputEncoding;r.toneMapping=renderer.toneMapping;r.physicallyCorrectLights=renderer.physicallyCorrectLights;r.gammaFactor=renderer.gammaFactor;
      r.localClippingEnabled=renderer.localClippingEnabled;r.clippingPlanes=renderer.clippingPlanes;
      if(POST)POST.render(r);else r.render(scene,camera)}
    function setup(c){var r=new THREE.WebGLRenderer({canvas:c.cv,context:c.g});r.debug.checkShaderErrors=false;r.shadowMap.autoUpdate=false;
      ['EXT_color_buffer_float','EXT_color_buffer_half_float','OES_texture_float_linear'].forEach(function(n){r.extensions.get(n)});return r}

    // ---- A: link the programs, wait for none
    var a=ctx({antialias:false}),g=a.g,ext=g&&g.getExtension('KHR_parallel_shader_compile');
    if(!ext){lose(g);return null}
    var pend=[],made=0,link=g.linkProgram.bind(g),param=g.getProgramParameter.bind(g);
    ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements','clear','bufferData','bufferSubData','texImage2D','texSubImage2D',
     'texImage3D','texSubImage3D','texStorage2D','texStorage3D','compressedTexImage2D','generateMipmap','renderbufferStorage','renderbufferStorageMultisample',
     'blitFramebuffer','copyTexImage2D','readPixels','useProgram'].forEach(function(k){if(g[k])g[k]=NOP});   // useProgram too: it waits for the compile
    g.linkProgram=function(p){link(p);pend.push(p);made++};
    // asking a program for anything real would make the browser finish compiling it there and then, so three.js is told each one
    // has no uniforms and no attributes (it then sets none, which is fine: nothing is drawn)
    g.getProgramParameter=function(p,k){return k===g.ACTIVE_UNIFORMS||k===g.ACTIVE_ATTRIBUTES?0:k===g.LINK_STATUS?true:param(p,k)};
    g.getProgramInfoLog=function(){return ''};g.getShaderInfoLog=function(){return ''};g.getShaderParameter=function(){return true};
    var wr=setup(a);

    // ---- B: draw three vertices of everything into 1x1 targets, so the drawing states get built
    var b=ctx(renderer.getContextAttributes()),g2=b.g,wr2=null,live=false,fence=null,made2=0,o={},cnt=0,lo=0,N=4,stage=0,total=0;
    function on(){var k=cnt++;return live&&k>=lo&&k<lo+N}   // only this frame's few draw calls go through
    if(g2){
      ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','bufferData','texImage2D','texStorage2D','renderbufferStorage','renderbufferStorageMultisample'].forEach(function(k){o[k]=g2[k].bind(g2)});
      g2.drawArrays=function(m,f,c){if(on())o.drawArrays(m,0,Math.min(c,3))};
      g2.drawElements=function(m,c,t){if(on())o.drawElements(m,Math.min(c,3),t,0)};
      g2.drawArraysInstanced=function(m,f,c,n){if(on())o.drawArraysInstanced(m,0,Math.min(c,3),Math.min(n,1))};
      g2.drawElementsInstanced=function(m,c,t,f,n){if(on())o.drawElementsInstanced(m,Math.min(c,3),t,0,Math.min(n,1))};
      // buffers keep their layout but only their first bytes; every index is 0, so the three vertices drawn are all vertex 0
      g2.bufferData=function(t,d,u){
        if(t===g2.ELEMENT_ARRAY_BUFFER)o.bufferData(t,12,u);
        else if(typeof d==='number')o.bufferData(t,Math.min(d,2048),u);
        else if(d)o.bufferData(t,ArrayBuffer.isView(d)?new Uint8Array(d.buffer,d.byteOffset,Math.min(d.byteLength,2048)):new Uint8Array(d,0,Math.min(d.byteLength,2048)),u)};
      // textures and render targets keep their formats but are one pixel
      g2.texImage2D=function(t,l,f){if(l!==0)return;var n=arguments.length;o.texImage2D(t,0,f,1,1,0,n>=9?arguments[6]:arguments[3],n>=9?arguments[7]:arguments[4],null)};
      g2.texStorage2D=function(t,l,f){o.texStorage2D(t,1,f,1,1)};
      g2.renderbufferStorage=function(t,f){o.renderbufferStorage(t,f,1,1)};
      g2.renderbufferStorageMultisample=function(t,n,f){o.renderbufferStorageMultisample(t,n,f,1,1)};
      ['drawRangeElements','bufferSubData','texSubImage2D','texImage3D','texSubImage3D','texStorage3D','compressedTexImage2D','generateMipmap','blitFramebuffer','copyTexImage2D','readPixels'].forEach(function(k){if(g2[k])g2[k]=NOP});
      wr2=setup(b)}
    // First a pass with drawing off, so three.js creates its programs and asks about them (quick now: they are compiled). Then a
    // pass per frame that lets the next N draw calls through and waits for them at the fence; N grows while the waits stay short.
    // Where the fence does not wait (other engines), the last one is polled instead (tick).
    function states(){
      if(!stage){live=false;draw(wr2);made2=made;stage=1;lo=0;rounds++;return}
      var t=performance.now();cnt=0;live=true;draw(wr2);live=false;
      var f=g2.fenceSync(g2.SYNC_GPU_COMMANDS_COMPLETE,0);g2.flush();var dt=performance.now()-t;
      total=cnt;lo+=N;if(dt<40)N=Math.min(N*2,4096);else if(dt>140)N=Math.max(4,N>>1);
      if(cnt<=lo){fence=f;stage=0}else g2.deleteSync(f)}

    var lastD=-1,lastT=-1e9,passes=0,rounds=0;
    function end(){if(dead)return;dead=true;pend.length=0;fence=null;
      [wr,wr2].forEach(function(r){try{if(r){r.dispose();r.forceContextLoss()}}catch(e){}});if(!wr2)lose(g2)}
    return {
      // called every frame while the loading screen is up: a new pass of A when something has arrived (and now and then, for
      // materials that changed without a boot step), see which programs the browser has finished, then B for the new ones
      tick:function(now,done){if(dead)return;
        try{
          if(done!==lastD||now-lastT>900){lastD=done;lastT=now;draw(wr);g.flush();passes++}
          for(var i=pend.length-1;i>=0;i--)if(param(pend[i],ext.COMPLETION_STATUS_KHR))pend.splice(i,1);
          if(wr2){
            if(fence){if(g2.clientWaitSync(fence,0,0)!==g2.TIMEOUT_EXPIRED){g2.deleteSync(fence);fence=null}}
            else if(stage||(!pend.length&&made>made2))states()}
        }catch(e){end()}},
      busy:function(){return !dead&&(pend.length>0||!!fence||stage>0||(!!wr2&&made>made2))},
      // how far along, 0 to 1, for the loading bar: compiling is most of it, building the drawing states the rest
      prog:function(){if(dead||!made)return dead?1:0;var a=(made-pend.length)/made,b2=!wr2||(made2>=made&&!stage&&!fence)?1:stage&&total?Math.min(1,lo/total):0;return 0.7*a+0.3*b2},
      end:end,stat:function(){return {made:made,pending:pend.length,passes:passes,rounds:rounds,states:!!wr2,dead:dead}}};
  }catch(e){return null}
})();
function frame(now){
  var rawDt=(now-last)/1000,dt=FROZEN?0:Math.min(0.05,rawDt);last=now;
  for(var si=1;si<SPEED;si++){step(dt);eggTick(dt)}   // test fast-forward: extra whole steps, never a bigger one
  step(dt);eggTick(dt);if(XTICK)XTICK();
  var w=canvas.clientWidth,h=canvas.clientHeight,pr=renderer.getPixelRatio();
  if(canvas.width!==Math.floor(w*pr)||canvas.height!==Math.floor(h*pr)){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();camSnap=true}
  var kk=1-Math.exp(-5*dt);zoom+=(zoomT-zoom)*(reduce?1:kk);
  if(wide>0&&(path.length||st.v>0.5||wideGo)){wideGo=1;wide=Math.max(0,wide-dt/2.2)}
  signK+=((near&&near.id==='exp'?1:0)-signK)*(reduce?1:1-Math.exp(-2.5*dt));   // at Career Path the view lifts and backs off a little, so the big sign clears the lettering along the top
  var far=(camera.aspect<1?1.45:1)*(1+sweep*1.4)*(1+wide*wide*(3-2*wide)*1.25)*(1+0.14*signK)*zoom;
  // Flipped view at a door: the camera would sit inside the building, so it backs off past the garden wall and looks in through the open room.
  var bT=near&&near.cut&&(south?near.s<0:near.s>0)?1:0;back+=(bT-back)*(reduce?1:1-Math.exp(-3*dt));
  if(bT)backD=near.d;if(back>0.001){var fm=(backD+9)/(Math.max(0.3,Math.cos(tilt))*CAMR);if(fm>far)far+=(fm-far)*back}
  var fx=st.x,fz=st.z;if(near&&near.inside){var fk=Math.max(0,1-Math.hypot(st.x-near.door[0],st.z-near.door[1])/5)*0.55*leanK;fx+=(near.x-st.x)*fk;fz+=(near.z-st.z)*fk}   // at a door the view leans into the open room
  if(near&&near.id==='exp'&&south){fx+=(near.x-st.x)*0.5*signK;fz+=(near.z+3-st.z)*signK}   // flipped at Career Path the plaques are between the camera and the visitor: look at them, so they are not off the bottom of the screen (T-040)
  // Slack zone (Paige, Dec 9): a short step does not slide the whole street. The view follows only once you are more than SLACK from its centre, and then eases after you.
  if(camSnap){fol.x=fx;fol.z=fz;camAng=camAngT;camSnap=false}else{var sdx=fx-fol.x,sdz=fz-fol.z,sd=Math.sqrt(sdx*sdx+sdz*sdz),SLACK=reduce?0:1.5*Math.min(1.6,Math.max(0.7,zoom));if(sd>SLACK){var sk=(1-SLACK/sd)*(1-Math.exp(-7*dt));fol.x+=sdx*sk;fol.z+=sdz*sk}camAng+=angDiff(camAngT,camAng)*(1-Math.exp(-4*dt))}
  if(sweep>0)sweep=Math.max(0,sweep-dt/2.8);var ca=camAng+sweep*sweep*(3-2*sweep)*1.1;
  // Chase camera: lower and closer than the old overhead view, looking a little ahead of you.
  var need=liftNeeded(ca,far);
  // Still hidden at full lift (a tall building between you and the camera): tip the camera further overhead until you show, and ease back only once a lower angle is clear.
  if(liftBlocked)tiltX=Math.min(0.9,tiltX+dt*1.4);else if(tiltX>0){var tk=tiltX;tiltX=Math.max(0,tk-0.14);liftNeeded(ca,far);tiltX=liftBlocked?tk:Math.max(0,tk-dt*0.35)}
  if(tiltX>0)need=liftNeeded(ca,far);
  if(tiltT<0.3){need=0;tiltX=0}   // the visitor has pulled the view down flat on purpose (Paige, Dec 8): no automatic lifting over what is in the way; Reset view brings it back
  lift+=(need-lift)*Math.min(1,(need>lift?4:1.5)*dt);if(reduce)lift=need;
  tilt+=(tiltT-tilt)*(reduce?1:Math.min(1,10*dt));
  camAt(lift,ca,far,CAMV);
  if(tiltT<0.3){var ff=1;while(ff>0.25&&segHits(fol.x+(CAMV.x-fol.x)*ff,CAMV.y,fol.z+(CAMV.z-fol.z)*ff,st.x,1.55,st.z))ff-=0.08;flatK+=(ff-flatK)*Math.min(1,(ff<flatK?10:2)*dt)}else flatK+=(1-flatK)*Math.min(1,4*dt);   // a flat view moves in closer instead of lifting, so it never sits behind a wall
  if(flatK<0.999){CAMV.x=fol.x+(CAMV.x-fol.x)*flatK;CAMV.z=fol.z+(CAMV.z-fol.z)*flatK}
  camera.position.set(CAMV.x,CAMV.y,CAMV.z);PALMU.uCut.value=FREECAM?0:Math.hypot(CAMV.x-fol.x,CAMV.y-1.2,CAMV.z-fol.z)*0.88;camera.updateMatrixWorld();v3.set(st.x,1.1,st.z).project(camera);PALMU.uPl.value.set(v3.x,v3.y,camera.aspect);
  palmHide(CAMV.x,CAMV.y,CAMV.z,st.x,st.z,!!FREECAM);PALMU.uFy.value=groundY(st.x,st.z);   // what you are standing on (the pier's deck) is never cut away
  v3.set(st.x,0.1,st.z).project(camera);var offS=v3.y<-0.8||v3.y>0.86||Math.abs(v3.x)>0.9;var lkey=(near?near.id:'')+'|'+zoomT.toFixed(2)+'|'+tiltT.toFixed(2)+'|'+south;if(lkey!==leanKey){leanKey=lkey;leanRec=true}   // the lean is retried only after the place, zoom, tilt or side changes, so it cannot rock back and forth
  if(offS){leanK=Math.max(0,leanK-dt*2.2);leanRec=false}else if(leanRec&&v3.y>-0.55&&v3.y<0.7&&Math.abs(v3.x)<0.75)leanK=Math.min(1,leanK+dt*0.5);
  var rin=near&&(near.inside||near.interior);if(rin)ROOML.position.set(near.x,3.2,near.z);ROOML.intensity+=((rin?nightK*1.25:0)-ROOML.intensity)*Math.min(1,dt*3);
  var ahead=2*Math.min(1,tilt/TILT0),lookY=1.25+(1-Math.min(1,tilt/TILT0))*0.4+1.9*signK;camera.lookAt(fol.x-Math.sin(ca)*ahead,lookY,fol.z-Math.cos(ca)*ahead);
  if(FREECAM){camera.position.set(FREECAM[0],FREECAM[1],FREECAM[2]);camera.lookAt(FREECAM[3],FREECAM[4],FREECAM[5])} // test hook only
  // close in, a nearer clipping plane so nothing near the lens is cut off; further out, a far one for depth precision
  var nr=FREECAM?0.3:Math.max(1,Math.min(4,CAMV.d*0.12));if(Math.abs(nr-camera.near)>0.05){camera.near=nr;camera.updateProjectionMatrix()}
  if(Math.abs(nightK-night)>0.002){nightK+=(night-nightK)*Math.min(1,dt*2.5);if(Math.abs(nightK-night)<0.01)nightK=night;applyNight()}
  frameN++;renderer.shadowMap.needsUpdate=(frameN%2===0);
  if(!navigator.webdriver&&now-t0>5000&&rawDt<0.25&&!document.hidden){qAcc+=rawDt;qCnt++;if(qAcc>2.5){if(qAcc/qCnt>0.03&&ql<3){ql++;if(ql===1)renderer.setPixelRatio(1);else if(ql===2&&POST){POST=null;$('grade').style.display=''}else{ql=3;sun.castShadow=false}}qAcc=0;qCnt=0}}
  SIGNPIV.forEach(function(pv){var sx=pv.position.x-camera.position.x,sz=pv.position.z-camera.position.z,sy=4.5-camera.position.y;pv.visible=sx*sx+sy*sy+sz*sz>81});   // a sign within 9 m of the camera would fill the view
  POLES.forEach(function(pg){var px=pg.position.x-camera.position.x,pz=pg.position.z-camera.position.z,dx=st.x-camera.position.x,dz=st.z-camera.position.z,L=dx*dx+dz*dz,t=(px*dx+pz*dz)/L;
    pg.visible=!(t>0&&t<1.02&&Math.abs(px*dz-pz*dx)/Math.sqrt(L)<1.4)});
  // the overhead wires lift out of the way while you look into a room across them
  var wz=-5.85,wcut=!!(near&&near.cut)&&(camera.position.z-wz)*(st.z-wz)<0;var wnear=Math.hypot(camera.position.z-wz,camera.position.y-7.9)<9,wx=wnear&&!wcut?camera.position.x:st.x;   // also when the camera itself sits close under or beside them
  WIRES.forEach(function(w){w.visible=!((wcut||wnear)&&w.userData.x1>wx-18&&w.userData.x0<wx+18)});
  if(SKYDOME)SKYDOME.position.copy(camera.position);
  placeSun();
  // Nothing is drawn until the textures, buildings and people are in (or 6 seconds have passed). The graphics chip compiles each
  // shader the first time it draws with it, and compiles them side by side when they all turn up in one frame: one pause under the
  // loading screen is shorter than a pause for the town and then another for each model that arrives later.
  // (#770) While waiting, the shader warm-up above compiles the programs in the background, and the first frame also waits for it
  // to finish, for at most 12 more seconds: that frame then finds its shaders already compiled instead of freezing the page.
  var B=bootState();
  if(!B.s){var hold=B.d<B.n&&now-B.t0<6000;
    if(WARM){WARM.tick(now,B.d);if(!hold){if(!B.w)B.w=now;hold=WARM.busy()&&now-B.w<12000}}
    if(hold){if(WARM&&WARM.prog()>0)bootBar();requestAnimationFrame(frame);return}}
  if(POST)POST.render();else renderer.render(scene,camera);
  if(!B.s){B.s=1;if(WARM){B.warm=WARM.stat();WARM.end();WARM=null}try{localStorage.setItem('cs-town-warm',WARMSIG)}catch(e){}bootBar();bootCheck()}
  placeCard();drawMini();if(STATS)statTick(now,rawDt);
  requestAnimationFrame(frame);
}
// ---------- the plant pack: seven CC0 models, each drawn as one instanced mesh per material ----------
(function(){if(!PLANTS.length)return;bootStep(1);var done=false;function fin(){if(!done){done=true;bootStep()}}
  function tex(n){var t=new THREE.TextureLoader().load('/assets/models/plants/'+n+'.webp');t.flipY=false;t.anisotropy=4;return t}
  gltfReady().then(function(){return new Promise(function(ok,no){var L=new THREE.GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);L.load('/assets/models/plants/plants.glb',ok,null,no)})}).then(function(gl){
    var MT={},DM={};function mats(nm){var k=/^Leaves_Twisted/.test(nm)?'bush_red':/^Leaves_Normal/.test(nm)?'bush_green':/^Flowers/.test(nm)?'flowers':'leaves';
      if(!MT[k]){var t=tex(k);MT[k]=new THREE.MeshLambertMaterial({map:t,alphaTest:0.5,side:THREE.DoubleSide});DM[k]=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t,alphaTest:0.5})}return [MT[k],DM[k]]}
    gl.scene.updateMatrixWorld(true);var by={};PLANTS.forEach(function(q){(by[q[0]]=by[q[0]]||[]).push(q)});
    var m4=new THREE.Matrix4(),qt=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),ps=new THREE.Vector3(),sc=new THREE.Vector3();
    Object.keys(by).forEach(function(kind){var node=gl.scene.getObjectByName(kind);if(!node)return;var list=by[kind];
      node.traverse(function(o){if(!o.isMesh)return;var mm=mats(o.material.name),im=new THREE.InstancedMesh(o.geometry,mm[0],list.length);im.customDepthMaterial=mm[1];
        list.forEach(function(q,i){qt.setFromAxisAngle(up,q[5]);ps.set(q[1],q[2],q[3]);sc.setScalar(q[4]);m4.compose(ps,qt,sc).multiply(o.matrixWorld);im.setMatrixAt(i,m4)});
        im.castShadow=/Bush|Plant_1/.test(kind);im.receiveShadow=true;im.frustumCulled=false;scene.add(im)})});
    renderer.shadowMap.needsUpdate=true;fin()}).catch(function(){fin()});setTimeout(fin,15000)})();

// ---------- small surprises: the clock strikes the hour, a pelican joins you at a bench, the sandcastle, the lighthouse beam ----------
var EGGPEL=EGGPEL||null,PELS={s:0,t:0,k:0,b:null},BEAM=null;
function chime(){var h=new Date().getHours()%12||12;toast('Town Hall clock',h+" o'clock");
  if(soundOn&&AC)for(var i=0;i<h;i++)setTimeout(function(){if(soundOn&&AC){tone(523,520,1.3,0.07,'sine');tone(1046,1040,0.9,0.025,'sine')}},i*950)}
(function(){var m=new THREE.MeshBasicMaterial({color:0xfff0b0,transparent:true,opacity:0.12,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});
  BEAM=new THREE.Group();BEAM.position.set(104,13.05,-63);[1,-1].forEach(function(q){var c=new THREE.Mesh(new THREE.CylinderGeometry(0.5,9,150,14,1,true),m);c.rotation.z=q*Math.PI/2;c.position.x=q*75;BEAM.add(c)});BEAM.visible=false;scene.add(BEAM)})();
function eggTick(dt){
  // the sandcastle: a hidden mission
  if(!prog.egg&&Math.hypot(st.x+6.4,st.z+38)<1.9){prog.egg=1;saveProg();toast('Secret mission','Beachcomber')}
  // the bottle on the beach (Paige's words)
  var bd=Math.hypot(st.x-38,st.z+39.3);if(bd<1.6&&!PELS.note){PELS.note=1;say('Note in a bottle','You found a note in a bottle. Way to go!')}else if(bd>6)PELS.note=0;
  // every place visited after dark lights the lighthouse beam
  if(night&&near&&!prog.beam){prog.nv=prog.nv||{};if(!prog.nv[near.id]){prog.nv[near.id]=1;if(places.every(function(p){return prog.nv[p.id]})){prog.beam=1;toast('','The lighthouse is lit.')}saveProg()}}
  BEAM.visible=!!prog.beam&&nightK>0.5;if(BEAM.visible&&!reduce)BEAM.rotation.y+=dt*0.4;
  // stand still by a bench for a few seconds and a pelican comes to sit with you; it leaves when you do
  var P=PELS,g=EGGPEL;if(!g||reduce)return;
  if(P.s===0){var nb=null;(bench.all||[]).forEach(function(b){if(Math.hypot(st.x-b[0],st.z-b[1])<1.9)nb=b});P.t=nb&&st.v<0.2&&!GAG?P.t+dt:0;if(P.t>4){P.s=1;P.k=0;P.b=nb;P.to=[nb[0]+(st.x>nb[0]?-0.55:0.55),0.47,nb[1]];P.from=[P.to[0]+10,9,P.to[2]-8]}return}
  var a=P.s===3?P.to:P.from,b=P.s===3?[P.to[0]-12,11,P.to[2]-9]:P.to;
  if(P.s===2){g.rotation.y=Math.atan2(st.x-P.to[0],st.z-P.to[2]);if(Math.hypot(st.x-P.b[0],st.z-P.b[1])>4.5){P.s=3;P.k=0}return}
  P.k=Math.min(1,P.k+dt/2.4);var e=ease(P.k);g.position.set(a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e+Math.sin(P.k*Math.PI)*(P.s===1?1.2:0.6),a[2]+(b[2]-a[2])*e);g.rotation.y=Math.atan2(b[0]-a[0],b[2]-a[2]);
  if(P.k>=1){if(P.s===1)P.s=2;else{P.s=0;P.t=0;g.position.set(0,-40,0)}}}

// ---------- test hooks and the ?stats readout ----------
// Tests drive the town through window.__town (below). speed(k) runs the town's clock k times faster (headless browsers render slowly);
// car(i,x) and bus(x) place a moving vehicle; view(name) puts the camera at a fixed, named spot so pictures can be compared between builds.
var SPEED=1,VIEWS={street:[0,14,26,0,1,-2],west:[-34,9,20,-30,1,-4],east:[34,9,20,30,1,-4],crossing:[26,4.5,-9,18,3,-3],beach:[-2,6,-24,-8,1,-38],pier:[-24,9,-20,-22,1,-50],
  taste:[-17,5,3,-17,3.6,-7.5],career:[11,5,2,11,2,11],busstop:[-40,4,4,-50,1.5,-4],coast:[60,7,-30,104,6,-63],hall:[0,7,-2,0,3,12],night:[0,14,26,0,1,-2]};
var STATS=/[?&]stats\b/.test(location.search),statEl=null,stN=0,stT=0,stWorst=0;var LOADMS=LOADMS||0;
function statTick(now,raw){if(!statEl){statEl=document.createElement('pre');statEl.style.cssText='position:fixed;left:8px;bottom:8px;z-index:50;margin:0;padding:6px 9px;background:rgba(0,0,0,.72);color:#9fe6b0;font:12px/1.4 ui-monospace,Menlo,monospace;border-radius:6px;pointer-events:none';statEl.setAttribute('aria-hidden','true');document.body.appendChild(statEl)}
  stN++;stT+=raw;if(raw>stWorst)stWorst=raw;if(stT<1)return;var r=renderer.info.render,m=renderer.info.memory;
  statEl.textContent=Math.round(stN/stT)+' fps (slowest frame '+Math.round(stWorst*1000)+' ms)\n'+r.calls+' draw calls, '+Math.round(r.triangles/1000)+'k triangles\n'+m.geometries+' geometries, '+m.textures+' textures\nquality step '+ql+', pixel ratio '+renderer.getPixelRatio().toFixed(2)+'\nready after '+(LOADMS?(LOADMS/1000).toFixed(1)+' s':'...');
  window.__town.stats={fps:Math.round(stN/stT),worstMs:Math.round(stWorst*1000),calls:r.calls,triangles:r.triangles,loadMs:LOADMS,ql:ql};stN=0;stT=0;stWorst=0}
var POSET=null,FREECAM=null;window.__town={freeze:function(b){FROZEN=!!b},get xmas(){return XINFO},xmasAt:function(ms){return xmasSeason(ms)},get programs(){return (renderer.info.programs||[]).length},get programKeys(){return (renderer.info.programs||[]).map(function(q){return q.name+'|'+q.cacheKey})},
  // still(true): for pictures that can be compared between runs. Time stops at a fixed moment and everything that wanders is hidden.
  still:function(b){STILL=!!b;FROZEN=STILL;[PEOPLE,DRVS,GULLS,DEER,MOVERS].forEach(function(l){(l||[]).forEach(function(g){var o=g&&(g.isObject3D?g:g.g||g.group);if(o)o.visible=!STILL})})},eggs:function(){return {benches:bench.all,pel:PELS.s,y:EGGPEL?EGGPEL.position.y:null,beam:BEAM.visible}},scene:scene,dayLight:DAYL,nightLight:NIGHTL,relight:function(){applyNight()},speed:function(k){SPEED=Math.max(1,Math.min(8,Math.round(k)))},car:function(i,x){var c=DRVS[i]&&DRVS[i].userData.sim;if(c){c.x=x;c.wait=0;c.v=9;c.g.position.x=x}},bus:function(x){this.car(DRVS.length-1,x)},signals:SIG,views:Object.keys(VIEWS),view:function(n){FREECAM=n?VIEWS[n]:null},get loadMs(){return LOADMS},walk:function(id){walkToPlace(places.filter(function(q){return q.id===id})[0])},get south(){return south},get ql(){return ql},places:places,cars:DRVS,gulls:GULLS,signs:SIGNPIV,poseTest:function(ph){POSET=ph},people:PEOPLE,freeCam:function(v){FREECAM=v},camera:camera,setCam:function(a,t){camAngT=camAng=a;if(t!=null)tiltT=tilt=t},get post(){return !!POST},setPost:function(v){if(!v){POST=null;$('grade').style.display=''}},info:function(){return renderer.info.render},scene:scene,setView:setView,setNight:function(v){night=v},walkTo:walkTo,st:st,places:places,walkToPlace:walkToPlace,get near(){return near},route:function(){return path.slice()},get surf(){return surfG?[surfG.gain.value,surfF.frequency.value,AC.state]:null}};
// You start at Town Hall's door, so the town opens facing its front (the same side you see when you walk there); its tower would hide you from behind.
// The same goes for a returning visitor whose saved spot is at any door.
places.forEach(function(p){if(Math.hypot(st.x-p.door[0],st.z-p.door[1])<2.2){setView(viewFor(p));camAng=camAngT}});
// coming back from another tab: one long frame is not a slow device, so the measuring starts again
document.addEventListener('visibilitychange',function(){qAcc=0;qCnt=0;t0=performance.now()-3000});
// ---------- debug menu (?debug): a testing aid, never shown to visitors ----------
if(/[?&]debug\b/.test(location.search))(function(){
  var d=document.createElement('div');d.id='debug';d.style.cssText='position:fixed;left:50%;bottom:54px;transform:translateX(-50%);z-index:9;display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:center;max-width:92vw;padding:8px 10px;border-radius:10px;background:rgba(12,14,24,.88);color:#fff;font:600 12px/1.2 system-ui,sans-serif';
  var CSS='font:inherit;color:#fff;background:#2a3142;border:1px solid #55607a;border-radius:6px;padding:5px 8px;cursor:pointer';
  function btn(t,f){var e=document.createElement('button');e.type='button';e.textContent=t;e.style.cssText=CSS;e.addEventListener('click',function(){f(e)});d.appendChild(e);return e}
  function jump(x,z){stopWalk();st.x=x;st.z=z;fol.x=x;fol.z=z;camSnap=true}
  var sel=document.createElement('select');sel.style.cssText=CSS;sel.setAttribute('aria-label','Jump to a place');
  [['','Jump to…']].concat(places.map(function(q){return [q.id,q.name]}),[['@beach','Beach'],['@pier','Pier'],['@pond','Pond']]).forEach(function(o){var e=document.createElement('option');e.value=o[0];e.textContent=o[1];sel.appendChild(e)});
  sel.addEventListener('change',function(){var v=sel.value,q=places.filter(function(x){return x.id===v})[0];
    if(q){jump(q.door[0],q.door[1]);setView(viewFor(q))}else if(v==='@beach')jump(-6,-35);else if(v==='@pier')jump(-22,-33);else if(v==='@pond')jump(POND.x,POND.z-POND.r-2);
    sel.value='';sel.blur()});
  d.appendChild(sel);
  btn('Day / night',function(){$('nite').click()});
  btn('Freeze: off',function(e){FROZEN=!FROZEN;e.textContent='Freeze: '+(FROZEN?'on':'off')});
  btn('Speed: 1x',function(e){SPEED=SPEED===1?4:SPEED===4?8:1;e.textContent='Speed: '+SPEED+'x'});
  btn('Flat view',function(){tiltT=TMIN});
  btn('Reset view',function(){resetView()});
  btn('Finish stops',function(){MSTOPS.forEach(function(q){prog.stops[q.id]=1});saveProg();location.reload()});
  btn('Clear progress',function(){try{localStorage.removeItem(MKEY);localStorage.removeItem('cs-town')}catch(e){}location.reload()});
  var out=document.createElement('span');out.style.cssText='min-width:150px;font-variant-numeric:tabular-nums;opacity:.85';d.appendChild(out);
  setInterval(function(){out.textContent='x '+st.x.toFixed(1)+'  z '+st.z.toFixed(1)+'  '+(near?near.id:'-')},250);
  document.body.appendChild(d);
})();
requestAnimationFrame(frame);
})();
