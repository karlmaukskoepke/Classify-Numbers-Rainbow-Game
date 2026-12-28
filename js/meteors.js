/* RD4 METEORS: a mini game between streak levels. Only with ?rd4=1 (default off: this file does nothing).
   A rational number breaks into COUNTABLE UNIT PIECES (3/8 = 3 × 1/8); an irrational has no unit, its digits never stop or repeat.
   window.MeteorRound.open(next, tier, done): next = 'mega'|'crazy'|'ultra'|'insane' (the mode being earned), tier 1-3.
   done({won:true|false}) runs exactly once, after the end card and the overlay are gone. js/dragon.js owns all consequences.
   Helper: &meteors=mega|crazy|ultra|insane opens a round right after Play. All number work is exact (integers / BigInt). */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(!((P.get('rd4')||(P.get('rd2')==='0'?'0':'1'))!=='0'))return; // LIVE since 12/28, ?rd4=0 = off
if(typeof DC==='undefined')return;

// ── NUMBERS (curated, exact). Rational: n copies of 1/q, at most 8 pieces. ──
function R(d,n,q){return{d:d,rat:true,n:n,q:q};}
function I(d){return{d:d,rat:false};}
var RAT={
  easy:[R('1/2',1,2),R('3/4',3,4),R('3/8',3,8),R('2/3',2,3),R('5/4',5,4),R('4/5',4,5),R('2',2,1),R('3',3,1),R('5',5,1),R('0.5',1,2),R('0.75',3,4),R('√4',2,1),R('√9',3,1)],
  mid:[R('3/8',3,8),R('5/8',5,8),R('7/4',7,4),R('5/3',5,3),R('5/6',5,6),R('0.6',3,5),R('0.25',1,4),R('0.75',3,4),R('1.5',3,2),R('1.25',5,4),R('√9',3,1),R('√16',4,1),R('√25',5,1),R('0.333…',1,3),R('0.666…',2,3),R('0.8',4,5)],
  hard:[R('5/8',5,8),R('7/8',7,8),R('7/6',7,6),R('0.3',3,10),R('0.7',7,10),R('1.6',8,5),R('1.25',5,4),R('2.5',5,2),R('√36',6,1),R('√49',7,1),R('0.333…',1,3),R('0.666…',2,3),R('1.333…',4,3),R('0.1666…',1,6)]
};
var IRR={
  easy:['√2','√3','√5','√6','√7','√10','√11','π','2π'].map(I),
  mid:['√2','√5','√7','√8','√10','√11','√13','√15','π','2π','π/2','0.101001…'].map(I),
  hard:['√8','√12','√13','√14','√17','√20','√24','√35','√50','π','2π','π/2','0.101001…'].map(I)
};
// Look-alikes, side by side in the sky: one of each kind.
var PAIRS=[[R('√9',3,1),I('√10')],[R('√16',4,1),I('√15')],[R('1.5',3,2),I('π/2')],[R('0.111…',1,9),I('0.101001…')],
           [R('√4',2,1),I('√5')],[R('3',3,1),I('π')],[R('0.4',2,5),I('0.404004…')],[R('√25',5,1),I('√24')]];

var LEVELS={ // v = fall speed (px/s on a 768 px high screen); up = faster after each wrong hit; lunge = drop at a wrong hit (again = times farther from the 2nd wrong hit on); clear = pause once the sky is empty
  mega:  {name:'MEGA',  goal:3,extra:2,clear:2.0,rat:'easy',irr:'easy',pairs:0,shells:0,rocks:0,v:36,gap:6.2,max:2,up:1.45,lunge:45, again:1.6,drift:0, news:''},
  crazy: {name:'CRAZY', goal:4,extra:2,clear:1.5,rat:'mid', irr:'mid', pairs:0,shells:3,rocks:3,v:42,gap:5.4,max:2,up:1.8, lunge:120,again:2.7,drift:0, news:'New: rocky shells. 3 hits crack one open. Then read it!'},
  ultra: {name:'ULTRA', goal:5,extra:2,clear:1.2,rat:'mid', irr:'mid', pairs:3,shells:3,rocks:2,v:44,gap:5.2,max:2,up:1.8, lunge:120,again:2.7,drift:46,news:'New: look-alikes. Read closely!'},
  insane:{name:'INSANE',goal:5,extra:2,clear:0.9,rat:'hard',irr:'hard',pairs:2,shells:6,rocks:3,v:54,gap:4.6,max:3,up:1.8, lunge:120,again:2.7,drift:46,news:'Faster, with more shells.'}
};
var SHELL_HP=3,SHELL_SLOW=0.65;
var BLUE='#5cb3ff',RED='#e5383b',RED_T='#ff7b7b',GREEN='#2ecc8e',PINK='#ff4fa3',GOLD='#ffd700';
var MONO="'Space Mono',monospace",HEAD='Orbitron,monospace',SANS='Syne,sans-serif';
var CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── EXACT DIGITS ──
function isqrt(n){if(n<2n)return n;var x=n,y=(x+1n)/2n;while(y<x){x=y;y=(x+n/x)/2n;}return x;}
function dec(v,k){var s=v.toString();while(s.length<=k)s='0'+s;return s.slice(0,s.length-k)+'.'+s.slice(s.length-k);}
var PI50=314159265358979323846264338327950288419716939937510n; // π × 10^50, cut off
function digitsOf(d){
  var K=40,m;
  if(d[0]==='√')return dec(isqrt(BigInt(d.slice(1))*10n**BigInt(2*K)),K);
  if(d.indexOf('π')>=0){var v=d==='2π'?2n*PI50:d==='π/2'?PI50/2n:PI50;return dec(v/10n**10n,K);}
  m=d[2];var s='0.'+m;for(var z=1;s.length<K+2;z++)s+='0'.repeat(z)+m; // 1 0 1 00 1 000 1 …
  return s.slice(0,K+2);
}

// ── STATE ──
var S=1,W=0,H=0,FW=0,PW=0,GY=0,DY=0,root,cv,cx,el={},doneCb=null;
var G={open:false,state:'off'};
function fresh(next,tier){
  return{open:true,state:'intro',paused:false,next:next,tier:tier,L:LEVELS[next],t:0,stT:0,played:0,
    x:FW/2,vx:0,face:0,target:null,rest:null,mouseT:0,mouseX:null,left:false,right:false,recoil:0,mouth:0,
    shots:[],meteors:[],pieces:[],cols:[],streams:[],squares:[],parts:[],ghosts:[],irrCard:null,lit:null,
    rat:0,irr:0,deck:makeDeck(next,tier),sinceSpawn:99,clearT:0,rockAt:[],waves:0,shake:0,flash:0,won:null,tail:[],log:[],count:0,manual:false};
}
function rnd(a,b){return a+Math.random()*(b-a);}
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function valKey(it){return it.rat?it.n+'/'+it.q:it.d;}

// ── DECK: waves of one number (or a look-alike pair). No number and no value twice in a round. ──
function makeDeck(next,tier){
  var L=LEVELS[next],used={},waves=[],nr=L.goal,ni=L.goal;
  shuffle(PAIRS.slice()).slice(0,L.pairs).forEach(function(p){
    if(used[valKey(p[0])]||used[p[1].d])return;
    used[valKey(p[0])]=used[p[1].d]=1;nr--;ni--;waves.push({items:shuffle(p.slice())});});
  for(var e=0;e<L.extra;e++){if((e+(Math.random()<0.5?0:1))%2)nr++;else ni++;}
  function draw(list,n){
    shuffle(list.slice()).forEach(function(it){if(n<=0||used[valKey(it)])return;used[valKey(it)]=1;n--;waves.push({items:[it]});});}
  draw(tier>=2&&next==='mega'?RAT.easy.concat(RAT.mid.slice(0,10)):RAT[L.rat],nr);
  draw(tier>=2&&next==='mega'?IRR.easy.concat(I('√13'),I('π/2')):IRR[L.irr],ni);
  for(var k=0;k<200;k++){ // start with a single number, no three of a kind in a row
    shuffle(waves);var run=0,last=null,ok=waves[0].items.length===1;
    waves.forEach(function(w){if(w.items.length>1){run=0;last=null;return;}run=w.items[0].rat===last?run+1:1;last=w.items[0].rat;if(run>2)ok=false;});
    if(ok)break;
  }
  var sing=waves.filter(function(w){return w.items.length===1;});
  var from=next==='crazy'?1:0;
  shuffle(sing.slice(from)).slice(0,L.shells).forEach(function(w){w.shell=true;});
  var slots=[];for(var s=1;s<waves.length-1;s++)slots.push(s);
  shuffle(slots).slice(0,L.rocks).forEach(function(i){waves[i].rock=true;});
  return waves;
}

