/* DRAGON PALS: the mama dragon, her babies and their skins. One drawing for every screen. On with ?rd5=1, ?gallery=1 or ?castle=.

   DragonPals.current()  → the dragon the student picked: {id, name, baby, how, c:{...colors}}
      c.body c.dark c.line c.wing c.wingLine c.horn c.leg c.belly c.eye   (all plain CSS colors, use them in your own drawings)
   DragonPals.draw(cx, {x, y, s, face, t, pose, step, mouth, fire, lean, dizzy, blink, look, skin})
      x,y = the ground between its feet   s = size (1 = mama, about 150 px tall)   face = 1 right, -1 left   t = seconds, for idle movement
      pose 'stand' | 'walk' (legs follow step, in px walked) | 'sit' | 'fly'      mouth 0-1 open      fire 0-1 flame length
      lean -1 (head up, for a flame into the air) .. 0 .. 1 (head down to the ground, to eat or sniff)      dizzy true = spiral eyes      skin = an id (default: the picked one)
      Returns {mx, my}: where the mouth is, in the same coordinates.
   Also: spin (radians, for a flip)   whip true = a cracking tail.   Every skin breathes its own fire through the same fire number.
   DragonPals.gem(level) → a castle gem. Returns {count: different ones so far, isNew, hatched}; the third hatches Goldie.
   DragonPals.hatch(id)  → true if this is new. The egg cracks open the next time the home screen shows.
   DragonPals.has(id), DragonPals.pick(id), DragonPals.list */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('rd5')!=='1'&&P.get('gallery')!=='1'&&!P.get('castle'))return;

var LIST=[
  {id:'mama',name:'Mama',baby:false,breath:'fire',fires:['#e2431e','#ff9326','#ffe600','#fffbe0'],how:'',c:{body:'#4b46a6',dark:'#2f2b74',line:'#b3a8ff',wing:'#6c63ff',wingLine:'#c6bfff',horn:'#a99cff',leg:'#5a51b8',belly:'#8f86e0',eye:'#1a0838'}},
  {id:'crystal',name:'Crystal',baby:true,breath:'ice',fires:['#2a9fd6','#7fdcff','#d6f7ff','#ffffff'],how:'Wake up 12 numbers',c:{body:'#7fd6ee',dark:'#3f9fc4',line:'#f0fdff',wing:'#b9f0ff',wingLine:'#ffffff',horn:'#e9fbff',leg:'#62bfdc',belly:'#dff8ff',eye:'#0b3c55'}},
  {id:'midnight',name:'Midnight',baby:true,breath:'bolt',fires:['#4b2bd1','#8f6bff','#cdbcff','#ffffff'],how:'Finish tier 2',c:{body:'#17172b',dark:'#0b0b17',line:'#7f86c9',wing:'#25254a',wingLine:'#8f97e0',horn:'#5b62a8',leg:'#1f1f3a',belly:'#2c2c50',eye:'#0a0a18'}},
  {id:'ember',name:'Ember',baby:true,breath:'lava',fires:['#b3121d','#ff4a12','#ffb02e','#fff3c4'],how:'Finish the first 6 lessons',c:{body:'#d8431f',dark:'#8f2410',line:'#ffc56b',wing:'#ff8a2a',wingLine:'#ffe08a',horn:'#ffd35c',leg:'#b8361a',belly:'#ffb04a',eye:'#3a0a00'}},
  {id:'gold',name:'Goldie',baby:true,breath:'coins',fires:['#c98a00','#ffc21f','#ffe680','#fffdf0'],how:'Find 3 secret castle gems',c:{body:'#e0ac22',dark:'#97690c',line:'#fff3b8',wing:'#ffd84f',wingLine:'#fff8d6',horn:'#fffbe6',leg:'#c08d14',belly:'#ffe98c',eye:'#3a2600'}},
  {id:'rainbow',name:'Prism',baby:true,breath:'ray',fires:['#ff5a7a','#ffb03d','#ffe14d','#ffffff'],how:'Wake up every number',c:{body:'#ff5a7a',dark:'#7a3bd0',line:'#ffffff',wing:'#38c6ff',wingLine:'#ffffff',horn:'#ffe14d',leg:'#ff9a3d',belly:'#fff0b3',eye:'#24103d'}}
];
var BY={};LIST.forEach(function(d){BY[d.id]=d;});

