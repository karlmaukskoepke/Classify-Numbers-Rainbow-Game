/* CASTLE: explore a castle as the dragon. EAT the rationals (touch), BURN the irrationals (fire), stay away from POISON (not a real number).
   Off unless ?rd5=1 or ?castle=1|2|3. ?castle=N opens visit N straight away (no Play needed).
   window.CastleRound.open({level:1|2|3}, done); done({won,points}) runs once, after the last card is clicked away and the overlay is gone.
   Level 2 adds cube roots, level 3 adds poison.
   The caller owns lives, score and round order. All number work is exact (BigInt). */
(function(){
'use strict';
var P=new URLSearchParams(location.search),AUTO=P.get('castle');
if(P.get('rd5')!=='1'&&!AUTO)return;

// ── NUMBERS ── written as a student sees them; kind and value are worked out below, never typed in by hand
var PI60=3141592653589793238462643383279502884197169399375105820974944n; // π × 10^60, cut off
function gcd(a,b){a=a<0n?-a:a;while(b){var t=a%b;a=b;b=t;}return a;}
function iroot(n,k){ // whole part of the k-th root
  if(n<2n)return n;var lo=1n,hi=1n;while(hi**k<=n)hi*=2n;
  while(hi-lo>1n){var m=(lo+hi)/2n;if(m**k<=n)lo=m;else hi=m;}return lo;
}
var REPS={'0.333…':[1n,3n],'0.666…':[2n,3n],'0.121212…':[4n,33n],'0.1666…':[1n,6n],'0.444…':[4n,9n]};
var GROWS={'0.121121112…':function(k){return '1'.repeat(k)+'2';},'0.303003000…':function(k){return '3'+'0'.repeat(k);},'0.101001…':function(k){return '1'+'0'.repeat(k);}};
function plainFrac(s){ // "-12", "3.14", "2/3" → [n,d]
  var m=s.split('/');if(m.length===2)return[BigInt(m[0]),BigInt(m[1])];
  var d=s.split('.');return d.length===2?[BigInt(d[0]+d[1]),10n**BigInt(d[1].length)]:[BigInt(s),1n];
}
function low(n,d){var g=gcd(n,d)||1n;return{n:n/g,d:d/g};}
function ten(v,K){var s=v.toString();while(s.length<=K)s='0'+s;return s.slice(0,s.length-K)+'.'+s.slice(s.length-K);}
var SHOW=14;
function info(s){
  var o={s:s,kind:'rat',v:null,dec:'',more:false,why:''},K=40,neg=false,b=s;
  if(REPS[s])o.v=low(REPS[s][0],REPS[s][1]);
  else if(GROWS[s]){o.kind='irr';var t='0.';for(var k=1;t.length<SHOW+2;k++)t+=GROWS[s](k);o.dec=t.slice(0,SHOW+2);o.more=true;
    o.why='There is a pattern, but no block repeats. The digits never end.';return o;}
  else if(b.indexOf('π')>=0){o.kind='irr';var p=b==='2π'?2n*PI60:b==='π/2'?PI60/2n:PI60;o.dec=ten(p,60).slice(0,SHOW+2);o.more=true;
    o.why=b==='π'?'The digits of π never end and never repeat.':'It is built from π, so the digits never end or repeat.';return o;}
  else if(/[√∛]/.test(b)){
    if(b[0]==='-'){neg=true;b=b.slice(1);}
    var cube=b[0]==='∛',k2=cube?3n:2n,ins=b.slice(1).replace(/[()]/g,''),f=plainFrac(ins),q=low(f[0],f[1]);
    if(q.n<0n&&!cube){o.kind='poi';o.why='No real number times itself makes '+mn(ins)+'.';return o;}
    var an=q.n<0n?-q.n:q.n,rn=iroot(an,k2),rd=iroot(q.d,k2);if(q.n<0n)neg=true;
    if(rn**k2===an&&rd**k2===q.d)o.v=low(neg?-rn:rn,rd);
    else{o.kind='irr';o.dec=(neg?'−':'')+ten(iroot(an*10n**(k2*BigInt(K))/q.d,k2),K).slice(0,SHOW+2);o.more=true;
      o.why=(q.d===1n?mn(ins)+' is not a perfect '+(cube?'cube':'square'):'No fraction '+(cube?'cubed':'times itself')+' makes '+mn(ins))+', so the digits never end or repeat.';return o;}
  }else{
    var r=plainFrac(b);
    if(r[1]===0n){o.kind='poi';o.why='Undefined. Nothing times 0 makes '+r[0]+'.';return o;}
    o.v=low(r[0],r[1]);if(b.indexOf('.')>0&&o.v.d>10n)o.v={n:r[0],d:r[1]}; // 3.14 reads best as 314/100
  }
  // rational: digits by long division, and the count of unit pieces
  var n=o.v.n<0n?-o.v.n:o.v.n,d=o.v.d,w=(n/d).toString(),rem=n%d,ds='';
  while(rem&&ds.length<SHOW){rem*=10n;ds+=(rem/d).toString();rem%=d;}
  o.dec=(o.v.n<0n?'−':'')+w+(ds?'.'+ds:'');o.more=rem!==0n;
  var c=n===0n?'0 is rational: 0 copies of 1.':n+(n===1n?' copy of ':' copies of ')+(o.v.n<0n?'−':'')+(d===1n?'1':'1/'+d)+'.';
  o.why=c;return o;
}
function mn(s){return s.replace(/-/g,'−');}
// Look-alikes hang side by side. Some pairs are both rational or both irrational, so one never gives the other away.
var ROOTS=[
 ['√4 √5','√9 √10','√16 √15','√25 √24','√49 √50','√36 √35','√64 √60','√(1/4) √(2/3)','√(4/9) √(1/2)','√(9/16) √(9/10)', '√(1/4) √(4/9)','√81 √(9/16)','√1 √121','√144 √4','√100 √(1/9)', '√2 √20','√3 √30','√(1/3) √8','√11 √12','√7 √(3/4)'],
 ['√196 √200','√169 √170','√225 √215','√(25/36) √(5/36)','√0.09 √0.9','√(4/9) √(4/10)','√144 √140', '√(1/4) √(49/64)','√0.25 √(1/16)','√225 √(9/100)','-√9 √121', '√5 -√5','√(2/3) √32','√18 √(1/8)','√0.4 √40',
  '∛8 ∛9','∛27 √27','∛125 √125','∛216 ∛200','∛64 √60', '∛64 √64','∛1 √1','∛27 √256', '∛4 √8','∛2 ∛16','∛100 √250'],
 ['∛8 ∛9','∛27 √27','√(2/8) √(2/9)','√(8/2) √(8/3)','√(12/3) √12','√0.04 √0.4','∛125 √125','∛216 ∛200','√(50/2) √50','∛(1/8) √(1/8)', '∛64 √64','∛1 √1','√(3/12) √256','∛-27 √0.01', '∛4 √8','∛2 ∛16','∛25 √(1/5)','√250 ∛100', '∛-8 √-8','√-256 √256','∛-1 √-1','∛-64 √-64','√-225 √225','-√4 √-4','√-9 -√9','√-16 √16']
];
var OTHER=[
 ['3.14 π','0.121212… 0.121121112…','0.333… 0.303003000…','1.414 √2','22/7 2π','3 √3', '1/7 0.25','2/3 0.666…','-12 5/4','0.1666… 7','-3 1/3', 'π 2π','0.101001… π/2'],
 ['22/7 π','1.732 √3','0.444… √0.4','3.1416 2π', '1/7 -0.5','11/9 2.25','0.1666… -8', 'π/2 √7','0.121121112… 2π'],
 ['1/17 √17','22/7 π/2','0.121212… 0.121121112…','2.236 √5', '1/17 1/19','-2.5 0.1666…','1/13 0.05', 'π √10','0.303003000… 2π', '0/9 9/0','-6/0 -0.6','1/0 0/1','0/5 5/0','8/0 0.8']
];
var POISONS=[0,0,2];
function shuf(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function pairOf(t){return t.split(' ').map(info);}
function kinds(p){return p.map(function(x){return x.kind;}).sort().join('');}
function deal(visit){ // 7 pairs: hall, root room x2, sky x2, armory, dungeon
  var ro=ROOTS[visit-1].map(pairOf),ot=OTHER[visit-1].map(pairOf);
  function bad(p){return kinds(p).indexOf('poi')>=0;}
  for(var tries=0;tries<4000;tries++){
    var r=shuf(ro).slice(0,4),o=shuf(ot).slice(0,3),seen={},dup=false,c={ratrat:0,irrirr:0},poi=0;
    r.concat(o).forEach(function(p){var k=kinds(p);c[k]=(c[k]||0)+1;p.forEach(function(x){if(seen[x.s])dup=true;seen[x.s]=1;if(x.kind==='poi')poi++;});});
    if(dup||c.ratrat<1||c.irrirr<1||c.ratrat+c.irrirr<3||poi!==POISONS[visit-1])continue;
    var rest=shuf(r.slice(2).concat(o));
    if(bad(rest[0])||bad(rest[4]))continue; // no poison at the start, or where you drop into the dungeon
    return[rest[0],r[0],r[1],rest[1],rest[2],rest[3],rest[4]].map(function(p){return Math.random()<0.5?p:[p[1],p[0]];});
  }
  throw new Error('castle: no deal');
}

// ── THE CASTLE ── a square: rooms inside, clouds above the roof, the king in the middle. The rooms make a loop, so either way round works.
// tiles: # wall, ! edge of the sky, = platform and c cloud (jump up through them), ^v<> spikes, f fire, D door
var T=48,GW=64,GH=50,ROOF=16,grid;
var AREAS=['HALL','ROOT ROOM','SKY','ARMORY','DUNGEON'];
var SLOTS=[ // [x,y,area] in tiles, two per pair
 [8,43.9,0],[13,43.9,0],[11,28.9,1],[16,28.9,1],[11,22.9,1],[16,22.9,1],
 [15,10.9,2],[20,10.9,2],[39,6.9,2],[44,6.9,2],[43.5,25.9,3],[49,25.9,3],[43,42.9,4],[51,42.9,4]];
var BATS=[[6,25,40,1],[5,21,26,1],[24,34,8,1.1],[47,58,8,1.2],[41,59,23,1.1]];
var CHECK=[[19.5,32.5],[9.5,15.5],[32,15.5],[60.5,15.5],[40.5,32.5],[47,43.5],[35,47.5]]; // passing one of these counts as reaching it
function buildGrid(visit){
  grid=[];for(var y=0;y<GH;y++){grid.push([]);for(var x=0;x<GW;x++)grid[y].push(y<ROOF?(x===0||x===GW-1||y===0?'!':' '):'#');}
  function put(x0,y0,x1,y1,c){for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++)grid[y][x]=c;}
  // hall, and the way up
  put(2,36,29,47,' ');put(5,45,15,45,'=');put(18,42,26,42,'=');put(6,39,13,39,'=');put(20,38,26,38,'=');put(18,47,20,47,'^');put(15,36,16,36,'v');
  put(22,33,25,35,' ');put(22,35,25,35,'=');put(22,33,25,33,'=');
  // root room, and the hatch to the roof
  put(2,19,25,32,' ');put(8,30,18,30,'=');put(20,27,24,27,'=');put(8,24,18,24,'=');put(3,21,6,21,'=');put(9,32,16,32,'^');put(12,19,13,19,'v');
  put(4,16,7,18,' ');put(4,18,7,18,'=');put(4,16,7,16,'=');
  // the sky
  put(12,12,22,12,'c');put(30,12,33,12,'c');put(36,8,46,8,'c');put(50,12,52,12,'c');put(22,15,29,15,'^');put(36,15,42,15,'^');put(47,15,53,15,'^');
  // armory
  put(56,16,59,18,' ');put(38,19,61,32,' ');put(53,23,60,23,'=');put(41,27,51,27,'=');put(53,32,59,32,'^');put(48,19,49,19,'v');put(54,28,57,28,'=');put(53,20,57,20,'=');put(38,30,39,30,'=');
  // dungeon
  put(46,33,48,35,' ');put(33,36,55,47,' ');put(41,44,53,47,'#');put(38,47,40,47,'f');put(54,47,55,47,'f');put(36,45,38,45,'=');put(49,40,52,40,'=');put(48,37,50,37,'=');put(38,36,39,36,'v');
  put(30,44,32,47,' ');put(31,44,31,44,'v');
  // the king's room, a door on each side
  put(28,27,35,32,' ');put(26,29,27,32,'D');put(36,29,37,32,'D');
  if(visit>1){put(23,47,24,47,'f');put(2,25,2,28,'>');put(17,19,18,19,'v');put(43,19,44,20,'v');put(43,19,44,19,'#');}
  if(visit>2){put(12,36,13,36,'v');put(25,21,25,24,'<');put(61,25,61,28,'<');put(34,15,35,15,'^');put(33,40,33,42,'>');}
}
function thin(c){return c==='='||c==='c';}
function at(x,y){return x<0||y<0||x>=GW||y>=GH?'#':grid[y][x];}
function solid(c){return c==='#'||c==='!'||(c==='D'&&!G.open);}

// ── STATE ──
var RUN=300,ACC=2600,AIR=1500,GRAV=1500,JUMP=-640,JUMP2=-590,GLIDE=105,FALL=700,CLOCK=120,HW=19,HH=19,HEALTH=5;
var DC10=['#b9b9c6','#ff5252','#ff9326','#ffe600','#7ed321','#2ecc71','#19d3d3','#5a9bff','#b57bff','#ff4fa3'];
var MONO="'Space Mono',monospace",HEAD='Orbitron,monospace',SANS='Syne,sans-serif',GOLD='#ffd700';
var root=null,cv,cx,S=1,W=0,H=0,VW=0,G={on:false},keys={},sprites={};
function fresh(visit,done){
  var pairs=deal(visit),nums=[];
  pairs.forEach(function(p,i){p.forEach(function(n,j){var s=SLOTS[i*2+j];nums.push({n:n,x:s[0]*T+T/2,y:s[1]*T,area:s[2],near:0,digits:0,seen:false,known:false,gone:false,shake:0,ph:Math.random()*6});});});
  return{on:true,visit:visit,done:done,state:'intro',card:null,cardT:0,t:0,points:0,health:HEALTH,row:0,right:0,wrong:0,nums:nums,open:false,won:null,
    d:{x:3.5*T,y:47.5*T,air:1,late:0,glide:false,vx:0,vy:0,face:1,ground:true,flapT:0,fireT:0,mouth:0,inv:0,step:0,drop:0},safe:{x:3.5*T,y:47.5*T},time:CLOCK,bonus:0,
    trail:[],tail:[],shots:[],parts:[],pops:[],streams:[],cam:null,shake:0,free:0,
    bats:BATS.map(function(b,i){return{x0:b[0]*T,x1:b[1]*T,y0:b[2]*T,sp:b[3]*(0.8+0.25*visit),ph:i*1.7,x:0,y:0,dead:false};})};
}
function left(area){return G.nums.filter(function(q){return !q.gone&&q.n.kind!=='poi'&&(area==null||q.area===area);}).length;}

// ── RULES ──
function eat(q){
  var d=G.d;
  if(q.n.kind==='rat'){right(q);d.mouth=0.35;G.tail=tailOf(q.n);
    var c=Number(q.n.v.n<0n?-q.n.v.n:q.n.v.n),m=Math.min(12,c||1);
    for(var i=0;i<m;i++)G.parts.push({k:'piece',x:q.x+(i-(m-1)/2)*18,y:q.y,vx:(Math.random()-0.5)*160,vy:-140-Math.random()*120,t:0,life:0.7});
    pop(q.x,q.y-60,eqText(q.n),'#7dffc4');return;}
  mistake(q,q.n.kind==='poi'?'POISON!':'You can’t eat '+mn(q.n.s)+'!',q.n.kind==='poi'?mn(q.n.s)+' is not a real number.':mn(q.n.s)+' is irrational. Burn it!');
}
function burn(q){
  if(q.n.kind==='irr'){right(q);
    G.streams.push({x:q.x,y:q.y,s:q.n.dec.replace(/[^0-9]/g,''),t:0});
    for(var i=0;i<14;i++)G.parts.push({k:'spark',x:q.x,y:q.y,vx:(Math.random()-0.5)*420,vy:(Math.random()-0.5)*420,t:0,life:0.6,c:DC10[1+i%9]});
    pop(q.x,q.y-60,'digits never end!','#ffb3dc');return;}
  mistake(q,q.n.kind==='poi'?'POISON!':mn(q.n.s)+' won’t burn!',q.n.kind==='poi'?mn(q.n.s)+' is not a real number.':mn(q.n.s)+' is rational. Eat it!');
}
function right(q){
  var p=(q.known?0:q.digits>0?1:2)*G.visit;G.points+=p;q.gone=true;G.right++;G.row=q.known?0:G.row+1;
  if(p)pop(q.x+50,q.y-20,'+'+p,GOLD);
  if(G.row&&G.row%5===0&&G.health<HEALTH){G.health++;pop(G.d.x,G.d.y-70,'5 in a row: +1 ♥','#ff8fa3');}
  if(!left()&&!G.open){G.open=true;pop(G.d.x,G.d.y-100,'The king’s door is open!',GOLD);G.shake=0.5;}
}
function mistake(q,title,line){
  G.wrong++;G.row=0;q.known=true;q.shake=0.5;G.shake=0.3;
  var dead=q.n.kind==='poi'||G.health<=1;G.health=q.n.kind==='poi'?0:G.health-1;
  showCard({type:'why',title:title,num:q.n,line:line,why:q.n.why,then:dead?'lose':'back'});
}
function hurt(msg){
  if(G.d.inv>0)return;G.health--;G.shake=0.3;
  if(G.health<=0){showCard({type:'lose',msg:msg});return;}
  pop(G.d.x,G.d.y-50,msg,'#ff8fa3');toSafe();
}
function toSafe(){var d=G.d;d.x=G.safe.x;d.y=G.safe.y;d.vx=d.vy=0;d.inv=1.5;G.shots=[];}
function showCard(c){G.card=c;G.cardT=0;G.state='card';keys={};}
function nextCard(){
  var c=G.card;if(!c||G.cardT<0.6)return;G.card=null;
  if(c.type==='intro'){G.state='play';return;}
  if(c.type==='pause'){G.state='play';return;}
  if(c.then==='back'){G.state='play';toSafe();return;}
  if(c.then==='lose'){showCard({type:'lose'});return;}
  finish(c.type==='win');
}
function finish(won){
  var g=G;G={on:false};root.style.display='none';
  if(g.done)g.done({won:won,points:g.points});
}
function pop(x,y,s,c){G.pops.push({x:x,y:y,s:s,c:c,t:0});}
function eqText(n){var v=n.v,f=v.d===1n?mn(String(v.n)):mn(v.n+'/'+v.d);return(mn(n.s)===f?f:mn(n.s)+' = '+f)+'  ✓';}
function tailOf(n){return(n.dec.replace(/[−.]/g,'')).slice(0,9).split('').map(Number);}

// ── PHYSICS ──
function flap(){ // a jump, then one more in the air
  if(G.state!=='play')return;var d=G.d;
  if(d.ground||d.late>0){d.vy=JUMP;d.ground=false;d.late=0;}else if(d.air>0){d.air--;d.vy=JUMP2;puff(d.x,d.y+16);}else return;d.flapT=0.25;
}
function fire(){
  if(G.state!=='play')return;var d=G.d;if(d.fireT>0)return;d.fireT=0.34;d.mouth=0.2;
  G.shots.push({x:d.x+d.face*26,y:d.y+2,v:d.face*640+d.vx*0.3,t:0});
}
function step(dt){
  G.t+=dt;G.cardT+=dt;G.shake=Math.max(0,G.shake-dt);
  G.pops=G.pops.filter(function(p){p.t+=dt;return p.t<1.9;});
  if(G.state==='free'){G.free+=dt;ambient(dt);if(G.free>2)showCard({type:'win'});return;}
  if(G.state!=='play')return;
  G.time-=dt;if(G.time<=0){G.time=0;showCard({type:'lose',title:'Time’s up!'});return;}
  var d=G.d,dir=(keys.right?1:0)-(keys.left?1:0);
  d.fireT-=dt;d.mouth-=dt;d.flapT-=dt;d.inv-=dt;d.drop-=dt;if(dir)d.face=dir;
  var want=dir*RUN,a=(d.ground?ACC:AIR)*dt;d.vx+=Math.max(-a,Math.min(a,want-d.vx));
  d.vy=Math.min(FALL,d.vy+GRAV*dt);d.glide=!!keys.up&&!d.ground&&d.vy>=GLIDE;if(d.glide)d.vy=GLIDE;d.late-=dt;d.step+=Math.abs(d.vx)*dt;
  // sideways, then up and down
  d.x+=d.vx*dt;
  if(d.vx){var ex=d.x+Math.sign(d.vx)*HW,tx=Math.floor(ex/T);
    for(var ty=Math.floor((d.y-HH+2)/T);ty<=Math.floor((d.y+HH-2)/T);ty++)if(solid(at(tx,ty))){d.x=d.vx>0?tx*T-HW-0.01:(tx+1)*T+HW+0.01;d.vx=0;break;}}
  var oldFoot=d.y+HH;d.y+=d.vy*dt;d.ground=false;
  var x0=Math.floor((d.x-HW+3)/T),x1=Math.floor((d.x+HW-3)/T),x;
  if(d.vy>=0){var fy=Math.floor((d.y+HH)/T);
    for(x=x0;x<=x1;x++){var c=at(x,fy);if(solid(c)||(thin(c)&&oldFoot<=fy*T+1&&d.drop<=0)){d.y=fy*T-HH;d.vy=0;d.ground=true;d.air=1;d.late=0.09;d.glide=false;break;}}
    if(d.ground&&keys.down&&!solid(at(x0,fy))&&!solid(at(x1,fy))){d.drop=0.25;d.ground=false;d.y+=3;}
  }else{var hy=Math.floor((d.y-HH)/T);for(x=x0;x<=x1;x++)if(solid(at(x,hy))){d.y=(hy+1)*T+HH;d.vy=40;break;}}
  // tail beads follow the dragon's path
  var lt=G.trail[0];if(!lt||Math.hypot(lt.x-d.x,lt.y-d.y)>5){G.trail.unshift({x:d.x,y:d.y});if(G.trail.length>60)G.trail.pop();}
  // spikes and fire (a little smaller than they look)
  var hit=null;
  for(var yy=Math.floor((d.y-HH)/T);yy<=Math.floor((d.y+HH)/T);yy++)for(var xx=Math.floor((d.x-HW)/T);xx<=Math.floor((d.x+HW)/T);xx++){
    var h=at(xx,yy);if('^v<>f'.indexOf(h)<0)continue;
    var bx=[xx*T+8,yy*T+8,xx*T+T-8,yy*T+T-8];if(h==='^'||h==='f')bx[1]=yy*T+18,bx[3]+=8;if(h==='v')bx[3]=yy*T+T-18,bx[1]-=8;if(h==='<')bx[0]=xx*T+18;if(h==='>')bx[2]=xx*T+T-18;
    if(d.x+HW-4>bx[0]&&d.x-HW+4<bx[2]&&d.y+HH-2>bx[1]&&d.y-HH+4<bx[3])hit=h;}
  if(hit){hurt(hit==='f'?'Hot! −1 ♥':'Ouch! −1 ♥');return;}
  ambient(dt);if(G.state!=='play')return;
  if(d.ground){var fx=Math.floor(d.x/T),fl=Math.floor((d.y+HH+2)/T),ok=true;
    for(var i=-1;i<=1;i++)if('^vf<>'.indexOf(at(fx+i,fl-1))>=0||(!solid(at(fx+i,fl))&&!thin(at(fx+i,fl))))ok=false;
    if(ok&&!G.nums.some(function(q){return !q.gone&&Math.abs(q.x-d.x)<95&&Math.abs(q.y-d.y)<80;}))G.safe={x:d.x,y:d.y};}
  CHECK.forEach(function(c){if(Math.abs(d.x-c[0]*T)<130&&Math.abs(d.y-c[1]*T)<170)G.safe={x:c[0]*T,y:c[1]*T+T/2-HH-0.5};});
  // numbers
  for(var k=0;k<G.nums.length;k++){var q=G.nums[k];if(q.gone)continue;q.shake=Math.max(0,q.shake-dt);
    var dx=Math.abs(q.x-d.x),dy=Math.abs(q.y-d.y);
    if(Math.hypot(dx,dy)<175){q.near+=dt;if(q.near>1.1&&q.n.kind!=='poi'){var full=q.n.dec.length;q.digits=Math.min(full,1+Math.floor((q.near-1.1)/0.28));}
      if(q.near>1.1&&q.n.kind==='poi')q.digits=1;}
    else if(!q.digits)q.near=0;
    if(dx<HW+34&&dy<HH+27&&d.inv<=0){eat(q);if(G.state!=='play')return;}
  }
  // the throne room
  if(G.open&&d.x>28.4*T&&d.x<35.6*T&&d.y>27*T&&d.y<33*T){G.bonus=Math.ceil(G.time/5)*G.visit;G.points+=10*G.visit+G.bonus;G.state='free';G.free=0;}
}
function ambient(dt){
  var d=G.d;
  G.bats.forEach(function(b){if(b.dead)return;var u=(1-Math.cos(G.t*0.55*b.sp+b.ph))/2;var nx=b.x0+(b.x1-b.x0)*u;b.dir=nx>=b.x?1:-1;b.x=nx;b.y=b.y0+Math.sin(G.t*2.2+b.ph)*34;
    if(G.state==='play'&&d.inv<=0&&Math.hypot(b.x-d.x,b.y-d.y)<32)hurt('Bat! −1 ♥');});
  if(G.state==='card')return;
  G.shots=G.shots.filter(function(s){
    s.t+=dt;s.x+=s.v*dt;if(s.t>0.5)return false;
    if(solid(at(Math.floor(s.x/T),Math.floor(s.y/T)))){puff(s.x,s.y);return false;}
    for(var i=0;i<G.bats.length;i++){var b=G.bats[i];if(!b.dead&&Math.hypot(b.x-s.x,b.y-s.y)<36){b.dead=true;puff(b.x,b.y);pop(b.x,b.y-30,'Poof!','#cbbcff');return false;}}
    for(var k=0;k<G.nums.length;k++){var q=G.nums[k];if(!q.gone&&G.state==='play'&&Math.abs(q.x-s.x)<44&&Math.abs(q.y-s.y)<40){burn(q);return false;}}
    return true;});
  G.parts=G.parts.filter(function(p){p.t+=dt;if(p.k==='piece'&&p.t>0.25){p.vx+=(d.x-p.x)*30*dt;p.vy+=(d.y-p.y)*30*dt;}else p.vy+=300*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.t<p.life;});
  G.streams=G.streams.filter(function(s){s.t+=dt;return s.t<1.8;});
}
function puff(x,y){for(var i=0;i<8;i++)G.parts.push({k:'spark',x:x,y:y,vx:(Math.random()-0.5)*260,vy:(Math.random()-0.5)*260,t:0,life:0.4,c:i%2?'#ff9326':'#ffe600'});}

// ── DRAWING NUMBERS ── real fraction bars and root signs
function parse(s){
  if(s[0]==='-'&&/[√∛]/.test(s))return{k:'neg',x:parse(s.slice(1))};
  if(s[0]==='√'||s[0]==='∛')return{k:'root',cube:s[0]==='∛',x:parse(s.slice(1).replace(/[()]/g,''))};
  var m=s.split('/');if(m.length===2)return{k:'frac',a:m[0],b:m[1]};
  return{k:'text',s:s};
}
function font(px,f,w){cx.font=(w||700)+' '+px+'px '+(f||MONO);}
function box(e,fs){ // width, and height above and below the middle line
  var b,a;font(fs);
  if(e.k==='text')return{w:cx.measureText(mn(e.s)).width,u:fs*0.42,d:fs*0.42};
  if(e.k==='neg'){b=box(e.x,fs);return{w:b.w+fs*0.62,u:b.u,d:b.d};}
  if(e.k==='frac'){font(fs*0.8);return{w:Math.max(cx.measureText(mn(e.a)).width,cx.measureText(mn(e.b)).width)+fs*0.24,u:fs*0.88,d:fs*0.88};}
  b=box(e.x,fs);return{w:b.w+fs*0.78,u:b.u+fs*0.2,d:b.d};
}
function put(e,x,y,fs,col){
  cx.fillStyle=col;cx.strokeStyle=col;cx.textAlign='left';cx.textBaseline='middle';cx.lineJoin='round';cx.lineCap='round';
  if(e.k==='text'){font(fs);cx.fillText(mn(e.s),x,y+fs*0.04);return;}
  if(e.k==='neg'){font(fs);cx.fillText('−',x,y+fs*0.04);put(e.x,x+fs*0.62,y,fs,col);return;}
  var b=box(e,fs);
  if(e.k==='frac'){font(fs*0.8);cx.textAlign='center';cx.fillText(mn(e.a),x+b.w/2,y-fs*0.44);cx.fillText(mn(e.b),x+b.w/2,y+fs*0.52);
    cx.lineWidth=Math.max(2,fs*0.075);cx.beginPath();cx.moveTo(x+fs*0.04,y);cx.lineTo(x+b.w-fs*0.04,y);cx.stroke();return;}
  cx.lineWidth=Math.max(2,fs*0.075);cx.beginPath();cx.moveTo(x+fs*0.06,y+b.d*0.25);cx.lineTo(x+fs*0.2,y+b.d*0.12);cx.lineTo(x+fs*0.36,y+b.d);cx.lineTo(x+fs*0.58,y-b.u);cx.lineTo(x+b.w-fs*0.04,y-b.u);cx.stroke();
  if(e.cube){font(fs*0.46);cx.textAlign='center';cx.fillText('3',x+fs*0.17,y-b.u*0.42);}
  put(e.x,x+fs*0.68,y,fs,col);
}
function putMid(s,x,y,fs,maxW,maxH,col){var e=parse(s),b=box(e,fs),k=Math.min(1,maxW/b.w,maxH/(b.u+b.d));fs*=k;b=box(e,fs);put(e,x-b.w/2,y+(b.u-b.d)/2,fs,col);return b.w;}

// ── DRAWING THE CASTLE ──
function tileSprite(name,fn){var c=document.createElement('canvas'),z=Math.ceil(T*S);c.width=c.height=z;var g=c.getContext('2d');g.scale(z/T,z/T);fn(g);sprites[name]=c;}
function makeSprites(){
  function brick(base,line,hi){return function(g){g.fillStyle=base;g.fillRect(0,0,T,T);g.fillStyle=hi;g.fillRect(1,1,28,3);g.fillRect(33,1,14,3);g.fillRect(1,25,12,3);g.fillRect(17,25,30,3);g.fillStyle=line;g.fillRect(0,22,T,2);g.fillRect(0,46,T,2);g.fillRect(30,0,2,22);g.fillRect(14,24,2,22);};}
  tileSprite('#',brick('#3b3763','#221f42','#514c82'));
  tileSprite('bg',brick('#17152f','#110f25','#1b1938'));
  tileSprite('=',function(g){g.fillStyle='#8a5a34';g.fillRect(0,0,T,13);g.fillStyle='#c08a55';g.fillRect(0,0,T,4);g.fillStyle='#5a381e';g.fillRect(0,11,T,3);g.fillRect(23,4,2,8);});
  function spike(rot){return function(g){g.translate(T/2,T/2);g.rotate(rot);g.translate(-T/2,-T/2);for(var i=0;i<3;i++){g.fillStyle='#c9d2e6';g.beginPath();g.moveTo(i*16,T);g.lineTo(i*16+8,10);g.lineTo(i*16+16,T);g.fill();g.fillStyle='#8390ad';g.beginPath();g.moveTo(i*16+8,10);g.lineTo(i*16+16,T);g.lineTo(i*16+9,T);g.fill();}};}
  tileSprite('^',spike(0));tileSprite('v',spike(Math.PI));tileSprite('<',spike(-Math.PI/2));tileSprite('>',spike(Math.PI/2));
  tileSprite('D',function(g){g.fillStyle='#6b4423';g.fillRect(0,0,T,T);g.fillStyle='#4a2d15';g.fillRect(15,0,2,T);g.fillRect(31,0,2,T);g.fillStyle=GOLD;g.fillRect(0,20,T,6);});
}
function cloud(x,y,w){cx.fillStyle='#e9ecff';for(var i=0;i<w;i++){var r=24+((i*37+x)%5)*3;cx.beginPath();cx.arc((x+i)*T+T/2,y*T+22,Math.min(r,30),0,7);cx.fill();}cx.fillStyle='#fff';rr(x*T-8,y*T,w*T+16,26,13);cx.fill();}
function spr(n,x,y){cx.drawImage(sprites[n],x,y,T+0.5,T+0.5);}
function draw(){
  var d=G.d,vh=768,tx=Math.max(0,Math.min(GW*T-VW,d.x+d.face*70-VW/2)),ty=Math.max(0,Math.min(GH*T-vh,d.y-vh*0.55));
  if(!G.cam)G.cam={x:tx,y:ty};G.cam.x+=(tx-G.cam.x)*0.09;G.cam.y+=(ty-G.cam.y)*0.11;
  var cxo=G.cam.x+(G.shake>0?Math.sin(G.t*70)*G.shake*14:0),cyo=G.cam.y;
  cx.setTransform(S,0,0,S,0,0);cx.fillStyle='#0d0b1e';cx.fillRect(0,0,VW,vh);
  cx.save();cx.translate(-cxo,-cyo);
  var x0=Math.max(0,Math.floor(cxo/T)),x1=Math.min(GW-1,Math.floor((cxo+VW)/T)),y0=Math.max(0,Math.floor(cyo/T)),y1=Math.min(GH-1,Math.floor((cyo+vh)/T)),x,y,c;
  if(y0<=ROOF)sky(cxo,cyo,vh);
  for(y=Math.max(y0,ROOF);y<=y1;y++)for(x=x0;x<=x1;x++)if(at(x,y)!=='#')spr('bg',x*T,y*T);
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){if(y>ROOF&&x%8===3&&y%7===2&&at(x,y)===' '&&at(x,y+1)===' '&&at(x,y-1)===' ')torch(x*T+T/2,y*T+T/2);}
  king();
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){c=at(x,y);if(c===' '||c==='!')continue;
    if(c==='c'){if(at(x-1,y)!=='c'||x===x0){var w=1,sx=x;while(at(sx-1,y)==='c')sx--;while(at(sx+w,y)==='c')w++;cloud(sx,y,w);}continue;}
    if(c==='f'){flame(x,y);continue;}
    if(c==='D'){if(!G.open)spr('D',x*T,y*T);continue;}
    spr(c,x*T,y*T);
    if(c==='#'&&at(x,y-1)!=='#'){cx.fillStyle='#8f86d8';cx.fillRect(x*T,y*T,T+0.5,5);}}
  G.nums.forEach(function(q){if(!q.gone&&q.x>cxo-120&&q.x<cxo+VW+120)plaque(q);});
  G.bats.forEach(function(b){if(!b.dead)bat(b);});
  G.streams.forEach(function(s){font(26);cx.textAlign='center';cx.textBaseline='middle';for(var i=0;i<s.s.length;i++){var u=s.t*1.5-i*0.07;if(u<0)continue;cx.globalAlpha=Math.max(0,1-u/1.7);cx.fillStyle=DC10[+s.s[i]];cx.fillText(s.s[i],s.x+u*330,s.y-u*150+Math.sin(u*7+i)*18);}cx.globalAlpha=1;});
  dragon();
  G.shots.forEach(function(s){for(var i=0;i<5;i++){cx.globalAlpha=1-i*0.18;cx.fillStyle=['#fff6c2','#ffe600','#ff9326','#ff5b2e','#c2281d'][i];cx.beginPath();cx.arc(s.x-Math.sign(s.v)*i*11,s.y+Math.sin(G.t*40+i)*3,13-i*1.8,0,7);cx.fill();}cx.globalAlpha=1;});
  G.parts.forEach(function(p){cx.globalAlpha=Math.max(0,1-p.t/p.life);cx.fillStyle=p.k==='piece'?'#7dffc4':p.c;if(p.k==='piece'){cx.fillRect(p.x-8,p.y-8,16,16);cx.strokeStyle='#0b3b28';cx.lineWidth=2;cx.strokeRect(p.x-8,p.y-8,16,16);}else{cx.beginPath();cx.arc(p.x,p.y,5,0,7);cx.fill();}cx.globalAlpha=1;});
  G.pops.forEach(function(p){cx.globalAlpha=Math.min(1,(1.9-p.t)*2);label(p.s,p.x,p.y-p.t*28,24,p.c);cx.globalAlpha=1;});
  cx.restore();hud(cxo,cyo);if(G.card)card();
}
function sky(ox,oy,vh){var g=cx.createLinearGradient(0,0,0,ROOF*T);g.addColorStop(0,'#141a4a');g.addColorStop(1,'#6a4a9c');cx.fillStyle=g;cx.fillRect(ox,oy,VW,vh);
  cx.fillStyle='#fff';for(var i=0;i<70;i++){cx.globalAlpha=0.3+0.5*Math.abs(Math.sin(i*7+G.t));cx.fillRect(((i*397)%(GW*T)+ox*0.4)%(GW*T),(i*211)%(12*T),3,3);}cx.globalAlpha=1;
  cx.fillStyle='#fff3c4';cx.beginPath();cx.arc(52*T+ox*0.2,3.4*T,58,0,7);cx.fill();
  for(var x=0;x<GW;x+=2)if(at(x,ROOF)==='#'){cx.fillStyle='#2b2850';cx.fillRect(x*T,(ROOF-1)*T+8,T,T);}}
