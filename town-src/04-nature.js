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

