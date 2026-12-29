/* DRAGON FLYER: the whole 3D dragon for the flying levels. On with ?rd5=1. The head is js/head.js; this file adds the body, wings, legs and tail,
   in the same flat lit pieces and in the picked dragon's own colors.

   var m = DragonFlyer.draw(cx, {
     x, y     the middle of its chest        r    size: the body is about 3.4 r long, the snout ends 2.7 r in front of x, the feet 1.5 r below y
     ang      how far it tips (radians, + = nose down)       t   seconds, for blinking and a slow sway
     flap     frames since the last wing beat (big = gliding)
     run      0 to 1: legs down, wings folded        step   how far the legs have run        air   true = in a jump
     open, fire, dizzy   as in DragonHead             skin   an id, else the picked dragon
   });
   m = {mx, my, dx, dy}: the tip of the mouth and the way it points. DragonFlyer.mouth(o) gives the same without drawing. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('rd5')!=='1'||!window.DragonHead||!window.DragonSkin)return;

function hex(h){return[1,3,5].map(function(i){return parseInt(h.substr(i,2),16);});}
function mix(a,b,k){return a.map(function(v,i){return v+(b[i]-v)*k;});}
function sub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function norm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];}
var RB=[[255,77,94],[255,154,61],[255,225,77],[69,212,131],[56,182,255],[160,107,255]],PALS={};
function look(id){
  var k=window.DragonSkin.current(),baby=!!k.baby;if(id&&id!==k.id&&window.DragonPals)window.DragonPals.list.forEach(function(d){if(d.id===id){k=Object.assign({id:d.id},d.c);baby=!!d.baby;}});
  if(PALS[k.id])return PALS[k.id];var b=hex(k.body),w=[255,255,255],z=[0,0,0],m=k.id==='midnight';
  return PALS[k.id]={baby:baby,dark:m,rainbow:k.id==='rainbow',body:m?[44,44,82]:b,top:m?[70,70,130]:mix(b,w,0.14),belly:hex(k.belly),leg:hex(k.leg),legs2:mix(hex(k.leg),z,0.3),horn:hex(k.horn),wing:m?[64,64,130]:hex(k.wing),wing2:mix(m?[64,64,130]:hex(k.wing),z,0.28),bone:mix(hex(k.wing),w,0.3)};
}

// ── THE MODEL ── x forward, y up, z toward you, in body sizes (r = 1)
var N=12,BODY=[]; // rings along the back: x, middle height, half height, half width
[[-2.5,0.42,0.03,0.03],[-2.1,0.24,0.11,0.1],[-1.65,0.08,0.2,0.19],[-1.15,-0.02,0.36,0.34],[-0.6,-0.08,0.52,0.48],[-0.05,-0.08,0.58,0.54],[0.42,0.02,0.5,0.46],[0.78,0.24,0.38,0.35],[1.05,0.5,0.32,0.29],[1.3,0.72,0.3,0.26]].forEach(function(r){BODY.push(r);});
function ring(i,sway){ // tilted so the neck stays round where it bends up
  var r=BODY[i],a=BODY[Math.max(0,i-1)],b=BODY[Math.min(BODY.length-1,i+1)],d=norm([b[0]-a[0],b[1]-a[1],0]),pts=[],sy=r[0]<-0.8?Math.sin(sway+r[0]*1.4)*0.13*(-0.8-r[0]):0;
  for(var j=0;j<N;j++){var q=j/N*Math.PI*2,u=Math.sin(q)*r[2],v=Math.cos(q)*r[3];pts.push([r[0]-d[1]*u,r[1]+d[0]*u+sy,v]);}
  return pts;
}
function build(o){ // every piece: {p: corners, c: color name}
  var L=[],R=[],i,j,run=o.run||0,sway=(o.t||0)*3;
  function q(p,c,back){L.push({p:p,c:c,back:back});}
  for(i=0;i<BODY.length;i++)R.push(ring(i,sway));
  for(i=0;i<BODY.length-1;i++)for(j=0;j<N;j++){var k=(j+1)%N,s=Math.sin((j+0.5)/N*Math.PI*2);q([R[i][j],R[i+1][j],R[i+1][k],R[i][k]],s<-0.55?'belly':s>0.7?'top':'body');}
  // spikes down the back
  for(i=1;i<BODY.length-1;i++){[0,0.5].forEach(function(h){var a=BODY[i],b=BODY[i+1],m=mix(a,b,h),d=norm([b[0]-a[0],b[1]-a[1],0]),n=[-d[1],d[0]],sz=0.1+0.2*Math.min(1,m[2]/0.5),y0=m[1]+n[1]*m[2]*0.95+(m[0]<-0.8?Math.sin(sway+m[0]*1.4)*0.13*(-0.8-m[0]):0),x0=m[0]+n[0]*m[2]*0.95,tip=[x0+n[0]*sz-d[0]*sz*0.8,y0+n[1]*sz-d[1]*sz*0.4,0],f=[x0+d[0]*sz*0.45,y0+d[1]*sz*0.45,0],g=[x0-d[0]*sz*0.45,y0-d[1]*sz*0.45,0];
    q([f,tip,[x0,y0-0.02,sz*0.3]],'horn');q([[x0,y0-0.02,sz*0.3],tip,g],'horn');});}
  // the point of the tail
  var e=R[0][0],ty=e[1];q([[-2.45,ty,0],[-2.72,ty+0.3,0],[-3.05,ty+0.12,0],[-2.72,ty-0.12,0]],'horn');
  // legs: thigh, shin, foot. In the air they fold back, on the ground they run
  function limb(a,b,w1,w2,c,z){var d=norm(sub(b,a)),n=[-d[1],d[0],0],m=6,A=[],B=[];for(var j=0;j<m;j++){var t=j/m*Math.PI*2,u=Math.cos(t),v=Math.sin(t);A.push([a[0]+n[0]*u*w1,a[1]+n[1]*u*w1,a[2]+v*w1]);B.push([b[0]+n[0]*u*w2,b[1]+n[1]*u*w2,b[2]+v*w2]);}for(j=0;j<m;j++)q([A[j],B[j],B[(j+1)%m],A[(j+1)%m]],c);q(B.slice(),c);}
  [[-0.72,-0.2,0.34,0,1],[0.42,-0.2,0.3,Math.PI,0]].forEach(function(g){[1,-1].forEach(function(s){
    var ph=(o.step||0)+g[3]+(s<0?Math.PI*0.85:0),hind=g[4],c=s>0?'leg':'legs2',air=o.air,
      a=air?(hind?-0.75:0.75):Math.sin(ph)*0.72,lift=air?0.3:Math.max(0,Math.cos(ph))*0.34,
      ground={k:[g[0]+Math.sin(a)*0.42+(hind?0.12:-0.06),-0.78+lift*0.35,g[2]*s],f:[g[0]+Math.sin(a)*0.85,-1.36+lift,g[2]*s]},
      fly=hind?{k:[g[0]-0.42,-0.62,g[2]*s],f:[g[0]-0.98,-0.66,g[2]*s]}:{k:[g[0]-0.1,-0.72,g[2]*s],f:[g[0]+0.28,-0.86,g[2]*s]},
      kn=mix(fly.k,ground.k,run),ft=mix(fly.f,ground.f,run),toe=run>0.5?[ft[0]+0.3,ft[1]-0.06,ft[2]]:[ft[0]+(hind?-0.26:0.2),ft[1]-0.1,ft[2]];
    limb([g[0],g[1],g[2]*s],kn,hind?0.27:0.21,0.15,c);limb(kn,ft,0.15,0.1,c);limb([ft[0]-0.05,ft[1]-0.04,ft[2]],toe,0.13,0.05,'horn');
  });});
  // wings: an arm, a hand and three fingers with skin between them. One quick beat after a click, then a glide
  var f=o.flap==null?99:o.flap,beat=f<5?f/5:f<24?1-(f-5)/19:0,lag=f<9?f/9:f<28?1-(f-9)/19:0,sw=Math.sin((o.t||0)*3.4)*0.1,
    a1=(1.0+sw-1.65*beat)*(1-run)+1.25*run,a2=(0.72+sw*1.6-1.7*lag)*(1-run)+1.38*run,sp=1-0.36*run,back=0.75*run;
  [1,-1].forEach(function(s){
    function W(x,d){var in1=Math.min(d,0.95),out=Math.max(0,d-0.95);return[x-d*back,0.34+(in1*Math.sin(a1)+out*Math.sin(a2))*sp,s*(0.26+(in1*Math.cos(a1)+out*Math.cos(a2))*sp)];}
    var sh=W(0.42,0),el=W(0.62,0.95),wr=W(0.5,1.35),tip=W(-0.35,2.55),f1=W(-1.0,2.0),f2=W(-1.3,1.3),f3=W(-1.15,0.6),rt=W(-0.75,0),n1=mix(mix(tip,f1,0.5),wr,0.16),n2=mix(mix(f1,f2,0.5),wr,0.16),n3=mix(mix(f2,f3,0.5),el,0.16),c=s>0?'wing':'wing2';
    [[wr,tip,n1],[wr,n1,f1],[wr,f1,n2],[wr,n2,f2],[wr,f2,n3],[el,wr,n3],[el,n3,f3],[sh,el,f3],[sh,f3,rt]].forEach(function(p){q(p,c);});
    [[sh,el,0.12,0.09],[el,wr,0.09,0.075],[wr,tip,0.07,0.015],[wr,f1,0.045,0.012],[wr,f2,0.045,0.012],[el,f3,0.045,0.012]].forEach(function(b){limb(b[0],b[1],b[2],b[3],'bone');});
  });
  return L;
}
var YAW=-0.34,TILT=0.2; // seen a little from the front and from above
function turn(v){var c=Math.cos(YAW),s=Math.sin(YAW),x=v[0]*c-v[2]*s,z=v[0]*s+v[2]*c;var d=Math.cos(TILT),e=Math.sin(TILT);return[x,v[1]*d-z*e,v[1]*e+z*d];}
var L1=norm([-0.15,0.8,0.6]),L2=norm([1,0.1,0.3]);
function place(o){var L=look(o.skin),r=o.r,u=r*(L.baby?0.82:0.72),hx=1.3*r,hy=-(L.baby?0.98:0.94)*r;return{L:L,u:u,hx:hx,hy:hy};}
function toMouth(o,lx,ly,dx,dy){var c=Math.cos(o.ang||0),s=Math.sin(o.ang||0);return{mx:o.x+lx*c-ly*s,my:o.y+lx*s+ly*c,dx:dx*c-dy*s,dy:dx*s+dy*c,skin:o.skin};}
function mouth(o){var p=place(o);return toMouth(o,p.hx+p.u*1.95,p.hy+p.u*0.6,0.97,0.25);}
// The head has about 900 pieces, so it is drawn once per mouth opening and then reused. Fire and spiral eyes move, so those are drawn live.
var KEEP={},kept=0;
function head(cx,h){
  if(h.fire>0.02||h.dizzy)return window.DragonHead.draw(cx,h);
  var op=Math.round(h.open*10)/10,shut=(h.t%4.7)<0.13,id=h.skin||window.DragonSkin.current().id,key=[id,Math.round(h.u*10),op,shut].join(),k=KEEP[key],w=Math.ceil(h.u*2.9),q=2; // twice the size, so it stays sharp when it tips
  if(!k){if(kept>90){KEEP={};kept=0;}kept++;var c=document.createElement('canvas');c.width=c.height=w*2*q;var x=c.getContext('2d');x.scale(q,q);k=KEEP[key]={c:c,m:window.DragonHead.draw(x,Object.assign({},h,{x:w,y:w,open:op,shut:shut,t:1}))};}
  cx.drawImage(k.c,h.x-w,h.y-w,w*2,w*2);return{mx:k.m.mx-w+h.x,my:k.m.my-w+h.y,dx:k.m.dx,dy:k.m.dy};
}
function draw(cx,o){
  var p=place(o),PAL=p.L,r=o.r,list=build(o),i;
  cx.save();cx.translate(o.x,o.y);cx.rotate(o.ang||0);cx.lineJoin='round';cx.lineWidth=0.9;
  if(PAL.dark){var gl=cx.createRadialGradient(0,-r*0.2,r*0.4,0,-r*0.2,r*3);gl.addColorStop(0,'rgba(170,160,255,0.42)');gl.addColorStop(1,'rgba(170,160,255,0)');cx.fillStyle=gl;cx.fillRect(-r*3,-r*3.2,r*6,r*6);} // so a dark dragon stands out in a dark cave
  list.forEach(function(q){
    var a=q.p.map(turn),n=norm(cross(sub(a[1],a[0]),sub(a[2],a[0]))),z=0;a.forEach(function(v){z+=v[2];});if(n[2]<0)n=[-n[0],-n[1],-n[2]];
    q.a=a;q.n=n;q.z=z/a.length;
  });
  list.sort(function(a,b){return a.z-b.z;});
  list.forEach(function(q){
    var c=PAL[q.c],wing=q.c==='wing'||q.c==='wing2',b=0.36+0.7*Math.max(0,dot(q.n,L1))+0.16*Math.max(0,dot(q.n,L2)),k;
    if(wing)b=0.62+0.42*Math.abs(dot(q.n,L1));
    if(PAL.rainbow&&(q.c==='body'||q.c==='top'||wing)){k=((q.p[0][0]+3)*1.3)%6;c=mix(RB[Math.floor(k)],RB[(Math.floor(k)+1)%6],k%1);}
    cx.fillStyle=cx.strokeStyle='rgb('+c.map(function(v){return Math.min(255,v*b)|0;}).join()+')';if(wing)cx.globalAlpha=0.94;
    cx.beginPath();q.a.forEach(function(v,i){i?cx.lineTo(v[0]*r,-v[1]*r):cx.moveTo(v[0]*r,-v[1]*r);});cx.closePath();cx.fill();cx.stroke();cx.globalAlpha=1;
  });
  var m=head(cx,{x:p.hx,y:p.hy,u:p.u,yaw:1.12,pitch:0.04,open:o.open||0,t:o.t||0,fire:o.fire||0,dizzy:o.dizzy,neck:false,skin:o.skin});
  cx.restore();
  return toMouth(o,m.mx,m.my,m.dx,m.dy);
}
window.DragonFlyer={draw:draw,mouth:mouth};
})();
