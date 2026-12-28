/* LESSONS: short predict-first lessons before a new kind of number. TEST ONLY: on with ?rd5=1&gallery=1.
   NumberLesson.open(id, done, {again:true}) : id = 'twofive' | 'rootfrac' | 'cuberoot' | 'neither'. done() runs exactly once, after the overlay is gone.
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
    rule:['√−4 is not real. 5/0 is undefined.<br>Not rational, not irrational: NEITHER.','Careful! <code>−√4 = −2</code> and <code>0/5 = 0</code> are both rational.']}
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
'.nl-ch{font-family:"Space Mono",monospace;}.nl-ch b{display:inline-block;background:#6cb2ff;color:#14141f;border-radius:0.25em;padding:0 0.35em;margin:0 0.12em;}',
'.nl code{font-family:"Space Mono",monospace;font-weight:700;letter-spacing:-0.06em;white-space:nowrap;}.nl-r{font-size:min(7vh,4.5vw);line-height:1.25;max-width:88vw;}.nl-r.b{color:#ffd700;font-size:min(5.6vh,3.7vw);}'
].join('\n');document.head.appendChild(css);
function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;}

// numbers in a sentence get the number font
function M(s){return/<code>/.test(s)?s:s.replace(/[−√∛(]*\d(?:[\d,.\/)]*[\d\/)])?(?:(?: [×÷=] |\/)[−√∛(]*\d(?:[\d,.\/)]*[\d\/)])?)*|−(?=\d)/g,'<code>$&</code>');}
// roots of fractions stand up tall: √(a/b) or ~a/b~ = one root over the stacked fraction, ^a/b^ = just the fraction
function V(s){return s.replace(/<code>√\((\d+)\/(\d+)\)<\/code>|√\((\d+)\/(\d+)\)|~(\d+)\/(\d+)~/g,function(m,a,b,c,d,e,f){return'<span class="nl-v rt"><i>√</i><span><b>'+(a||c||e)+'</b><b>'+(b||d||f)+'</b></span></span>';}).replace(/\^(\d+)\/(\d+)\^/g,'<span class="nl-v"><span><b>$1</b><b>$2</b></span></span>');}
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
function line(){var q=S.L.steps[S.i],g=S.guess[S.i];return g===q.right?'<span class="g">You called it!</span>':q.brief?'<span class="w">'+M(q.why[g])+'</span>':'<span class="w">You said '+(q.opts[g]==='It’s irrational'?'irrational':M(q.opts[g]))+'. '+M(q.why[g])+'</span>';}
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
  S.end=true;if(window.DigitSong&&!S.manual)window.DigitSong.play(S.L.steps[S.i].n); // the number sings its answer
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

window.NumberLesson={open:open,has:function(id){return!!L[id];},list:function(){return Object.keys(L).map(function(id){return{id:id,title:L[id].title};});},seen:function(id){return!!window.LessonProgress.load()[id];},get running(){return S?S.id:null;}};
window.__lessons={L:L,pick:function(i){pick(i);},next:function(){next();},get S(){return S;},frame:function(t){S.manual=true;S.t=t;paint();if(t>=S.L.steps[S.i].dur&&!S.end)finishScene();}};
var q=P.get('lesson');if(q)setTimeout(function(){open(q,function(){},{again:true});},400); // test link: &lesson=rootfrac
})();