function label(s,x,y,fs,col){font(fs);cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.strokeStyle='#0a0818';cx.lineWidth=fs*0.28;cx.strokeText(s,x,y);cx.fillStyle=col;cx.fillText(s,x,y);}
function torch(x,y){var f=Math.sin(G.t*9+x)*3;cx.globalAlpha=0.10;cx.fillStyle='#ffb347';cx.beginPath();cx.arc(x,y,62+f,0,7);cx.fill();cx.globalAlpha=0.75;cx.fillStyle='#6b4423';cx.fillRect(x-3,y+4,6,20);cx.fillStyle='#ff9326';cx.beginPath();cx.ellipse(x,y-3,7,13+f,0,0,7);cx.fill();cx.fillStyle='#ffe98a';cx.beginPath();cx.ellipse(x,y,3.5,7,0,0,7);cx.fill();cx.globalAlpha=1;}
function flame(x,y){for(var i=0;i<3;i++){var h=30+Math.sin(G.t*8+x*3+i*2)*9,px=x*T+8+i*16;[['#d63a1e',1],['#ff9326',0.68],['#ffe600',0.36]].forEach(function(f){cx.fillStyle=f[0];cx.beginPath();cx.moveTo(px-10*f[1]-1,y*T+T);cx.quadraticCurveTo(px-9*f[1],y*T+T-h*f[1]*0.6,px,y*T+T-h*f[1]);cx.quadraticCurveTo(px+9*f[1],y*T+T-h*f[1]*0.6,px+10*f[1]+1,y*T+T);cx.fill();});}}
function rr(x,y,w,h,r){cx.beginPath();cx.roundRect(x,y,w,h,r);}
function plaque(q){
  var e=parse(q.n.s),b=box(e,36),w=Math.max(86,Math.min(176,b.w+26)),h=74,x=q.x+(q.shake>0?Math.sin(q.shake*60)*6:0),y=q.y+Math.sin(G.t*2+q.ph)*3;
  cx.strokeStyle='#6d64a8';cx.lineWidth=3;cx.fillStyle='#0c0a1c';rr(x-w/2,y-h/2,w,h,12);cx.fill();cx.strokeStyle=GOLD;cx.stroke();
  putMid(q.n.s,x,y,36,w-16,h-12,'#ffffff');
  if(q.digits>0){var s=q.n.kind==='poi'?'= ???':'= '+q.n.dec.slice(0,q.digits)+(q.n.more&&q.digits>=q.n.dec.length?'…':''),yy=y-h/2-24;
    font(22);var tw=cx.measureText(s).width;cx.fillStyle='rgba(8,6,20,0.88)';rr(x-tw/2-10,yy-18,tw+20,34,8);cx.fill();
    cx.textAlign='left';cx.textBaseline='middle';var px=x-tw/2;for(var i=0;i<s.length;i++){cx.fillStyle=/[0-9]/.test(s[i])?DC10[+s[i]]:'#fff';cx.fillText(s[i],px,yy);px+=cx.measureText(s[i]).width;}}
}
function bat(b){var f=Math.sin(G.t*16+b.ph)*12;cx.save();cx.translate(b.x,b.y);cx.fillStyle='#7a2c52';cx.beginPath();cx.moveTo(0,2);cx.quadraticCurveTo(-16,-20-f,-36,-4-f);cx.quadraticCurveTo(-22,2,-18,10);cx.quadraticCurveTo(-8,4,0,10);cx.quadraticCurveTo(8,4,18,10);cx.quadraticCurveTo(22,2,36,-4-f);cx.quadraticCurveTo(16,-20-f,0,2);cx.fill();
  cx.fillStyle='#a33a6c';cx.beginPath();cx.ellipse(0,3,10,13,0,0,7);cx.fill();cx.beginPath();cx.moveTo(-8,-6);cx.lineTo(-7,-17);cx.lineTo(-1,-9);cx.lineTo(1,-9);cx.lineTo(7,-17);cx.lineTo(8,-6);cx.fill();cx.fillStyle='#ffe600';cx.beginPath();cx.arc(-4,-1,2.6,0,7);cx.arc(4,-1,2.6,0,7);cx.fill();cx.restore();}