// ── SAVED ── behind load/save, so it can move to a signed-in account later
var KEY='dragon-pals';
window.PalProgress=window.PalProgress||{ // {have:{crystal:1}, met:{crystal:1}, pick:'crystal'}
  load:function(){try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(e){return{};}},
  save:function(o){try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}}
};
if(P.get('fresh')==='1')window.PalProgress.save({});
var S=window.PalProgress.load();S.have=S.have||{};S.met=S.met||{};
var ALL=P.get('awake')==='all'||P.get('pals')==='all',subs=[];
function save(){window.PalProgress.save(S);}
function has(id){return id==='mama'||ALL||!!S.have[id];}
function gem(level){ // one gem per castle level; three different ones hatch the golden egg
  var g=S.gems||(S.gems={});if(level==null){try{level=Math.ceil(window.__rounds.R.round/6);}catch(e){level=1;}}
  var isNew=!g[level];g[level]=1;var n=Math.min(3,Object.keys(g).length),h=n>=3&&!has('gold');if(h)S.have.gold=1;save();if(h)subs.forEach(function(f){f('gold');});return{count:n,isNew:isNew,hatched:h};
}
function hatch(id){if(id==='gold'){var h=has('gold');gem();return!h&&has('gold');}if(!BY[id]||has(id))return false;S.have[id]=1;save();subs.forEach(function(f){f(id);});return true;}
function pick(id){if(!has(id))return false;S.pick=id;save();return true;}
function current(){var q=P.get('pal');return BY[q]||(S.pick&&has(S.pick)&&BY[S.pick])||BY.mama;}