// ── LAYOUT ──
function resize(){
  var oldFW=FW,dpr=Math.min(1.5,window.devicePixelRatio||1);
  W=window.innerWidth;H=window.innerHeight;
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cx.setTransform(dpr,0,0,dpr,0,0);
  S=clamp(Math.min(H/768,W/1100),0.6,1.6);PW=Math.round(312*S);FW=W-PW;GY=H-46*S;DY=GY-50*S;
  root.style.setProperty('--s',S+'px');root.style.setProperty('--pw',PW+'px');
  if(oldFW&&G.open){var k=FW/oldFW;G.x*=k;if(G.target!==null)G.target*=k;G.meteors.forEach(function(m){m.x0*=k;m.x*=k;});G.pieces.forEach(function(p){p.x*=k;});}
  stars=[];for(var i=0;i<150;i++)stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.6+0.3,a:Math.random()*0.5+0.15,tw:Math.random()*6});
}
var stars=[];
function muzzle(){return DY-62*S;}

// ── SPAWN ──
function metSize(it){
  if(!it)return{rx:36*S,ry:33*S};
  cx.font='700 '+36*S+'px '+MONO;
  return{rx:Math.max(56*S,cx.measureText(it.d).width/2+32*S),ry:50*S};
}
function rockShape(n){var a=[];for(var i=0;i<n;i++)a.push(rnd(0.9,1.1));return a;}
function freeX(margin,near){
  var best=FW/2,bd=-1;
  for(var i=0;i<24;i++){
    var x=rnd(margin,FW-margin),d=1e9;
    G.meteors.forEach(function(m){d=Math.min(d,Math.abs(m.x0-x)-(m.y>H*0.45?40*S:0));});
    if(near!=null)d=Math.min(d,900*S-Math.abs(near-x)); // keep the first few reachable
    if(d>bd){bd=d;best=x;}if(d>280*S&&i>4)break;
  }
  return best;
}
function addMeteor(it,o){
  var sz=metSize(it),m={it:it,rx:sz.rx,ry:sz.ry,x:0,y:-sz.ry-6,x0:0,wrong:0,imp:0,st:'fall',hp:0,open:!o.shell,shape:rockShape(13),spin:rnd(0,6),tint:Math.floor(rnd(0,3)),
    ph:rnd(0,6.28),hit:0,say:'',sayT:0,craters:[[-0.45,-0.42,0.16],[0.5,0.4,0.2],[0.55,-0.45,0.1],[-0.55,0.45,0.12]],born:G.played,readT:G.played,rock:!it};
  if(o.shell){m.hp=SHELL_HP;m.rx=Math.max(m.rx,60*S);}
  if(!it)m.hp=Math.random()<0.5?1:2;
  m.x0=m.x=o.x!=null?o.x:freeX(m.rx+24*S+G.L.drift*S);
  G.meteors.push(m);return m;
}
function spawnWave(){
  var w=G.deck.shift();if(!w)return;
  G.waves++;G.sinceSpawn=0;G.clearT=0;
  if(w.items.length===2){
    var c=rnd(FW*0.36,FW*0.64);
    addMeteor(w.items[0],{x:c-150*S});addMeteor(w.items[1],{x:c+150*S});
  } else addMeteor(w.items[0],{shell:w.shell});
  if(w.rock)G.rockAt.push(rnd(1.4,2.6));
}
function pending(){return G.cols.filter(function(c){return !c.done;}).length+G.meteors.filter(function(m){return m.st==='rewrite';}).length;}

// ── FIRE ──
function fire(kind){ // 'F' fraction fire, 'D' digits fire
  if(!G.open||G.state!=='play'||G.paused)return;
  G.recoil=1;G.mouth=1;G.log.push({ev:'fire',k:kind});
  G.shots.push({k:kind,x:G.x,y:muzzle(),py:muzzle()+30*S,t:0,digs:kind==='D'?[rd(),rd(),rd()]:null});
  for(var i=0;i<6;i++)spark(G.x,muzzle(),rnd(-90,90),rnd(-220,-40),kind==='F'?(i%2?BLUE:RED_T):DC[1+i],4,0.35);
}
function rd(){return Math.floor(Math.random()*10);}
function spark(x,y,vx,vy,color,sz,life,o){
  if(G.parts.length>260)return;
  var p={x:x,y:y,vx:vx*S,vy:vy*S,c:color,sz:sz*S,life:life,max:life,g:240*S};if(o)for(var k in o)p[k]=o[k];G.parts.push(p);
}
function burst(m,cols,n){
  for(var i=0;i<n;i++){var a=Math.random()*6.283,v=rnd(80,380);spark(m.x,m.y,Math.cos(a)*v,Math.sin(a)*v-60,cols[i%cols.length],rnd(3,7),rnd(0.4,0.9));}
}
function chunks(m,n){
  for(var i=0;i<n;i++){var a=i/n*6.283+rnd(-0.2,0.2),v=rnd(120,300);
    spark(m.x+Math.cos(a)*m.rx*0.6,m.y+Math.sin(a)*m.ry*0.6,Math.cos(a)*v,Math.sin(a)*v-80,TINTS[m.tint][1],rnd(9,17),rnd(0.6,1.0),{rock:rockShape(6),rot:rnd(0,6),rv:rnd(-6,6),g:600*S});}
}
function bump(n){if(!CALM)G.shake=Math.max(G.shake,n);}
function hit(m,k){
  m.hit=1;
  if(m.rock){
    m.hp--;chunks(m,3);bump(2);
    if(m.hp<=0){m.st='gone';chunks(m,8);burst(m,['#c9b8a0','#ff9f43'],10);bump(5);}
    G.log.push({ev:'rock',left:m.hp});return;
  }
  if(!m.open){
    m.hp--;chunks(m,3);bump(3);
    G.log.push({ev:'shell',left:m.hp,d:m.it.d});
    if(m.hp<=0){m.open=true;m.readT=G.played;m.rx=metSize(m.it).rx;chunks(m,10);burst(m,['#fff','#c9b8a0'],8);bump(6);}
    return;
  }
  if(m.imp>14*S){for(var j=0;j<4;j++)spark(m.x+rnd(-20,20)*S,m.y+m.ry,rnd(-260,260),rnd(20,200),'#fff',4,0.3);G.log.push({ev:'glance'});return;} // still tumbling from a wrong hit: shots glance off
  var right=(k==='F')===m.it.rat;
  G.log.push({ev:right?'right':'wrong',d:m.it.d,k:k});
  if(!right){ // clank: it dives and keeps falling faster
    m.wrong++;m.imp=G.L.lunge*(m.wrong>1?G.L.again:1)*S;m.say=m.it.rat?m.it.d+' is countable':m.it.d+' has no unit';m.sayT=1.7;bump(4);m.readT=G.played;
    for(var i=0;i<7;i++)spark(m.x+rnd(-14,14)*S,m.y+m.ry*0.9,rnd(-240,240),rnd(40,220),'#9a9ab0',4,0.4);
    return;
  }
  if(m.it.rat){
    if(m.it.d===m.it.n+'/'+m.it.q||(m.it.q===1&&m.it.d===String(m.it.n)))shatter(m);
    else{m.st='rewrite';m.rw=0;burst(m,[BLUE,RED_T],12);} // 0.75 = 3/4 first, then the pieces
  } else unravel(m);
}
function shatter(m){
  m.st='gone';chunks(m,9);burst(m,[BLUE,RED_T,'#fff'],26);bump(8);G.flash=0.5;
  var c={it:m.it,got:0,fly:0,t:0,cells:[],done:false,doneT:0};G.cols.push(c);
  for(var i=0;i<m.it.n;i++){
    var a=-Math.PI/2+(m.it.n===1?0:(i/(m.it.n-1)-0.5)*2.5);
    G.pieces.push({c:c,q:m.it.q,x:clamp(m.x+Math.cos(a)*30*S,40*S,FW-40*S),y:m.y+Math.sin(a)*20*S,vx:Math.cos(a)*300*S,vy:Math.sin(a)*210*S,t:-i*0.05,ph:rnd(0,6),pass:1});
  }
}
function unravel(m){
  m.st='gone';chunks(m,7);bump(7);G.irr++;G.flash=0.5;
  burst(m,DC.slice(1),30);
  var ds=digitsOf(m.it.d),dir=m.x<FW/2?1:-1;
  G.streams.push({x:m.x,y:m.y,dir:dir,t:0,ds:ds});
  if(m.it.d[0]==='√')G.squares.push({x:clamp(m.x,120*S,FW-120*S),y:clamp(m.y,150*S,H*0.62),n:m.it.d.slice(1),t:0});
  G.irrCard={it:m.it,ds:ds,t:0};
}

