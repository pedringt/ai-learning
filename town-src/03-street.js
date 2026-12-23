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

