// ---------- Christmas decorations (Paige, Dec 13) ----------
// Up from the day after Thanksgiving until January 2, every year, on Pacific time: one moment for every visitor.
// Paige's choices: an aqua tree with pink and gold lights on the lawn between the fountain and Town Hall; on every building,
// lights along the roofline, a wreath, garland with bows, and lights round the door; down Main St, lights wound up the palm
// trunks, wreaths on the street lamps, garland on the festoon strings, and lit shapes on the utility poles. The lights twinkle
// gently (and hold still for a visitor who asks for reduced motion), and they sit close together on their strings.
// Out of season nothing below is built: no objects, no shaders, no work per frame.
// Cost, by design: every light is one instance of an 8-triangle bulb drawn with an unlit material, so there are no real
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
  var XU={uT:{value:100}},BGEO=new THREE.OctahedronGeometry(0.066,0),BMAT=new THREE.MeshBasicMaterial({fog:false});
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
    B.line(sp,0.1,TREEL,1.25);
    for(k=0;k<620;k++){var u=1-Math.sqrt(1-(k+0.5)/620);y=1.03+(TOP-1.3)*u;a=k*2.39996;r=env(y)+0.04;B.add(Math.cos(a)*r,y,Math.sin(a)*r,TREEL[(k*3)%5],1.1)}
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
    // lights wound up the trunks of the palms beside the street
    var WRAP=[];PALMI.forEach(function(P){P.list.forEach(function(p,i){var T=palmGeo.T&&palmGeo.T[p[3]+p[5]];if(!T||Math.abs(p[1])>12||Math.abs(p[0])>58)return;
        var pts=[],N=Math.round(T.H*60),start=B.n;for(var k=0;k<=N;k++){var t=0.03+(T.top-0.03)*k/N,c=T.ctr(t),r=T.rad(t)+0.045,an=t*T.H/0.42*6.2832;pts.push([c[0]+Math.cos(an)*r,c[1],c[2]+Math.sin(an)*r])}
        B.line(pts,0.1,WRAP.length%2?[PINK,GOLD]:[GOLD,CREAM],1,P.M[i]);WRAP.push({P:P,i:i,a:start,b:B.n,hid:false})})});
    S.done();G.done();var im=B.done(),keep=im?im.instanceMatrix.array.slice():null,Z=new THREE.Matrix4().makeScale(0,0,0);
    // a palm that steps aside for the camera takes its lights with it
    XTICK=function(){if(!im)return;var ch=false;for(var w=0;w<WRAP.length;w++){var W=WRAP[w],h=!!W.P.hid[W.i];if(h===W.hid)continue;W.hid=h;ch=true;
        for(var j=W.a;j<W.b;j++){if(h)im.setMatrixAt(j,Z);else im.instanceMatrix.array.set(keep.subarray(j*16,j*16+16),j*16)}}if(ch)im.instanceMatrix.needsUpdate=true};
    // lit shapes on the utility poles: a star, then a snowflake, and so on down the street
    var n=0;POLES.forEach(function(pg){if(Math.abs(pg.position.x)>60)return;var PB=Bulbs(pg),cy=5.5,cz=0.5,R=0.85,pts=[],k;
      if(n++%2===0){for(k=0;k<=10;k++){var a=Math.PI/2+k*Math.PI/5,r=k%2?R*0.42:R;pts.push([Math.cos(a)*r,cy+Math.sin(a)*r,cz])}PB.line(pts,0.085,[GOLD],1.15)}
      else for(k=0;k<6;k++){var a2=k*Math.PI/3,cx=Math.cos(a2),sy=Math.sin(a2);PB.line([[0,cy,cz],[cx*R,cy+sy*R,cz]],0.085,[CREAM,AQUA],1.15);
        [-1,1].forEach(function(q){var b2=a2+q*0.8;PB.line([[cx*R*0.6,cy+sy*R*0.6,cz],[cx*R*0.6+Math.cos(b2)*R*0.3,cy+sy*R*0.6+Math.sin(b2)*R*0.3,cz]],0.085,[AQUA],1.15)})}
      PB.line([[0,cy,0.12],[0,cy,cz]],0.085,[CREAM],0.9);PB.done()})})();
  renderer.shadowMap.needsUpdate=true;
})();
