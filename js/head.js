/* DRAGON HEAD: the big 3D head, for the title and the sorting levels. On with ?rd5=1 or ?gallery=1.
   About 900 flat pieces, turned and lit in plain canvas. It wears the picked dragon's colors.

   var m = DragonHead.draw(cx, {
     x, y        the middle of the head on the canvas (between the eyes)
     u           size: the head is about 1.9 u wide, 2.6 u tall with horns, and the snout sticks out 2.2 u
     yaw, pitch  which way it looks: yaw -0.95 = left, 0 = at you, 0.95 = right.  pitch 0.3 = down
     open        mouth, 0 to 1          t      seconds, for blinking
     fire        0 to 1: flames that start deep in the throat (the teeth stay in front of them)
     gulp        0 to 1: a lump that slides down the neck. Leave it out when nothing is swallowed
     dizzy       true = spiral eyes     shut   true = eyes closed (chewing, enjoying)       look  -1 to 1: where the eyes point
     item        {z, draw(cx, x, y, u)} = something held in the mouth, drawn between the teeth. z: 0.6 deep, 1.7 at the tip
     neck        false = the head alone
     fade        [y0, y1]: the neck melts away between these two heights    skin  an id, else the picked dragon
   });
   m = {mx, my} the tip of the mouth, {tx, ty} the throat, {dx, dy} the direction it blows.

   var F = DragonHead.flames();   F.emit(m, {len: 400, spread: 60, dt: dt, u: u});  F.draw(cx, dt);   the fire outside the mouth, in the dragon's own colors */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if((P.get('rd5')!=='1'&&P.get('gallery')!=='1')||!window.DragonSkin)return;

