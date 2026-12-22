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
