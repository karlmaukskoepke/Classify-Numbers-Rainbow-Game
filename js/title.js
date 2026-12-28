/* TITLE: FEED or FIRE, with a big dragon head that comes out of the dark behind it. TEST ONLY: on with ?rd5=1&gallery=1.
   Mouse over FEED: the head turns left and eats fractions. Mouse over FIRE: it turns right and burns a number that never ends.
   Left alone, it follows the mouse and does one of the two by itself now and then (so it also works on a projector or a touch screen).
   The head is a small 3D model made of about 700 flat pieces, turned and lit in plain canvas. It wears the picked dragon's colors. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('gallery')!=='1'||!window.DragonSkin||!window.DragonHome)return;
var splash=document.getElementById('splash-screen'),stage=splash.querySelector('.splash-stage'),box=document.getElementById('title-box');
document.title='Feed or Fire';
var LET=['#ff3b3b','#ffa51f','#ffe600','#38c6ff'],DIG=['#c9c9d6','#ff3b3b','#ff8c00','#ffe600','#7ed321','#22c55e','#06c9c9','#3b82f6','#a855f7','#f72585'];
box.querySelector('.title-main').innerHTML='<span class="ff-feed">FEED</span><span class="ff-or">or</span><span class="ff-fire">'+'FIRE'.split('').map(function(c,i){return'<i style="color:'+LET[i]+'">'+c+'</i>';}).join('')+'</span>';
var css=document.createElement('style');css.textContent=[
'#title-box.title-box{background:none;border:0;box-shadow:none;padding:0;}#title-box .title-main{gap:0.32em;font-size:min(13vh,7.2vw);justify-content:center;}',
'.ff-feed,.ff-fire{display:inline-block;transition:transform 0.2s;text-shadow:0 0.04em 0 rgba(0,0,0,0.55),0 0 0.35em rgba(0,0,0,0.9);}.ff-feed{color:#35e39d;}.ff-fire i{font-style:normal;display:inline-block;}.ff-or{font-family:Syne,sans-serif;font-weight:700;font-size:0.4em;color:#e4e4f4;text-shadow:0 0 0.4em #000;letter-spacing:0;}',
'.ff-feed.on,.ff-fire.on{transform:scale(1.09);}#ff-head{position:absolute;left:0;top:0;z-index:1;pointer-events:none;}',
'.splash-content{padding-top:54vh!important;gap:0.6vh!important;pointer-events:none!important;}.splash-content>*{pointer-events:auto;}.splash-billboard{pointer-events:none!important;}',
'#title-box .title-click-hint{margin-top:0.35em;background:rgba(13,10,26,0.82);display:inline-block;border-radius:999px;padding:0.15em 0.9em;animation:none;opacity:1;}'
].join('\n');document.head.appendChild(css);
var feed=box.querySelector('.ff-feed'),fire=box.querySelector('.ff-fire');
var cv=document.createElement('canvas'),cx=cv.getContext('2d');cv.id='ff-head';stage.appendChild(cv);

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
  for(var i=0;i<path.length-1;i++)for(var j=0;j<n;j++)Q.push({p:[rings[i][j],rings[i][j+1],rings[i+1][j+1],rings[i+1][j]],c:typeof col==='function'?col(i,j):col,g:o.g||0,w:o.w?[o.w[i],o.w[i+1]]:null,both:!!o.both});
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

function hex(h){return[1,3,5].map(function(i){return parseInt(h.substr(i,2),16);});}
var PAL=null,palId='';
function palette(){var k=window.DragonSkin.current();if(k.id===palId)return;palId=k.id;var b=hex(k.body),w=[255,255,255],d=[0,0,0];
  PAL={body:k.id==='midnight'?[44,44,82]:b,top:k.id==='midnight'?[70,70,130]:mix(b,w,0.14),belly:hex(k.belly),leg:hex(k.leg),horn:hex(k.horn),horn2:mix(hex(k.horn),d,0.22),wing:hex(k.wing),gum:[120,28,58],tongue:[235,86,120],tooth:[255,252,240],eye:k.id==='midnight'?'#ffd700':'#ffffff',rainbow:k.id==='rainbow',fires:k.fires};}

// ── POSE AND LIGHT ──
var W=0,H=0,R=1,U=100,pose={yaw:0,pitch:0,open:0,x:0,y:0},want={yaw:0,pitch:0,open:0,x:0,y:0},mouth={x:0,y:0};
var RB=[[255,77,94],[255,154,61],[255,225,77],[69,212,131],[56,182,255],[160,107,255]];
function turn(v,yaw,pitch){var c=Math.cos(pitch),s=Math.sin(pitch),y=v[1]*c-v[2]*s,z=v[1]*s+v[2]*c;var cy=Math.cos(yaw),sy=Math.sin(yaw);return[v[0]*cy+z*sy,y,-v[0]*sy+z*cy];}
function jaw(v,o){var y=v[1]+0.1,z=v[2]+0.35,c=Math.cos(o),s=Math.sin(o);return[v[0],y*c-z*s-0.1,y*s+z*c-0.35];}
function project(v){var k=7/(7-v[2]);return[W/2+pose.x*U+v[0]*U*k,H*0.385+pose.y*U-v[1]*U*k,v[2]];}
var L1=norm([0.15,0.75,0.65]),L2=norm([-1,-0.1,0.35]),L3=norm([1,-0.1,0.35]);
function drawHead(t){
  palette();var o=pose.open*0.52,lift=pose.open*0.16,list=[],i,flick=0.9+Math.sin(t*9)*0.06+Math.sin(t*23)*0.04;
  for(i=0;i<Q.length;i++){var q=Q[i],a=q.p.map(function(v,k){var g=q.g?jaw(v,o):v,w=q.w?(k<2?q.w[0]:q.w[1]):1;return turn(g,pose.yaw*w,(pose.pitch-(q.g?0:lift))*w);}),n=norm(cross(sub(a[1],a[0]),sub(a[3],a[0]))),mid=[0,1,2].map(function(k){return(a[0][k]+a[1][k]+a[2][k]+a[3][k])/4;});
    var view=norm([-mid[0],-mid[1],7-mid[2]]),f=n[0]*view[0]+n[1]*view[1]+n[2]*view[2];if(q.o==null){q.o=1;}
    if(f<0)n=[-n[0],-n[1],-n[2]];
    list.push({a:a,n:n,z:mid[2],c:q.c,f:f,p:q.p[0]});}
  // eyes join the same back-to-front order
  [1,-1].forEach(function(s){var e=turn([0.7*s,0.5,0.32],pose.yaw,pose.pitch-lift),n=turn(norm([0.62*s,0.22,0.72]),pose.yaw,pose.pitch-lift),view=norm([-e[0],-e[1],7-e[2]]),f=n[0]*view[0]+n[1]*view[1]+n[2]*view[2];if(f>0.05)list.push({eye:s,e:e,n:n,f:f,z:e[2]+0.42});});
  list.sort(function(p,q){return p.z-q.z;});
  cx.lineJoin='round';cx.lineWidth=1.2;
  list.forEach(function(q){
    if(q.eye)return eye(q,t);
    var b=0.3+0.72*Math.max(0,q.n[0]*L1[0]+q.n[1]*L1[1]+q.n[2]*L1[2]),w=(Math.max(0,q.n[0]*L2[0]+q.n[1]*L2[1]+q.n[2]*L2[2])+Math.max(0,q.n[0]*L3[0]+q.n[1]*L3[1]+q.n[2]*L3[2]))*0.36*flick,c=PAL[q.c];
    if(PAL.rainbow&&(q.c==='body'||q.c==='top')){var k=((q.p[2]+3)*1.15+q.p[1]*0.4)%6;k=(k+6)%6;c=mix(RB[Math.floor(k)],RB[(Math.floor(k)+1)%6],k%1);}
    var sp=Math.pow(Math.max(0,q.n[1]*0.55+q.n[2]*0.83),18)*70,fog=Math.max(0,Math.min(1,(q.a[0][1]+2.5)/1.9)); // the neck sinks into the dark
    var r=(c[0]*(b+w*0.9)+sp+w*60)*fog+13*(1-fog),g=(c[1]*(b+w*0.35)+sp+w*22)*fog+11*(1-fog),bl=(c[2]*b+sp)*fog+22*(1-fog);
    cx.fillStyle=cx.strokeStyle='rgb('+Math.min(255,r|0)+','+Math.min(255,g|0)+','+Math.min(255,bl|0)+')';
    cx.beginPath();q.a.forEach(function(v,i){var s=project(v);i?cx.lineTo(s[0],s[1]):cx.moveTo(s[0],s[1]);});cx.closePath();cx.fill();cx.stroke();
  });
  var fd=cx.createLinearGradient(0,H*0.56,0,H*0.72);fd.addColorStop(0,'rgba(0,0,0,0)');fd.addColorStop(1,'#000');cx.save();cx.globalCompositeOperation='destination-out';cx.fillStyle=fd;cx.fillRect(0,H*0.56,W,H*0.3);cx.restore();
  var m=project(turn([0,-0.12-pose.open*0.35,2.05],pose.yaw,pose.pitch));mouth.x=m[0];mouth.y=m[1];
}
function eye(q,t){
  var s=project(q.e),r=U*0.25,sq=Math.max(0.25,Math.min(1,q.f*1.15)),bl=(t%4.7)<0.13||(want.open>0.8&&mode==='feed');
  cx.save();cx.translate(s[0],s[1]);cx.scale(sq,1);cx.rotate(-0.12*q.eye);
  if(bl){cx.strokeStyle='#120a22';cx.lineWidth=U*0.05;cx.beginPath();cx.arc(0,-r*0.35,r*0.8,0.3,2.84);cx.stroke();cx.restore();return;}
  cx.beginPath();cx.ellipse(0,0,r,r*0.92,0,0,7);cx.fillStyle=PAL.eye;cx.fill();cx.strokeStyle='#120a22';cx.lineWidth=U*0.045;cx.stroke();cx.clip();
  var px=Math.max(-0.4,Math.min(0.4,want.yaw*0.7-pose.yaw*0.2))*r,g=cx.createRadialGradient(px,0,r*0.1,px,0,r*0.66);g.addColorStop(0,'#ffcf3d');g.addColorStop(1,'#e0641b');
  cx.fillStyle=g;cx.beginPath();cx.arc(px,r*0.06,r*0.66,0,7);cx.fill();cx.fillStyle='#120a22';cx.beginPath();cx.ellipse(px,r*0.06,r*0.24,r*0.56,0,0,7);cx.fill();cx.fillStyle='#fff';cx.beginPath();cx.arc(px-r*0.24,-r*0.28,r*0.17,0,7);cx.fill();
  cx.fillStyle='rgba(18,10,34,0.35)';cx.fillRect(-r,-r,2*r,r*0.42);cx.restore();
}

// ── EATING AND BURNING ──
var FR=[['3','4'],['2','5'],['1','3'],['7','8'],['5','6'],['9','2']],IR=[['√2','1.41421356…'],['π','3.14159265…'],['√7','2.64575131…']];
var mode=null,by=null,mt=0,nF=0,nI=0,bits=[],T=0,idle=5,auto=0,mx=0.5,my=0.4;
function start(m,who){if(mode===m){by=who;return;}mode=m;by=who;mt=0;auto=0;if(m==='fire'&&who==='mouse')window.DigitSong.play(IR[nI%3][0]);if(m==='feed'&&who==='mouse')window.DigitSong.play(FR[nF%6].join('/'));}
function halt(){mode=null;idle=7;window.DigitSong.stop();}
function frac(f,x,y,px,a){cx.save();cx.globalAlpha=a;cx.font='700 '+px+'px "Space Mono",monospace';cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';[['#6cb2ff',f[0],-0.6],['#ff6166',f[1],0.62]].forEach(function(q){cx.lineWidth=px*0.16;cx.strokeStyle='#0d0a1a';cx.strokeText(q[1],x,y+px*q[2]);cx.fillStyle=q[0];cx.fillText(q[1],x,y+px*q[2]);});cx.fillStyle='#fff';cx.fillRect(x-px*0.45,y-px*0.045,px*0.9,px*0.09);cx.restore();}
function act(dt){
  mt+=dt;var px=H*0.1;
  if(mode==='feed'){
    var c=mt%3.1,f=FR[nF%6],X=W/2-Math.min(W*0.25,H*0.54),Y=H*0.4;if(mt-dt>0&&c<dt)nF++;
    want.yaw=-0.95;want.pitch=0.12;want.y=0;var lunge=c>0.75&&c<1.35?1:0;want.x=lunge?-0.32:0.12;
    want.open=c<0.55?0.12:c<1.18?1:c<2.5?0.28+0.28*Math.sin((c-1.18)*15):0;
    var k=Math.max(0,Math.min(1,(c-0.95)/0.25)),ps=Math.min(1,c/0.25);if(c<1.22)frac(f,X+(mouth.x-X)*k,Y+Math.sin(T*4)*5*(1-k)+(mouth.y-Y)*k,px*(ps+(1-ps)*0.4)*(1-k*0.6),Math.min(1,ps*1.4));
    if(c>1.2&&c<2.3&&Math.random()<dt*26)bits.push({x:mouth.x,y:mouth.y,vx:(Math.random()-0.6)*150,vy:-60-Math.random()*90,t:0,l:0.7,c:Math.random()<0.5?'#6cb2ff':'#ff6166',r:3+Math.random()*4,g:520});
    if(c>2.35&&c-dt<=2.35)bits.push({x:mouth.x-20,y:mouth.y-U*0.7,vx:-10,vy:-46,t:0,l:1,heart:1,g:0});
  }else{
    var b=mt%4.2,n=IR[nI%3][1],fs=Math.min(H*0.062,W*0.032),x0=W/2+Math.min(W*0.17,H*0.31),y0=H*0.4,cw=fs*0.6;if(mt-dt>0&&b<dt){nI++;if(by==='mouse')window.DigitSong.play(IR[nI%3][0]);}
    var burn=b>0.7&&b<2.7;want.yaw=0.8;want.pitch=0.02;want.x=burn?-0.75:-0.6;want.y=0;want.open=b<0.45?0:b<0.7?0.35:burn?0.95:0.05;
    cx.save();cx.font='700 '+fs+'px "Space Mono",monospace';cx.textAlign='center';cx.textBaseline='middle';
    for(var i=0;i<n.length;i++){var on=b-0.1-i*0.04,hot=b-1.05-i*0.12;if(on<0||hot>0.75)continue;var x=x0+cw*(i+0.5),y=y0+Math.sin(T*3+i*0.5)*4-(hot>0?hot*26:0);cx.globalAlpha=Math.min(1,on*5)*(hot>0.3?Math.max(0,1-(hot-0.3)/0.45):1);cx.lineWidth=fs*0.17;cx.lineJoin='round';cx.strokeStyle='#0d0a1a';cx.strokeText(n[i],x,y);cx.fillStyle=hot>0.3?'#3b3440':hot>0?'#ffb02e':/\d/.test(n[i])?DIG[+n[i]]:'#fff';cx.fillText(n[i],x,y);if(hot>0&&hot<0.4&&Math.random()<dt*14)bits.push({x:x,y:y,vx:(Math.random()-0.3)*60,vy:-50-Math.random()*70,t:0,l:0.8,c:PAL.fires[1],r:2+Math.random()*3,g:-40});}
    cx.restore();
    if(burn)for(i=0;i<5;i++){var sp=W*(0.24+Math.random()*0.14);bits.push({x:mouth.x,y:mouth.y,vx:sp,vy:(Math.random()-0.5)*H*0.14+(y0-mouth.y)*1.4,t:0,l:0.75+Math.random()*0.35,flame:1,r:U*0.11,g:-30});}
  }
}
var RAY=['#ff4d5e','#ff9a3d','#ffe14d','#45d483','#38b6ff','#a06bff'];
function drawBits(dt){
  bits=bits.filter(function(b){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=b.g*dt;return b.t<b.l;});
  cx.save();cx.globalCompositeOperation='lighter';bits.forEach(function(b,i){if(!b.flame)return;var k=b.t/b.l,F=PAL.fires;cx.globalAlpha=(1-k)*0.5;cx.fillStyle=PAL.rainbow?RAY[i%6]:k<0.12?F[3]:k<0.35?F[2]:k<0.7?F[1]:F[0];cx.beginPath();cx.arc(b.x,b.y,b.r*(0.5+k*2.6),0,7);cx.fill();});cx.restore();
  bits.forEach(function(b){if(b.flame)return;cx.globalAlpha=Math.max(0,1-b.t/b.l);cx.fillStyle=b.c||'#ff6f9c';if(b.heart){cx.save();cx.translate(b.x,b.y);cx.scale(2.4,2.4);cx.beginPath();cx.moveTo(0,7);cx.bezierCurveTo(-14,-3,-6,-13,0,-5);cx.bezierCurveTo(6,-13,14,-3,0,7);cx.fill();cx.restore();}else{cx.beginPath();cx.arc(b.x,b.y,b.r,0,7);cx.fill();}});cx.globalAlpha=1;
}
var spots=[];
function measure(){spots=[].map.call(fire.children,function(e,i){var r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height*0.2,w:r.width,h:r.height,c:LET[i]};});}
function letterFire(){ // small flames on top of each letter, taller under the mouse
  var big=mode==='fire'?1.7:1;spots.forEach(function(q,i){for(var j=0;j<4;j++){var x=q.x+(j-1.5)*q.w*0.2,h=q.h*(0.16+0.1*Math.sin(T*(6+j)+i*2+j*1.7)+0.05*Math.sin(T*17+j))*big,w=q.w*0.13,y=q.y+q.h*0.12,s=Math.sin(T*5+i+j)*w*0.5;[[q.c,1],['#ffb02e',0.66],['#fff3b0',0.35]].forEach(function(f){cx.globalAlpha=0.85;cx.fillStyle=f[0];cx.beginPath();cx.moveTo(x-w*f[1],y);cx.quadraticCurveTo(x-w*f[1],y-h*0.5*f[1],x+s,y-h*f[1]-2);cx.quadraticCurveTo(x+w*f[1],y-h*0.5*f[1],x+w*f[1],y);cx.fill();});}});cx.globalAlpha=1;
}
function size(){R=Math.min(window.devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;U=Math.min(H*0.158,W*0.1);cv.width=W*R;cv.height=H*0.8*R;cv.style.width=W+'px';cv.style.height=H*0.8+'px';measure();}
function frame(dt){
  T+=dt;cx.setTransform(R,0,0,R,0,0);cx.clearRect(0,0,W,H);
  if(!mode){want.yaw=(mx-0.5)*1.1;want.pitch=(my-0.45)*0.5;want.open=0.05+0.05*Math.sin(T*1.6);want.x=0;want.y=Math.sin(T*1.3)*0.025;idle-=dt;if(idle<0){start(auto++%2||nF>nI?'fire':'feed','self');}}
  ['yaw','pitch','x','y'].forEach(function(k){pose[k]+=(want[k]-pose[k])*Math.min(1,dt*(k==='x'?9:6.5));});pose.open+=(want.open-pose.open)*Math.min(1,dt*16);
  drawHead(T);var one=mode==='feed'?3.05:4.1;if(mode){act(dt);if(by==='self'&&mt>one){if(mode==='feed')nF++;else nI++;halt();}}
  drawBits(dt);letterFire();
}
var last=0,odd=0,manual=false;
function loop(t){
  if(!window.DragonHome.visible()){if(mode&&by==='mouse')halt();last=t;return setTimeout(function(){requestAnimationFrame(loop);},200);}
  if(!manual&&(++odd%2===0||t-last>30)){frame(Math.min(0.05,(t-last)/1000||0));last=t;}
  requestAnimationFrame(loop);
}
splash.addEventListener('pointermove',function(e){mx=e.clientX/innerWidth;my=e.clientY/innerHeight;});
[[feed,'feed'],[fire,'fire']].forEach(function(q){
  q[0].addEventListener('pointerenter',function(e){if(e.pointerType==='touch')return;q[0].classList.add('on');start(q[1],'mouse');});
  q[0].addEventListener('pointerleave',function(){q[0].classList.remove('on');if(by==='mouse')halt();});
});
window.addEventListener('resize',size);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(size);
size();setTimeout(measure,600);requestAnimationFrame(loop);
window.__title={start:start,halt:halt,pose:pose,quads:Q.length,run:function(s){manual=true;for(var i=0;i<s*40;i++)frame(1/40);},auto:function(){manual=false;}};
})();