// ── STEP (seconds; sub-stepped, so it is the same at 60 and 120 Hz) ──
function tick(ms){
  if(!G.open||G.paused)return;
  var n=Math.max(1,Math.ceil(ms/12)),dt=ms/n/1000;
  for(var i=0;i<n&&G.open;i++)step(dt);
}
function step(dt){
  G.t+=dt;G.stT+=dt;
  if(G.state==='count'){
    var c=3-Math.floor(G.stT/0.8);
    if(c!==G.count){G.count=c;if(c>0){el.count.textContent=c;el.count.classList.remove('show');void el.count.offsetWidth;el.count.classList.add('show');}}
    if(c<=0){el.count.classList.remove('show');setState('play');}
  }
  if(G.state==='end'){if(G.stT>=2.6){finish();return;}}
  moveDragon(dt);
  G.shake=Math.max(0,G.shake-dt*26);G.flash=Math.max(0,G.flash-dt*2);
  if(G.state==='play')G.played+=dt;
  if(G.state==='play')spawner(dt);
  moveShots(dt);
  if(G.state==='play'||G.state==='winning')moveMeteors(dt);
  if(G.state==='end'&&G.won===false)return stepFx(dt);
  movePieces(dt);stepFx(dt);
  if(G.state==='play'&&G.rat+pending()>=G.L.goal&&G.irr>=G.L.goal){ // enough: the rest of the sky pops, last pieces come home
    setState('winning');G.shots=[];
    G.meteors.forEach(function(m){if(m.st==='fall'){m.st='gone';chunks(m,8);burst(m,[GOLD,'#fff'],10);}});
  }
  if(G.state==='winning'&&pending()===0&&G.pieces.length===0&&G.ghosts.length===0){G.winT=(G.winT||0)+dt;if(G.winT>1.3)endRound(true);}
}
function setState(s){G.state=s;G.stT=0;}
function moveDragon(dt){
  var dir=(G.right?1:0)-(G.left?1:0),want=0;
  if(G.mouseX!==null&&G.t-G.mouseT>0.09)G.rest=G.mouseX;
  if(dir){want=dir*640*S;G.vx+=(want-G.vx)*Math.min(1,dt*16);}
  else if(G.target!==null){want=clamp((G.target-G.x)*14,-1300*S,1300*S);G.vx+=(want-G.vx)*Math.min(1,dt*22);}
  else G.vx+=(0-G.vx)*Math.min(1,dt*18);
  G.x+=G.vx*dt;
  var mn=52*S,mx=FW-52*S;if(G.x<mn){G.x=mn;G.vx=0;}if(G.x>mx){G.x=mx;G.vx=0;}
  G.face+=(clamp(G.vx/(700*S),-1,1)-G.face)*Math.min(1,dt*12);
  G.recoil=Math.max(0,G.recoil-dt*6);G.mouth=Math.max(0,G.mouth-dt*4);
}
function spawner(dt){
  G.sinceSpawn+=dt;
  for(var i=G.rockAt.length-1;i>=0;i--){G.rockAt[i]-=dt;if(G.rockAt[i]<=0){G.rockAt.splice(i,1);addMeteor(null,{});}}
  if(!G.deck.length)return;
  var sky=G.meteors.filter(function(m){return m.st==='fall'&&!m.rock;}).length,next=G.deck[0].items.length;
  if(sky===0&&G.pieces.length===0)G.clearT+=dt;
  var room=next===2?sky===0:sky<G.L.max;
  if(G.waves===0?G.stT>0.3:room&&((G.sinceSpawn>=G.L.gap&&(next===1||G.pieces.length===0))||G.clearT>G.L.clear))spawnWave();
}
function moveShots(dt){
  var v=1050*S;
  G.shots.forEach(function(s){
    s.py=s.y;s.y-=v*dt;s.t+=dt;
    if(s.y<-30*S){s.dead=true;return;}
    var best=null;
    G.meteors.forEach(function(m){
      if(m.st!=='fall'||m.y<-m.ry*0.4||Math.abs(s.x-m.x)>m.rx+7*S)return;
      var e=1-Math.pow(Math.min(1,Math.abs(s.x-m.x)/(m.rx+7*S)),2),bot=m.y+m.ry*Math.sqrt(e);
      if(s.y<=bot&&s.py>=m.y-m.ry-v*dt-1&&(!best||m.y>best.y))best=m;
    });
    if(best){s.dead=true;hit(best,s.k);}
  });
  G.shots=G.shots.filter(function(s){return !s.dead;});
}
function fallSpeed(m){return G.L.v*S*Math.pow(G.L.up,m.wrong)*(m.rock?1.5:m.open?1:SHELL_SLOW);}
function low(m){return m.st==='fall'&&m.y+m.ry>GY-215*S;}
function moveMeteors(dt){
  G.meteors.forEach(function(m){
    m.hit=Math.max(0,m.hit-dt*5);m.sayT=Math.max(0,m.sayT-dt);m.spin+=dt*0.25;
    if(m.st==='rewrite'){m.rw+=dt;if(m.rw>0.95)shatter(m);return;}
    if(m.st!=='fall')return;
    var v=fallSpeed(m);if(m.y<m.ry+22*S)v=Math.max(v,190*S);
    m.y+=v*dt;
    if(m.imp>0){var q=Math.min(m.imp,Math.max(120*S,m.imp*6)*dt);m.imp-=q;m.y+=q;}
    m.x=m.x0+(G.L.drift&&!m.rock?Math.sin((G.played-m.born)*0.8+m.ph)*G.L.drift*S-Math.sin(m.ph)*G.L.drift*S:0);
    m.x=clamp(m.x,m.rx+6*S,FW-m.rx-6*S);
    if(m.y+m.ry>=GY&&G.state==='play'){
      m.st='gone';m.landed=true;G.log.push({ev:'landed',d:m.it?m.it.d:'rock'});
      m.y=GY-m.ry*0.5;chunks(m,12);burst(m,['#ff3b3b','#ff8c00','#ffe600'],46);bump(18);G.crater={x:m.x,t:0};endRound(false);
    }
  });
  G.meteors=G.meteors.filter(function(m){return m.st!=='gone';});
}
function movePieces(dt){
  var home=G.state==='winning';
  G.pieces.forEach(function(p){
    p.t+=dt;var dx=G.x-p.x,dy=DY-20*S-p.y,d=Math.sqrt(dx*dx+dy*dy)||1;
    if(p.pass===2&&p.t>0.5||home&&p.t>0.45){ // second pass: it comes to the dragon by itself
      var sp=(home?620:340)*S;p.vx+=(dx/d*sp-p.vx)*Math.min(1,dt*5);p.vy+=(dy/d*sp-p.vy)*Math.min(1,dt*5);
    } else {
      p.vy+=(150*S-p.vy)*Math.min(1,dt*1.9);
      var pull=clamp(dx*1.1,-150*S,150*S);
      if(d<190*S)pull=dx/d*330*S;
      p.vx+=(pull-p.vx)*Math.min(1,dt*(d<190*S?7:1.7));
    }
    p.x=clamp(p.x+p.vx*dt,26*S,FW-26*S);p.y+=p.vy*dt;
    if(d<58*S&&p.t>0.25){p.dead=true;catchPiece(p);return;}
    if(p.y>GY-20*S&&p.pass===1){p.pass=2;p.t=0;p.vy=-430*S;p.y=GY-20*S;G.log.push({ev:'missedPiece'});}
  });
  G.pieces=G.pieces.filter(function(p){return !p.dead;});
  G.ghosts.forEach(function(g){g.t+=dt*2.8;if(g.t>=1){g.dead=true;land(g.c);}});
  G.ghosts=G.ghosts.filter(function(g){return !g.dead;});
}
function catchPiece(p){
  G.mouth=0.6;G.ghosts.push({c:p.c,i:p.c.fly++,q:p.q,x:p.x,y:p.y,t:0});
  for(var i=0;i<8;i++)spark(p.x,p.y,rnd(-160,160),rnd(-160,60),i%2?RED_T:'#fff',4,0.4);
}
function land(c){
  c.cells[c.got]=0;c.got++;
  if(c.got===c.it.n){c.done=true;c.doneT=0;G.rat++;G.log.push({ev:'rational',d:c.it.d});}
}
function stepFx(dt){
  G.parts.forEach(function(p){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.life-=dt;if(p.rv)p.rot+=p.rv*dt;});G.parts=G.parts.filter(function(p){return p.life>0;});
  G.streams.forEach(function(s){s.t+=dt;});G.streams=G.streams.filter(function(s){return s.t<3.4;});
  G.squares.forEach(function(s){s.t+=dt;});G.squares=G.squares.filter(function(s){return s.t<1.35;});
  if(G.irrCard){G.irrCard.t+=dt;if(G.irrCard.t>2.6)G.irrCard=null;}
  if(G.crater)G.crater.t+=dt;
  var c=G.cols[0];if(c){c.t+=dt;for(var i=0;i<c.cells.length;i++)c.cells[i]+=dt;if(c.done){c.doneT+=dt;if(c.doneT>(G.cols.length>1?1.2:2.4)&&G.state!=='winning'&&G.state!=='end')G.cols.shift();}}
}