function dragon(){
  var d=G.d,R=21;if(d.inv>0&&Math.floor(d.inv*12)%2===0&&G.state==='play')return;
  // tail: the decimal of the last number eaten
  var beads=G.tail.length?G.tail:[null,null,null,null];
  for(var i=beads.length-1;i>=0;i--){var p=G.trail[Math.min(G.trail.length-1,5+i*4)];if(!p)continue;var r=12-i*0.5;cx.fillStyle='#14122c';cx.strokeStyle=beads[i]==null?'#6c63ff':DC10[beads[i]];cx.lineWidth=3;cx.beginPath();cx.arc(p.x,p.y+4,r,0,7);cx.fill();cx.stroke();
    if(beads[i]!=null){font(14);cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#fff';cx.fillText(beads[i],p.x,p.y+5);}}
  cx.save();cx.translate(d.x,d.y);cx.scale(d.face,1);
  if(d.ground){for(i=0;i<2;i++){var st=Math.sin(d.step*0.055+i*Math.PI)*7*(Math.abs(d.vx)>20?1:0);cx.fillStyle='#8070e0';cx.beginPath();cx.ellipse(-8+i*15+st,R-4,8,5,0,0,7);cx.fill();}}
  else if(!d.glide)cx.rotate(Math.max(-0.35,Math.min(0.4,d.vy/1200)));
  var wb=d.ground?6:d.glide?-14:d.flapT>0?20:-8+Math.sin(G.t*8)*4; // wings beat down on a flap
  cx.fillStyle='#6c63ff';cx.strokeStyle='#b0a8ff';cx.lineWidth=2;cx.beginPath();cx.moveTo(-2,-6);cx.quadraticCurveTo(-24,-34+wb,-46,-22+wb*1.6);cx.quadraticCurveTo(-34,-10+wb*0.8,-32,0+wb*0.5);cx.quadraticCurveTo(-20,-4,-8,6);cx.closePath();cx.fill();cx.stroke();
  cx.fillStyle='#34347a';cx.strokeStyle='#a79cff';cx.lineWidth=2.5;cx.beginPath();cx.arc(0,0,R,0,7);cx.fill();cx.stroke();
  cx.fillStyle='#a394ff';cx.beginPath();cx.moveTo(-9,-17);cx.lineTo(-15,-33);cx.lineTo(-1,-20);cx.fill();cx.beginPath();cx.moveTo(3,-20);cx.lineTo(3,-34);cx.lineTo(11,-17);cx.fill();
  var o=d.mouth>0?0.32:0.05;
  cx.fillStyle='#4a48a0';[-1,1].forEach(function(u){cx.save();cx.translate(13,3);cx.rotate(u*o);cx.beginPath();cx.moveTo(0,u<0?-11:0);cx.quadraticCurveTo(18,u<0?-10:1,30,u<0?-3:1);cx.lineTo(30,u<0?0:4);cx.quadraticCurveTo(16,u<0?0:12,0,u<0?0:10);cx.closePath();cx.fill();cx.stroke();
    cx.fillStyle='#fff';for(var t=0;t<3;t++){cx.beginPath();cx.moveTo(9+t*7,0);cx.lineTo(12+t*7,-u*5);cx.lineTo(15+t*7,0);cx.fill();}cx.restore();cx.fillStyle='#4a48a0';});
  cx.fillStyle='#fff';cx.beginPath();cx.ellipse(7,-8,6.5,6,0,0,7);cx.fill();cx.fillStyle='#1a0838';cx.beginPath();cx.arc(9,-8,3.2,0,7);cx.fill();
  cx.restore();
}
function king(){ // King Rational is the 1
  var x=32*T,y=33*T-40,f=G.state==='free'?Math.abs(Math.sin(G.free*6))*26:0;
  cx.save();cx.translate(x,y-f);cx.fillStyle='#2ecc8e';cx.strokeStyle='#d8ffee';cx.lineWidth=3;rr(-34,-34,68,68,8);cx.fill();cx.stroke();
  cx.fillStyle=GOLD;cx.beginPath();cx.moveTo(-30,-38);cx.lineTo(-34,-68);cx.lineTo(-15,-52);cx.lineTo(0,-74);cx.lineTo(15,-52);cx.lineTo(34,-68);cx.lineTo(30,-38);cx.fill();
  font(46);cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#06281b';cx.fillText('1',0,2);
  cx.beginPath();cx.arc(-21,-10,4.5,0,7);cx.arc(21,-10,4.5,0,7);cx.fill();cx.strokeStyle='#06281b';cx.beginPath();cx.arc(0,14,14,0.5,2.64);cx.stroke();cx.restore();
  if(G.state!=='free'){cx.fillStyle='#8a93ad';for(var i=-3;i<=3;i++)cx.fillRect(x+i*18-2.5,33*T-160,5,160);cx.fillRect(x-62,33*T-164,124,8);}
}
function hud(ox,oy){
  var i,x;cx.textBaseline='middle';
  cx.fillStyle='rgba(8,6,20,0.82)';rr(10,14,HEALTH*30+14,38,9);cx.fill();font(26);x=cx.measureText(G.points+' pts').width;rr(VW-30-x,14,x+20,38,9);cx.fill();
  font(30);cx.textAlign='left';for(i=0;i<HEALTH;i++){cx.fillStyle=i<G.health?'#ff4d6d':'#3a3558';cx.fillText('♥',20+i*30,34);}
  cx.textAlign='right';cx.fillStyle=GOLD;font(26);cx.fillText(G.points+' pts',VW-20,34);
  var cur=curArea(),ws=AREAS.map(function(a){font(17,HEAD,800);return cx.measureText(a).width+48;}),sum=ws.reduce(function(a,b){return a+b+8;},-8);x=VW/2-sum/2;
  AREAS.forEach(function(a,k){var n=left(k);cx.fillStyle='rgba(8,6,20,0.82)';rr(x,14,ws[k],38,9);cx.fill();cx.lineWidth=k===cur?3:1.5;cx.strokeStyle=k===cur?GOLD:'#5b5590';cx.stroke();
    font(17,HEAD,800);cx.textAlign='left';cx.fillStyle=n?'#fff':'#7dffc4';cx.fillText(a,x+10,34);font(19);cx.textAlign='right';cx.fillText(n||'✓',x+ws[k]-10,34);x+=ws[k]+8;});
  var sec=Math.ceil(G.time),hurry=sec<=20,tm=Math.floor(sec/60)+':'+('0'+sec%60).slice(-2),big=hurry?44+Math.sin(G.t*10)*3:36;cx.fillStyle='rgba(8,6,20,0.82)';rr(VW/2-62,58,124,50,10);cx.fill();label(tm,VW/2,84,big,hurry?'#ff5d73':'#fff');
  // an arrow when everything left is off screen
  if(G.state!=='play')return;
  var d=G.d,tg=null,best=1e9;
  if(G.open)tg=d.x<32*T?{x:26*T,y:31*T}:{x:38*T,y:31*T};
  else if(left()<=5)G.nums.forEach(function(q){if(q.gone||q.n.kind==='poi')return;var z=Math.hypot(q.x-d.x,q.y-d.y);if(z<best){best=z;tg=q;}});
  if(tg&&(tg.x<ox||tg.x>ox+VW||tg.y<oy||tg.y>oy+768)){var a=Math.atan2(tg.y-d.y,tg.x-d.x);cx.save();cx.translate(d.x-ox+Math.cos(a)*92,d.y-oy+Math.sin(a)*92);cx.rotate(a);cx.fillStyle=GOLD;cx.beginPath();cx.moveTo(18+Math.sin(G.t*7)*4,0);cx.lineTo(-10,-14);cx.lineTo(-10,14);cx.fill();cx.restore();}
}
function curArea(){var x=G.d.x/T,y=G.d.y/T;return y<ROOF?2:y<34?(x<32?1:3):x<31?0:4;}

// ── CARDS ── nothing moves on until the student clicks
function lines(s,maxW){var out=[],l='';s.split(' ').forEach(function(w){if(l&&cx.measureText(l+' '+w).width>maxW){out.push(l);l=w;}else l=l?l+' '+w:w;});out.push(l);return out;}
function para(s,x,y,maxW,fs,col,f,wt){font(fs,f,wt);cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=col;var L=lines(s,maxW);font(fs,f,wt);L.forEach(function(l,i){cx.fillText(l,x,y+i*fs*1.3);});return y+L.length*fs*1.3;}
function card(){
  var c=G.card,w=Math.min(900,VW-60),h=c.type==='intro'?(G.visit>2?690:610):480,x=VW/2,y0=384-h/2,y;
  cx.fillStyle='rgba(5,4,14,0.72)';cx.fillRect(0,0,VW,768);
  cx.fillStyle='#12102a';rr(x-w/2,y0,w,h,22);cx.fill();cx.lineWidth=4;cx.strokeStyle=c.type==='why'||c.type==='lose'?'#ff4d6d':GOLD;cx.stroke();
  if(c.type==='intro'){
    para('THE CASTLE',x,y0+58,w,50,GOLD,HEAD,900);para('Clear every number. Free the king. 2 minutes!',x,y0+116,w-60,28,'#fff',SANS,700);
    rule(x-w/4,y0+172,'EAT','the rationals','Touch them.','#7dffc4','3/4');rule(x+w/4,y0+172,'BURN','the irrationals','Fire at them.','#ff9ad0','√2');
    y=y0+400;
    if(G.visit>2){cx.fillStyle='#2b1020';rr(x-w/2+30,y-30,w-60,76,12);cx.fill();para('NEW: √−4 and 5/0 are not real numbers. They are POISON.',x,y-8,w-80,24,'#ff9aa8',MONO,700);para('Don’t touch them. Don’t burn them.',x,y+24,w-80,24,'#fff',MONO,700);y+=82;}
    para('← → run      ↓ drop down      SPACE fire',x,y+6,w-40,25,'#fff',MONO,700);
    para('↑ jump      ↑ again: double jump      hold ↑: glide',x,y+46,w-40,25,'#fff',MONO,700);
    para('Decide before the decimal shows up: double points.',x,y+94,w-40,24,'#cbbcff',SANS,700);
  }else if(c.type==='why'){
    para(c.title,x,y0+60,w-60,42,'#ff8fa3',HEAD,900);
    putMid(c.num.s,x,y0+168,86,w-120,120,'#fff');
    para(c.line,x,y0+268,w-60,33,'#fff',MONO,700);para(c.num.kind==='rat'&&c.num.v?whyRat(c.num):c.num.why,x,y0+324,w-100,27,'#cbd0ff',MONO,700);
  }else if(c.type==='lose'){
    para(c.title||'The dragon is worn out!',x,y0+90,w-60,46,'#ff8fa3',HEAD,900);para(G.right+' numbers cleared',x,y0+200,w-60,36,'#fff',MONO,700);para(G.points+' points',x,y0+270,w-60,48,GOLD,MONO,700);
  }else if(c.type==='win'){
    para('The king is free!',x,y0+90,w-60,52,GOLD,HEAD,900);para(G.right+' numbers cleared, '+G.wrong+(G.wrong===1?' mistake':' mistakes'),x,y0+180,w-60,32,'#fff',MONO,700);para('Time bonus: +'+G.bonus,x,y0+236,w-60,32,'#7dffc4',MONO,700);para(G.points+' points',x,y0+310,w-60,48,GOLD,MONO,700);
  }else if(c.type==='pause')para('Paused',x,y0+200,w,52,GOLD,HEAD,900);
  if(G.cardT>0.6){cx.globalAlpha=0.65+0.35*Math.sin(G.t*5);para(c.type==='intro'?'Click to start':'Click for next',x,y0+h-42,w,30,GOLD,HEAD,800);cx.globalAlpha=1;}
}
function rule(x,y,a,b,c,col,ex){cx.strokeStyle=col;cx.lineWidth=3;rr(x-190,y,380,176,14);cx.stroke();para(a,x-70,y+48,240,44,col,HEAD,900);para(b,x-70,y+96,240,23,'#fff',SANS,700);para(c,x-70,y+136,240,21,'#bdb8dc',SANS,700);cx.fillStyle='#0c0a1c';rr(x+66,y+44,96,86,12);cx.fill();cx.lineWidth=3;cx.strokeStyle=GOLD;cx.stroke();putMid(ex,x+114,y+87,40,80,72,'#fff');}
function whyRat(n){var v=n.v,f=mn(v.d===1n?String(v.n):v.n+'/'+v.d);return(f===mn(n.s)?'':mn(n.s)+' = '+f+'. ')+'That is '+(v.n===0n?'0 copies of 1.':n.why);}

// ── RUNNING ──
function size(){var r=Math.min(window.devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*r;cv.height=H*r;S=cv.height/768;VW=cv.width/S;makeSprites();}
var last=0,acc=0,manual=false;
function loop(t){if(!G.on)return;if(!manual){var dt=Math.min(0.05,(t-last)/1000||0);last=t;acc+=dt;while(acc>=1/120&&G.on){step(1/120);acc-=1/120;}if(G.on)draw();}requestAnimationFrame(loop);}
function onKey(e){
  if(!G.on)return;var down=e.type==='keydown',k=e.key,n={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'up',' ':'fire',f:'fire',F:'fire',Enter:'go',Escape:'esc'}[k];
  if(e.ctrlKey||e.metaKey||e.altKey)return;e.stopImmediatePropagation();if(!n)return;e.preventDefault();
  if(!down){keys[n]=false;return;}if(e.repeat)return;
  if(G.state==='card'){if(n==='go'||n==='fire')nextCard();else keys[n]=true;return;}
  keys[n]=true;if(n==='up')flap();if(n==='fire')fire();if(n==='esc'&&G.state==='play')showCard({type:'pause'});
}
function build(){
  root=document.createElement('div');root.id='castle-round';root.style.cssText='position:fixed;inset:0;z-index:400;background:#0d0b1e;';
  cv=document.createElement('canvas');cv.style.cssText='width:100%;height:100%;display:block;';root.appendChild(cv);document.body.appendChild(root);cx=cv.getContext('2d');
  cv.addEventListener('pointerdown',function(e){e.preventDefault();if(G.state==='card')nextCard();});
  ['keydown','keyup'].forEach(function(t){window.addEventListener(t,onKey,true);});
  window.addEventListener('blur',function(){keys={};if(G.on&&G.state==='play')showCard({type:'pause'});});
  window.addEventListener('resize',function(){if(G.on)size();});
}
function open(o,done){
  var v=Math.max(1,Math.min(3,Math.floor(o&&o.level)||1));if(!root)build();
  buildGrid(v);G=fresh(v,done);keys={};root.style.display='block';size();showCard({type:'intro'});last=performance.now();acc=0;requestAnimationFrame(loop);
}
window.CastleRound={open:open,isOpen:function(){return G.on;},_test:{info:info,ROOTS:ROOTS,OTHER:OTHER,deal:deal,G:function(){return G;},step:step,draw:draw,keys:function(){return keys;},flap:flap,fire:fire,next:nextCard,at:at,manual:function(m){manual=m;}}};
if(AUTO){var go=function(v){open({level:v},function(r){go(r.won?Math.min(3,v+1):v);});};go(+AUTO||1);}
})();