// ── THE MODEL ── x right, y up, z toward you. Every piece: 4 corners, a color name, how much it turns with the head (0 = neck base).
var Q=[];
function mix(a,b,k){return a.map(function(v,i){return v+(b[i]-v)*k;});}
function loft(rings,n,col,o){ // rings: [z, center y, half width, top, bottom], smoothed once in between
  o=o||{};var R=[],i,j;for(i=0;i<rings.length;i++){R.push(rings[i]);if(i<rings.length-1){var a=rings[i-1]||rings[i],b=rings[i],c=rings[i+1],d=rings[i+2]||c;R.push(b.map(function(v,k){return(-a[k]+9*b[k]+9*c[k]-d[k])/16;}));}}
  function pt(r,j){var t=j/n*Math.PI*2,ca=Math.cos(t),sa=Math.sin(t);return[r[2]*Math.sign(ca)*Math.pow(Math.abs(ca),0.85),r[1]+(sa>0?r[3]:r[4])*sa,r[0]];}
  for(i=0;i<R.length-1;i++)for(j=0;j<n;j++)Q.push({p:[pt(R[i],j),pt(R[i],j+1),pt(R[i+1],j+1),pt(R[i+1],j)],c:col((j+0.5)/n,i/(R.length-1),R[i][0]),g:o.g||0});
  var e=R[R.length-1];for(j=0;j<n;j+=2)Q.push({p:[pt(e,j),pt(e,j+1),pt(e,j+2),[0,e[1],e[0]+0.02]],c:col((j+1)/n,1,e[0]),g:o.g||0});
}
function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function norm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}
function tube(path,rad,n,col,o){ // a bent cone: horns, spikes, teeth, neck
  o=o||{};var rings=path.map(function(p,i){var d=norm(sub(path[Math.min(i+1,path.length-1)],path[Math.max(i-1,0)])),u=norm(cross(Math.abs(d[1])>0.9?[0,0,1]:[0,1,0],d)),v=cross(d,u),r=[];for(var j=0;j<=n;j++){var t=j/n*Math.PI*2;r.push([0,1,2].map(function(k){return p[k]+rad[i]*(u[k]*Math.cos(t)+v[k]*Math.sin(t));}));}return r;});
  for(var i=0;i<path.length-1;i++)for(var j=0;j<n;j++)Q.push({p:[rings[i][j],rings[i][j+1],rings[i+1][j+1],rings[i+1][j]],c:typeof col==='function'?col(i,j):col,g:o.g||0,w:o.w?[o.w[i],o.w[i+1]]:null,nk:o.w?[i,i+1]:null,ax:o.w?[path[i],path[i+1]]:null});
}
function twice(f){f(1);f(-1);}
// neck first, then the head: upper half, jaw (g 1 = swings open), horns, frill, brows, teeth
tube([[0,0.1,-0.75],[0,-0.45,-1.35],[0,-1.3,-1.6],[0,-2.4,-1.4],[0,-3.4,-1]],[0.62,0.74,0.9,1.12,1.3],16,function(i,j){return j%16>=9&&j%16<=14?'belly':'body';},{w:[1,0.8,0.45,0.15,0]});
loft([[-1.05,0.2,0.3,0.3,0.3],[-0.75,0.28,0.72,0.6,0.5],[-0.25,0.3,0.9,0.68,0.42],[0.25,0.28,0.82,0.56,0.33],[0.65,0.18,0.6,0.42,0.24],[1.1,0.1,0.48,0.3,0.2],[1.6,0.08,0.47,0.27,0.18],[1.95,0.06,0.42,0.27,0.16],[2.18,0.03,0.24,0.14,0.1]],18,function(a,k,z){return a>0.55&&a<0.95&&z>0.1?'gum':a>0.13&&a<0.37&&z<1.9?'top':'body';});
loft([[-0.35,-0.2,0.66,0.1,0.3],[0.3,-0.24,0.6,0.08,0.28],[1,-0.2,0.43,0.07,0.22],[1.6,-0.17,0.39,0.06,0.19],[1.98,-0.14,0.2,0.05,0.1]],14,function(a,k,z){return a<0.5?'tongue':a>0.6&&a<0.9?'belly':'leg';},{g:1});
twice(function(s){
  tube([[0.42*s,0.7,-0.35],[0.62*s,1.12,-0.78],[0.86*s,1.5,-1.0],[0.98*s,1.95,-0.86],[0.96*s,2.25,-0.62]],[0.21,0.18,0.13,0.075,0.012],8,function(i){return i%2?'horn2':'horn';});
  [[0.42,0.62,0.34],[0.12,0.7,0.36],[-0.2,0.5,0.28]].forEach(function(q){tube([[0.78*s,q[0],-0.45],[(0.78+q[1]*0.6)*s,q[0]+0.06,-0.75],[(0.78+q[1])*s,q[0]+q[1]*0.25,-0.95]],[0.17,0.1,0.01],6,'wing');});
  tube([[0.3*s,0.72,0.52],[0.6*s,0.82,0.3],[0.86*s,0.72,-0.02],[0.95*s,0.55,-0.3]],[0.05,0.11,0.12,0.03],7,'top');
  tube([[0.2*s,0.32,1.82],[0.24*s,0.38,2.0],[0.2*s,0.3,2.12]],[0.06,0.13,0.05],7,'top');
  [0.75,1.05,1.35,1.62,1.86].forEach(function(z,i){var x=(0.54-(z-0.7)*0.1)*s*(i===4?0.82:1),l=[0.17,0.2,0.18,0.3,0.2][i];tube([[x*0.93,0,z],[x*0.95,-l*0.6,z+0.02],[x*0.93,-l,z+0.05]],[0.075,0.05,0.004],5,'tooth');});
  [0.9,1.2,1.5,1.78].forEach(function(z,i){var x=(0.45-(z-0.9)*0.1)*s*0.88,l=[0.13,0.15,0.13,0.2][i];tube([[x,-0.14,z],[x,-0.14+l*0.6,z+0.02],[x,-0.14+l,z+0.03]],[0.06,0.04,0.004],5,'tooth',{g:1});});
});
[0.05,-0.4,-0.8].forEach(function(z,i){tube([[0,0.8-i*0.02,z],[0,1.05-i*0.03,z-0.12],[0,1.22-i*0.05,z-0.32]],[0.13,0.08,0.01],5,'horn');});

