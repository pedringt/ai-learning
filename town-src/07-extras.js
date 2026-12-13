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