// ── FLOW ──
function open(next,tier,done){
  if(G.open)return false;
  if(!LEVELS[next])next='mega';
  doneCb=typeof done==='function'?done:null;
  if(typeof stopTimer==='function')stopTimer();
  if(typeof stopHintGlow==='function')stopHintGlow();
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  G={open:false};resize();G=fresh(next,tier||1);G.x=FW/2;
  el.news.textContent=G.L.news;el.level.textContent='for '+G.L.name;
  el.end.className='mt-card mt-end';el.count.classList.remove('show');el.pause.classList.remove('show');el.intro.classList.add('show');
  root.classList.add('open');lastT=performance.now();requestAnimationFrame(loop);
  return true;
}
function begin(){if(!G.open||G.state!=='intro')return;el.intro.classList.remove('show');G.count=0;setState('count');}
function endRound(won){
  G.won=won;setState('end');G.shots=[];G.left=G.right=false;G.log.push({ev:'end',won:won,secs:G.played});
  el.endT.textContent=won?'Sky clear!':'Meteor hit!';
  el.endS.innerHTML=won?'<b class="r">'+G.L.goal+' rationals</b> + <b class="i">'+G.L.goal+' irrationals</b>':'Back to sorting.';
  el.end.className='mt-card mt-end show '+(won?'win':'lose');
}
function finish(){
  if(!G.open)return;
  var won=!!G.won,d=doneCb;doneCb=null;G.open=false;G.state='off';
  root.classList.remove('open');el.end.className='mt-card mt-end';
  if(d)d({won:won});
}
function pause(){if(!G.open||G.paused||(G.state!=='play'&&G.state!=='count'&&G.state!=='winning'))return;G.paused=true;G.left=G.right=false;el.pause.classList.add('show');}
function resume(){if(!G.paused)return;G.paused=false;el.pause.classList.remove('show');lastT=performance.now();}