// inside the mouth: cheeks that stretch between the jaws, and a dark throat. The first two corners belong to the skull, the last two to the jaw.
[[-0.35,-0.05],[-0.05,0.2],[0.2,0.45]].forEach(function(z){[1,-1].forEach(function(s){var w=function(q){return(0.62-Math.max(0,q)*0.22)*s;};Q.push({p:[[w(z[0]),0.02,z[0]],[w(z[1]),0.02,z[1]],[w(z[1])*0.96,-0.18,z[1]],[w(z[0])*0.96,-0.18,z[0]]],c:'flesh',gv:[0,0,1,1]});});});
for(var qi=-3;qi<3;qi++)Q.push({p:[[qi*0.19,0.04,-0.22],[qi*0.19+0.19,0.04,-0.22],[qi*0.19+0.19,-0.2,-0.22],[qi*0.19,-0.2,-0.22]],c:'deep',gv:[0,0,1,1]});

function hex(h){return[1,3,5].map(function(i){return parseInt(h.substr(i,2),16);});}
var PALS={};
function palette(id){
  var k=window.DragonSkin.current();if(id&&id!==k.id&&window.DragonPals)window.DragonPals.list.forEach(function(d){if(d.id===id)k=Object.assign({id:d.id,fires:d.fires},d.c);});
  if(PALS[k.id])return PALS[k.id];var b=hex(k.body),w=[255,255,255],d=[0,0,0],m=k.id==='midnight';
  return PALS[k.id]={body:m?[44,44,82]:b,top:m?[70,70,130]:mix(b,w,0.14),belly:hex(k.belly),leg:hex(k.leg),horn:hex(k.horn),horn2:mix(hex(k.horn),d,0.22),wing:hex(k.wing),gum:[132,28,58],tongue:[235,86,120],flesh:[120,24,48],deep:[46,6,20],tooth:[255,252,240],eye:m?'#ffd700':'#ffffff',rainbow:k.id==='rainbow',fires:k.fires};
}
var RB=[[255,77,94],[255,154,61],[255,225,77],[69,212,131],[56,182,255],[160,107,255]],RAY=['#ff4d5e','#ff9a3d','#ffe14d','#45d483','#38b6ff','#a06bff'],INSIDE={gum:1,tongue:1,flesh:1,deep:1};
function turn(v,yaw,pitch){var c=Math.cos(pitch),s=Math.sin(pitch),y=v[1]*c-v[2]*s,z=v[1]*s+v[2]*c;var cy=Math.cos(yaw),sy=Math.sin(yaw);return[v[0]*cy+z*sy,y,-v[0]*sy+z*cy];}
function jaw(v,o){var y=v[1]+0.1,z=v[2]+0.35,c=Math.cos(o),s=Math.sin(o);return[v[0],y*c-z*s-0.1,y*s+z*c-0.35];}
var L1=norm([0.15,0.75,0.65]),L2=norm([-1,-0.1,0.35]),L3=norm([1,-0.1,0.35]);
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function draw(cx,o){
  var PAL=palette(o.skin),U=o.u,yaw=o.yaw||0,pitch=o.pitch||0,t=o.t||0,op=(o.open||0)*0.52,lift=(o.open||0)*0.16,list=[],i,fire=o.fire||0,flick=0.9+Math.sin(t*9)*0.06+Math.sin(t*23)*0.04;
  function project(v){var k=7/(7-v[2]);return[o.x+v[0]*U*k,o.y-v[1]*U*k,k];}
  function skull(v){return turn(v,yaw,pitch-lift);}
  for(i=0;i<Q.length;i++){
    var q=Q[i];if(o.neck===false&&q.nk)continue; // another body brings its own neck (js/flyer.js)
    var a=q.p.map(function(v,k){
      if(q.nk&&o.gulp!=null){var e=k<2?0:1,d=(q.nk[e]/4-o.gulp*1.15)/0.17,g=1+0.42*Math.exp(-d*d),c=q.ax[e];v=[c[0]+(v[0]-c[0])*g,v[1],c[2]+(v[2]-c[2])*g];}
      var j=q.gv?q.gv[k]:q.g,w=q.w?(k<2?q.w[0]:q.w[1]):1;return turn(j?jaw(v,op):v,yaw*w,(pitch-(j?0:lift))*w);});
    var n=norm(cross(sub(a[1],a[0]),sub(a[3],a[0]))),mid=[0,1,2].map(function(k){return(a[0][k]+a[1][k]+a[2][k]+a[3][k])/4;}),f=dot(n,norm([-mid[0],-mid[1],7-mid[2]]));
    if(f<0)n=[-n[0],-n[1],-n[2]];list.push({a:a,n:n,z:mid[2]-(q.gv?0.12:0),c:q.c,p:q.p[0]});}
  [1,-1].forEach(function(s){var e=skull([0.7*s,0.5,0.32]),n=skull(norm([0.62*s,0.22,0.72])),f=dot(n,norm([-e[0],-e[1],7-e[2]]));if(f>0.05)list.push({eye:s,e:e,f:f,z:e[2]+0.42});});
  // fire that begins in the throat: glowing balls between the jaws, sorted with everything else so the teeth and lips stay in front
  function between(z){return turn(mix([0,0,z],jaw([0,-0.14,z],op),0.5),yaw,pitch-lift/2);} // the middle of the open mouth, z deep
  if(fire>0)for(i=0;i<16;i++){var k0=(i/16+t*2.6)%1,z0=-0.2+k0*2.6,pt=between(z0),wob=Math.sin(t*31+i*2.3)*0.05*k0;list.push({ball:1,e:[pt[0],pt[1]+wob,pt[2]],z:pt[2]+(z0>1.9?0.6:0),r:(0.12+0.2*Math.min(1,k0*1.3)*(0.5+(o.open||0)*0.6))*fire,k:k0,i:i});}
  if(o.item){var ip=between(o.item.z);list.push({item:o.item,e:ip,z:ip[2]+0.05});}
  list.sort(function(p,q){return p.z-q.z;});
  cx.save();cx.lineJoin='round';cx.lineWidth=1.2;
  list.forEach(function(q){
    if(q.eye)return eye(cx,q,project(q.e),U,PAL,o,t);
    if(q.item){var s=project(q.e);cx.save();q.item.draw(cx,s[0],s[1],U*s[2]);cx.restore();return;}
    if(q.ball){var b0=project(q.e),R=q.r*U*b0[2],F=PAL.fires,g0=cx.createRadialGradient(b0[0],b0[1],0,b0[0],b0[1],R*1.5);g0.addColorStop(0,q.k<0.55?'#ffffff':F[3]);g0.addColorStop(0.35,PAL.rainbow?RAY[q.i%6]:q.k<0.3?F[3]:F[2]);g0.addColorStop(0.75,F[1]+'b0');g0.addColorStop(1,F[0]+'00');cx.save();cx.globalCompositeOperation='lighter';cx.globalAlpha=0.8;cx.fillStyle=g0;cx.beginPath();cx.arc(b0[0],b0[1],R*1.5,0,7);cx.fill();cx.restore();return;}
    var b=0.3+0.72*Math.max(0,dot(q.n,L1)),w=(Math.max(0,dot(q.n,L2))+Math.max(0,dot(q.n,L3)))*0.36*flick,c=PAL[q.c],k;
    if(PAL.rainbow&&(q.c==='body'||q.c==='top')){k=((q.p[2]+3)*1.15+q.p[1]*0.4)%6;k=(k+6)%6;c=mix(RB[Math.floor(k)],RB[(Math.floor(k)+1)%6],k%1);}
    var sp=Math.pow(Math.max(0,q.n[1]*0.55+q.n[2]*0.83),18)*70,add=[w*60,w*22,0];
    if(INSIDE[q.c]){sp*=0.3;var deep=Math.max(0,Math.min(1,(1.9-q.p[2])/2.1));b*=1-deep*0.62*(1-fire);if(fire>0){var hot=hex(PAL.fires[1]),gl=fire*(0.35+deep*0.75);add=[hot[0]*gl,hot[1]*gl,hot[2]*gl];}} // dark at the back, lit up by the fire
    else if(fire>0&&q.c==='tooth'){var h2=hex(PAL.fires[2]);add=[h2[0]*0.25*fire,h2[1]*0.2*fire,h2[2]*0.15*fire];}
    cx.fillStyle=cx.strokeStyle='rgb('+Math.min(255,c[0]*(b+w*0.9)+sp+add[0]|0)+','+Math.min(255,c[1]*(b+w*0.35)+sp+add[1]|0)+','+Math.min(255,c[2]*b+sp+add[2]|0)+')';
    cx.beginPath();q.a.forEach(function(v,i){var s=project(v);i?cx.lineTo(s[0],s[1]):cx.moveTo(s[0],s[1]);});cx.closePath();cx.fill();cx.stroke();
  });
  if(o.fade){var fd=cx.createLinearGradient(0,o.fade[0],0,o.fade[1]);fd.addColorStop(0,'rgba(0,0,0,0)');fd.addColorStop(1,'#000');cx.globalCompositeOperation='destination-out';cx.fillStyle=fd;cx.fillRect(o.x-U*4,o.fade[0],U*8,U*8);}
  cx.restore();
  var m=project(between(2.1)),th=project(between(0)),dx=m[0]-th[0],dy=m[1]-th[1],l=Math.hypot(dx,dy)||1;return{mx:m[0],my:m[1],tx:th[0],ty:th[1],dx:dx/l,dy:dy/l,skin:o.skin};
}
function eye(cx,q,s,U,PAL,o,t){
  var r=U*0.25,sq=Math.max(0.25,Math.min(1,q.f*1.15)),i;
  cx.save();cx.translate(s[0],s[1]);cx.scale(sq,1);cx.rotate(-0.12*q.eye);
  if((o.shut||(t%4.7)<0.13)&&!o.dizzy){cx.strokeStyle='#120a22';cx.lineWidth=U*0.05;cx.lineCap='round';cx.beginPath();cx.arc(0,-r*0.35,r*0.8,0.3,2.84);cx.stroke();cx.restore();return;}
  cx.beginPath();cx.ellipse(0,0,r,r*0.92,0,0,7);cx.fillStyle=PAL.eye;cx.fill();cx.strokeStyle='#120a22';cx.lineWidth=U*0.045;cx.stroke();cx.clip();
  if(o.dizzy){cx.rotate(t*6*q.eye);cx.strokeStyle='#d6246e';cx.lineWidth=U*0.045;cx.beginPath();for(i=0;i<=44;i++){var a=i/44*15,d=r*0.95*i/44;cx.lineTo(Math.cos(a)*d,Math.sin(a)*d);}cx.stroke();cx.restore();return;}
  var px=Math.max(-0.4,Math.min(0.4,(o.look==null?(o.yaw||0)*0.5:o.look*0.4)))*r,g=cx.createRadialGradient(px,0,r*0.1,px,0,r*0.66);g.addColorStop(0,'#ffcf3d');g.addColorStop(1,'#e0641b');
  cx.fillStyle=g;cx.beginPath();cx.arc(px,r*0.06,r*0.66,0,7);cx.fill();cx.fillStyle='#120a22';cx.beginPath();cx.ellipse(px,r*0.06,r*0.24,r*0.56,0,0,7);cx.fill();cx.fillStyle='#fff';cx.beginPath();cx.arc(px-r*0.24,-r*0.28,r*0.17,0,7);cx.fill();
  cx.fillStyle='rgba(18,10,34,0.35)';cx.fillRect(-r,-r,2*r,r*0.42);cx.restore();
}
function flames(){ // the part of the fire that has left the mouth
  var bits=[];
  return{
    emit:function(m,o){var n=Math.max(1,Math.round((o.dt||0.033)*150)),L=o.len||300,tx=o.to?o.to.x-m.mx:m.dx*L,ty=o.to?o.to.y-m.my:m.dy*L;for(var i=0;i<n;i++){var l=0.42+Math.random()*0.2;bits.push({x:m.mx-m.dx*o.u*0.35,y:m.my-m.dy*o.u*0.35,vx:tx/l*(0.85+Math.random()*0.3),vy:ty/l+(Math.random()-0.5)*(o.spread||60)*3,o:(Math.random()-0.5)*o.u*0.22,t:Math.random()*0.03,l:l,r:o.u*0.2,i:i,s:m.skin});}},
    draw:function(cx,dt){bits=bits.filter(function(b){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy-=70*dt;return b.t<b.l;});cx.save();cx.globalCompositeOperation='lighter';
      bits.forEach(function(b){var k=b.t/b.l,PAL=palette(b.s),F=PAL.fires;cx.globalAlpha=(1-k)*0.5;cx.fillStyle=PAL.rainbow?RAY[b.i%6]:k<0.12?F[3]:k<0.38?F[2]:k<0.72?F[1]:F[0];cx.beginPath();cx.arc(b.x,b.y+b.o,b.r*(0.7+k*1.5),0,7);cx.fill();});cx.restore();},
    get n(){return bits.length;}
  };
}
// a thick number: layers behind the face make the sides. o: {turn: which way it faces, depth, a}. Also draws a fraction ['3','4'].
function solid(cx,s,x,y,px,col,o){
  o=o||{};var tn=o.turn||0,dp=px*(o.depth||0.24),N=9,f=Array.isArray(s);cx.save();cx.globalAlpha*=o.a==null?1:o.a;cx.translate(x,y);if(o.roll)cx.rotate(o.roll);cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.font='700 '+px+'px "Space Mono",monospace';
  var parts=f?[[s[0],-px*0.62,'#6cb2ff'],[null,0,'#ffffff'],[s[1],px*0.66,'#ff6166']]:[[s,0,col]];
  for(var i=N;i>=0;i--){var k=i/N;cx.save();cx.translate(Math.sin(tn)*dp*k,dp*0.42*k);cx.scale(Math.max(0.2,Math.cos(tn)),1);
    parts.forEach(function(p){var c=hex(p[2]),z=i?0.62-0.36*k:1;cx.fillStyle='rgb('+c.map(function(v){return v*z|0;}).join()+')';
      if(!i){var g=cx.createLinearGradient(0,p[1]-px*0.45,0,p[1]+px*0.4);g.addColorStop(0,'rgb('+mix(c,[255,255,255],0.55).map(Math.round).join()+')');g.addColorStop(0.5,p[2]);g.addColorStop(1,'rgb('+mix(c,[0,0,0],0.18).map(Math.round).join()+')');cx.fillStyle=g;}
      if(i===N){cx.strokeStyle='rgba(8,5,18,0.85)';cx.lineWidth=px*0.13;}
      if(p[0]==null){if(i===N)cx.strokeRect(-px*0.42,p[1]-px*0.05,px*0.84,px*0.1);cx.fillRect(-px*0.42,p[1]-px*0.05,px*0.84,px*0.1);}else{if(i===N)cx.strokeText(p[0],0,p[1]);cx.fillText(p[0],0,p[1]);}});
    cx.restore();}
  cx.restore();
}
window.DragonHead={draw:draw,flames:flames,solid:solid,pieces:Q.length};
})();