// ── DRAWING ── side view, facing right, feet on y = 0
var DIG=['#aaaaaa','#ff3b3b','#ff8c00','#ffe600','#7ed321','#22c55e','#06c9c9','#3b82f6','#a855f7','#f72585'];
function grad(cx,d,x0,y0,x1,y1,a,b){
  var g=cx.createLinearGradient(x0,y0,x1,y1);
  if(d.id==='rainbow'){['#ff4d5e','#ff9a3d','#ffe14d','#45d483','#38b6ff','#a06bff'].forEach(function(c,i){g.addColorStop(i/5,c);});return g;}
  g.addColorStop(0,a);g.addColorStop(1,b);return g;
}
function vol(cx,x,y,rx,ry,k){ // shades the shape just drawn as if it were round: lit from the upper left, dark at the lower right, with a warm edge
  k=k||1;var g=cx.createRadialGradient(-rx*0.32,-rx*0.5,rx*0.05,0,0,rx*1.12);
  g.addColorStop(0,'rgba(255,255,255,'+0.5*k+')');g.addColorStop(0.32,'rgba(255,255,255,'+0.1*k+')');g.addColorStop(0.6,'rgba(8,4,30,'+0.12*k+')');g.addColorStop(0.9,'rgba(8,4,30,'+0.55*k+')');g.addColorStop(1,'rgba(255,150,70,'+0.35*k+')');
  cx.save();cx.translate(x,y);cx.scale(1,ry/rx);cx.fillStyle=g;cx.fill();cx.restore();
}
function leg(cx,c,x,top,p,front,walk,L){ // two bones and a paw
  var sw=walk?Math.sin(p)*0.55:0,lift=walk?Math.max(0,Math.cos(p))*9:0,kx=x+Math.sin(sw)*L*0.5+(front?2:-3),ky=top+L*0.5,fx=x+Math.sin(sw)*L*0.95,fy=-5-lift;
  cx.lineCap='round';cx.lineJoin='round';cx.strokeStyle=front?c.leg:c.dark;cx.lineWidth=15;cx.beginPath();cx.moveTo(x,top);cx.lineTo(kx,ky);cx.stroke();cx.lineWidth=11;cx.beginPath();cx.moveTo(kx,ky);cx.lineTo(fx,fy-2);cx.stroke();
  cx.strokeStyle='rgba(8,4,30,0.32)';cx.lineWidth=6;cx.beginPath();cx.moveTo(x+4.5,top);cx.lineTo(kx+3.5,ky);cx.lineTo(fx+3,fy-2);cx.stroke();cx.strokeStyle='rgba(255,255,255,'+(front?0.34:0.12)+')';cx.lineWidth=3.4;cx.beginPath();cx.moveTo(x-3.5,top+2);cx.lineTo(kx-3,ky);cx.lineTo(fx-2.6,fy-3);cx.stroke();
  cx.fillStyle=front?c.leg:c.dark;cx.beginPath();cx.ellipse(fx+5,fy,12,6,0,0,7);cx.fill();vol(cx,fx+5,fy,12,6,front?1:0.6);
  cx.fillStyle=c.horn;for(var i=0;i<3;i++){cx.beginPath();cx.ellipse(fx+9+i*4-2,fy+2.5,2.4,2,0,0,7);cx.fill();}
}
function wing(cx,d,x,y,flap,back,s){ // three fingers and a scalloped edge. flap: -1 up .. 1 down, 0.25 folded
  var c=d.c;cx.save();cx.translate(x,y);cx.scale(s||1,s||1);cx.rotate(-0.25+flap*0.75);
  cx.fillStyle=d.id==='rainbow'?grad(cx,d,-90,-60,0,20):back?c.dark:c.wing;cx.globalAlpha*=d.id==='crystal'?0.82:1;cx.strokeStyle=c.wingLine;cx.lineWidth=2.4;cx.lineJoin='round';
  cx.beginPath();cx.moveTo(4,4);cx.quadraticCurveTo(-14,-44,-46,-66);cx.quadraticCurveTo(-74,-58,-96,-30);cx.quadraticCurveTo(-78,-34,-68,-14);cx.quadraticCurveTo(-54,-26,-42,-2);cx.quadraticCurveTo(-28,-14,-16,10);cx.closePath();cx.fill();
  var wg=cx.createLinearGradient(-70,-66,-30,14);wg.addColorStop(0,'rgba(255,255,255,0.34)');wg.addColorStop(0.45,'rgba(255,255,255,0)');wg.addColorStop(1,'rgba(8,4,30,0.6)');cx.fillStyle=wg;cx.fill();
  [[-96,-30,-68,-14,-78,-34],[-68,-14,-42,-2,-54,-26],[-42,-2,-16,10,-28,-14]].forEach(function(q){var fg=cx.createLinearGradient(q[0],q[1],q[2],q[3]);fg.addColorStop(0,'rgba(8,4,30,0.4)');fg.addColorStop(0.55,'rgba(255,255,255,0.12)');fg.addColorStop(1,'rgba(8,4,30,0.05)');cx.fillStyle=fg;cx.beginPath();cx.moveTo(-46,-66);cx.lineTo(q[0],q[1]);cx.quadraticCurveTo(q[4],q[5],q[2],q[3]);cx.closePath();cx.fill();});cx.beginPath();cx.moveTo(4,4);cx.quadraticCurveTo(-14,-44,-46,-66);cx.quadraticCurveTo(-74,-58,-96,-30);cx.quadraticCurveTo(-78,-34,-68,-14);cx.quadraticCurveTo(-54,-26,-42,-2);cx.quadraticCurveTo(-28,-14,-16,10);cx.closePath();
  cx.lineWidth=1.5;cx.stroke();cx.lineWidth=5;cx.lineCap='round';cx.beginPath();cx.moveTo(4,4);cx.quadraticCurveTo(-14,-44,-46,-66);cx.strokeStyle=back?c.dark:c.leg;cx.stroke();cx.lineWidth=1.8;cx.strokeStyle='rgba(255,255,255,0.45)';cx.stroke();cx.strokeStyle=c.wingLine;cx.lineWidth=2;
  cx.globalAlpha*=0.7;cx.beginPath();cx.moveTo(-46,-66);cx.lineTo(-68,-14);cx.moveTo(-46,-66);cx.lineTo(-42,-2);cx.stroke();cx.restore();
}
function spiral(cx,x,y,r,a){cx.save();cx.translate(x,y);cx.rotate(a);cx.fillStyle='#fff';cx.beginPath();cx.arc(0,0,r,0,7);cx.fill();cx.strokeStyle='#d6246e';cx.lineWidth=2.4;cx.beginPath();for(var i=0;i<=36;i++){var t=i/36*13,q=r*0.92*i/36;cx.lineTo(Math.cos(t)*q,Math.sin(t)*q);}cx.stroke();cx.restore();}
function star(cx,x,y,r){cx.beginPath();for(var i=0;i<8;i++){var a=i*Math.PI/4,q=i%2?r*0.32:r;cx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}cx.closePath();cx.fill();}

