/* LESSONS: short predict-first lessons before a new kind of number. TEST ONLY: on with ?rd5=1&gallery=1.
   NumberLesson.open(id, done, {again:true}) : id = 'twofive' | 'rootfrac' | 'cuberoot' | 'neither' | 'negpow' | 'rootmult' | 'rootadd' (the last three belong to tier 4). done() runs exactly once, after the overlay is gone.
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
function radical(x,y,w,h,col){ // the root sign: x,y = top left of what is under the roof
  cx.save();cx.strokeStyle=col||INK;cx.lineWidth=Math.max(4,h*0.045);cx.lineJoin='round';cx.lineCap='round';var a=Math.min(h*0.42,46);
  cx.beginPath();cx.moveTo(x-a,y+h*0.6);cx.lineTo(x-a*0.72,y+h*0.52);cx.lineTo(x-a*0.38,y+h);cx.lineTo(x-2,y);cx.lineTo(x+w,y);cx.stroke();cx.restore();}
function rootOver(a,b,x,y,px,ca,cb){ // one root over the whole stacked fraction, centered on x
  var w=px*1.1;fracAt(a,b,x,y,px,ca,cb);radical(x-w/2,y-px*1.32,w,px*2.6);}
function rootEach(a,b,x,y,px,ca,cb){ // a root on the top and a root on the bottom
  [[a,y-px*0.78,ca],[b,y+px*0.78,cb]].forEach(function(r){text(r[0],x+px*0.2,r[1]+px*0.04,px,r[2],{f:MONO});radical(x-px*0.18,r[1]-px*0.55,px*0.78,px*1.02,r[2]);});cx.fillStyle=INK;cx.fillRect(x-px*0.75,y-2.5,px*1.5,5);}
function stamp(kind,k,y){
  if(k<=0)return;cx.save();cx.globalAlpha=clamp(k*2);cx.translate(800,y);var z=1+(1-ease(k))*0.8;cx.scale(z,z);cx.rotate(-0.028);
  cx.lineWidth=9;rr(-520,-58,1040,116,18);cx.fillStyle='rgba(6,5,16,0.75)';cx.fill();cx.strokeStyle=kind==='irr'?'#f72585':GREEN;cx.stroke();
  cx.font='900 88px '+HEAD;cx.textBaseline='middle';
  if(kind==='stops'||kind==='repeats'){cx.textAlign='center';cx.fillStyle=GREEN;cx.fillText(kind==='stops'?'IT STOPS':'IT REPEATS',0,5);}
  else if(kind==='rat'){cx.textAlign='center';cx.fillStyle=GREEN;cx.fillText('RATIONAL',0,5);}
  else{var w='IRRATIONAL',tw=0,i;cx.textAlign='left';for(i=0;i<10;i++)tw+=cx.measureText(w[i]).width+6;var X=-tw/2;for(i=0;i<10;i++){cx.fillStyle=RAINBOW[i%9];cx.fillText(w[i],X,5);X+=cx.measureText(w[i]).width+6;}}
  cx.restore();
}
function digitsRun(s,x,y,px,t,same){ // the decimal keeps coming and runs off the page
  var n=Math.max(0,Math.min(s.length,Math.floor(t*16)));cx.save();cx.font='700 '+px+'px '+MONO;cx.textBaseline='middle';cx.textAlign='left';
  var w=cx.measureText('0').width;for(var i=0;i<n&&x+i*w<1640;i++){cx.fillStyle=i<2?INK:same?(s[i]==='3'?'#ffe600':'#a855f7'):RAINBOW[(i-2)%9];cx.fillText(s[i],x+i*w,y);}cx.restore();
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
  rootOver('4','9',800,92,62,INK,INK);whole(t);
  var from=[[0,0],[2,0],[1,1],[0,2]],to=[[0,1],[1,1],[1,2],[0,2]]; // [col,row]
  to=[[0,1],[1,1],[0,2],[1,2]];from=[[0,0],[2,0],[0,2],[2,2]];
  for(var i=0;i<4;i++){var a=prog(t,1.2+i*0.18,0.3);if(a<=0)continue;var k=prog(t,3+i*0.12,0.7);tile(X+(from[i][0]+(to[i][0]-from[i][0])*k)*U,Y+(from[i][1]+(to[i][1]-from[i][1])*k)*U,U,REDFILL,a);}
  slam('4 of the 9 pieces: 4/9',1110,245,54,INK,prog(t,2,0.35));
  slam('They make a square!',1110,335,54,GOLD,prog(t,4.1,0.35));
  var b=prog(t,4.9,0.4);bracket(X,Y+3*U+30,X+2*U,Y+3*U+30,GOLD,b);
  if(b>0){text('side = ?',X+U,Y+3*U+72,38,GOLD,{a:b*(1-prog(t,5.8,0.2))});}
  var s=prog(t,5.8,0.4);if(s>0){cx.save();cx.globalAlpha=s;text('side = 2 of the 3 thirds',X+1.5*U,Y+3*U+72,34,GOLD);
cx.restore();}
  var e1=prog(t,6.3,0.3),e2=prog(t,7,0.3);
  if(s>0){cx.save();cx.globalAlpha=s;rootOver('4','9',900,480,54,BLUE,RED);cx.restore();}
  if(e1>0){cx.save();cx.globalAlpha=e1;text('=',1000,480,58,INK,{f:MONO});rootEach('4','9',1110,480,50,BLUE,RED);cx.restore();}
  if(e2>0){cx.save();cx.globalAlpha=e2;text('=',1225,480,58,INK,{f:MONO});fracAt('2','3',1310,480,58,BLUE,RED);cx.restore();}
  slam('2/3 × 2/3 = 4/9',1110,635,52,GREEN,prog(t,7.8,0.35),{f:MONO,w:700});
  stamp('rat',prog(t,8.6,0.35),805);
}
function rootFrac2(t){ // √(2/9): two ninths, cut corner to corner, make a tilted square. Then it turns and slides into the corner to be measured.
  rootOver('2','9',800,92,62,INK,INK);whole(t);
  var k=prog(t,3.2,1.1),cX=X+1.5*U,cY=Y+1.5*U,side=U*Math.SQRT2,tn=prog(t,5.1,0.8),sl=prog(t,6.1,0.9);
  // tile 1 = col 0 row 0, tile 2 = col 2 row 0. Each is cut on one diagonal: 4 right triangles (legs U).
  // Together: a square whose sides are 4 cut lines, right angles meeting in the middle.
  var T=[[X,Y,0],[X+U,Y+U,2],[X+2*U,Y,0],[X+3*U,Y+U,2]]; // right-angle corner, quarter turns
  cx.save();cx.translate(cX+(X+side/2-cX)*sl,cY+(Y+3*U-side/2-cY)*sl);cx.rotate(tn*Math.PI/4);cx.translate(-cX,-cY);
  for(var i=0;i<4;i++){var a=prog(t,1.2+(i>>1)*0.25,0.3);if(a<=0)continue;
    var q=T[i][2],q2=[0,2,1,3][i],dq=q2-q;if(dq>2)dq-=4;
    cx.save();cx.globalAlpha=a;cx.translate(T[i][0]+(cX-T[i][0])*k,T[i][1]+(cY-T[i][1])*k);cx.rotate((q+dq*k)*Math.PI/2);
    cx.beginPath();cx.moveTo(0,0);cx.lineTo(U,0);cx.lineTo(0,U);cx.closePath();cx.fillStyle=REDFILL;cx.fill();cx.strokeStyle='#ffb3b6';cx.lineWidth=3;cx.lineJoin='round';
    cx.beginPath();cx.moveTo(U,0);cx.lineTo(0,0);cx.lineTo(0,U);cx.stroke();
    cx.globalAlpha=a*prog(t,2.5,0.3);cx.beginPath();cx.moveTo(U,0);cx.lineTo(0,U);cx.strokeStyle=GOLD;cx.lineWidth=5;cx.stroke();cx.restore();}
  cx.restore();
  var m=prog(t,7.2,0.4),B=Y+3*U;
  if(m>0){cx.save();cx.globalAlpha=m;cx.strokeStyle=INK;cx.lineWidth=5;[1,2].forEach(function(j){cx.beginPath();cx.moveTo(X+j*U,B-24);cx.lineTo(X+j*U,B+24);cx.stroke();fracAt(''+j,'3',X+j*U+(j===1?-22:22),B+72,34,BLUE,RED);});
    cx.strokeStyle=GOLD;cx.setLineDash([10,8]);cx.beginPath();cx.moveTo(X+side,B-side-24);cx.lineTo(X+side,B+34);cx.stroke();cx.setLineDash([]);cx.fillStyle=GOLD;cx.beginPath();cx.moveTo(X+side,B+34);cx.lineTo(X+side-11,B+54);cx.lineTo(X+side+11,B+54);cx.fill();cx.restore();}
  slam('2 of the 9 pieces: 2/9',1110,240,52,INK,prog(t,1.8,0.35));
  slam('Cut them to make a square',1110,322,50,GOLD,prog(t,2.6,0.35));
  slam('Turn it. Slide it to the corner.',1110,404,46,INK,prog(t,5.1,0.35));
  slam('Its side stops between the thirds!',1110,486,46,GOLD,prog(t,7.6,0.35));
  var s=prog(t,8.8,0.3);if(s>0){cx.save();cx.globalAlpha=s;rootOver('2','9',850,580,38,BLUE,RED);text('=',925,580,50,INK,{f:MONO});cx.restore();}
  digitsRun('0.47140452079103168293389624140323',990,580,50,t-9);
  slam('Smaller pieces never line up either.',1110,668,44,PINK,prog(t,10.6,0.35));
  stamp('irr',prog(t,11.6,0.35),805);
}
// Why some fractions stop: a decimal is made of 10s, and every 10 is a 2 and a 5.
function chip(s,x,y,col,a){if(a<=0)return;cx.save();cx.globalAlpha*=a;rr(x-46,y-46,92,92,18);cx.fillStyle=col;cx.fill();text(s,x,y+3,62,'#14141f',{f:MONO});cx.restore();}
function ten(x,y,k){if(k<=0)return;cx.save();cx.globalAlpha=k;cx.strokeStyle=GREEN;cx.lineWidth=6;rr(x-60,y-62,120,234,24);cx.stroke();text('10',x,y+222,58,GREEN,{f:MONO});cx.restore();}
function two5a(t){ // 3/8
  fracAt('3','8',800,92,62,BLUE,RED);
  slam('Decimals count in 10s, 100s, 1000s.',800,235,50,INK,prog(t,0.4,0.35),{max:1400});
  slam('Every 10 is a 2 and a 5.',800,305,50,GOLD,prog(t,1.4,0.35),{max:1400});
  var a=prog(t,2.6,0.3),Y0=430;text('8 =',150,Y0+3,62,INK,{f:MONO,a:a});
  [0,1,2].forEach(function(i){var x=300+i*160,f=prog(t,4+i*0.35,0.6);if(i)text('×',x-80,Y0+3,50,INK,{f:MONO,a:a});chip('2',x,Y0,BLUE,a);chip('5',x+(1-f)*60,Y0+110+(1-f)*230,GOLD,f);ten(x,Y0,prog(t,5.4+i*0.25,0.3));});
  slam('8 is three 2s.',1160,410,48,BLUE,prog(t,3,0.35));
  slam('Give each 2 a 5: that’s × 125',1135,480,46,GOLD,prog(t,4.6,0.35),{max:800});
  var e=prog(t,6.8,0.4);if(e>0){cx.save();cx.globalAlpha=e;fracAt('3 × 125','8 × 125',950,610,46,INK,INK);cx.fillRect(850,607.5,200,5);cx.fillRect(845,607.5,210,5);text('=',1115,610,54,INK,{f:MONO});fracAt('375','1000',1215,610,50,BLUE,RED);cx.fillRect(1150,607.5,130,5);cx.restore();}
  slam('= 0.375',1420,612,54,GREEN,prog(t,8,0.35),{f:MONO});
  stamp('stops',prog(t,9,0.35),805);
}
function two5b(t){ // 5/6
  fracAt('5','6',800,92,62,BLUE,RED);
  var a=prog(t,0.5,0.3),f=prog(t,1.6,0.6),Y0=300;text('6 =',150,Y0+3,62,INK,{f:MONO,a:a});chip('2',300,Y0,BLUE,a);text('×',380,Y0+3,50,INK,{f:MONO,a:a});chip('3',460+(t>2.6&&t<3.4?Math.sin(t*40)*6:0),Y0,PINK,a);
  chip('5',300+(1-f)*60,Y0+110+(1-f)*230,GOLD,f);ten(300,Y0,prog(t,2.2,0.3));text('?',460,Y0+114,92,PINK,{f:MONO,a:prog(t,2.6,0.3)});
  slam('The 2 found its 5.',1110,215,48,INK,prog(t,1.9,0.35));slam('Can the 3 make a 10?',1110,290,50,PINK,prog(t,3,0.35));
  [['3 × 3 = 9','10'],['3 × 33 = 99','100'],['3 × 333 = 999','1000']].forEach(function(r,i){var k=prog(t,4+i*1.1,0.35);if(k<=0)return;var y=385+i*76;text(r[0],1060,y,50,INK,{f:MONO,al:'right',a:k});text('1 short of '+r[1],1100,y,42,GOLD,{al:'left',a:k});});
  slam('Always 1 left over, so it goes around again.',900,618,46,GOLD,prog(t,7.5,0.35),{max:1300});
  var d=prog(t,8.5,0.3);if(d>0)text('5/6 =',330,692,52,INK,{f:MONO,al:'left',a:d});digitsRun('0.8333333333333333333333333333333333',520,692,52,t-8.7,true);
  stamp('repeats',prog(t,10,0.35),808);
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

// ── TIER 4 ── a line of math, word by word: √20 gets a roof, 2^−2 a raised power, 1|4 a tall fraction, (1|4)^−1 both. x = middle, or the left end with al:'left'
function math(s,x,y,px,col,k,o){
  if(k<=0)return;o=o||{};cx.save();cx.globalAlpha*=clamp(k*2);cx.font='700 '+px+'px '+MONO;var c=cx.measureText('0').width,gap=c*0.55;
  var W=s.split(' ').map(function(w){var m=w.match(/^(\(?)([^|^()]+)\|([^|^()]+)(\)?)(?:\^(.+))?$/),q;
    if(m){q=Math.max(m[2].length,m[3].length)*c;return{f:m,b:q+c*0.2,w:q+c*0.2+(m[1]?1.3*c:0)+(m[5]?m[5].length*c*0.6:0)};}
    if(m=w.match(/^(\d*)√(\d+)$/))return{r:m,w:(m[1].length+m[2].length+0.75)*c};
    if(m=w.match(/^(.+)\^(.+)$/))return{p:m,w:m[1].length*c+m[2].length*c*0.62};
    return{t:w,w:w.length*c};});
  var tw=W.reduce(function(a,w){return a+w.w;},0)+gap*(W.length-1),X=o.al==='left'?x:x-tw/2,z=o.al==='left'?1:1+(1-ease(k))*0.3;
  if(z!==1){cx.translate(x,y);cx.scale(z,z);cx.translate(-x,-y);}
  function T(t,X,Y,p){text(t,X,Y,p||px,col,{f:MONO,al:'left'});}
  W.forEach(function(w){
    if(w.f){var a=X;if(w.f[1]){text('(',a+c*0.25,y,px*1.9,col,{f:MONO,w:400});a+=c*0.65;}text(w.f[2],a+w.b/2,y-px*0.56,px*0.95,col,{f:MONO});text(w.f[3],a+w.b/2,y+px*0.6,px*0.95,col,{f:MONO});cx.fillStyle=col;cx.fillRect(a,y-2.5,w.b,5);a+=w.b;if(w.f[4]){text(')',a+c*0.35,y,px*1.9,col,{f:MONO,w:400});a+=c*0.75;}if(w.f[5])T(w.f[5],a,y-px*0.85,px*0.62);}
    else if(w.r){if(w.r[1])T(w.r[1],X,y);var rx=X+(w.r[1].length+0.68)*c;T(w.r[2],rx,y);radical(rx-c*0.02,y-px*0.5,w.r[2].length*c+c*0.08,px*0.88,col);}
    else if(w.p){T(w.p[1],X,y);T(w.p[2],X+w.p[1].length*c,y-px*0.36,px*0.62);}
    else T(w.t,X,y);
    X+=w.w+gap;});
  cx.restore();return tw;
}
function box(x,y,w,h,fill,a){if(a<=0)return;cx.save();cx.globalAlpha*=a;cx.fillStyle=fill;cx.fillRect(x+2,y+2,w-4,h-4);cx.strokeStyle='rgba(255,255,255,0.75)';cx.lineWidth=3;cx.strokeRect(x+2,y+2,w-4,h-4);cx.restore();}
function neg1(t){ // 2^-2: half as much with every step down. The bars shrink toward 0 and never cross it.
  var u=92,x0=500,rows=[['2^3','8',8,0.4],['2^2','4',4,1.1],['2^1','2',2,1.8],['2^0','1',1,3.9,3.1],['2^−1','1|2',0.5,5.7,4.9],['2^−2','1|4',0.25,7.2,6.6]];
  cx.save();cx.globalAlpha=0.45;cx.fillStyle=INK;cx.fillRect(x0-3,52,4,588);cx.restore();
  rows.forEach(function(r,i){var y=100+i*100,a=prog(t,r[4]||r[3],0.35),k=prog(t,r[3],0.45);if(a<=0)return;
    math(r[0],150,y,58,i>3?GOLD:INK,a,{al:'left'});math('=',300,y,54,INK,a);if(k>0)math(r[1],400,y,i>3?42:60,i>3?GOLD:INK,k);else text('?',400,y,62,PINK,{f:MONO,a:a});
    if(k>0){var w=r[2]*u;for(var j=0;j<Math.ceil(r[2]);j++)box(x0+j*u,y-33,Math.min(u,(r[2]-j)*u)*k,66,i>3?GOLD:BLUE,1);}
    var h=prog(t,i<3?2.7+i*0.15:r[3],0.3);if(i&&h>0){cx.save();cx.globalAlpha=h;cx.strokeStyle=GREEN;cx.lineWidth=6;cx.lineCap='round';cx.beginPath();cx.moveTo(1290,y-92);cx.quadraticCurveTo(1350,y-50,1290,y-8);cx.moveTo(1312,y-10);cx.lineTo(1290,y-8);cx.lineTo(1294,y-30);cx.stroke();text('÷ 2',1420,y-48,48,GREEN,{f:MONO});cx.restore();}
  });
  slam('It gets tiny, but it never goes below 0.',800,672,46,GOLD,prog(t,8,0.35),{max:1300});
  var e=prog(t,8.9,0.35);if(e>0){math('2^−2 =',590,765,56,INK,e);cx.save();cx.globalAlpha=e;text('1',760,731,54,INK,{f:MONO});cx.fillStyle=INK;cx.fillRect(712,762,96,5);cx.restore();math('2^2',760,804,54,INK,e);math('= 1|4',912,765,56,GREEN,e);}
  if(t>9.6){cx.save();cx.translate(1290-800*0.52,765-805*0.52);cx.scale(0.52,0.52);stamp('rat',prog(t,9.8,0.35),805);cx.restore();}
}
function neg2(t){ // (1/4)^-1: how many fourths make 1?
  math('(1|4)^−1',800,92,60,INK,1);
  slam('A power of −1 means 1 ÷ the number.',800,205,48,GOLD,prog(t,0.6,0.35),{max:1300});
  math('1 ÷ 1|4',800,300,52,INK,prog(t,1.6,0.35));
  var x=400,w=800,y=385;cx.save();cx.globalAlpha=prog(t,2.3,0.3);cx.strokeStyle=INK;cx.lineWidth=6;cx.strokeRect(x,y,w,110);cx.restore();text('1 whole',x-120,y+55,42,DIM,{a:prog(t,2.3,0.3)});
  for(var i=0;i<4;i++){var k=prog(t,(i?4:2.9)+i*0.3,0.4);if(k<=0)continue;box(x+i*200,y-(1-k)*90,200,110,BLUE,k);cx.save();cx.globalAlpha=k;cx.fillStyle='#14141f';text('1',x+i*200+100,y+30-(1-k)*90,40,'#14141f',{f:MONO});cx.fillRect(x+i*200+80,y+53-(1-k)*90,40,4);text('4',x+i*200+100,y+82-(1-k)*90,40,'#14141f',{f:MONO});cx.restore();}
  slam('Four 1/4s make 1.',800,548,48,INK,prog(t,5.3,0.35));
  math('(1|4)^−1 = 4',520,645,54,GREEN,prog(t,6.1,0.35));slam('It flipped!',1070,645,60,GOLD,prog(t,6.8,0.35));
  stamp('rat',prog(t,7.8,0.35),800);
}
function sq5(x,y,s,n,m,a,lab,col){for(var i=0;i<n;i++)for(var j=0;j<m;j++){box(x+i*s,y+j*s,s,s,col||BLUE,a);if(a>0)text(lab,x+i*s+s/2,y+j*s+s/2+3,s*0.4,'#14141f',{f:MONO,a:a});}}
function mul1(t){ // √5 × √20: a rectangle made of two squares of area 5
  math('√5 × √20',800,80,72,INK,1);var s=150,X=190,Y=200,a=prog(t,0.4,0.35),b=prog(t,1.5,0.4),g=prog(t,4.2,0.9),i,j;
  sq5(X,Y+s,s,1,1,a,'5');
  if(b>0){[[1,1],[0,0],[1,0]].forEach(function(q){sq5(X+q[0]*s,Y+q[1]*s,s,1,1,b,'5');});}
  slam('Area 5, so its side is √5.',X+s,Y+2*s+110,36,DIM,prog(t,0.7,0.3)*(1-prog(t,1.4,0.2)));
  slam('4 of them: area 20. So its side is √20.',X+s+90,Y+2*s+110,38,INK,prog(t,1.9,0.3),{max:640});
  var c=prog(t,2.4,0.3);bracket(X,Y+2*s+24,X+2*s,Y+2*s+24,GOLD,c);if(c>0)math('√20',X+s,Y+2*s+60,40,GOLD,c);
  var d=prog(t,3.5,0.3);if(d>0){math('√5',X-60,Y+1.5*s,38,GOLD,d);math('√5',X-60,Y+0.5*s,38,GOLD,d);}
  if(g>0){var x=X+(960-X)*g,y=Y+s+(230-Y-s)*g;sq5(x,y,s,2,1,1,'5',GOLD);var l=prog(t,5.1,0.3);math('√5',x-62,y+s/2,42,INK,l);math('√20',x+s,y-42,42,INK,l);}
  slam('5 + 5 = 10',1110,450,58,GREEN,prog(t,6.2,0.35),{f:MONO});
  slam('Shortcut: multiply under the root.',1110,545,40,GOLD,prog(t,7.2,0.35));
  math('√5 × √20 = √100 = 10',1130,630,46,INK,prog(t,7.8,0.35));
  stamp('rat',prog(t,8.8,0.35),805);
}
function mul2(t){ // √32 ÷ √2: how many √2s fit along √32?
  math('√32 ÷ √2',800,80,72,INK,1);var s=100,X=230,Y=175,n=Math.max(0,Math.min(16,Math.floor((t-1.3)/0.1)+1)),i;
  sq5(X,Y+3*s,s,1,1,prog(t,0.4,0.3),'2');if(t>1.3)for(i=0;i<n;i++)sq5(X+(i%4)*s,Y+(3-(i>>2))*s,s,1,1,1,'2');
  slam('Area 2, so its side is √2.',1110,230,46,INK,prog(t,0.7,0.35));
  slam('16 of them: area 32.',1110,310,46,INK,prog(t,3,0.35));
  var c=prog(t,3.4,0.3);bracket(X,Y+4*s+28,X+4*s,Y+4*s+28,GOLD,c);if(c>0)math('√32',X+2*s,Y+4*s+70,46,GOLD,c);
  for(i=0;i<4;i++){var k=prog(t,4.3+i*0.35,0.3);if(k>0){cx.save();cx.globalAlpha=k;cx.fillStyle=GOLD;cx.fillRect(X+i*s+3,Y+3*s+3,s-6,s-6);cx.restore();text(''+(i+1),X+i*s+s/2,Y+3*s+s/2+3,56,'#14141f',{f:MONO,a:k});}}
  slam('Four √2s fit. So it’s 4.',1110,410,50,GREEN,prog(t,5.8,0.35));
  slam('Shortcut: divide under the root.',1110,520,40,GOLD,prog(t,6.9,0.35));
  math('√32 ÷ √2 = √16 = 4',1130,605,46,INK,prog(t,7.5,0.35));
  stamp('rat',prog(t,8.5,0.35),805);
}
function grid(x,y,n,s,col,a){for(var i=0;i<n*n;i++)if(a*n*n>i)box(x+(i%n)*s,y-s-((i/n)|0)*s,s,s,col,1);}
function add1(t){ // √36 + √64 is not √100
  math('√36 + √64',800,80,72,INK,1);var s=33,X=130,B=470,a=prog(t,0.4,0.7),b=prog(t,1.4,0.8),l=prog(t,3.7,0.4),c=prog(t,5.4,0.9);
  grid(X,B,6,s,BLUE,a);grid(X+6*s,B,8,s,'#ff9f43',b);
  text('36',X+3*s,B-6*s-34,44,BLUE,{f:MONO,a:prog(t,1,0.3)});text('64',X+10*s,B-8*s-34,44,'#ff9f43',{f:MONO,a:prog(t,2.1,0.3)});
  bracket(X,B+26,X+6*s-3,B+26,BLUE,prog(t,2.5,0.3));bracket(X+6*s+3,B+26,X+14*s,B+26,'#ff9f43',prog(t,2.5,0.3));
  text('6',X+3*s,B+66,50,BLUE,{f:MONO,a:l});text('8',X+10*s,B+66,50,'#ff9f43',{f:MONO,a:l});text('+',X+6*s,B+66,50,INK,{f:MONO,a:l});
  slam('6 + 8 = 14',X+7*s,B+140,58,GREEN,prog(t,4.3,0.35),{f:MONO});
  if(c>0){grid(1000,B,10,s,PINK,c);text('100',1000+5*s,B-10*s-32,44,PINK,{f:MONO,a:c});var d=prog(t,6.4,0.3);bracket(1000,B+26,1000+10*s,B+26,PINK,d);text('only 10',1000+5*s,B+66,46,PINK,{a:d});
    slam('Add first? You get one bigger square.',1000+5*s,B+140,38,PINK,prog(t,6.9,0.35),{max:780});}
  slam('Root first. Then add.',800,695,54,GOLD,prog(t,7.9,0.35));
  stamp('rat',prog(t,8.8,0.35),805);
}
function add2(t){ // √2 + √18: the same length, 4 times
  math('√2 + √18',800,80,72,INK,1);var s=100,X=150,B=500,a=prog(t,0.4,0.3),b=prog(t,1.4,0.6),i,j;
  sq5(X,B-s,s,1,1,a,'2');for(i=0;i<9;i++)sq5(X+200+(i%3)*s,B-s-((i/3)|0)*s,s,1,1,clamp(b*9-i),'2','#ff9f43');
  math('√2',X+50,B+48,42,BLUE,prog(t,0.9,0.3));bracket(X+200,B+22,X+500,B+22,'#ff9f43',prog(t,2.3,0.3));math('√18',X+350,B+60,42,'#ff9f43',prog(t,2.3,0.3));
  slam('Area 2. Side √2.',1110,200,46,INK,prog(t,0.7,0.3));slam('9 of them: area 18. Side √18.',1110,275,46,INK,prog(t,2,0.35));
  slam('√18 is three √2s.',1110,350,48,GOLD,prog(t,3.6,0.35));
  for(i=0;i<4;i++){var k=prog(t,4.4+i*0.35,0.4);if(k<=0)continue;var x=900+i*140,y=440;box(x,y+(1-k)*50,140,62,i?'#ff9f43':BLUE,k);math('√2',x+70,y+32+(1-k)*50,36,'#14141f',k);}
  math('√2 + √18 = 4√2',1165,575,52,INK,prog(t,6,0.35));
  var d=prog(t,7,0.3);if(d>0)math('4√2 =',420,680,50,INK,d,{al:'left'});digitsRun('5.65685424949238019520675489683879',650,680,50,t-7.2);
  stamp('irr',prog(t,8.8,0.35),805);
}

// ── THE LESSONS ── no:[...] says why a wrong guess fails
var L={
  twofive:{title:'Why some fractions stop',steps:[
    {n:'3/8',ask:'What will the decimal for 3/8 do?',opts:['Stop','Repeat','Never settle'],right:0,why:{1:'It stops at 3 digits: 0.375. Here is why.',2:'A fraction never does that. It stops or it repeats.'},stops:[{t:3.6,pic:1,q:'How many 5s turn these 2s into 10s?',o:['1','3','5'],r:1,w:['Each 2 needs its own 5.','','One 5 for each 2.']},{t:6.6,q:'10 × 10 × 10 = ?',o:['30','100','1000'],r:2,w:['That’s 10 + 10 + 10.','That’s only two 10s.','']}],draw:two5a,dur:9.7},
    {n:'5/6',ask:'Now 5/6. Remember, 6 = 2 × 3.',opts:['Stops: 6 is even','Repeats: the 3','Stops: 5 is on top'],right:1,brief:1,why:{0:'6 is even, but it also has a 3.',2:'The bottom decides, not the top.'},stops:[{t:3.8,q:'3 times which whole number is 10?',o:['3','4','None'],r:2,w:['3 × 3 = 9. One short.','3 × 4 = 12. Too big.','']},{t:7.3,q:'Will 3 ever hit a 10, 100, 1000…?',o:['Yes, later','No, always 1 short'],r:1,w:['3 × 3333 = 9999. Still 1 short.','']}],draw:two5b,dur:10.8}],
    rule:['Only <code>2</code>s and <code>5</code>s on the bottom? It stops.<br>Anything else down there? It repeats.','Simplify first! <code>3/12 = 1/4</code>, so it stops.']},
  rootfrac:{title:'Roots of fractions',steps:[
    {n:'√(4/9)',ask:'What number times itself makes 4/9?',opts:['2/3','2/9','It’s irrational'],right:0,why:{1:'2/9 × 2/9 = 4/81, not 4/9.',2:'It looks irrational, but 2/3 × 2/3 is exactly 4/9.'},stops:[{side:1,t:4.8,q:'How many thirds long is one side?',o:['2','3','4'],r:0,w:['','The whole side is 3 thirds. Look at the red.','4 is how many pieces there are.']},{side:1,t:6.9,q:'So what is √4 over √9?',o:['4/9','2/3','2/9'],r:1,w:['Take the root of each: √4 = 2 and √9 = 3.','','Both parts get a root: √9 = 3.']}],draw:rootFrac1,dur:9.3},
    {n:'√(2/9)',ask:'Now the top is 2. What is it?',opts:['1/9','1/3','It’s irrational'],right:2,why:{0:'1/9 × 1/9 = 1/81, not 2/9.',1:'1/3 × 1/3 = 1/9, not 2/9.'},stops:[{side:1,t:4.6,q:'This red square’s area is…',o:['1/9','2/9','4/9'],r:1,w:['It’s made of 2 pieces.','','It’s made of 2 pieces, cut up.']},{side:1,t:7.5,q:'Where does its side stop?',o:['At 1/3','Between them','At 2/3'],r:1,w:['Look at the gold arrow. It’s past 1/3.','','Look at the gold arrow. It’s not that far.']}],draw:rootFrac2,dur:12.3}],
    rule:['~4/9~ = ^2/3^ because 4 and 9 are BOTH perfect squares.','Simplify first! ~2/8~ = ~1/4~ = ^1/2^']},
  cuberoot:{title:'Cube roots',steps:[
    {n:'∛27',ask:'This is a cube root. What is it?',opts:['9','3','It’s irrational'],right:1,why:{0:'9 is 27 ÷ 3. But 9 × 9 × 9 = 729.',2:'27 is not a perfect square, but it is a perfect cube.'},stops:[{t:4.7,q:'How many small cubes long is the edge?',o:['3','9','27'],r:0,w:['','9 is one whole layer.','27 is all of them.']}],draw:cube1,dur:8.5},
    {n:'∛9',ask:'<code>√9 = 3</code>. So what is <code>∛9</code>?',opts:['3','4.5','It’s irrational'],right:2,why:{0:'3 × 3 = 9, but 3 × 3 × 3 = 27.',1:'4.5 is half of 9. 4.5 × 4.5 × 4.5 is more than 91.'},stops:[{side:1,t:3.9,q:'How many cubes does the next big cube need?',o:['12','16','27'],r:2,w:['It’s 3 long, 3 wide and 3 tall.','That’s 4 × 4. A cube is 3 × 3 × 3.','']}],draw:cube2,dur:9.2}],
    rule:['<code>√</code> is the side of a square.<br><code>∛</code> is the edge of a cube.','Perfect cubes: <code>1, 8, 27, 64, 125, 216</code>']},
  neither:{title:'Two strange ones',strange:true,steps:[
    {n:'√−4',card:1,ask:'What number times itself makes −4?',opts:['2','−2','Nothing works'],right:2,why:{0:'2 × 2 = 4, not −4.',1:'−2 × −2 = 4, not −4.'}},
    {n:'12/3',plain:'<span class="nl-ch"><b>3</b>+<b>3</b>+<b>3</b>+<b>3</b> = 12</span>',say:'Four 3s make 12, so 12/3 = 4.',ask:'One you know. How many 3s make 12?',opts:['3','4','36'],right:1,why:{0:'Three 3s make 9.',2:'36 is 12 × 3.'}},
    {n:'5/0',card:2,ask:'Same question. How many 0s make 5?',opts:['0','5','No number of them'],right:2,why:{0:'No 0s at all is 0, not 5.',1:'0 + 0 + 0 + 0 + 0 = 0, not 5.'}}],
    rule:['√−4 is not real. 5/0 is undefined.<br>Not rational, not irrational: NEITHER.','Careful! <code>−√4 = −2</code> and <code>0/5 = 0</code> are both rational.']},
  negpow:{title:'Negative powers',top:true,steps:[
    {n:'2⁻²',song:'1/4',ask:'2² is 4. What is 2⁻²?',opts:['−4','1/4','0'],right:1,why:{0:'Only the power is negative.',2:'Close to 0, but there’s still something left.'},stops:[{t:2.6,q:'What happens on every step down?',o:['− 2','÷ 2','× 2'],r:1,w:['8 − 2 = 6, not 4.','','That’s going up.']},{t:3.8,q:'One more step. What is 2⁰?',o:['0','1','2'],r:1,w:['2 ÷ 2 isn’t 0.','','That’s 2¹. Take one more step.']},{t:5.6,q:'Another step: 1 ÷ 2 = ?',o:['−1','0','1/2'],r:2,w:['That’s taking away 2. We’re dividing.','Half of something isn’t nothing.','']}],draw:neg1,dur:10.4},
    {n:'(^1/4^)⁻¹',song:'4',ask:'2⁻¹ is 1/2. So what is this one?',opts:['4','−1/4','1/8'],right:0,why:{1:'Only the power is negative.',2:'That’s half of 1/4. This is 1 ÷ 1/4.'},stops:[{t:3.8,q:'How many 1/4s fit in 1?',o:['1/4','1','4'],r:2,w:['Count the pieces: 1/4 + 1/4 + …','One 1/4 doesn’t fill the bar.','']}],draw:neg2,dur:8.4},
    {n:'(√6)⁻¹',ask:'Now flip an irrational number: 1/√6.',opts:['It turns rational','Still irrational'],right:1,why:{0:'It looks like a fraction, but √6 is not a whole number.'},plain:'Flip a fraction and it’s still a fraction.',say:'But √6 isn’t one, so 1/√6 can’t be either.'}],
    rule:['A negative power flips the number:<br>2⁻² = ^1/2²^ = ^1/4^','It flips. It doesn’t turn negative.']},
  rootmult:{title:'Multiply and divide roots',top:true,steps:[
    {n:'√5 × √20',song:'10',ask:'Both are irrational. What do you get?',opts:['5','10','It’s irrational'],right:1,why:{0:'That’s √25, from adding 5 + 20.',2:'Two irrational numbers can multiply to a rational one!'},stops:[{t:3.3,q:'Look at the bottom edge. How many √5s long is √20?',o:['2','4','5'],r:0,w:['','4 is how many squares there are.','5 is the area of one square.']},{t:5.7,q:'What is the area of the gold rectangle?',o:['5','10','20'],r:1,w:['That’s only one square.','','That was all 4 squares.']}],draw:mul1,dur:9.5},
    {n:'√32 ÷ √2',song:'4',ask:'How many √2s make √32?',opts:['16','√30','4'],right:2,why:{0:'That’s 32 ÷ 2, but both are under roots.',1:'That’s taking away: 32 − 2.'},stops:[{t:4.1,q:'How many √2s fit along the bottom?',o:['4','8','16'],r:0,w:['','Count only the bottom edge.','16 is all the squares.']}],draw:mul2,dur:9.2},
    {n:'√3 × √5',ask:'Multiply under the root. What kind is it?',opts:['Rational','Irrational'],right:1,why:{0:'3 × 3 = 9 and 4 × 4 = 16. Nothing lands on 15.'},plain:'√3 × √5 = √15',say:'15 is not a perfect square, so it stays irrational.'}],
    rule:['Times or divide? Do it under the root.<br><code>√5 × √20 = √100</code>','Then check: is it a perfect square?']},
  rootadd:{title:'Add and subtract roots',top:true,steps:[
    {n:'√36 + √64',song:'14',ask:'Careful with this one!',opts:['10','14','It’s irrational'],right:1,why:{0:'That’s √100. Take the roots first.',2:'Both roots are whole numbers: 6 and 8.'},stops:[{t:3.4,q:'How long are the two sides together?',o:['10','14','100'],r:1,w:['Find each side first. 36 = 6 × 6 and 64 = 8 × 8.','','That’s the area. We want the length.']}],draw:add1,dur:9.5},
    {n:'√2 + √18',song:{kind:'never',pre:'565685424949238019520675489683',rep:''},ask:'What do you get this time?',opts:['√20','4√2','6'],right:1,why:{0:'You can’t add under the root. It’s too short.',2:'That’s √2 × √18. This is adding.'},stops:[{t:3.3,q:'How many √2s long is √18?',o:['3','6','9'],r:0,w:['','Count one edge of the orange square.','9 is how many squares there are.']},{t:6.8,q:'Is 4√2 rational?',o:['Yes, 4 is whole','No'],r:1,w:['If 4√2 were a fraction, so would √2. Just divide by 4.','']}],draw:add2,dur:9.6},
    {n:'5 + √3',ask:'Rational plus irrational is…',opts:['Rational','Irrational'],right:1,why:{0:'The √3 never goes away.'},plain:'Take 5 away from a fraction. Still a fraction.',say:'But √3 isn’t one, so 5 + √3 can’t be either.'}],
    rule:['Plus or minus? Find each root first.<br><code>√36 + √64 = 6 + 8</code>','Same root? Count them: <code>√2 + 3√2 = 4√2</code>']}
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
'.nl-v{display:inline-flex;align-items:stretch;vertical-align:middle;font-family:"Space Mono",monospace;font-weight:700;line-height:1.05;margin:0 0.12em;}.nl-v>span{display:inline-flex;flex-direction:column;}.nl-v b{padding:0 0.18em;font-weight:700;font-size:0.8em;}.nl-v b+b{border-top:0.07em solid currentColor;}.nl-v.rt>span{border-top:0.08em solid currentColor;padding:0.04em 0.06em 0;}.nl-v i{display:block;width:0.62em;font-size:1em;color:transparent;overflow:hidden;background:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 40 100%27 preserveAspectRatio=%27none%27%3E%3Cpath d=%27M2 62 L12 54 L24 97 L39 3%27 fill=%27none%27 stroke=%27%23f4f4fb%27 stroke-width=%275%27/%3E%3C/svg%3E") 0 0/100% 100% no-repeat;}',
'.nl-r.b .nl-v i{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 40 100%27 preserveAspectRatio=%27none%27%3E%3Cpath d=%27M2 62 L12 54 L24 97 L39 3%27 fill=%27none%27 stroke=%27%23ffd700%27 stroke-width=%275%27/%3E%3C/svg%3E");}',
'.nl-stop{position:absolute;left:50%;bottom:1.5vh;transform:translateX(-50%);width:max-content;max-width:94vw;background:#17123a;border:3px solid #ffd700;border-radius:22px;padding:1.4vh 2.4vw;text-align:center;font-size:min(4.8vh,3vw);line-height:1.2;box-shadow:0 0 5vh rgba(0,0,0,0.8);}.nl-stop.side{left:71%;max-width:56vw;bottom:5vh;}.nl-stop .nl-o{margin:1.2vh 0 0.6vh;gap:1.4vw;}.nl-stop button{font-size:min(4.6vh,2.9vw);padding:0.25em 0.8em;min-width:3.2em;}.nl-stop .h{min-height:1.25em;font-size:0.82em;color:#ff9fb4;}.nl-stop button.bad{background:#5a2036;border-color:#ff8fae;opacity:0.6;}.nl-stop button.ok{background:#167a52;border-color:#35e39d;}',
'.nl-stop.pic{padding-right:calc(2.4vw + 27vh);}.nl-pair{position:absolute;right:2.4vw;top:50%;margin-top:-10vh;width:24vh;height:20vh;border-left:3px solid #4a4a6c;font-family:"Space Mono",monospace;font-size:7vh;}.nl-pair i,.nl-pair u{position:absolute;font-style:normal;text-decoration:none;}.nl-pair i{left:2.6vh;width:8.6vh;height:7.8vh;line-height:7.8vh;border-radius:1.8vh;color:#14141f;}.nl-pair .a{top:1vh;background:#6cb2ff;}.nl-pair .b{top:11.2vh;background:#ffd700;animation:nlB 3.4s infinite;}.nl-pair em{position:absolute;left:1.4vh;top:0;width:11vh;height:20vh;box-sizing:border-box;border:0.6vh solid #35e39d;border-radius:2.4vh;animation:nlE 3.4s infinite;}.nl-pair s{position:absolute;left:5.2vh;top:8.3vh;width:3.4vh;height:3.4vh;line-height:3.1vh;border-radius:50%;background:#14141f;color:#fff;font-size:3.4vh;text-decoration:none;animation:nlE 3.4s infinite;}.nl-pair u{left:13.2vh;top:6vh;color:#35e39d;font-size:5.4vh;white-space:nowrap;letter-spacing:-0.08em;animation:nlE 3.4s infinite;}@keyframes nlB{0%,15%{transform:translate(9vh,2vh);opacity:0.25;}38%,100%{transform:none;opacity:1;}}@keyframes nlE{0%,42%{opacity:0;transform:scale(0.8);}52%,96%{opacity:1;transform:none;}100%{opacity:0;}}',
'.nl-p{font-size:0.6em;line-height:0;vertical-align:0.62em;font-family:"Space Mono",monospace;letter-spacing:-0.04em;}.nl-n{white-space:nowrap;}',
'.nl-ch{font-family:"Space Mono",monospace;}.nl-ch b{display:inline-block;background:#6cb2ff;color:#14141f;border-radius:0.25em;padding:0 0.35em;margin:0 0.12em;}',
'.nl code{font-family:"Space Mono",monospace;font-weight:700;letter-spacing:-0.06em;white-space:nowrap;}.nl-r{font-size:min(7vh,4.5vw);line-height:1.25;max-width:88vw;}.nl-r.b{color:#ffd700;font-size:min(5.6vh,3.7vw);}'
].join('\n');document.head.appendChild(css);
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;}

// numbers in a sentence get the number font
var UP={'⁻':'−','⁰':'0','¹':'1','²':'2','³':'3'};
function sup(s){return s.replace(/[⁻⁰¹²³]+/g,function(m){return'<sup class="nl-p">'+m.replace(/./g,function(c){return UP[c];})+'</sup>';});} // raised powers, drawn with ordinary digits
function M(s){return sup(/<code>/.test(s)?s:M0(s));}
function M0(s){return s.replace(/[−√∛(]*\d(?:[\d,.\/)]*[\d\/)])?(?:(?: [×÷=] |\/)[−√∛(]*\d(?:[\d,.\/)]*[\d\/)])?)*|−(?=\d)/g,'<code>$&</code>');}
// roots of fractions stand up tall: √(a/b) or ~a/b~ = one root over the stacked fraction, ^a/b^ = just the fraction
function V(s){return sup(V0(s));}
function V0(s){return s.replace(/<code>√\((\d+)\/(\d+)\)<\/code>|√\((\d+)\/(\d+)\)|~(\d+)\/(\d+)~/g,function(m,a,b,c,d,e,f){return'<span class="nl-v rt"><i>√</i><span><b>'+(a||c||e)+'</b><b>'+(b||d||f)+'</b></span></span>';}).replace(/\^(\d+)\/(\d+²?)\^/g,'<span class="nl-v"><span><b>$1</b><b>$2</b></span></span>');}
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
  S.root.innerHTML='<div class="nl-in"><div class="nl-k">'+S.L.title+' · '+(S.i+1)+' of '+S.L.steps.length+'</div><div class="nl-n">'+V(q.n)+'</div><div class="nl-q">'+M(q.ask)+'</div><div class="nl-o"></div><div class="nl-free">Make your best guess. It costs nothing.</div></div>';
  var box=S.root.querySelector('.nl-o');q.opts.forEach(function(x,i){var b=el('button','',M(x));b.type='button';b.onclick=function(){pick(i);};box.appendChild(b);});
}
function line(){var q=S.L.steps[S.i],g=S.guess[S.i];return g===q.right?'<span class="g">You called it!</span>':q.brief?'<span class="w">'+M(q.why[g])+'</span>':'<span class="w">You said '+(/^It’s /.test(q.opts[g])?'irrational':/^[A-Z]/.test(q.opts[g])?q.opts[g].charAt(0).toLowerCase()+q.opts[g].slice(1):M(q.opts[g]))+'. '+M(q.why[g])+'</span>';}
function pick(i){
  var q=S.L.steps[S.i];S.guess[S.i]=i;
  if(q.plain)return plain();if(S.L.strange)return strange();
  play();
}
function plain(){ // a quick answer without a movie
  var q=S.L.steps[S.i];S.root.innerHTML='<div class="nl-in"><div class="nl-n">'+V(q.n)+'</div><div class="nl-r">'+q.plain+'</div><div class="nl-r b">'+M(q.say)+'</div><div class="nl-q" style="font-size:min(4.6vh,3vw)">'+line()+'</div><div class="nl-o"><button type="button" class="nx">Next ▶</button></div></div>';S.root.querySelector('.nx').onclick=next;}
function strange(){ // the pictures belong to the castle: PoisonIntro (js/castle.js)
  var me=S,q=S.L.steps[S.i];
  S.root.style.display='none';
  function back(){if(S!==me)return;S.root.style.display='';S.root.innerHTML='<div class="nl-in"><div class="nl-n">'+q.n+'</div><div class="nl-q">'+line()+'</div><div class="nl-r b">'+M(q.card===1?'No real number times itself makes −4.':'Add as many 0s as you like. It’s still 0, so 5/0 is undefined.')+'</div><div class="nl-q">Not rational. Not irrational. Not a real number.</div><div class="nl-o"><button type="button" class="nx">Click for next ▶</button></div></div>';S.root.querySelector('.nx').onclick=next;}
  if(!window.PoisonIntro)return back();
  window.PoisonIntro.open(back,{card:q.card,quiz:true});
}
function play(){
  stop();S.root.innerHTML='';cv=el('canvas');cx=cv.getContext('2d');S.root.appendChild(cv);
  var f=el('div','nl-foot','<span style="color:#9a9abf">click to skip ahead</span>');S.root.appendChild(f);
  cv.onclick=function(){if(S.end||S.wait)return;var p=nextStop();S.t=p?p.t:S.L.steps[S.i].dur;if(p)halt(p);else finishScene();paint();};
  S.end=false;S.wait=null;S.n=0;S.t=0;S.last=performance.now();S.foot=f;loop(S.last);
}
var SPEED=0.75;
function nextStop(){return(S.L.steps[S.i].stops||[])[S.n];}
function loop(now){
  if(!S)return;if(!S.manual){var dt=Math.min(0.05,(now-S.last)/1000)*SPEED;S.last=now;if(!S.wait){S.t+=dt;var p=nextStop();if(p&&S.t>=p.t){S.t=p.t;halt(p);}}paint();if(S.t>=S.L.steps[S.i].dur&&!S.end)finishScene();}
  if(!S.end)S.raf=requestAnimationFrame(loop);
}
var PAIR='<div class="nl-pair"><span><i class="a">2</i><i class="b">5</i><em></em><s>×</s></span><u>= 10</u></div>'; // a small picture that keeps showing: a 2 and a 5 make a 10
function halt(p){ // the picture holds still until the question has a right answer
  S.wait=p;S.n++;S.foot.innerHTML='';var d=el('div','nl-stop'+(p.side?' side':'')+(p.pic?' pic':''),(p.pic?PAIR:'')+'<div>'+M(p.q)+'</div><div class="nl-o"></div><div class="h"></div>'),o=d.querySelector('.nl-o');
  p.o.forEach(function(x,i){var b=el('button','',M(x));b.type='button';b.onclick=function(){
    if(i!==p.r){b.disabled=true;b.className='bad';d.querySelector('.h').innerHTML=M(p.w[i]);return;}
    b.className='ok';d.querySelector('.h').innerHTML='<span style="color:#35e39d">Yes!</span>';[].forEach.call(o.children,function(z){z.onclick=null;});var me=S;setTimeout(function(){if(S!==me||S.wait!==p)return;d.remove();S.wait=null;S.last=performance.now();S.foot.innerHTML='<span style="color:#9a9abf">click to skip ahead</span>';},650);
  };o.appendChild(b);});S.root.appendChild(d);
}
function paint(){
  var r=Math.min(window.devicePixelRatio||1,1.5),w=Math.round(innerWidth*r),h=Math.round(innerHeight*r);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  var z=Math.min(w/1600,h/960);cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,w,h);cx.setTransform(z,0,0,z,(w-1600*z)/2,(h-960*z)/2);S.L.steps[S.i].draw(S.t);
}
function finishScene(){
  S.end=true;if(window.DigitSong&&!S.manual)window.DigitSong.play(S.L.steps[S.i].song||S.L.steps[S.i].n); // the number sings its answer
  S.foot.innerHTML=line()+'<button type="button" class="rp">↻ Again</button><button type="button" class="nx">Next ▶</button>';
  S.foot.querySelector('.rp').onclick=play;S.foot.querySelector('.nx').onclick=next;
}
function next(){
  if(window.DigitSong)window.DigitSong.stop();
  S.i++;if(S.i<S.L.steps.length)return ask();
  stop();S.root.innerHTML='<div class="nl-in"><div class="nl-k">Remember</div><div class="nl-r">'+V(S.L.rule[0])+'</div><div class="nl-r b">'+V(S.L.rule[1])+'</div><div class="nl-o"><button type="button" class="nx">Got it ▶</button></div></div>';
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
  if(S.wait)return;var b=S.root.querySelector('.nx');if(b)b.click();else if(cv&&cv.isConnected&&!S.end)cv.click();
},true);

window.NumberLesson={open:open,has:function(id){return!!L[id];},list:function(){return Object.keys(L).map(function(id){return{id:id,title:L[id].title,top:!!L[id].top};});},seen:function(id){return!!window.LessonProgress.load()[id];},get running(){return S?S.id:null;}};
window.__lessons={L:L,pick:function(i){pick(i);},next:function(){next();},get S(){return S;},frame:function(t){S.manual=true;S.t=t;paint();if(t>=S.L.steps[S.i].dur&&!S.end)finishScene();}};
var q=P.get('lesson');if(q)setTimeout(function(){open(q,function(){},{again:true});},400); // test link: &lesson=rootfrac
})();
