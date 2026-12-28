/* TITLE: FEED or FIRE, with a big dragon head that comes out of the dark behind it. TEST ONLY: on with ?rd5=1&gallery=1.
   Mouse over FEED: the head turns left and eats fractions. Mouse over FIRE: it turns right and burns a number that never ends.
   Left alone, it follows the mouse and does one of the two by itself now and then (so it also works on a projector or a touch screen).
   The head itself is js/head.js. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('gallery')!=='1'||!window.DragonSkin||!window.DragonHome||!window.DragonHead)return;
var splash=document.getElementById('splash-screen'),stage=splash.querySelector('.splash-stage'),box=document.getElementById('title-box');
document.title='Feed or Fire';
var LET=['#ff3b3b','#ffa51f','#ffe600','#38c6ff'],DIG=['#c9c9d6','#ff3b3b','#ff8c00','#ffe600','#7ed321','#22c55e','#06c9c9','#3b82f6','#a855f7','#f72585'];
box.querySelector('.title-main').innerHTML='<span class="ff-feed">FEED</span><span class="ff-or">or</span><span class="ff-fire">'+'FIRE'.split('').map(function(c,i){return'<i style="color:'+LET[i]+'">'+c+'</i>';}).join('')+'</span>';
var css=document.createElement('style');css.textContent=[
'#title-box.title-box{background:none;border:0;box-shadow:none;padding:0;}#title-box .title-main{gap:0.32em;font-size:min(13vh,7.2vw);justify-content:center;}',
'.ff-feed,.ff-fire{display:inline-block;transition:transform 0.2s;text-shadow:0 0.04em 0 rgba(0,0,0,0.55),0 0 0.35em rgba(0,0,0,0.9);}.ff-feed{color:#35e39d;}.ff-fire i{font-style:normal;display:inline-block;}.ff-or{font-family:Syne,sans-serif;font-weight:700;font-size:0.4em;color:#e4e4f4;text-shadow:0 0 0.4em #000;letter-spacing:0;}',
'.ff-feed.push,.ff-fire.push{animation:ffPush 0.45s;}@keyframes ffPush{30%{transform:scale(1.16,0.78);}65%{transform:scale(0.95,1.2);}}','.ff-feed.on,.ff-fire.on{transform:scale(1.09);}#ff-head{position:absolute;left:0;top:0;z-index:1;pointer-events:none;}',
'.splash-content{padding-top:54vh!important;gap:0.6vh!important;pointer-events:none!important;}.splash-content>*{pointer-events:auto;}.splash-billboard{pointer-events:none!important;}',
'#title-box .title-click-hint{margin-top:0.35em;background:rgba(13,10,26,0.82);display:inline-block;border-radius:999px;padding:0.15em 0.9em;animation:none;opacity:1;}'
].join('\n');document.head.appendChild(css);
var feed=box.querySelector('.ff-feed'),fire=box.querySelector('.ff-fire');
var cv=document.createElement('canvas'),cx=cv.getContext('2d');cv.id='ff-head';stage.appendChild(cv);

// ── POSE ──
var DH=window.DragonHead,W=0,H=0,R=1,U=100,pose={yaw:0,pitch:0,open:0,x:0,y:0},want={yaw:0,pitch:0,open:0,x:0,y:0},m=null,fx={fire:0,gulp:null,shut:false,item:null},FL=DH.flames();

// ── EATING AND BURNING ──
var FR=[['3','4'],['2','5'],['1','3'],['7','8'],['5','6'],['9','2']],IR=[['√2','1.41421356…'],['π','3.14159265…'],['√7','2.64575131…']];
var mode=null,by=null,mt=0,nF=0,nI=0,bits=[],T=0,idle=5,auto=0,mx=0.5,my=0.4;
function start(k,who){if(mode===k){by=who;return;}mode=k;by=who;mt=0;auto=0;sing();}
function sing(){if(by==='mouse')window.DigitSong.play(mode==='fire'?IR[nI%3][0]:FR[nF%6].join('/'));}
function halt(){mode=null;idle=7;fx.fire=0;fx.gulp=null;fx.shut=false;fx.item=null;bump(feed,false);bump(fire,false);window.DigitSong.stop();}
function k01(t,a,d){t=(t-a)/d;t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
function over(t,a,d){t=(t-a)/d;if(t<=0)return 0;if(t>=1)return 1;var c=1.9;t-=1;return 1+(c+1)*t*t*t+c*t*t;} // pops a little too far, then settles
function bump(e,on){e.classList.toggle('push',on);}
var plate=document.createElement('canvas'),pc=plate.getContext('2d');
function bitten(f,px,n,tn){ // the fraction on its own sheet, with n bites taken out of its right side
  var s=Math.ceil(px*3.4);if(plate.width!==s)plate.width=plate.height=s;pc.setTransform(1,0,0,1,0,0);pc.clearRect(0,0,s,s);DH.solid(pc,f,s/2,s/2,px,'#fff',{turn:tn});
  if(n>0){pc.save();pc.globalCompositeOperation='destination-out';var x=s/2+px*(n===1?0.12:-0.6);pc.fillRect(x+px*0.1,0,s,s);for(var i=0;i<9;i++){pc.beginPath();pc.arc(x+px*0.12+Math.sin(i*2.1)*px*0.03,s*(i+0.5)/9,px*0.21,0,7);pc.fill();}pc.restore();}
  return plate;
}
function crumbs(x,y,n){for(var i=0;i<n;i++)bits.push({x:x,y:y,vx:(Math.random()-0.65)*190,vy:-70-Math.random()*130,t:0,l:0.8,c:['#6cb2ff','#ff6166','#ffffff'][i%3],r:U*(0.03+Math.random()*0.05),g:620});}
var EAT=4.7,BURN=5;
function act(dt){
  var q=mode==='feed'?feed:fire,b=q.getBoundingClientRect(),t0=mt;mt+=dt;var len=mode==='feed'?EAT:BURN,c=mt%len;function at(s){return c>=s&&c-dt<s;}
  if(mt>dt*1.5&&c<dt){if(mode==='feed')nF++;else nI++;sing();}
  bump(q,c<0.45);
  if(mode==='feed'){
    // 1. the word pushes a fraction out  2. bite  3. bite  4. swallow
    var f=FR[nF%6],px=Math.min(H*0.082,W*0.052),X=W/2-U*1.8,Y=H*0.447,g=over(c,0.05,0.75),sx=b.left+b.width*0.45,sy=b.top+b.height*0.5,x=sx+(X-sx)*k01(c,0.05,0.7),y=sy+(Y-sy)*g+Math.sin(T*3)*3,tn=(1-k01(c,0.05,0.9))*5.5+0.42+Math.sin(T*2)*0.08;
    var n=c<1.5?0:c<2.35?1:2,opening=(c>0.85&&c<1.46)||(c>1.95&&c<2.31);
    want.yaw=-0.95;want.pitch=0.06;want.y=0.02;want.x=c<1.0?0.62:c<1.62?-0.12:c<2.0?0.42:c<2.5?-0.5:0.1;want.open=opening?1:c>1.5&&c<1.95?0.18+0.18*Math.sin((c-1.5)*22):c>2.35&&c<3.15?0.22+0.22*Math.sin((c-2.35)*20):0;
    fx.shut=c>2.5&&c<4.1;fx.gulp=c>3.2&&c<4.2?(c-3.2):null;want.pitch=c>3.15&&c<3.6?-0.2:0.06;fx.item=null;
    if(n<2){var P1=bitten(f,px*2,n,tn),d=P1.width/2*Math.max(0.05,k01(c,0,0.5)),sh=n===1?Math.sin(c*40)*4*(1-k01(c,1.5,0.3)):0;act.late=function(){cx.drawImage(P1,x-d/2+sh,y-d/2,d,d);};
      if(opening||c>1.4)act.late=null,fx.item={z:1.75,draw:function(cc){cc.drawImage(P1,x-d/2+sh,y-d/2,d,d);}};}
    else act.late=null;
    if(at(1.5)||at(2.35))crumbs(X+px*0.2,Y,16);
    if(at(3.95))bits.push({x:W/2-U*0.9,y:H*0.24,vx:-12,vy:-46,t:0,l:1.1,heart:1,g:0});
  }else{
    // 1. the letters shoot digits out  2. a breath in, the throat glows  3. fire
    var s=IR[nI%3][1],fs=Math.min(H*0.075,W*0.036),cw=fs*0.64,x0=W/2+Math.min(W*0.165,H*0.3),y0=H*0.335,on=c>1.75&&c<3.7;
    want.yaw=0.86;want.pitch=0.02;want.y=0;want.x=on?-0.72:c>1.2&&c<1.75?-0.95:-0.6;want.open=c<1.1?0.04:c<1.75?0.5:on?1:c<4?0.3:0.03;
    fx.fire=c<1.2?0:c<1.75?k01(c,1.2,0.5)*0.4:c<3.8?1-k01(c,3.5,0.3):0;fx.shut=false;fx.gulp=null;fx.item=null;
    act.late=function(){for(var i=s.length-1;i>=0;i--){var a=c-0.05-i*0.085,hot=c-2.05-i*0.13;if(a<0||hot>0.9)continue;var r=spots[i%4]||{x:b.left,y:b.top,h:40},k=k01(a,0,0.6),tx=x0+cw*(i+0.5),x=r.x+(tx-r.x)*k,y=r.y+r.h*0.3+(y0-r.y-r.h*0.3)*over(a,0,0.7)-Math.sin(k*Math.PI)*H*0.05+Math.sin(T*3+i*0.6)*4-(hot>0?hot*30:0),col=hot>0.35?'#4a4250':hot>0?'#ff9a2e':/\d/.test(s[i])?DIG[+s[i]]:'#ffffff';
      DH.solid(cx,s[i],x,y,fs*(0.35+0.65*k),col,{turn:-0.5+(1-k)*6,a:hot>0.35?Math.max(0,1-(hot-0.35)/0.55):1});
      if(hot>0&&hot<0.5&&Math.random()<dt*16)bits.push({x:x,y:y,vx:(Math.random()-0.3)*70,vy:-60-Math.random()*80,t:0,l:0.9,c:window.DragonSkin.current().fires[1],r:2+Math.random()*4,g:-40});}};
    if(on&&m)FL.emit(m,{to:{x:x0+cw*s.length*0.8,y:y0},spread:H*0.06,dt:dt,u:U});
  }
}
function drawBits(dt){
  bits=bits.filter(function(b){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=b.g*dt;return b.t<b.l;});
  bits.forEach(function(b){cx.globalAlpha=Math.max(0,1-b.t/b.l);cx.fillStyle=b.c||'#ff6f9c';if(b.heart){cx.save();cx.translate(b.x,b.y);cx.scale(2.4,2.4);cx.beginPath();cx.moveTo(0,7);cx.bezierCurveTo(-14,-3,-6,-13,0,-5);cx.bezierCurveTo(6,-13,14,-3,0,7);cx.fill();cx.restore();}else{cx.beginPath();cx.arc(b.x,b.y,b.r,0,7);cx.fill();}});cx.globalAlpha=1;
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
  if(mode){act(dt);if(by==='self'&&mt>(mode==='feed'?EAT:BURN)-0.05){if(mode==='feed')nF++;else nI++;act.late=null;halt();}}else act.late=null;
  m=DH.draw(cx,{x:W/2+pose.x*U,y:H*0.385+pose.y*U,u:U,yaw:pose.yaw,pitch:pose.pitch,open:Math.max(0,pose.open),t:T,fire:fx.fire,gulp:fx.gulp,shut:fx.shut,look:mode?null:want.yaw,item:fx.item,fade:[H*0.56,H*0.72]});
  FL.draw(cx,dt);letterFire();if(act.late)act.late();drawBits(dt);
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
window.__title={start:start,halt:halt,pose:pose,quads:DH.pieces,run:function(s){manual=true;for(var i=0;i<s*40;i++)frame(1/40);},auto:function(){manual=false;}};
})();