function breathe(cx,d,k,t){ // from the mouth, toward +x. The same flame for all, plus something of its own
  var L=30+k*110,F=d.fires,i,q;
  if(d.breath==='ray'){['#ff4d5e','#ff9a3d','#ffe14d','#45d483','#38b6ff','#a06bff'].forEach(function(c,j){cx.fillStyle=c;cx.globalAlpha=0.9;var y0=(j-2.5)*2,y1=(j-2.5)*(7+k*3)+Math.sin(t*14+j)*2,h0=1.4,h1=(4+k*2);cx.beginPath();cx.moveTo(0,y0-h0);cx.lineTo(L*1.15,y1-h1);cx.lineTo(L*1.15,y1+h1);cx.lineTo(0,y0+h0);cx.fill();});cx.globalAlpha=1;cx.fillStyle='#fff';for(i=0;i<5;i++){q=(t*2.2+i/5)%1;star(cx,q*L*1.1,Math.sin(i*5)*q*18,5);}return;}
  if(d.breath==='bolt'){for(i=0;i<3;i++){var sd=Math.floor(t*18)*7+i*31;cx.beginPath();cx.moveTo(0,0);for(q=1;q<=7;q++){var r=Math.sin(sd+q*91.7)*43758.5;r=r-Math.floor(r)-0.5;cx.lineTo(L*1.2*q/7,r*(q*6*(0.5+k))+(i-1)*q*2.4);}cx.lineJoin='miter';cx.strokeStyle=F[0];cx.lineWidth=8;cx.globalAlpha=0.55;cx.stroke();cx.globalAlpha=1;cx.strokeStyle=i===1?F[3]:F[2];cx.lineWidth=i===1?3.4:2;cx.stroke();}return;}
  F.forEach(function(f,j){var n=[1,0.72,0.42,0.2][j],w=(8+k*20)*n*(1+Math.sin(t*31+j*2)*0.13)*(d.breath==='lava'?1.3:1),l=L*n*(0.9+Math.sin(t*23+j)*0.1);cx.fillStyle=f;cx.beginPath();cx.moveTo(0,-3);cx.quadraticCurveTo(l*0.55,-w*1.3,l,Math.sin(t*19)*5);cx.quadraticCurveTo(l*0.55,w*1.3,0,3);cx.closePath();cx.fill();});
  if(d.breath==='fire')return;
  for(i=0;i<7;i++){q=(t*1.9+i/7)%1;var x=q*L*1.35,y=Math.sin(i*2.4)*q*30+(d.breath==='ice'?0:q*q*22);cx.save();cx.translate(x,y);cx.globalAlpha=Math.min(1,(1-q)*2);
    if(d.breath==='ice'){cx.rotate(Math.sin(i*2.4)*0.5);cx.fillStyle=i%2?'#ffffff':'#a9ecff';cx.strokeStyle='#3fa8d8';cx.lineWidth=1.4;cx.beginPath();cx.moveTo(-9,0);cx.lineTo(0,-4.5);cx.lineTo(14,0);cx.lineTo(0,4.5);cx.closePath();cx.fill();cx.stroke();}
    else if(d.breath==='lava'){cx.fillStyle=F[1];cx.beginPath();cx.arc(0,0,6-q*2,0,7);cx.fill();cx.fillStyle=F[2];cx.beginPath();cx.arc(-1.5,-1.5,3-q,0,7);cx.fill();}
    else{cx.scale(Math.abs(Math.cos(t*9+i))*0.8+0.2,1);cx.fillStyle=F[1];cx.strokeStyle='#fff6c9';cx.lineWidth=1.6;cx.beginPath();cx.arc(0,0,6.5,0,7);cx.fill();cx.stroke();}
    cx.restore();}
}
function draw(cx,o){
  var d=BY[o.skin]||current(),c=d.c,t=o.t||0,s=o.s==null?1:o.s,face=o.face||1,pose=o.pose||'stand',walk=pose==='walk',fly=pose==='fly',sit=pose==='sit',baby=d.baby;
  var st=(o.step||0)/15,bob=walk?Math.abs(Math.sin(st))*-3:fly?Math.sin(t*7)*5-26:Math.sin(t*1.8)*1.5,lean=o.lean||0,mouth=Math.max(o.mouth||0,o.fire?1:0);
  cx.save();cx.translate(o.x,o.y);cx.scale(s*face,s);
  if(o.spin){cx.translate(-12,-58);cx.rotate(o.spin);cx.translate(12,58);}
  // soft shadow on the floor
  if(!o.air){cx.save();cx.fillStyle='rgba(0,0,0,0.32)';cx.beginPath();cx.ellipse(-8,0,64,8,0,0,7);cx.fill();cx.restore();}
  if(d.id==='gold'||d.id==='rainbow'||d.id==='crystal'){var gl=cx.createRadialGradient(-10,-55,10,-10,-55,110);gl.addColorStop(0,d.id==='gold'?'rgba(255,215,80,0.22)':d.id==='crystal'?'rgba(170,240,255,0.2)':'rgba(255,160,230,0.18)');gl.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=gl;cx.beginPath();cx.arc(-10,-55,110,0,7);cx.fill();}
  var pitch=sit?-0.42:0,bx=-14,by=(sit?-40:-52)+bob;
  // tail: a string of digit beads, like every dragon in the game
  var N=9,tx=bx-38,ty=by+(sit?20:6);cx.lineWidth=3;
  for(var i=N;i>=1;i--){var k=i/N,wx=tx-i*10.5+(sit?k*k*18:0),wy=ty+Math.sin(t*(o.whip?17:2.4)-i*0.55+st*0.6)*k*(o.whip?34:8)+(sit?Math.min(16,i*4):k*22-k*k*36),r=11.5-i*0.75;
    cx.beginPath();cx.arc(wx,wy,r,0,7);cx.fillStyle=c.body;cx.fill();vol(cx,wx,wy,r,r,0.95);cx.beginPath();cx.arc(wx,wy,r,0,7);cx.lineWidth=2.2;cx.strokeStyle=DIG[(i*3+1)%10];cx.stroke();}
  // far legs, far wing
  var top=by+16;
  if(!sit){leg(cx,c,bx-22,top,st+Math.PI,false,walk||fly,-top);leg(cx,c,bx+28,top,st,false,walk||fly,-top);}
  var flap=fly?Math.sin(t*14)*0.6-0.35:0.22+Math.sin(t*1.8)*0.05;
  wing(cx,d,bx+16,by-20,flap-0.12,true,baby?0.72:0.95);
  // neck: from the shoulders to the head
  var hx=bx+58+lean*(lean>0?18:-12),hy=by-(sit?56:44)+lean*(lean>0?62:-10)+Math.sin(t*1.8+0.6)*1.5,sx=bx+26,sy=by-12+(sit?-8:0);
  cx.lineCap='round';cx.strokeStyle=c.line;cx.lineWidth=30.5;function neck(){cx.beginPath();cx.moveTo(sx,sy);cx.quadraticCurveTo(sx+24+lean*8,sy-10+lean*4,hx-4,hy+6);cx.stroke();}neck();
  // body
  cx.save();cx.translate(bx,by);cx.rotate(pitch);cx.beginPath();cx.ellipse(0,0,45,28,0,0,7);cx.fillStyle=grad(cx,d,-45,0,45,0,c.body,c.body);cx.fill();cx.strokeStyle=c.line;cx.lineWidth=1.4;cx.stroke();
  cx.save();cx.clip();cx.fillStyle=c.belly;cx.globalAlpha=0.75;cx.beginPath();cx.ellipse(8,24,38,15,0,0,7);cx.fill();cx.restore();cx.beginPath();cx.ellipse(0,0,45,28,0,0,7);vol(cx,0,0,45,28,1);
  cx.fillStyle=c.horn;for(i=0;i<4;i++){var a=-2.55+i*0.36,px=Math.cos(a)*45,py=Math.sin(a)*28;cx.beginPath();cx.moveTo(px-7,py+3);cx.lineTo(px-7,py-12);cx.lineTo(px+7,py+1);cx.fill();}
  cx.restore();
  cx.strokeStyle=c.body;cx.lineWidth=28;neck();
  // the neck is a tube: a dark underside and a bright top edge
  cx.save();cx.translate(5,6);cx.strokeStyle='rgba(8,4,30,0.3)';cx.lineWidth=15;neck();cx.restore();cx.save();cx.translate(-4,-7);cx.strokeStyle='rgba(255,255,255,0.13)';cx.lineWidth=11;neck();cx.strokeStyle='rgba(255,255,255,0.24)';cx.lineWidth=4.5;neck();cx.restore();
  // near legs
  if(sit){cx.fillStyle=c.leg;cx.strokeStyle=c.line;cx.lineWidth=2;cx.beginPath();cx.ellipse(bx-16,by+20,21,18,0.2,0,7);cx.fill();vol(cx,bx-16,by+20,21,18,0.9);cx.beginPath();cx.ellipse(bx-2,-6,17,7,0,0,7);cx.fill();vol(cx,bx-2,-6,17,7,0.8);leg(cx,c,bx+30,by+8,0,true,false,-by-8);}
  else{leg(cx,c,bx-28,top,st,true,walk||fly,-top);leg(cx,c,bx+20,top,st+Math.PI,true,walk||fly,-top);}
  wing(cx,d,bx+8,by-16,flap,false,baby?0.78:1.05);
  // head
  var tilt=lean>0?lean*0.55:lean*0.75;cx.save();cx.translate(hx,hy);cx.rotate(tilt);if(baby)cx.scale(1.22,1.22);
  cx.fillStyle=c.horn;cx.strokeStyle=c.line;cx.lineWidth=1.5;
  [[-10,-14,-1],[2,-18,1]].forEach(function(h){cx.beginPath();cx.moveTo(h[0]-5,h[1]+4);cx.quadraticCurveTo(h[0]-16,h[1]-10,h[0]-(baby?14:22),h[1]-(baby?14:24));cx.quadraticCurveTo(h[0]-4,h[1]-14,h[0]+6,h[1]+1);cx.closePath();cx.fill();cx.lineWidth=0.8;cx.stroke();vol(cx,h[0]-8,h[1]-9,15,15,0.95);});
  cx.beginPath();cx.moveTo(-18,-2);cx.lineTo(-33,-7);cx.lineTo(-19,9);cx.closePath();cx.fillStyle=c.wing;cx.fill();cx.stroke(); // ear
  cx.lineWidth=2.4;cx.strokeStyle=c.line;
  var jaw=mouth*0.5,snout=baby?28:36;
  cx.save();cx.translate(6,6);cx.rotate(jaw);cx.beginPath();cx.moveTo(-10,2);cx.quadraticCurveTo(10,13,snout-4,5);cx.lineTo(snout-4,0);cx.lineTo(-8,-3);cx.closePath();cx.fillStyle=c.leg;cx.fill();cx.lineWidth=1.3;cx.stroke();vol(cx,12,2,24,9,0.8);
  if(mouth>0.1){cx.fillStyle='#ff7d95';cx.beginPath();cx.ellipse(12,2,11,3.4,0.05,0,7);cx.fill();}cx.restore();
  cx.beginPath();cx.arc(0,-2,21,0,7);cx.fillStyle=grad(cx,d,-20,-20,30,14,c.body,c.body);cx.fill();cx.lineWidth=1.3;cx.strokeStyle=c.line;cx.stroke();vol(cx,0,-2,21,21,1);
  cx.save();cx.translate(6,3);cx.rotate(-jaw*0.35);cx.beginPath();cx.moveTo(4,-14);cx.quadraticCurveTo(snout*0.62,-15,snout,-5);cx.quadraticCurveTo(snout+4,2,snout-3,4);cx.lineTo(-2,5);cx.closePath();cx.fillStyle=d.id==='rainbow'?'#ff9a3d':c.body;cx.fill();var sg=cx.createLinearGradient(0,-15,0,6);sg.addColorStop(0,'rgba(255,255,255,0.42)');sg.addColorStop(0.35,'rgba(255,255,255,0.08)');sg.addColorStop(1,'rgba(8,4,30,0.42)');cx.fillStyle=sg;cx.fill();cx.lineWidth=1.3;cx.beginPath();cx.moveTo(4,-14);cx.quadraticCurveTo(snout*0.62,-15,snout,-5);cx.quadraticCurveTo(snout+4,2,snout-3,4);cx.lineTo(2,5);cx.stroke();
  cx.fillStyle=c.dark;cx.beginPath();cx.ellipse(snout-5,-5,2.4,1.7,-0.3,0,7);cx.fill();
  cx.fillStyle='#fff';for(i=0;i<3;i++){cx.beginPath();cx.moveTo(snout-8-i*7,4);cx.lineTo(snout-11-i*7,9);cx.lineTo(snout-14-i*7,4);cx.fill();}cx.restore();
  // eye
  var blink=o.blink!=null?o.blink:(Math.sin(t*0.9+hx)>0.992||(t%4.3)<0.12);
  if(o.dizzy)spiral(cx,4,-8,10.5,t*7);
  else if(blink){cx.strokeStyle=c.line;cx.lineWidth=2.6;cx.beginPath();cx.arc(4,-9,6.5,0.25,2.9);cx.stroke();}
  else{cx.fillStyle='#fff';cx.beginPath();cx.ellipse(4,-8,7.6,8.4,0,0,7);cx.fill();cx.fillStyle=d.id==='midnight'?'#ffd700':c.eye;cx.beginPath();cx.ellipse(6+(o.look||0)*2,-7.5,4.2,5,0,0,7);cx.fill();if(d.id==='midnight'){cx.fillStyle='#000';cx.beginPath();cx.ellipse(6.4,-7.5,1.5,4.4,0,0,7);cx.fill();}cx.fillStyle='#fff';cx.beginPath();cx.arc(7.5,-10.5,1.8,0,7);cx.fill();
    if(!baby){cx.strokeStyle=c.eye;cx.lineWidth=2;cx.beginPath();cx.moveTo(-3,-13);cx.lineTo(-8,-17);cx.moveTo(0,-16);cx.lineTo(-3,-21);cx.stroke();}} // mama has eyelashes
  // fire
  if(o.fire>0){cx.save();cx.translate(snout+6,8);breathe(cx,d,o.fire,t);cx.restore();}
  cx.restore();
  // skin effects
  if(d.id==='midnight'||d.id==='crystal'||d.id==='gold'){cx.fillStyle=d.id==='gold'?'#fffbe0':'#ffffff';for(i=0;i<9;i++){var tw=Math.sin(t*2.6+i*2.1);if(tw<0.15)continue;cx.globalAlpha=tw;var g=(i*47)%100/100,h=(i*31)%100/100;star(cx,bx-44+g*112,by-34+h*52-(g>0.6?22:0),(d.id==='midnight'?5.5:4.5)*tw);}cx.globalAlpha=1;}
  if(d.id==='crystal'){cx.strokeStyle='rgba(255,255,255,0.65)';cx.lineWidth=1.6;cx.beginPath();cx.moveTo(bx-30,by-8);cx.lineTo(bx-10,by+8);cx.lineTo(bx+6,by-14);cx.lineTo(bx+26,by+6);cx.moveTo(bx-10,by+8);cx.lineTo(bx-14,by-24);cx.stroke();}
  if(d.id==='ember'){for(i=0;i<6;i++){var e=(t*0.7+i/6)%1;cx.globalAlpha=(1-e)*0.9;cx.fillStyle=i%2?'#ffb347':'#ff6a2a';cx.beginPath();cx.arc(bx-40+i*18+Math.sin(t*3+i)*5,by-24-e*46,3.2*(1-e)+0.8,0,7);cx.fill();}cx.globalAlpha=1;}
  cx.restore();
  var m=baby?1.22:1,ox=(snout+6)*m,oy=8*m;return{mx:o.x+s*face*(hx+ox*Math.cos(tilt)-oy*Math.sin(tilt)),my:o.y+s*(hy+ox*Math.sin(tilt)+oy*Math.cos(tilt))};
}
function egg(cx,id,x,y,s,t,crack,shake,bare){ // sits on y. crack 0-1
  var c=BY[id].c;cx.save();cx.translate(x,y);cx.scale(s,s);cx.fillStyle='rgba(0,0,0,0.3)';cx.beginPath();cx.ellipse(0,1,34,6,0,0,7);cx.fill();
  var i;cx.strokeStyle='#8a6a3e';cx.lineWidth=5;cx.lineCap='round';if(!bare)for(i=0;i<9;i++){cx.beginPath();cx.moveTo(-38+i*8,-2+(i%2)*3);cx.lineTo(-24+i*8,-8-(i%3)*3);cx.stroke();} // nest
  cx.rotate(Math.sin(t*26)*0.09*(shake||0)+Math.sin(t*1.3+x)*0.015);
  cx.beginPath();cx.moveTo(0,-68);cx.bezierCurveTo(21,-66,30,-38,28,-24);cx.bezierCurveTo(26,-4,-26,-4,-28,-24);cx.bezierCurveTo(-30,-38,-21,-66,0,-68);
  var g=cx.createRadialGradient(-9,-46,3,0,-32,40);g.addColorStop(0,'#ffffff');g.addColorStop(0.35,id==='rainbow'?'#ffd9ec':c.belly);g.addColorStop(1,id==='midnight'?'#0b0b17':c.dark);cx.fillStyle=id==='rainbow'?grad(cx,BY.rainbow,-20,-60,22,-8):g;cx.fill();
  cx.save();cx.clip();cx.fillStyle=c.wing;cx.globalAlpha=0.65;[[-12,-28,6],[11,-44,5],[13,-20,7],[-5,-55,4],[-1,-15,4]].forEach(function(q){cx.beginPath();cx.arc(q[0],q[1],q[2],0,7);cx.fill();cx.save();cx.globalAlpha=0.35;cx.strokeStyle='#fff';cx.lineWidth=1.2;cx.beginPath();cx.arc(q[0],q[1],q[2],0.2,2);cx.stroke();cx.restore();});
  cx.globalAlpha=1;var eg=cx.createRadialGradient(-10,-50,2,0,-34,38);eg.addColorStop(0,'rgba(255,255,255,0.75)');eg.addColorStop(0.2,'rgba(255,255,255,0.18)');eg.addColorStop(0.55,'rgba(8,4,30,0)');eg.addColorStop(0.92,'rgba(8,4,30,0.6)');eg.addColorStop(1,'rgba(255,170,90,0.55)');cx.fillStyle=eg;cx.fillRect(-32,-70,64,70);cx.fillStyle='rgba(255,255,255,0.85)';cx.beginPath();cx.ellipse(-11,-51,3.6,6.5,0.5,0,7);cx.fill();cx.restore();
  if(crack>0){cx.strokeStyle='#1a1026';cx.lineWidth=2.8;cx.lineJoin='round';var Z=[[-29,-34],[-19,-40],[-11,-30],[-2,-41],[7,-31],[16,-40],[29,-33]],n=Math.max(1,crack*6);cx.beginPath();cx.moveTo(Z[0][0],Z[0][1]);for(i=1;i<=6;i++){if(i<=n)cx.lineTo(Z[i][0],Z[i][1]);else{var k=n-i+1;if(k>0)cx.lineTo(Z[i-1][0]+(Z[i][0]-Z[i-1][0])*k,Z[i-1][1]+(Z[i][1]-Z[i-1][1])*k);break;}}cx.stroke();}
  cx.restore();
}
window.DragonSkin={current:function(){var d=current(),c=Object.assign({fire:d.fires[1],fires:d.fires,breath:d.breath,id:d.id,name:d.name,baby:d.baby},d.c);return c;}}; // just the colors
window.DragonPals={list:LIST,gem:gem,current:current,has:has,hatch:hatch,pick:pick,draw:draw,egg:egg,state:S,save:save,onHatch:function(f){subs.push(f);}};
})();
