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
function seeThru(m){var prev=m.onBeforeCompile;m.onBeforeCompile=function(sh,r){if(prev)prev.call(this,sh,r);sh.uniforms.uCut=PALMU.uCut;sh.uniforms.uPl=PALMU.uPl;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 vStC;varying float vStY;').replace('#include <project_vertex>','#include <project_vertex>\nvStC=gl_Position;\n#ifdef USE_INSTANCING\nvStY=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).y;\n#else\nvStY=(modelMatrix*vec4(transformed,1.0)).y;\n#endif');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uCut;uniform vec3 uPl;varying vec4 vStC;varying float vStY;')
    .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vStY>0.45&&vStC.w<uCut){float sr=length((vStC.xy/vStC.w-uPl.xy)*vec2(uPl.z,1.0));float sk=smoothstep(0.14,0.26,sr);vec2 sq=floor(gl_FragCoord.xy);if(fract(sin(dot(sq,vec2(12.9898,78.233)))*43758.5453)>sk)discard;}')};return m}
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


