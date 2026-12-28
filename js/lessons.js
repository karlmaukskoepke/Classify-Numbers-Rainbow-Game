/* LESSONS: short predict-first lessons before a new kind of number. TEST ONLY: on with ?rd5=1&gallery=1.
   NumberLesson.open(id, done, {again:true}) : id = 'rootfrac' | 'cuberoot' | 'neither'. done() runs exactly once, after the overlay is gone.
   A lesson already seen on this computer returns at once, unless again:true. It never touches lives, score or streak.
   Each lesson: guess a VALUE (the wrong choices are real mistakes), then the animation answers, twice, then the rule.
   Every scene is a pure function of time, draw(t), so a click can jump to the finished picture. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('gallery')!=='1')return;

var GOLD='#ffd700',INK='#f4f4fb',BLUE='#6cb2ff',RED='#ff6166',REDFILL='#e2363d',GREEN='#35e39d',PINK='#ff8fae',DIM='#b9b9d6';
var RAINBOW=['#ff3b3b','#ff8c00','#ffe600','#7ed321','#22c55e','#06c9c9','#3b82f6','#a855f7','#f72585'];
var MONO='"Space Mono",monospace',SANS='Syne,sans-serif',HEAD='Orbitron,sans-serif';

// ── SAVED ── behind load/save, so it can move to a signed-in account later
var KEY='lessons-seen';
window.LessonProgress=window.LessonProgress||{
  load:function(){try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(e){return{};}},
  save:function(o){try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}}
};
if(P.get('fresh')==='1')window.LessonProgress.save({});

// ── DRAWING ── a 1600 × 900 page, scaled to fit
var cv,cx;
function clamp(k){return k<0?0:k>1?1:k;}
function ease(k){k=clamp(k);return k*k*(3-2*k);}
function prog(t,a,d){return ease((t-a)/d);}
function text(s,x,y,px,col,o){o=o||{};cx.save();cx.globalAlpha*=o.a==null?1:o.a;cx.font=(o.w||700)+' '+px+'px '+(o.f||SANS);if(o.max){var mw=cx.measureText(s).width;if(mw>o.max)cx.font=(o.w||700)+' '+px*o.max/mw+'px '+(o.f||SANS);}cx.textAlign=o.al||'center';cx.textBaseline='middle';cx.fillStyle=col;cx.fillText(s,x,y);var w=cx.measureText(s).width;cx.restore();return w;}
function slam(s,x,y,px,col,k,o){if(k<=0)return;if(x===1110){x=1135;o=Object.assign({max:820},o);}cx.save();cx.globalAlpha=clamp(k*2);cx.translate(x,y);var z=1+(1-ease(k))*0.5;cx.scale(z,z);text(s,0,0,px,col,o);cx.restore();}
function rr(x,y,w,h,r){cx.beginPath();cx.roundRect(x,y,w,h,r);}
function fracAt(a,b,x,y,px,ca,cb){text(a,x,y-px*0.6,px,ca,{f:MONO,w:700});text(b,x,y+px*0.62,px,cb,{f:MONO,w:700});cx.fillStyle=INK;cx.fillRect(x-px*0.42,y-2.5,px*0.84,5);}
function stamp(kind,k,y){
  if(k<=0)return;cx.save();cx.globalAlpha=clamp(k*2);cx.translate(800,y);var z=1+(1-ease(k))*0.8;cx.scale(z,z);cx.rotate(-0.028);
  cx.lineWidth=9;rr(-520,-58,1040,116,18);cx.fillStyle='rgba(6,5,16,0.75)';cx.fill();cx.strokeStyle=kind==='rat'?GREEN:'#f72585';cx.stroke();
  cx.font='900 88px '+HEAD;cx.textBaseline='middle';
  if(kind==='rat'){cx.textAlign='center';cx.fillStyle=GREEN;cx.fillText('RATIONAL',0,5);}
  else{var w='IRRATIONAL',tw=0,i;cx.textAlign='left';for(i=0;i<10;i++)tw+=cx.measureText(w[i]).width+6;var X=-tw/2;for(i=0;i<10;i++){cx.fillStyle=RAINBOW[i%9];cx.fillText(w[i],X,5);X+=cx.measureText(w[i]).width+6;}}
  cx.restore();
}
function digitsRun(s,x,y,px,t){ // the decimal keeps coming and runs off the page
  var n=Math.max(0,Math.min(s.length,Math.floor(t*16)));cx.save();cx.font='700 '+px+'px '+MONO;cx.textBaseline='middle';cx.textAlign='left';
  var w=cx.measureText('0').width;for(var i=0;i<n&&x+i*w<1640;i++){cx.fillStyle=i<2?INK:RAINBOW[(i-2)%9];cx.fillText(s[i],x+i*w,y);}cx.restore();
}
function tile(x,y,s,fill,a){cx.save();cx.globalAlpha*=a==null?1:a;cx.fillStyle=fill;cx.fillRect(x+2,y+2,s-4,s-4);cx.strokeStyle='#ffb3b6';cx.lineWidth=3;cx.strokeRect(x+2,y+2,s-4,s-4);cx.restore();}
function bracket(x1,y1,x2,y2,col,k){if(k<=0)return;cx.save();cx.globalAlpha=k;cx.strokeStyle=col;cx.lineWidth=6;cx.beginPath();cx.moveTo(x1,y1);cx.lineTo(x2,y2);if(y1===y2){cx.moveTo(x1,y1-13);cx.lineTo(x1,y1+13);cx.moveTo(x2,y1-13);cx.lineTo(x2,y1+13);}else{cx.moveTo(x1-13,y1);cx.lineTo(x1+13,y1);cx.moveTo(x1-13,y2);cx.lineTo(x1+13,y2);}cx.stroke();cx.restore();}

// The square that is 1 whole, cut in 9. X,Y = its corner, U = side of one ninth.
var X=150,Y=205,U=140;
function whole(t){
  cx.strokeStyle=INK;cx.lineWidth=6;cx.strokeRect(X,Y,3*U,3*U);
  var k=prog(t,0.5,0.6);if(k>0){cx.save();cx.globalAlpha=k*0.75;cx.setLineDash([9,9]);cx.lineWidth=3;cx.beginPath();for(var i=1;i<3;i++){cx.moveTo(X+i*U,Y);cx.lineTo(X+i*U,Y+3*U);cx.moveTo(X,Y+i*U);cx.lineTo(X+3*U,Y+i*U);}cx.stroke();cx.restore();}
  text('1 whole square',X+1.5*U,Y+3*U+40,32,DIM,{a:1-prog(t,2.6,0.4)});
}
function rootFrac1(t){ // √(4/9): four ninths close up into a 2 by 2 square
  text('√(4/9)',800,85,92,INK,{f:MONO,w:700});whole(t);
  var from=[[0,0],[2,0],[1,1],[0,2]],to=[[0,1],[1,1],[1,2],[0,2]]; // [col,row]
  to=[[0,1],[1,1],[0,2],[1,2]];from=[[0,0],[2,0],[0,2],[2,2]];
  for(var i=0;i<4;i++){var a=prog(t,1.2+i*0.18,0.3);if(a<=0)continue;var k=prog(t,3+i*0.12,0.7);tile(X+(from[i][0]+(to[i][0]-from[i][0])*k)*U,Y+(from[i][1]+(to[i][1]-from[i][1])*k)*U,U,REDFILL,a);}
  slam('4 of the 9 pieces: 4/9',1110,245,54,INK,prog(t,2,0.35));
  slam('They make a square!',1110,335,54,GOLD,prog(t,4.1,0.35));
  var b=prog(t,4.9,0.4);bracket(X,Y+3*U+30,X+2*U,Y+3*U+30,GOLD,b);
  if(b>0){text('side = ?',X+U,Y+3*U+72,38,GOLD,{a:b*(1-prog(t,5.8,0.2))});}
  var s=prog(t,5.8,0.4);if(s>0){cx.save();cx.globalAlpha=s;text('side = 2 of the 3 thirds',X+1.5*U,Y+3*U+72,34,GOLD);
    text('√(4/9) =',1010,465,62,INK,{f:MONO,w:700});fracAt('2','3',1235,465,62,BLUE,RED);cx.restore();}
  slam('2/3 × 2/3 = 4/9',1110,600,52,GREEN,prog(t,6.7,0.35),{f:MONO,w:700});
  stamp('rat',prog(t,7.5,0.35),805);
}
function rootFrac2(t){ // √(2/9): two ninths, cut corner to corner, make a tilted square
  text('√(2/9)',800,85,92,INK,{f:MONO,w:700});whole(t);
  var h=U/2,k=prog(t,3.4,1.1),cX=X+1.5*U,cY=Y+1.5*U;
  // tile 1 = col 0 row 0, tile 2 = col 2 row 0. Each is cut on one diagonal: 4 right triangles (legs U).
  // Together: a square whose sides are 4 cut lines, right angles meeting in the middle.
  var T=[[X,Y,0],[X+U,Y+U,2],[X+2*U,Y,0],[X+3*U,Y+U,2]]; // right-angle corner, quarter turns
  for(var i=0;i<4;i++){var a=prog(t,1.2+(i>>1)*0.25,0.3);if(a<=0)continue;
    var q=T[i][2],q2=[0,2,1,3][i],dq=q2-q;if(dq>2)dq-=4;
    cx.save();cx.globalAlpha=a;cx.translate(T[i][0]+(cX-T[i][0])*k,T[i][1]+(cY-T[i][1])*k);cx.rotate((q+dq*k)*Math.PI/2);
    cx.beginPath();cx.moveTo(0,0);cx.lineTo(U,0);cx.lineTo(0,U);cx.closePath();cx.fillStyle=REDFILL;cx.fill();cx.strokeStyle='#ffb3b6';cx.lineWidth=3;cx.lineJoin='round';
    cx.beginPath();cx.moveTo(U,0);cx.lineTo(0,0);cx.lineTo(0,U);cx.stroke();
    cx.globalAlpha=a*prog(t,2.5,0.3);cx.beginPath();cx.moveTo(U,0);cx.lineTo(0,U);cx.strokeStyle=GOLD;cx.lineWidth=5;cx.stroke();cx.restore();}
  slam('2 of the 9 pieces: 2/9',1110,245,54,INK,prog(t,1.8,0.35));
  slam('Cut them to make a square',1110,335,50,GOLD,prog(t,2.6,0.35));
  slam('Its side is a slanted cut.',1110,430,50,INK,prog(t,4.8,0.35));
  var s=prog(t,5.7,0.3);if(s>0){cx.save();cx.globalAlpha=s;text('√(2/9) =',700,560,54,INK,{f:MONO,w:700,al:'left'});cx.restore();}
  digitsRun('0.47140452079103168293389624140323',990,560,54,t-5.9);
  slam('No fraction is exactly this long.',1110,655,48,PINK,prog(t,7.6,0.35));
  stamp('irr',prog(t,8.4,0.35),805);
}
// Cubes: drawn back to front. c = side of one cube, corner at bottom front.
function cube(px,py,s,a,dy){var ux=s*0.866,uy=s*0.5;py-=dy||0;cx.save();cx.globalAlpha*=a;cx.lineWidth=2.5;cx.strokeStyle='#ffd3d4';cx.lineJoin='round';
  function f(p,col){cx.beginPath();p.forEach(function(q,i){i?cx.lineTo(q[0],q[1]):cx.moveTo(q[0],q[1]);});cx.closePath();cx.fillStyle=col;cx.fill();cx.stroke();}
  f([[px,py],[px-ux,py-uy],[px-ux,py-uy-s],[px,py-s]],'#c22a31');f([[px,py],[px+ux,py-uy],[px+ux,py-uy-s],[px,py-s]],'#96181f');f([[px,py-s],[px-ux,py-uy-s],[px,py-2*uy-s],[px+ux,py-uy-s]],'#ff7076');cx.restore();}
function stack(n,ox,oy,s,seen){ // n × n × n; seen(i) = [alpha, drop] for cube number i, bottom layer first
  var i=0;for(var z=0;z<n;z++)for(var a=n-1;a>=0;a--)for(var b=n-1;b>=0;b--){var v=seen(i++,z);if(v[0]>0)cube(ox+(a-b)*s*0.866,oy-(a+b)*s*0.5-z*s,s,v[0],v[1]);}
}
function cube1(t){ // ∛27
  text('∛27',800,85,92,INK,{f:MONO,w:700});
  var s=88,ox=400,oy=700;stack(3,ox,oy,s,function(i,z){var k=prog(t,0.5+z*1.1+(i%9)*0.07,0.25);return[k,(1-k)*90];});
  var n=Math.min(27,[0,1,2].reduce(function(m,z){return m+Math.max(0,Math.min(9,Math.floor((t-0.6-z*1.1)/0.07)));},0));
  if(t>0.6)text(n+' cubes',1110,215,60,INK);
  slam('They stack into one big cube.',1110,310,50,GOLD,prog(t,4,0.35));
  var b=prog(t,4.9,0.4);if(b>0){cx.save();cx.globalAlpha=b;cx.strokeStyle=GOLD;cx.lineWidth=7;cx.beginPath();cx.moveTo(ox+18,oy+14);cx.lineTo(ox+3*s*0.866+18,oy-1.5*s+14);cx.stroke();text('edge = 3',ox+1.5*s*0.866+110,oy-0.75*s+42,42,GOLD);cx.restore();}
  slam('Cube root: how long is the edge?',1110,410,46,INK,prog(t,5.5,0.35));
  slam('3 × 3 × 3 = 27',1110,520,60,GREEN,prog(t,6.3,0.35),{f:MONO,w:700});
  slam('∛27 = 3',1110,625,66,INK,prog(t,7,0.35),{f:MONO,w:700});
  stamp('rat',prog(t,7.8,0.35),805);
}
function cube2(t){ // ∛9: 8 make a cube, 1 is left over
  text('∛9',800,85,92,INK,{f:MONO,w:700});
  var s=92,ox=300,oy=640,k9=prog(t,1.7,0.3);
  stack(2,ox,oy,s,function(i){var k=prog(t,0.5+i*0.12,0.25);return[k,(1-k)*90];});
  cube(610,640,s,k9,(1-k9)*90);
  slam('8 make a cube.',290,700,38,DIM,prog(t,2.2,0.3));slam('1 left over!',610,700,38,GOLD,prog(t,2.7,0.3));
  slam('9 cubes',1110,205,60,INK,prog(t,1.9,0.3));
  slam('2 × 2 × 2 = 8',1040,300,52,INK,prog(t,3.2,0.35),{f:MONO,w:700});text('too small',1320,300,40,PINK,{al:'left',a:prog(t,3.5,0.3)});
  slam('3 × 3 × 3 = 27',1055,380,52,INK,prog(t,4.1,0.35),{f:MONO,w:700});text('too big',1320,380,40,PINK,{al:'left',a:prog(t,4.4,0.3)});
  slam('The edge is between 2 and 3.',1110,475,48,GOLD,prog(t,5.1,0.35));
  var d=prog(t,5.9,0.3);if(d>0)text('∛9 =',800,570,54,INK,{f:MONO,w:700,al:'left',a:d});
  digitsRun('2.08008382305190411453005682435788',965,570,54,t-6.1);
  slam('No fraction is exactly this long.',1110,660,46,PINK,prog(t,7.7,0.35));
  stamp('irr',prog(t,8.5,0.35),805);
}

// ── THE LESSONS ── no:[...] says why a wrong guess fails
var L={
  rootfrac:{title:'Roots of fractions',steps:[
    {n:'√(4/9)',ask:'What number times itself makes 4/9?',opts:['2/3','2/9','It’s irrational'],right:0,why:{1:'2/9 × 2/9 = 4/81, not 4/9.',2:'It looks irrational, but 2/3 × 2/3 is exactly 4/9.'},draw:rootFrac1,dur:8.2},
    {n:'√(2/9)',ask:'Now the top is 2. What is it?',opts:['1/9','1/3','It’s irrational'],right:2,why:{0:'1/9 × 1/9 = 1/81, not 2/9.',1:'1/3 × 1/3 = 1/9, not 2/9.'},draw:rootFrac2,dur:9.1}],
    rule:['<code>√(4/9) = 2/3</code> because 4 and 9 are BOTH perfect squares.','Simplify first! <code>√(2/8) = √(1/4) = 1/2</code>']},
  cuberoot:{title:'Cube roots',steps:[
    {n:'∛27',ask:'This is a cube root. What is it?',opts:['9','3','It’s irrational'],right:1,why:{0:'9 is 27 ÷ 3. But 9 × 9 × 9 = 729.',2:'27 is not a perfect square, but it is a perfect cube.'},draw:cube1,dur:8.5},
    {n:'∛9',ask:'<code>√9 = 3</code>. So what is <code>∛9</code>?',opts:['3','4.5','It’s irrational'],right:2,why:{0:'3 × 3 = 9, but 3 × 3 × 3 = 27.',1:'4.5 is half of 9. 4.5 × 4.5 × 4.5 is more than 91.'},draw:cube2,dur:9.2}],
    rule:['<code>√</code> is the side of a square.<br><code>∛</code> is the edge of a cube.','Perfect cubes: <code>1, 8, 27, 64, 125, 216</code>']},
  neither:{title:'Two strange ones',poison:true,steps:[
    {n:'√−4',ask:'What number times itself makes −4?',opts:['2','−2','Nothing works'],right:2,why:{0:'2 × 2 = 4, not −4.',1:'−2 × −2 = 4, not −4.'}},
    {n:'5/0',ask:'What number times 0 makes 5?',opts:['0','5','Nothing works'],right:2,why:{0:'0 × 0 = 0, not 5.',1:'5 × 0 = 0, not 5.'}}],
    rule:['The bin for these is NEITHER.','Careful! <code>−√4 = −2</code> and <code>0/5 = 0</code> are both rational.']}
};

// ── LOOK ──
var css=document.createElement('style');css.textContent=[
'.nl{position:fixed;inset:0;z-index:420;background:radial-gradient(ellipse at center,#18143a,#06050f);color:#f4f4fb;font-family:Syne,sans-serif;font-weight:700;user-select:none;-webkit-user-select:none;overflow:hidden;}',
'.nl *{box-sizing:border-box;}',
'.nl-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4vh;text-align:center;padding:2vh 4vw;}',
'.nl-k{font-size:min(4vh,2.8vw);color:#ffd700;border:2px solid currentColor;border-radius:999px;padding:0.15em 1em;}',
'.nl-n{font-family:"Space Mono",monospace;font-weight:700;font-size:min(22vh,15vw);line-height:1.05;}',
'.nl-q{font-size:min(6.4vh,4.2vw);line-height:1.15;}',
'.nl-o{display:flex;gap:2vw;justify-content:center;flex-wrap:wrap;}',
'.nl button{font-family:inherit;font-weight:700;color:#fff;background:#2a2360;border:3px solid #7a6cff;border-radius:20px;cursor:pointer;font-size:min(6vh,3.8vw);padding:0.4em 0.9em;min-width:4em;line-height:1.1;}',
'.nl button:hover,.nl button:focus-visible{background:#43389a;outline:none;}',
'.nl-free{font-size:min(3.6vh,2.5vw);color:#b9b9d6;}',
'.nl canvas{position:absolute;inset:0;width:100%;height:100%;cursor:pointer;}',
'.nl-foot{position:absolute;left:0;right:0;bottom:0.8vh;display:flex;align-items:center;justify-content:center;gap:2vw;font-size:min(3.8vh,2.3vw);line-height:1.15;padding:0 2vw;}',
'.nl-foot .w{color:#ff9fb4;}.nl-foot .g{color:#35e39d;}',
'.nl-foot button{font-size:1em;padding:0.18em 0.7em;border-radius:12px;min-width:0;white-space:nowrap;}.nl .nx{background:#ffd700;border-color:#ffd700;color:#14141f;}.nl .nx:hover{background:#ffe96b;}',
'.nl code{font-family:"Space Mono",monospace;font-weight:700;letter-spacing:-0.06em;white-space:nowrap;}.nl-r{font-size:min(7vh,4.5vw);line-height:1.25;max-width:88vw;}.nl-r.b{color:#ffd700;font-size:min(5.6vh,3.7vw);}'
].join('\n');document.head.appendChild(css);
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;}

// numbers in a sentence get the number font
function M(s){return/<code>/.test(s)?s:s.replace(/[−√∛(]*\d(?:[\d,.\/)]*[\d\/)])?(?:(?: [×÷=] |\/)[−√∛(]*\d(?:[\d,.\/)]*[\d\/)])?)*|−(?=\d)/g,'<code>$&</code>');}
// ── RUNNING ──
var S=null; // {id,L,i,done,root,raf,t0,t,manual}
function open(id,done,o){
  done=done||function(){};var l=L[id];
  if(!l||S)return done();
  if(window.LessonProgress.load()[id]&&!(o&&o.again))return done();
  S={id:id,L:l,i:0,done:done,guess:[],root:el('div','nl')};S.root.id='number-lesson';document.body.appendChild(S.root);ask();
}
function ask(){
  var q=S.L.steps[S.i];stop();
  S.root.innerHTML='<div class="nl-in"><div class="nl-k">'+S.L.title+' · '+(S.i+1)+' of '+S.L.steps.length+'</div><div class="nl-n">'+q.n+'</div><div class="nl-q">'+M(q.ask)+'</div><div class="nl-o"></div><div class="nl-free">Make your best guess. It costs nothing.</div></div>';
  var box=S.root.querySelector('.nl-o');q.opts.forEach(function(x,i){var b=el('button','',M(x));b.type='button';b.onclick=function(){pick(i);};box.appendChild(b);});
}
function line(){var q=S.L.steps[S.i],g=S.guess[S.i];return g===q.right?'<span class="g">You called it!</span>':'<span class="w">You said '+(q.opts[g]==='It’s irrational'?'irrational':M(q.opts[g]))+'. '+M(q.why[g])+'</span>';}
function pick(i){
  var q=S.L.steps[S.i];S.guess[S.i]=i;
  if(S.L.poison)return poison();
  play();
}
function poison(){ // the pictures belong to the castle: PoisonIntro (js/castle.js)
  var me=S,q=S.L.steps[S.i];
  S.root.style.display='none';
  function back(){if(S!==me)return;S.root.style.display='';S.root.innerHTML='<div class="nl-in"><div class="nl-n">'+q.n+'</div><div class="nl-q">'+line()+'</div><div class="nl-r b">'+M(S.i===0?'A number times itself is never negative.':'Anything times 0 is 0.')+'</div><div class="nl-o"><button type="button" class="nx">Click for next ▶</button></div></div>';S.root.querySelector('.nx').onclick=next;}
  if(!window.PoisonIntro)return back();
  window.PoisonIntro.open(back,{card:S.i+1});
}
function play(){
  stop();S.root.innerHTML='';cv=el('canvas');cx=cv.getContext('2d');S.root.appendChild(cv);
  var f=el('div','nl-foot','<span style="color:#9a9abf">click to see the whole picture</span>');S.root.appendChild(f);
  cv.onclick=function(){if(S.end)return;S.t=S.L.steps[S.i].dur;finishScene();paint();};
  S.end=false;S.t=0;S.last=performance.now();S.foot=f;loop(S.last);
}
function loop(now){if(!S)return;if(!S.manual){S.t+=Math.min(0.05,(now-S.last)/1000);S.last=now;paint();if(S.t>=S.L.steps[S.i].dur&&!S.end)finishScene();}if(!S.end)S.raf=requestAnimationFrame(loop);}
function paint(){
  var r=Math.min(window.devicePixelRatio||1,1.5),w=Math.round(innerWidth*r),h=Math.round(innerHeight*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  var z=Math.min(w/1600,h/960);cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,w,h);cx.setTransform(z,0,0,z,(w-1600*z)/2,(h-960*z)/2);S.L.steps[S.i].draw(S.t);
}
function finishScene(){
  S.end=true;if(window.DigitSong&&!S.manual)window.DigitSong.play(S.L.steps[S.i].n); // the number sings its answer
  S.foot.innerHTML=line()+'<button type="button" class="rp">↻ Again</button><button type="button" class="nx">Next ▶</button>';
  S.foot.querySelector('.rp').onclick=play;S.foot.querySelector('.nx').onclick=next;
}
function next(){
  if(window.DigitSong)window.DigitSong.stop();
  S.i++;if(S.i<S.L.steps.length)return ask();
  stop();S.root.innerHTML='<div class="nl-in"><div class="nl-k">Remember</div><div class="nl-r">'+S.L.rule[0]+'</div><div class="nl-r b">'+S.L.rule[1]+'</div><div class="nl-o"><button type="button" class="nx">Got it ▶</button></div></div>';
  S.root.querySelector('.nx').onclick=close;
}
function close(){
  var s=S,seen=window.LessonProgress.load();stop();seen[s.id]=1;window.LessonProgress.save(seen);s.root.remove();S=null;
  if(window.NumberGallery)window.NumberGallery.refresh();
  s.done();
}
function stop(){if(S&&S.raf)cancelAnimationFrame(S.raf);if(S)S.raf=null;}
window.addEventListener('resize',function(){if(S&&cv&&cv.isConnected)paint();});
window.addEventListener('keydown',function(e){ // Space or Enter = the yellow button, or the finished picture
  if(!S||S.root.style.display==='none')return;
  if(e.key!==' '&&e.key!=='Enter'){if(e.key!=='Tab')e.stopImmediatePropagation();return;}
  if(document.activeElement&&S.root.contains(document.activeElement)&&document.activeElement.tagName==='BUTTON'){e.stopImmediatePropagation();return;}
  e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  var b=S.root.querySelector('.nx');if(b)b.click();else if(cv&&cv.isConnected&&!S.end)cv.click();
},true);

window.NumberLesson={open:open,seen:function(id){return!!window.LessonProgress.load()[id];},get running(){return S?S.id:null;}};
window.__lessons={L:L,pick:function(i){pick(i);},next:function(){next();},get S(){return S;},frame:function(t){S.manual=true;S.t=t;paint();if(t>=S.L.steps[S.i].dur&&!S.end)finishScene();}};
var q=P.get('lesson');if(q)setTimeout(function(){open(q,function(){},{again:true});},400); // test link: &lesson=rootfrac
})();
