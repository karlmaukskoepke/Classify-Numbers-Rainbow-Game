/* ROOT LINE (?rd5=1, level 7): where does √20 go on the number line? The student taps an integer (a dot) or the space between two integers.
   So one tap says both things: which bin, and about how big. The dragon flies there and eats (integer) or burns (irrational).
   Then the squares stand on the line: √16 turns into 4, √25 into 5, and √20 stays between them. Hearts, points and order belong to js/rounds.js.
   Only for roots of whole numbers: between two integers means irrational there, but not for every number (√2.25 = 1.5).

   var L=RootLine.open(div);  L.size(8 or 16);  L.ask(20,function(v){...})  v = 4 for the dot, 4.5 for the space between 4 and 5
   L.show({v, right, type, msg, song}, done)   right = right spot, type = right kind. A wrong answer waits for a click at the end.   L.stop() */
(function(){
'use strict';
if(new URLSearchParams(location.search).get('rd5')!=='1')return;
var W=1600,H=800,X0=80,X1=1520,LY=680,B=540,BIG=225;
var MONO='"Space Mono",monospace',SANS='Syne,sans-serif',HEAD='Orbitron,sans-serif',BLUE='#4fb4f0',PINK='#ff4fa0',GOLD='#ffd75e',GREEN='#35e39d',INK='#f4f4fb',DIM='#b9b5d6';
function pr(t,a,d){t=(t-a)/d;return t<0?0:t>1?1:t*t*(3-2*t);}
function digitsOf(n){var k=24,v=BigInt(n)*10n**BigInt(2*k),x=v,y=(x+1n)/2n;while(y<x){x=y;y=(x+v/x)/2n;}var s=x.toString().padStart(k+1,'0');return s.slice(0,-k)+'.'+s.slice(-k);}

function open(host){
  var cv=document.createElement('canvas'),cx=cv.getContext('2d'),dpr=1,s=1,ox=0,oy=0,N=8,n8=8,n=0,cb=null,hot=null,A=null,done=null,stopped=false,known={},last=0,askT=0,mx=800,wrongEnd=false,song=null,jet=null,bits=[],digs=0,DG='';
  var d={x:420,y:430,r:46,flap:0,ang:0,open:0};
  cv.style.cssText='display:block;width:100%;height:100%;touch-action:manipulation;';host.appendChild(cv);
  function fit(){dpr=Math.min(1.5,window.devicePixelRatio||1);var w=host.clientWidth,h=host.clientHeight;if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}s=Math.min(w/W,h/H);ox=(w-W*s)/2;oy=(h-H*s)/2;}
  function X(v){return X0+(X1-X0)*v/N;}
  function at(e){var r=cv.getBoundingClientRect();return{x:(e.clientX-r.left-ox)/s,y:(e.clientY-r.top-oy)/s};}
  function pick(p){ // a dot, or the space between two dots
    if(p.y<LY-95||p.x<X0-45||p.x>X1+45)return null;var v=(p.x-X0)/(X1-X0)*N,k=Math.max(0,Math.min(N,Math.round(v)));
    return Math.abs(p.x-X(k))<Math.min(42,(X1-X0)/N*0.27)||v<=0||v>=N?k:Math.floor(v)+0.5;}
  cv.addEventListener('pointermove',function(e){var p=at(e);mx=p.x;hot=cb?pick(p):null;cv.style.cursor=hot!=null||A?'pointer':'';});
  cv.addEventListener('pointerleave',function(){hot=null;});
  cv.addEventListener('click',function(e){if(A)return next();var v=cb&&pick(at(e));if(cb&&v!=null)tap(v);});
  function tap(v){if(!cb)return;var f=cb;cb=null;hot=null;f(v);}
  function next(){ // a right answer can be cut short, a wrong one is watched to the end
    if(!A||(!A.right&&!wrongEnd))return false;finish();return true;}
  function finish(){if(!A)return;var f=done;if(song)song.stop();song=null;if(A.lo)known[A.lo]=known[A.lo+1]=1;else known[A.root]=1;A=null;done=null;if(f&&!stopped)f();}

  // ── drawing ──
  function text(t,x,y,px,c,o){o=o||{};if(o.a===0)return;cx.globalAlpha=o.a==null?1:o.a;cx.font=(o.w||700)+' '+px+'px '+(o.f||MONO);cx.textAlign=o.al||'center';cx.textBaseline='middle';if(o.max){var w=cx.measureText(t).width;if(w>o.max)cx.font=(o.w||700)+' '+px*o.max/w+'px '+(o.f||MONO);}cx.fillStyle=c;cx.fillText(t,x,y);cx.globalAlpha=1;}
  function box(x,y,w,h,r){cx.beginPath();cx.roundRect(x,y,w,h,r);}
  function flip(a,b,x,y,px,k,m,c){if(k<=0)return;cx.save();cx.translate(x,y);cx.scale(1,Math.max(0.02,Math.abs(1-2*m)));text(m<0.5?a:b,0,0,px,m<0.5?c||GOLD:GREEN,{a:k});cx.restore();}
  function line(){
    var i,u=(X1-X0)/N;
    if(cb)for(i=0;i<N;i++){var g=hot===i+0.5;cx.fillStyle=g?'rgba(255,79,160,0.55)':'rgba(255,79,160,0.36)';box(X(i)+u*0.2,LY-(g?22:13),u*0.6,g?44:26,12);cx.fill();}
    cx.strokeStyle=INK;cx.lineWidth=6;cx.lineCap='round';cx.beginPath();cx.moveTo(X0-40,LY);cx.lineTo(X1+40,LY);cx.stroke();
    cx.beginPath();cx.moveTo(X1+28,LY-12);cx.lineTo(X1+44,LY);cx.lineTo(X1+28,LY+12);cx.stroke();
    for(i=0;i<=N;i++){var h=hot===i;cx.beginPath();cx.arc(X(i),LY,h?21:13,0,7);cx.fillStyle=BLUE;cx.fill();cx.lineWidth=4;cx.strokeStyle='#fff';cx.stroke();
      text(String(i),X(i),LY+54,h?54:46,h?'#fff':'#cfe9ff');
      if(known[i]&&i)text('√'+i*i,X(i),LY+94,N>8?25:28,'#8fcdf5',{a:0.95});}
  }
  function sq(x,side,area,val,col,k,m,cut,px,eq){ // area inside, the side below it, and a string down to its place on the line
    if(k<=0)return;var w=BIG*side.k,l=x-w/2,i;cx.globalAlpha=k;cx.fillStyle=col;cx.fillRect(l,B-w,w,w);
    if(cut){cx.globalAlpha=k*0.45;cx.strokeStyle='#fff';cx.lineWidth=2;cx.beginPath();for(i=1;i<cut;i++){cx.moveTo(l+w*i/cut,B-w);cx.lineTo(l+w*i/cut,B);cx.moveTo(l,B-w*i/cut);cx.lineTo(l+w,B-w*i/cut);}cx.stroke();cx.globalAlpha=k;}
    cx.strokeStyle='#fff';cx.lineWidth=4;cx.strokeRect(l,B-w,w,w);cx.fillStyle=col;box(x-84,B-w/2-26,168,52,12);cx.fill();text('area '+area,x,B-w/2+1,35,'#14141f',{a:k});
    cx.globalAlpha=k*0.75;cx.strokeStyle=col;cx.lineWidth=4;cx.setLineDash([9,9]);cx.beginPath();cx.moveTo(x,B+62);cx.lineTo(px,LY-(val?20:24));cx.stroke();cx.setLineDash([]);cx.globalAlpha=1;
    cx.fillStyle='#12121f';box(x-62,B+10,124,50,10);cx.fill();flip('√'+area,val,x,B+36,46,k,m);
    if(eq)text(eq,x,B-w-28,34,INK,{a:m});
  }
  function plan(o){ // when each thing happens, in seconds after the tap
    var z=o.right?1:2.1,b=o.right?1.0:1.5,r=Math.round(Math.sqrt(n)),pf=r*r===n;
    return pf?{pf:1,root:r,a:b,flip:b+0.55*z,say:b+0.8*z,sing:b+0.8*z,end:b+0.8*z+(o.right?1.3:2.2)}:{lo:Math.floor(Math.sqrt(n)),a:b,b:b+0.35*z,c:b+0.7*z,flip:b+1.25*z,say:b+1.6*z,sing:b+1.9*z,end:b+1.9*z+(o.right?1.75:3.4)};}
  function show(o,f){var q=plan(o);A=Object.assign({t0:performance.now(),q:q},o,{lo:q.lo,root:q.root});done=f;wrongEnd=false;digs=0;DG=q.pf?'':digitsOf(n);bits=[];d.flap=0;}
  function crumb(x,y,o){bits.push(Object.assign({x:x,y:y,vx:(Math.random()-0.5)*260,vy:-80-Math.random()*200,a:1,g:620,r:4+Math.random()*5,c:GOLD},o));}
  function loop(now){
    if(stopped)return;requestAnimationFrame(loop);if(!host.offsetWidth)return;fit();
    var dt=Math.min(0.05,(now-last)/1000);last=now;N+=(n8-N)*Math.min(1,dt*7);if(Math.abs(n8-N)<0.01)N=n8;
    var NN=N;N=Math.max(1,N);cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);cx.setTransform(dpr*s,0,0,dpr*s,dpr*ox,dpr*oy);
    var saveN=N;if(N%1)N=n8;line();N=saveN;
    var t=A?(now-A.t0)/1000:0,want={x:Math.max(330,Math.min(1250,mx-150)),y:478+Math.sin(now/420)*10,r:58,open:0.05},fire=0,diz=false;
    if(n&&!A){
      var k=pr(now-askT,0,220);text('√'+n,800,92,124*(0.7+0.3*k),INK,{a:k});
      text('√'+n+' is the side of a square with area '+n+'.',800,192,42,INK,{f:SANS,w:800,a:k});
      [['Tap a dot: INTEGER',430,BLUE],['Tap a space: IRRATIONAL',1140,PINK]].forEach(function(q){cx.font='900 36px '+HEAD;var w=cx.measureText(q[0]).width+56;cx.lineWidth=4;cx.strokeStyle=q[2];cx.fillStyle='rgba(18,18,31,0.9)';box(q[1]-w/2,244,w,62,18);cx.fill();cx.stroke();text(q[0],q[1],277,36,q[2],{f:HEAD,w:900});});
    }
    if(A){
      var q=A.q,tx=X(A.v),dot=A.v%1===0,go=pr(t,0,0.42),near=t<q.a-0.05,right=X(Math.sqrt(n));
      if(near){want={x:tx-125,y:LY-(dot?118:122),r:40,open:0.1};
        if(A.type){ if(dot){want.open=t<0.3?0.3:t<0.62?1:0.1;}else{want.x-=60;want.open=t>0.35&&t<0.95?1:0.1;fire=pr(t,0.42,0.1)*(1-pr(t,0.85,0.12));} }
        else if(dot)want.open=t<0.3?0.3:t<0.62?1:0.1;else{want.x-=60;want.open=t>0.35&&t<0.95?1:0.1;fire=pr(t,0.42,0.1)*(1-pr(t,0.85,0.12));}
        diz=!A.type&&dot&&t>0.75;}
      else want={x:120,y:330+Math.sin(now/420)*8,r:30,open:0.05};
      // the number flies down to the tapped place
      var gone=dot?pr(t,0.5,0.14):pr(t,0.62,0.3);
      if(gone<1){var hot2=dot?0:pr(t,0.5,0.3);text('√'+n,800+(tx-800)*go,92+(LY-84-92)*go,124-(124-58)*go,hot2>0.5?'#7a5340':hot2>0.1?'#ff9a3d':INK,{a:1-gone});}
      if(dot&&t>0.52&&t<0.9&&Math.random()<dt*40)crumb(tx-20,LY-90,{});
      if(!dot&&t>0.5&&t<1)for(var i=0;i<2;i++)crumb(tx+(Math.random()-0.5)*60,LY-84,{ch:String(Math.floor(Math.random()*10)),r:17+Math.random()*12,g:-60,vx:(Math.random()-0.5)*160});
      if(t>q.a-0.1){
        var m=pr(t,q.flip,0.4),R=Math.sqrt(n),G=right;
        if(q.pf){var c=Math.max(420,Math.min(1390,G));sq(c,{k:1},n,String(q.root),BLUE,pr(t,q.a,0.25),m,q.root,G,q.root+' × '+q.root+' = '+n);
          text('√'+n+' = '+q.root,800,86,96,GREEN,{a:pr(t,q.say,0.25)});text('INTEGER',800,176,46,BLUE,{f:HEAD,w:900,a:pr(t,q.say+0.15,0.25)});}
        else{var lo=q.lo,hi=lo+1,C=Math.max(700,Math.min(1165,G)),gap=290;
          sq(C-gap,{k:lo/hi},lo*lo,String(lo),BLUE,pr(t,q.a,0.25),m,lo,X(lo),lo+' × '+lo+' = '+lo*lo);
          sq(C+gap,{k:1},hi*hi,String(hi),BLUE,pr(t,q.b,0.25),m,hi,X(hi),hi+' × '+hi+' = '+hi*hi);
          sq(C,{k:R/hi},n,'',GOLD,pr(t,q.c,0.3),0,0,G);
          var e=pr(t,q.sing,0.2),nm='√'+n+' = ',px=74;cx.font='700 '+px+'px '+MONO;var cw=cx.measureText('0').width,x=800-(nm.length+13)*cw/2;
          if(e>0){text(nm,x,84,px,INK,{al:'left',a:e});var vis=Math.min(DG.length,digs+DG.indexOf('.')+(digs?1:0));for(var j=0;j<Math.min(vis,22);j++)text(DG[j],x+(nm.length+j)*cw,84,px*(j>11?Math.max(0.4,1-(j-11)*0.06):1),DG[j]==='.'?INK:(typeof DC!=='undefined'?DC[+DG[j]]:GOLD));}
          text('√'+n+' is between '+lo+' and '+hi+'.',800,84,64,GOLD,{f:SANS,w:800,a:pr(t,q.say,0.2)*(1-pr(t,q.sing-0.12,0.12))});
          text('IRRATIONAL: never stops or repeats',690,168,40,PINK,{f:HEAD,w:900,max:850,a:pr(t,q.sing+0.7,0.3)});}
        var p=pr(t,q.pf?q.flip:q.c,0.3);if(p>0){cx.globalAlpha=p;cx.beginPath();cx.arc(G,LY,q.pf?22:15,0,7);cx.fillStyle=q.pf?GREEN:GOLD;cx.fill();cx.lineWidth=4;cx.strokeStyle='#14141f';cx.stroke();cx.globalAlpha=1;}
        if(!A.right&&!A.sang)text(A.msg,800,100,56,'#ff9ab0',{f:SANS,w:800,max:1480});
      }
      if(t>q.sing&&!A.sang){A.sang=true;try{song=window.DigitSong&&DigitSong.play('√'+n,{max:A.right?1300:2400,onNote:function(c,i){digs=Math.max(digs,i);},onEnd:function(){digs=30;}});}catch(err){digs=30;}if(!song)digs=30;}
      if(A.sang&&t>q.sing+1.6)digs=Math.max(digs,Math.floor((t-q.sing)*8));
      if(t>q.end){if(A.right)return finish();wrongEnd=true;}
      if(wrongEnd)text('Click for next ▶',1580,168,38,GOLD,{f:SANS,w:800,al:'right',a:0.6+0.4*Math.sin(now/170)});
      if(!A.right&&A.sang)text(A.msg,800,226,42,'#ff9ab0',{f:SANS,w:800,max:1250});
    }
    var kk=Math.min(1,dt*(A&&t<0.5?13:5)),vx=want.x-d.x;d.x+=vx*kk;d.y+=(want.y-d.y)*kk;d.r+=(want.r-d.r)*kk;d.open+=(want.open-d.open)*Math.min(1,dt*18);d.flap+=dt*60;if(d.flap>(Math.abs(vx)>60?18:34))d.flap=0;
    if(window.DragonFlyer){if(!jet)jet=DragonHead.flames();var M=DragonFlyer.draw(cx,{x:d.x,y:d.y,r:d.r,ang:Math.max(-0.3,Math.min(0.3,(want.y-d.y)/300)),t:now/1000,flap:d.flap,open:d.open,fire:fire,dizzy:diz});
      if(fire>0.25&&A)jet.emit(M,{to:{x:X(A.v),y:LY-84},dt:dt,u:d.r*1.5,spread:40});jet.draw(cx,dt);}
    bits=bits.filter(function(p){p.a-=dt*1.5;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.a<=0)return false;if(p.ch)text(p.ch,p.x,p.y,p.r*1.3,typeof DC!=='undefined'?DC[+p.ch]:GOLD,{a:p.a});else{cx.globalAlpha=p.a;cx.fillStyle=p.c;cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fill();cx.globalAlpha=1;}return true;});
    N=NN;
  }
  fit();requestAnimationFrame(loop);
  return{ask:function(k,f){n=k;cb=f;askT=performance.now();hot=null;},show:show,tap:tap,next:next,size:function(k,now){n8=k;if(now)N=k;},stop:function(){stopped=true;if(song)song.stop();cv.remove();},get busy(){return !!A;},get waiting(){return wrongEnd;},xOf:function(v){var r=cv.getBoundingClientRect();return{x:r.left+ox+X(v)*s,y:r.top+oy+LY*s};}};
}
window.RootLine={open:open};
})();