// ── DRAW ──
var TINTS=[['#7d6f8f','#574a69','#2c2439'],['#84776c','#5d5148','#2e2721'],['#6c7886','#4a5563','#232a34']];
function rrect(x,y,w,h,r){cx.beginPath();cx.roundRect(x,y,w,h,[r]);}
function text(s,x,y,fs,fam,wt,col,al){cx.font=wt+' '+fs+'px '+fam;cx.textAlign=al||'center';cx.textBaseline='middle';cx.fillStyle=col;cx.fillText(s,x,y);return cx.measureText(s).width;}
function rockPath(shape,rx,ry,rot){
  cx.beginPath();for(var i=0;i<shape.length;i++){var a=i/shape.length*6.2832+(rot||0),x=Math.cos(a)*rx*shape[i],y=Math.sin(a)*ry*shape[i];i?cx.lineTo(x,y):cx.moveTo(x,y);}cx.closePath();
}
function drawFrac(n,q,x,y,fs,cn,cq){ // stacked fraction, centered; whole number when q is 1
  if(q===1){text(String(n),x,y,fs*1.25,MONO,700,cn);return fs*0.8;}
  cx.font='700 '+fs+'px '+MONO;var w=Math.max(cx.measureText(String(n)).width,cx.measureText(String(q)).width);
  text(String(n),x,y-fs*0.56,fs,MONO,700,cn);text(String(q),x,y+fs*0.62,fs,MONO,700,cq||cn);
  cx.fillStyle=cq||cn;cx.fillRect(x-w/2-fs*0.1,y-fs*0.04,w+fs*0.2,Math.max(2,fs*0.09));return w+fs*0.2;
}
function drawSky(){
  var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a0620');g.addColorStop(0.7,'#1d0f45');g.addColorStop(1,'#3a1650');
  cx.fillStyle=g;cx.fillRect(-20,-20,W+40,H+40);
  stars.forEach(function(s){cx.globalAlpha=s.a*(0.65+0.35*Math.sin(G.t*1.6+s.tw));cx.fillStyle='#fff';cx.fillRect(s.x,s.y,s.r*1.6,s.r*1.6);});
  cx.globalAlpha=1;
  // far hills, then the ground to protect
  cx.fillStyle='#160b33';cx.beginPath();cx.moveTo(-20,H);for(var x=-20;x<=FW+30;x+=26*S)cx.lineTo(x,GY-(26+16*Math.sin(x*0.006/S+1)+9*Math.sin(x*0.017/S))*S);cx.lineTo(FW+30,H);cx.fill();
  var dg=0;G.meteors.forEach(function(m){if(low(m))dg=1;});
  var gg=cx.createLinearGradient(0,GY,0,H);gg.addColorStop(0,dg?'#7a1631':'#3c2a78');gg.addColorStop(1,'#140a2c');cx.fillStyle=gg;cx.fillRect(-20,GY,FW+40,H-GY+20);
  cx.fillStyle=dg?'#ff5577':'#8f7bff';cx.fillRect(-20,GY-2*S,FW+40,3*S);
  if(dg){var a=0.32+0.16*Math.sin(G.t*9),rg=cx.createLinearGradient(0,H-240*S,0,GY);rg.addColorStop(0,'rgba(255,30,70,0)');rg.addColorStop(1,'rgba(255,30,70,'+a+')');cx.fillStyle=rg;cx.fillRect(-20,H-240*S,FW+20,GY-H+240*S);}
  if(G.crater){var k=Math.min(1,G.crater.t*3);cx.globalAlpha=Math.max(0,1-G.crater.t*0.5);cx.fillStyle='#ff8c00';cx.beginPath();cx.ellipse(G.crater.x,GY,150*S*k,34*S*k,0,Math.PI,0);cx.fill();cx.fillStyle='#fff3c0';cx.beginPath();cx.ellipse(G.crater.x,GY,80*S*k,18*S*k,0,Math.PI,0);cx.fill();cx.globalAlpha=1;}
}
function drawMeteor(m){
  var hot=Math.min(1,m.wrong*0.4),T=TINTS[m.tint],jit=m.hit>0?Math.sin(G.t*90)*4*S*m.hit:0;
  cx.save();cx.translate(m.x+jit,m.y);
  // fire trail: longer and hotter the faster it falls
  var len=(56+hot*90)*S,fl=Math.sin(G.t*17+m.ph)*7*S;
  if(m.st==='fall'){
    var tg=cx.createLinearGradient(0,-m.ry-len,0,0);tg.addColorStop(0,'rgba(255,120,20,0)');tg.addColorStop(1,hot?'rgba(255,60,30,0.85)':'rgba(255,150,50,0.85)');
    cx.fillStyle=tg;cx.beginPath();cx.moveTo(-m.rx*0.86,0);cx.quadraticCurveTo(-m.rx*0.7,-m.ry-len*0.5,fl,-m.ry-len);cx.quadraticCurveTo(m.rx*0.7,-m.ry-len*0.5,m.rx*0.86,0);cx.fill();
  }
  var isLow=low(m);
  if(isLow||hot){cx.shadowColor=isLow?'#ff2850':'#ff6a2a';cx.shadowBlur=(isLow?26+10*Math.sin(G.t*10):16)*S;}
  var big=!m.open&&!m.rock,rx=m.rx+(big?8*S:0),ry=m.ry+(big?8*S:0);
  rockPath(m.shape,rx,ry,m.rock?m.spin:0);
  var g=cx.createLinearGradient(-rx*0.4,-ry,rx*0.4,ry);g.addColorStop(0,T[0]);g.addColorStop(0.55,T[1]);g.addColorStop(1,T[2]);
  cx.fillStyle=g;cx.fill();cx.shadowBlur=0;
  cx.strokeStyle=isLow?'#ff5577':'rgba(255,255,255,0.28)';cx.lineWidth=(isLow?3:2)*S;cx.stroke();
  if(!m.open||m.rock)m.craters.forEach(function(c){cx.fillStyle='rgba(0,0,0,0.26)';cx.beginPath();cx.ellipse(c[0]*rx,c[1]*ry,c[2]*rx*1.1,c[2]*rx*0.85,0,0,6.283);cx.fill();});
  if(big){ // rocky shell with a question mark; cracks show how many hits are in
    cx.save();rockPath(m.shape,rx,ry,0);cx.clip();
    cx.strokeStyle='rgba(0,0,0,0.35)';cx.lineWidth=3*S;[[-0.3,-1,-0.55,0.2],[0.25,-1,0.6,0.1],[-1,0.3,-0.3,0.65],[1,0.35,0.3,0.7]].forEach(function(l){cx.beginPath();cx.moveTo(l[0]*rx,l[1]*ry);cx.lineTo(l[2]*rx,l[3]*ry);cx.stroke();});
    var hits=SHELL_HP-m.hp;cx.strokeStyle='#ffd27a';cx.lineWidth=4*S;cx.lineJoin='round';
    var CR=[[[0.1,1],[-0.12,0.55],[0.14,0.25],[-0.28,-0.05],[-0.5,-0.3]],[[-0.12,0.55],[0.5,0.3],[0.35,-0.2],[0.75,-0.6]]];
    for(var h=0;h<hits&&h<2;h++){cx.beginPath();CR[h].forEach(function(p,i){i?cx.lineTo(p[0]*rx,p[1]*ry):cx.moveTo(p[0]*rx,p[1]*ry);});cx.stroke();}
    cx.restore();
    text('?',0,1*S,46*S,HEAD,900,'#fff');
  } else if(!m.rock){
    var label=m.it.d,fs=36*S;
    if(m.st==='rewrite'){
      label=m.it.d+' = '+(m.it.q===1?m.it.n:m.it.n+'/'+m.it.q);cx.font='700 '+fs+'px '+MONO;
      var w=cx.measureText(label).width+34*S,k=Math.min(1,m.rw*6);cx.translate(clamp(0,w/2-m.x+8*S,FW-m.x-w/2-8*S),0);
      cx.fillStyle='rgba(6,4,18,0.95)';cx.strokeStyle='#fff';cx.lineWidth=3*S;rrect(-w/2*k,-32*S,w*k,64*S,14*S);cx.fill();cx.stroke();
      if(k===1){
        var parts=m.it.q===1?[[m.it.d+' = ','#fff'],[String(m.it.n),BLUE]]:[[m.it.d+' = ','#fff'],[String(m.it.n),BLUE],['/'+m.it.q,RED_T]],px=-w/2+17*S;
        parts.forEach(function(p){px+=text(p[0],px,2*S,fs,MONO,700,p[1],'left');});
      }
    } else {
      cx.fillStyle='rgba(6,4,18,0.86)';cx.beginPath();cx.ellipse(0,0,rx*0.86,ry*0.7,0,0,6.283);cx.fill();
      text(label,0,2*S,fs,MONO,700,'#fff');
    }
  }
  cx.restore();
  if(isLow){text('LOW!',m.x,m.y-m.ry-22*S,24*S,HEAD,900,'#fff');}
}
function drawSay(m){
  if(m.sayT<=0||m.st!=='fall')return;
  cx.globalAlpha=Math.min(1,m.sayT*4);cx.font='700 '+25*S+'px '+MONO;
  var w=cx.measureText(m.say).width+30*S,x=clamp(m.x,w/2+8*S,FW-w/2-8*S),y=m.y+m.ry+32*S;if(y>GY-20*S)y=m.y-m.ry-58*S;
  cx.fillStyle='rgba(6,4,18,0.94)';cx.strokeStyle='#ff5577';cx.lineWidth=2.5*S;rrect(x-w/2,y-22*S,w,44*S,10*S);cx.fill();cx.stroke();
  text(m.say,x,y+1*S,25*S,MONO,700,'#fff');cx.globalAlpha=1;
}
function drawUnit(x,y,q,sz,rot){ // one countable unit: red, marked 1/q
  cx.save();cx.translate(x,y);cx.rotate(rot);
  var w=sz*(q===1?1.05:0.86),h=sz*(q===1?1.05:1.2);
  cx.shadowColor='#ff5050';cx.shadowBlur=14*S;cx.fillStyle=RED;rrect(-w/2,-h/2,w,h,7*S);cx.fill();cx.shadowBlur=0;
  cx.strokeStyle='#ffd0d0';cx.lineWidth=2.5*S;cx.stroke();
  drawFrac(1,q,0,1*S,sz*0.44,'#fff');cx.restore();
}
function drawShot(s){
  if(s.k==='F'){
    cx.save();cx.globalCompositeOperation='lighter';
    var g=cx.createLinearGradient(0,s.y-14*S,0,s.y+58*S);g.addColorStop(0,'#fff');g.addColorStop(0.25,BLUE);g.addColorStop(1,'rgba(229,56,59,0)');
    cx.fillStyle=g;cx.beginPath();cx.moveTo(s.x,s.y-18*S);cx.quadraticCurveTo(s.x+13*S,s.y+4*S,s.x,s.y+58*S);cx.quadraticCurveTo(s.x-13*S,s.y+4*S,s.x,s.y-18*S);cx.fill();
    for(var i=0;i<2;i++){var a=s.t*30+i*Math.PI;cx.fillStyle=i?BLUE:'#ff4b4b';cx.beginPath();cx.arc(s.x+Math.cos(a)*10*S,s.y+12*S,5*S,0,6.283);cx.fill();}
    cx.restore();
  } else {
    for(var j=5;j>=0;j--){var c=DC[1+(j+Math.floor(s.t*30))%9];cx.globalAlpha=1-j*0.15;
      if(j<3)text(String(s.digs[j]),s.x+Math.sin(s.t*26+j)*5*S,s.y+j*19*S,(27-j*3)*S,MONO,700,c);
      else{cx.fillStyle=c;cx.beginPath();cx.arc(s.x+Math.sin(s.t*26+j)*6*S,s.y+j*17*S,(8-j)*S,0,6.283);cx.fill();}}
    cx.globalAlpha=1;
  }
}
function drawDragon(){ // the Dragon Round dragon seen from above, nose up
  var r=30*S,x=G.x,y=DY+G.recoil*9*S,f=G.t,i;
  // digit-colored tail resting on the ground behind it
  for(i=8;i>=1;i--){var tx=x-G.face*i*13*S+Math.sin(f*3-i*0.7)*i*2.2*S,ty=y+20*S+i*7.5*S,tr=(12-i*0.95)*S;
    cx.fillStyle='#0a0a1a';cx.beginPath();cx.arc(tx,ty,tr,0,6.283);cx.fill();cx.strokeStyle=DC[i];cx.lineWidth=tr*0.36;cx.beginPath();cx.arc(tx,ty,tr*0.8,0,6.283);cx.stroke();}
  cx.save();cx.translate(x,y);cx.rotate(G.face*0.2);
  var wb=Math.sin(f*7)*7*S;
  [-1,1].forEach(function(s){ // wings
    cx.fillStyle='rgba(124,112,255,0.82)';cx.strokeStyle='#b9adff';cx.lineWidth=1.8*S;
    cx.beginPath();cx.moveTo(s*r*0.6,-r*0.1);cx.quadraticCurveTo(s*r*1.5,-r*1.25+wb,s*r*2.5,-r*0.45+wb);
    cx.quadraticCurveTo(s*r*1.95,-r*0.1+wb*0.6,s*r*1.95,r*0.45+wb*0.4);cx.quadraticCurveTo(s*r*1.45,r*0.12,s*r*1.2,r*0.8);cx.quadraticCurveTo(s*r*0.9,r*0.5,s*r*0.5,r*0.6);cx.closePath();cx.fill();cx.stroke();
    cx.strokeStyle='rgba(30,20,80,0.55)';cx.beginPath();cx.moveTo(s*r*0.7,0);cx.lineTo(s*r*1.95,r*0.4+wb*0.4);cx.moveTo(s*r*0.7,0);cx.lineTo(s*r*1.2,r*0.72);cx.stroke();
  });
  // horns sweep back
  cx.fillStyle='#9a8bff';[-1,1].forEach(function(s){cx.beginPath();cx.moveTo(s*r*0.42,-r*0.5);cx.quadraticCurveTo(s*r*1.35,-r*0.6,s*r*1.1,r*0.42);cx.quadraticCurveTo(s*r*0.95,-r*0.12,s*r*0.75,r*0.06);cx.closePath();cx.fill();});
  // snout, opens when it fires
  var op=G.mouth*7*S;
  [-1,1].forEach(function(s){cx.fillStyle='#2c2c60';cx.strokeStyle='#9c8cff';cx.lineWidth=1.8*S;
    cx.beginPath();cx.moveTo(0,-r*0.5);cx.lineTo(s*r*0.72,-r*0.55);cx.quadraticCurveTo(s*(r*0.5+op*0.5),-r*1.4,s*(r*0.36+op),-r*2.0);cx.quadraticCurveTo(s*(r*0.12+op),-r*2.2,s*op*0.7,-r*2.0);cx.closePath();cx.fill();cx.stroke();
    cx.fillStyle='#b9adff';cx.beginPath();cx.ellipse(s*(r*0.2+op*0.85),-r*1.85,3*S,2*S,0,0,6.283);cx.fill();});
  if(G.mouth>0.05){cx.globalAlpha=G.mouth;cx.fillStyle='#fff3c0';cx.beginPath();cx.ellipse(0,-r*2.05,9*S,13*S,0,0,6.283);cx.fill();cx.globalAlpha=1;}
  // skull
  var g=cx.createRadialGradient(-r*0.2,-r*0.3,r*0.1,0,0,r);g.addColorStop(0,'#5a5aa6');g.addColorStop(0.6,'#33336e');g.addColorStop(1,'#191940');
  cx.fillStyle=g;cx.beginPath();cx.arc(0,0,r,0,6.283);cx.fill();cx.strokeStyle='#9c8cff';cx.lineWidth=2.2*S;cx.stroke();
  [-1,1].forEach(function(s){ // eyes look up
    cx.fillStyle='#efeaff';cx.beginPath();cx.ellipse(s*r*0.42,-r*0.32,r*0.25,r*0.3,s*0.35,0,6.283);cx.fill();
    cx.fillStyle='#1a0838';cx.beginPath();cx.ellipse(s*r*0.4+G.face*r*0.08,-r*0.42,r*0.11,r*0.17,0,0,6.283);cx.fill();
    cx.fillStyle='#fff';cx.beginPath();cx.arc(s*r*0.4-r*0.04,-r*0.5,r*0.05,0,6.283);cx.fill();});
  for(i=0;i<3;i++){cx.fillStyle='rgba(154,139,255,'+(0.95-i*0.2)+')';cx.beginPath();cx.moveTo(-r*0.13,r*(0.05+i*0.28));cx.lineTo(0,r*(0.32+i*0.28));cx.lineTo(r*0.13,r*(0.05+i*0.28));cx.fill();}
  cx.restore();
}
function drawStream(s){ // the digits run off the screen
  var v=560*S,gap=34*S;cx.save();
  for(var i=s.ds.length-1;i>=0;i--){
    var ch=s.ds[i],col=ch==='.'?'#fff':DC[+ch];
    if(s.dir>0){ // room on the right: it unrolls in reading order past the edge, then flies off
      var run=78*S+i*gap,out=Math.pow(Math.max(0,s.t-1.15),2)*1500*S;if(run>s.t*v*1.6)continue;
      text(ch,s.x+run+out,s.y-out*0.12+Math.sin(run*0.014/S-s.t*4)*20*S,34*S,MONO,700,col);continue;
    }
    var d=s.t*v-i*gap*(1-0.35*Math.min(1,s.t));if(d<0)continue;
    var x=s.x+s.dir*d,y=s.y-d*0.16+Math.sin(d*0.012/S+s.t*3)*34*S*Math.min(1,d/(140*S));
    if(x<-40||x>FW+40)continue;
    text(ch,x,y,34*S,MONO,700,col); // leading digit first, so it reads left to right
  }
  cx.restore();
}
function drawAreaSquare(x,y,a,n,k){ // area n inside, √n along the bottom side
  cx.fillStyle='rgba(10,6,28,0.9)';cx.strokeStyle='#ff9f43';cx.lineWidth=4*S;cx.beginPath();cx.rect(x-a/2,y-a/2,a,a);cx.fill();cx.stroke();
  text('area',x,y-a*0.27,Math.max(18*S,a*0.15),SANS,700,'#ffb870');text(n,x,y+a*0.1,a*0.42,MONO,700,'#ffd2a6');
  cx.strokeStyle='#ffe600';cx.lineWidth=6*S;cx.beginPath();cx.moveTo(x-a/2,y+a/2);cx.lineTo(x-a/2+a*k,y+a/2);cx.stroke();
}
function drawSquareFlash(s){
  var k=Math.min(1,s.t*6),a=132*S*(1.3-0.3*k);cx.globalAlpha=s.t>1.05?Math.max(0,(1.35-s.t)/0.3):k;
  drawAreaSquare(s.x,s.y,a,s.n,Math.min(1,s.t*2.5));text('√'+s.n,s.x,s.y+a/2+26*S,32*S,MONO,700,'#ffe600');cx.globalAlpha=1;
}

