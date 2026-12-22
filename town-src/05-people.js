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

