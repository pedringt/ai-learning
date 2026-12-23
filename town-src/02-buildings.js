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