// ── SIDE PANEL: two counters, then the 1 that fills up ──
function gridOf(q){return q<=5||q===7?[q,1]:q===6?[3,2]:q===8?[4,2]:q===9?[3,3]:[5,2];}
function stageGeo(it){
  var ones=Math.ceil(it.n/it.q),cols=ones<=1?1:ones===2?2:ones===4?2:3,rows=Math.ceil(ones/cols),x0=FW+PW/2,top=202*S,box=Math.min(H-(202+178+140)*S,232*S),gap=12*S;
  var a=Math.min((PW-44*S-gap*(cols-1))/cols,(box-gap*(rows-1))/rows,ones===1?210*S:999);
  return{ones:ones,cols:cols,rows:rows,a:a,gap:gap,top:top+(box-(a*rows+gap*(rows-1)))/2,x0:x0,bottom:top+box};
}
function cellRect(it,i){
  var g=stageGeo(it),o=Math.floor(i/it.q),j=i%it.q,gr=gridOf(it.q),r=Math.floor(o/g.cols),c=o%g.cols;
  var inRow=Math.min(g.cols,g.ones-r*g.cols),sx=g.x0-(inRow*g.a+(inRow-1)*g.gap)/2+c*(g.a+g.gap),sy=g.top+r*(g.a+g.gap);
  var cw=g.a/gr[0],ch=g.a/gr[1];return{x:sx+(j%gr[0])*cw,y:sy+Math.floor(j/gr[0])*ch,w:cw,h:ch,sx:sx,sy:sy,a:g.a};
}
function counter(y,word,col,got,goal,glow){
  var x=FW+16*S,w=PW-32*S,h=48*S;
  cx.fillStyle=glow?col+'44':'rgba(255,255,255,0.07)';rrect(x,y,w,h,12*S);cx.fill();cx.strokeStyle=got>=goal?col:'rgba(255,255,255,0.22)';cx.lineWidth=2*S;cx.stroke();
  text(word,x+13*S,y+h/2+1*S,18*S,HEAD,900,col,'left');
  var r=8*S,gp=22*S;for(var i=0;i<goal;i++){var px=x+w-18*S-(goal-1-i)*gp;cx.beginPath();cx.arc(px,y+h/2,r,0,6.283);if(i<got){cx.fillStyle=col;cx.fill();}else{cx.strokeStyle='rgba(255,255,255,0.45)';cx.lineWidth=2*S;cx.stroke();}}
}
function pill(word,sub,col,y,k){
  var w=(PW-32*S),h=66*S,x=FW+PW/2;cx.save();cx.translate(x,y);cx.scale(1+0.25*(1-k),1+0.25*(1-k));cx.globalAlpha=k;
  cx.shadowColor=col;cx.shadowBlur=22*S;cx.fillStyle='rgba(6,4,18,0.96)';cx.strokeStyle=col;cx.lineWidth=3*S;rrect(-w/2,-h/2,w,h,14*S);cx.fill();cx.stroke();cx.shadowBlur=0;
  text(word,0,-14*S,25*S,HEAD,900,col);text(sub,0,17*S,21*S,SANS,700,'#fff');cx.restore();
}
function drawPanel(){
  cx.fillStyle='#0b0722';cx.fillRect(FW,-20,PW+40,H+40);cx.fillStyle='#5b4bd0';cx.fillRect(FW,-20,2.5*S,H+40);
  var L=G.L,cxm=FW+PW/2,c=G.cols[0],ic=G.irrCard,capY=H-(178+88)*S,pillY=H-(178+28)*S,i;
  counter(12*S,'RATIONAL',GREEN,Math.min(G.rat,L.goal),L.goal,c&&c.done&&c.doneT<1);
  counter(66*S,'IRRATIONAL',PINK,Math.min(G.irr,L.goal),L.goal,ic&&ic.t<1);
  if(c){
    var it=c.it,plain=it.d===it.n+'/'+it.q||it.d===String(it.n),ty=160*S;
    var fr=it.q===1?String(it.n):it.n+'/'+it.q,t1=plain?'':it.d+' = ',fs=30*S;cx.font='700 '+fs+'px '+MONO;
    var tw=cx.measureText(t1+fr).width,px=cxm-tw/2;
    if(t1)px+=text(t1,px,ty,fs,MONO,700,'#fff','left');
    px+=text(String(it.n),px,ty,fs,MONO,700,BLUE,'left');if(it.q>1)text('/'+it.q,px,ty,fs,MONO,700,RED_T,'left');
    var geo=stageGeo(it),total=geo.ones*it.q;
    for(i=0;i<total;i++){
      var r=cellRect(it,i),on=i<c.got;
      cx.fillStyle=on?RED:'rgba(255,255,255,0.05)';cx.fillRect(r.x,r.y,r.w,r.h);
      if(on&&c.cells[i]<0.4){cx.globalAlpha=1-c.cells[i]/0.4;cx.fillStyle='#fff';cx.fillRect(r.x,r.y,r.w,r.h);cx.globalAlpha=1;}
      cx.strokeStyle=on?'#ffc4c4':'rgba(255,255,255,0.4)';cx.lineWidth=1.6*S;cx.strokeRect(r.x,r.y,r.w,r.h);
      if(on)text(String(i+1),r.x+r.w/2,r.y+r.h/2+1*S,Math.min(28*S,r.w*0.62,r.h*0.62),MONO,700,'#fff');
    }
    for(i=0;i<geo.ones;i++){var q0=cellRect(it,i*it.q);cx.strokeStyle='#fff';cx.lineWidth=3.5*S;cx.strokeRect(q0.sx,q0.sy,q0.a,q0.a);}
    var y=capY-20*S; // 3 × 1/8
    text(String(c.got),cxm-42*S,y,48*S,MONO,700,BLUE);text('×',cxm,y,34*S,MONO,700,'#fff');drawFrac(1,it.q,cxm+42*S,y,30*S,RED_T);
    if(c.done)pill('RATIONAL',c.got+(c.got>1?' copies':' copy')+' of '+(it.q===1?'1':'1/'+it.q),GREEN,pillY,Math.min(1,c.doneT*6));
    else if(ic&&ic.t<1.8)pill('IRRATIONAL','no unit works',PINK,pillY,Math.min(1,ic.t*6));
    else text('Catch the pieces!',cxm,pillY,22*S,SANS,700,'#cfc8f5');
  } else if(ic){
    text(ic.it.d,cxm,160*S,34*S,MONO,700,'#fff');
    cx.save();cx.beginPath();cx.rect(FW+4*S,140*S,PW,H);cx.clip();
    var big=!!(ic.it.d[0]==='√'),a=Math.min(150*S,H-(202+178+176)*S),dy=big?202*S+a+44*S:290*S,f2=(big?36:46)*S;
    if(big){drawAreaSquare(cxm,208*S+a/2,a,ic.it.d.slice(1),Math.min(1,ic.t*2));}
    var dx=FW+22*S,shown=Math.floor(2+ic.t*22);
    for(i=0;i<Math.min(shown,ic.ds.length)&&dx<W+30;i++){var ch=ic.ds[i];dx+=text(ch,dx,dy,f2,MONO,700,ch==='.'?'#fff':DC[+ch],'left');}
    text('never stops or repeats',cxm,dy+44*S,21*S,SANS,700,'#cfc8f5');
    cx.restore();pill('IRRATIONAL','no unit works',PINK,pillY,Math.min(1,ic.t*6));
  } else {
    var e=stageGeo({n:1,q:1}),sx=cxm-e.a/2;cx.strokeStyle='rgba(255,255,255,0.35)';cx.lineWidth=3*S;cx.setLineDash([10*S,9*S]);cx.strokeRect(sx,e.top,e.a,e.a);cx.setLineDash([]);
    text('1',cxm,e.top+e.a/2,90*S,MONO,700,'rgba(255,255,255,0.35)');
    if(G.cols.length===0)text('Pieces go here',cxm,capY,21*S,SANS,700,'#a79fd8');
  }
}
function drawGhost(g){
  var k=g.t*g.t*(3-2*g.t),shown=G.cols[0]===g.c,r=cellRect(g.c.it,g.i),tx=shown?r.x+r.w/2:FW+PW/2,ty=shown?r.y+r.h/2:H*0.5;
  drawUnit(g.x+(tx-g.x)*k,g.y+(ty-g.y)*k-Math.sin(k*3.14)*70*S,g.q,42*S*(1-0.3*k),Math.sin(k*3.14)*0.35);
}
function draw(){
  cx.save();
  if(G.shake>0.2)cx.translate(rnd(-1,1)*G.shake*0.7*S,rnd(-1,1)*G.shake*0.7*S);
  drawSky();
  cx.save();cx.beginPath();cx.rect(-20,-20,FW+20,H+40);cx.clip();
  G.streams.forEach(drawStream);
  G.meteors.forEach(drawMeteor);
  G.squares.forEach(drawSquareFlash);
  G.parts.forEach(function(p){cx.globalAlpha=Math.min(1,p.life/p.max*1.6);cx.fillStyle=p.c;
    if(p.rock){cx.save();cx.translate(p.x,p.y);rockPath(p.rock,p.sz,p.sz,p.rot);cx.fill();cx.strokeStyle='rgba(255,255,255,0.3)';cx.lineWidth=1.5;cx.stroke();cx.restore();}
    else{cx.beginPath();cx.arc(p.x,p.y,p.sz*(p.life/p.max),0,6.283);cx.fill();}});cx.globalAlpha=1;
  G.shots.forEach(drawShot);
  if(G.state!=='intro')drawDragon();
  G.pieces.forEach(function(p){drawUnit(p.x,p.y,p.q,46*S,Math.sin(p.t*2.2+p.ph)*0.16);});
  G.meteors.forEach(drawSay);
  if(G.flash>0){cx.globalAlpha=G.flash*0.22;cx.fillStyle='#fff';cx.fillRect(-20,-20,FW+20,H+40);cx.globalAlpha=1;}
  cx.restore();
  drawPanel();G.ghosts.forEach(drawGhost);
  cx.restore();
}
var lastT=0;
function loop(now){
  if(!G.open)return;requestAnimationFrame(loop);
  var ms=Math.min(60,Math.max(0,now-lastT));lastT=now;
  if(!G.manual)tick(ms);
  if(G.open)draw();
}

// ── DOM + INPUT ──
function build(){
  var css=document.createElement('style');css.id='mt-css';
  css.textContent=[
  '.mt-root{position:fixed;inset:0;z-index:1000;display:none;background:#0a0620;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none;color:#fff;--s:1px;--pw:312px;}',
  '.mt-root.open{display:block;}',
  '.mt-root canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:crosshair;}',
  '.mt-btns{position:absolute;right:0;bottom:0;width:var(--pw);height:calc(var(--s)*168);display:flex;gap:calc(var(--s)*12);padding:calc(var(--s)*2) calc(var(--s)*14) calc(var(--s)*14) calc(var(--s)*16);box-sizing:border-box;}',
  '.mt-fire{flex:1;min-width:0;border-radius:calc(var(--s)*16);border:calc(var(--s)*3) solid #fff;color:#fff;font-family:Syne,sans-serif;font-weight:700;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--s)*4);padding:0;touch-action:none;line-height:1.08;font-size:calc(var(--s)*20);}',
  '.mt-fire small{font-size:calc(var(--s)*18);font-weight:700;opacity:0.95;}',
  '.mt-fire:active,.mt-fire.on{filter:brightness(1.4);transform:translateY(calc(var(--s)*3));}',
  '.mt-key{font-family:Orbitron,monospace;font-weight:900;font-size:calc(var(--s)*32);line-height:1;background:#fff;color:#14102c;border-radius:calc(var(--s)*9);padding:calc(var(--s)*6) calc(var(--s)*13);display:inline-block;box-shadow:0 calc(var(--s)*4) 0 #a9a4cc;}',
  '.mt-f{background:linear-gradient(120deg,#1f6fd1 0 48%,#c22d33 52% 100%);}',
  '.mt-d{background:linear-gradient(rgba(8,4,24,0.5),rgba(8,4,24,0.5)),linear-gradient(100deg,#ff3b3b,#ff8c00,#ffe600,#22c55e,#06c9c9,#3b82f6,#a855f7,#f72585);text-shadow:0 1px 4px #000;}',
  '.mt-d .mt-key{text-shadow:none;}',
  '.mt-card{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(14,10,34,0.96);border:3px solid #6c63ff;border-radius:22px;padding:calc(var(--s)*26) calc(var(--s)*40);text-align:center;box-shadow:0 0 60px rgba(108,99,255,0.45);display:none;width:max-content;max-width:94vw;box-sizing:border-box;font-family:Syne,sans-serif;font-weight:700;}',
  '.mt-card.show{display:block;}',
  '.mt-title{font-family:Orbitron,monospace;font-weight:900;font-size:calc(var(--s)*52);line-height:1.1;color:#ffb03a;white-space:nowrap;}',
  '.mt-level{font-family:Orbitron,monospace;font-size:calc(var(--s)*20);color:#cfc8f5;margin-bottom:calc(var(--s)*14);}',
  '.mt-how{display:flex;align-items:center;gap:calc(var(--s)*20);text-align:left;background:rgba(255,255,255,0.06);border-radius:14px;padding:calc(var(--s)*10) calc(var(--s)*18);margin:calc(var(--s)*10) 0;font-size:calc(var(--s)*25);line-height:1.2;}',
  '.mt-how .mt-key{font-size:calc(var(--s)*38);} .mt-how svg{width:calc(var(--s)*230);height:calc(var(--s)*76);flex:none;} .mt-how .g{color:#2ecc8e;} .mt-how .p{color:#ff6fb5;}',
  '.mt-rule{font-size:calc(var(--s)*22);margin:calc(var(--s)*14) 0 0;color:#eceaff;} .mt-news{font-size:calc(var(--s)*23);color:#ffd700;margin-top:calc(var(--s)*8);} .mt-news:empty{display:none;}',
  '.mt-start{margin-top:calc(var(--s)*18);font-family:Orbitron,monospace;font-weight:700;font-size:calc(var(--s)*22);letter-spacing:0.08em;padding:calc(var(--s)*14) calc(var(--s)*56);border-radius:14px;border:none;background:linear-gradient(135deg,#6c63ff,#8a72ff);color:#fff;cursor:pointer;}',
  '.mt-start:hover{filter:brightness(1.15);}',
  '.mt-count{position:absolute;top:44%;left:calc((100% - var(--pw))/2);transform:translate(-50%,-50%);font-family:Orbitron,monospace;font-weight:900;font-size:calc(var(--s)*160);color:#ffd700;pointer-events:none;display:none;}',
  '.mt-count.show{display:block;animation:mtPop 0.35s cubic-bezier(0.34,1.56,0.64,1);}',
  '@keyframes mtPop{from{transform:translate(-50%,-50%) scale(0.2);opacity:0;}to{transform:translate(-50%,-50%) scale(1);opacity:1;}}',
  '.mt-intro,.mt-end,.mt-pause{left:calc((100% - var(--pw))/2);} .mt-end .mt-line,.mt-pause .mt-line{font-size:calc(var(--s)*32);margin-top:calc(var(--s)*10);white-space:nowrap;}',
  '.mt-end.show{animation:mtPop 0.35s cubic-bezier(0.34,1.56,0.64,1);}',
  '.mt-end.win{border-color:#2ecc8e;box-shadow:0 0 70px rgba(46,204,142,0.5);} .mt-end.win .mt-title{color:#2ecc8e;} .mt-end .r{color:#2ecc8e;} .mt-end .i{color:#ff6fb5;}',
  '.mt-end.lose{border-color:#f72585;box-shadow:0 0 70px rgba(247,37,133,0.5);} .mt-end.lose .mt-title{color:#ff5fa8;}',
  '.mt-pause{cursor:pointer;}'
  ].join('\n');
  document.head.appendChild(css);
  function svgT(x,y,s,fs,c){return '<text x="'+x+'" y="'+y+'" font-family="Space Mono,monospace" font-weight="700" font-size="'+fs+'" fill="'+c+'" text-anchor="middle">'+s+'</text>';}
  function rock(s,fs){return '<path d="M12 22 L30 8 L58 6 L78 20 L82 42 L70 64 L44 71 L18 62 L7 42Z" fill="#574a69" stroke="#9d90b5" stroke-width="2"/><ellipse cx="44" cy="39" rx="33" ry="22" fill="#0a0620"/>'+svgT(44,39+fs*0.34,s,fs,'#fff')+'<path d="M92 38h20m-8-8 9 8-9 8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';}
  var bits='';[126,162,198].forEach(function(x){bits+='<rect x="'+x+'" y="15" width="30" height="46" rx="5" fill="#e5383b" stroke="#ffd0d0" stroke-width="2"/>'+svgT(x+15,34,'1',17,'#fff')+'<rect x="'+(x+7)+'" y="37" width="16" height="2.5" fill="#fff"/>'+svgT(x+15,55,'8',17,'#fff');});
  var dg='';'3.1622'.split('').forEach(function(ch,i){dg+=svgT(127+i*18,46+Math.sin(i*1.1)*7,ch,29,ch==='.'?'#fff':DC[+ch]);});
  root=document.createElement('div');root.className='mt-root';root.id='meteor-round';
  root.innerHTML='<canvas></canvas><div class="mt-btns">'+
    '<button type="button" class="mt-fire mt-d" tabindex="-1"><span class="mt-key">D</span><span>Digits fire</span><small>irrational</small></button>'+
    '<button type="button" class="mt-fire mt-f" tabindex="-1"><span class="mt-key">F</span><span>Fraction fire</span><small>rational</small></button></div>'+
    '<div class="mt-count">3</div>'+
    '<div class="mt-card mt-pause"><div class="mt-title">Paused</div><div class="mt-line">Click or press Space</div></div>'+
    '<div class="mt-card mt-intro"><div class="mt-title">METEORS</div><div class="mt-level"></div>'+
      '<div class="mt-how"><span class="mt-key">F</span><svg viewBox="0 0 236 76">'+rock('3/8',24)+bits+'</svg><span><span class="g">Rational?</span><br>Fraction fire breaks it into pieces.</span></div>'+
      '<div class="mt-how"><span class="mt-key">D</span><svg viewBox="0 0 236 76">'+rock('√10',24)+dg+'</svg><span><span class="p">Irrational?</span><br>Its digits never stop or repeat.</span></div>'+
      '<div class="mt-rule">← → or mouse to move. Catch the pieces. Don\'t let one land!</div><div class="mt-news"></div>'+
      '<button type="button" class="mt-start">▶ Start</button></div>'+
    '<div class="mt-card mt-end"><div class="mt-title"></div><div class="mt-line"></div></div>';
  document.body.appendChild(root);
  var q=function(s){return root.querySelector(s);};
  cv=q('canvas');cx=cv.getContext('2d');
  el={news:q('.mt-news'),level:q('.mt-level'),intro:q('.mt-intro'),count:q('.mt-count'),pause:q('.mt-pause'),end:q('.mt-end'),endT:q('.mt-end .mt-title'),endS:q('.mt-end .mt-line'),F:q('.mt-f'),D:q('.mt-d')};
  q('.mt-start').addEventListener('click',begin);
  el.pause.addEventListener('click',resume);
  function aim(x){G.target=clamp(x,0,FW);}
  // Mouse: the dragon follows the pointer. Going to the buttons brings it back to where the pointer last rested,
  // so aim, then click a button works with a trackpad alone. Touch: tap or drag in the sky.
  root.addEventListener('pointermove',function(e){
    if(!G.open||(e.pointerType!=='mouse'&&e.target!==cv))return;
    if(e.clientX<FW){aim(e.clientX);G.mouseX=e.clientX;G.mouseT=G.t;}
    else if(e.pointerType==='mouse'&&G.mouseX!==null){aim(G.rest!==null?G.rest:G.x);G.mouseX=null;}
  });
  cv.addEventListener('pointerdown',function(e){e.preventDefault();if(e.clientX<FW){aim(e.clientX);if(e.pointerType==='mouse'){G.mouseX=e.clientX;G.mouseT=G.t;}}});
  [['F',el.F],['D',el.D]].forEach(function(b){
    b[1].addEventListener('pointerdown',function(e){e.preventDefault();fire(b[0]);});
  });
  root.addEventListener('contextmenu',function(e){e.preventDefault();});
  // While the round is open every key belongs to it (capture phase: the sorting game never sees them).
  function keys(e){
    if(!G.open)return;
    e.stopImmediatePropagation();
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    e.preventDefault();
    var k=(e.key||'').toLowerCase(),c=e.code,down=e.type==='keydown';
    if(e.type==='keypress')return;
    if(k==='arrowleft'||k==='arrowright'){
      if(down&&G.state!=='end'){G.target=null;G.mouseX=null;}
      if(k==='arrowleft')G.left=down;else G.right=down;return;}
    var f=k==='f'||c==='KeyF'?'F':k==='d'||c==='KeyD'?'D':null;
    if(f){el[f].classList.toggle('on',down);if(down&&!e.repeat)fire(f);return;}
    if(down&&!e.repeat&&(k===' '||c==='Space'||k==='enter')){if(G.paused)resume();else begin();}
  }
  ['keydown','keyup','keypress'].forEach(function(t){window.addEventListener(t,keys,true);});
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',function(){if(document.hidden)pause();});
  window.addEventListener('resize',function(){if(G.open)resize();});
}
build();
window.MeteorRound={open:open};

// ── HELPER: &meteors=mega|crazy|ultra|insane ──
var want=P.get('meteors'),helperUsed=false;
if(LEVELS[want]&&typeof startGame==='function'){
  var orig=window.startGame;
  window.startGame=function(){
    var r=orig.apply(this,arguments);
    if(!helperUsed){helperUsed=true;setTimeout(function(){
      if(trainingMode)return;
      answered=true;var tile=document.getElementById('drag-tile');if(tile)tile.classList.add('gone');
      open(want,{mega:1,crazy:2,ultra:3,insane:3}[want],function(){nextNumber();});
    },300);}
    return r;
  };
}
// Test hook (flag on only)
window.__meteor={get G(){return G;},tick:tick,fire:fire,begin:begin,pause:pause,resume:resume,makeDeck:makeDeck,digitsOf:digitsOf,add:addMeteor,hit:hit,
  RAT:RAT,IRR:IRR,PAIRS:PAIRS,LEVELS:LEVELS,low:low,geo:function(){return{S:S,W:W,H:H,FW:FW,PW:PW,GY:GY,DY:DY};}};
})();
