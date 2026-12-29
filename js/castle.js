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
var REPS={'0.333…':[1n,3n],'0.666…':[2n,3n],'0.121212…':[4n,33n],'0.1666…':[1n,6n],'0.444…':[4n,9n],'0.101101101…':[101n,999n]};
var GROWS={'0.24681012…':function(k){return String(2*k);},'0.121121112…':function(k){return '1'.repeat(k)+'2';},'0.303003000…':function(k){return '3'+'0'.repeat(k);},'0.1010010001…':function(k){return '1'+'0'.repeat(k);}};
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
    if(r[1]===0n){o.kind='poi';o.why='Undefined. No number of 0s adds up to '+mn(String(r[0]))+'.';return o;}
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
// ── SONGS ── a whole number is one long note, a decimal that ends is a short tune, a repeating one is a melody that loops, an irrational never settles
function songOf(n){
  if(n.kind==='irr'){var x=n.s.replace(/[()]/g,''),K=30,d=n.dec.replace(/[^0-9]/g,'');
    if(GROWS[n.s]){d='';for(var k=1;d.length<K;k++)d+=GROWS[n.s](k);}
    else if(x.indexOf('π')>=0)d=ten(x==='2π'?2n*PI60:x==='π/2'?PI60/2n:PI60,60).replace('.','').slice(0,K);
    else{var y=x.replace(/^-/,''),c=y[0]==='∛'?3n:2n,f=plainFrac(y.slice(1));d=ten(iroot(f[0]*10n**(c*40n)/f[1],c),40).replace('.','').slice(0,K+1);}
    return{kind:'never',neg:n.s[0]==='-',pre:d.replace(/^0+/,'').slice(0,K)};}
  var a=n.v.n<0n?-n.v.n:n.v.n,b=n.v.d,w=(a/b).toString(),rem=a%b,at={},ds='';var neg=n.v.n<0n;if(!rem)return{kind:'whole',neg:neg,pre:w};
  while(rem&&at[rem]===undefined){at[rem]=ds.length;rem*=10n;ds+=rem/b;rem%=b;}
  if(w==='0')w='';
  return rem?{kind:'repeats',neg:neg,pre:w+ds.slice(0,at[rem]),rep:ds.slice(at[rem])}:{kind:'ends',neg:neg,pre:w+ds};
}
function silentSong(song,o){ // the same tune with no sound, used when the digit sounds are not loaded
  var ds=song.kind==='whole'?song.pre[0]:song.pre,gap=[],i,stop=false;
  if(song.kind==='repeats'){var loops=Math.max(2,Math.ceil(12/song.rep.length));for(i=0;i<loops;i++)ds+=song.rep;}
  for(i=0;i<ds.length;i++)gap.push(song.kind==='whole'?1100:song.kind==='never'?Math.max(45,300*Math.pow(0.9,i)):200);
  i=0;(function next(){if(stop)return;if(i>=ds.length){if(o.onEnd)o.onEnd();return;}o.onNote(ds[i],i);setTimeout(next,gap[i++]);})();
  return{stop:function(){stop=true;}};
}
var singing=null;
function thud(){hush();try{if(window.DigitSong)window.DigitSong.play({kind:'neither'},{});}catch(e){}}
function toggleSound(){if(window.DigitSong)window.DigitSong.setOn(!window.DigitSong.on);}
var SND={x:0,y:62,w:150,h:42}; // the sound button, under the points
function hush(){if(singing){singing.stop();singing=null;}}
function sing(n,onEnd){
  hush();var g=G,song=songOf(n),o={onNote:function(d,i){if(G===g)note(+d,i,song.kind);},onEnd:function(){singing=null;if(onEnd&&G===g)onEnd();}};
  try{singing=window.DigitSong&&window.DigitSong.play?window.DigitSong.play(song,o):silentSong(song,o);}catch(e){singing=silentSong(song,o);}
}
function note(d,i,kind){var D=G.d,wild=kind==='never';D.mouth=kind==='whole'?1:0.16;
  G.notes.push({x:D.x+D.face*40+(kind==='whole'?i*34:0),y:D.y-6,d:d,t:0,long:kind==='whole',vx:wild?(Math.random()-0.5)*420:D.face*70+Math.sin(i*1.3)*30,vy:wild?-60-Math.random()*260:-95,w:wild?6:1.5});}
// Look-alikes hang side by side. Some pairs are both rational or both irrational, so one never gives the other away.
var ROOTS=[
 ['√4 √5','√9 √10','√16 √15','√25 √24','√49 √50','√36 √35','√64 √60','√(1/4) √(2/3)','√(4/9) √(1/2)','√(9/16) √(9/10)', '√(1/4) √(4/9)','√81 √(9/16)','√1 √121','√144 √4','√100 √(1/9)', '√2 √20','√3 √30','√(1/3) √8','√11 √12','√7 √(3/4)'],
 ['√196 √200','√169 √170','√225 √215','√(25/36) √(5/36)','√0.09 √0.9','√(4/9) √(4/10)','√144 √140', '√(1/4) √(49/64)','√0.25 √(1/16)','√225 √(9/100)','-√9 √121', '√5 -√5','√(2/3) √32','√18 √(1/8)','√0.4 √40',
  '∛8 ∛9','∛27 √27','∛125 √125','∛216 ∛200','∛64 √60', '∛64 √64','∛1 √1','∛27 √256', '∛4 √8','∛2 ∛16','∛100 √250'],
 ['∛8 ∛9','∛27 √27','√(2/8) √(2/9)','√(8/2) √(8/3)','√(12/3) √12','√0.04 √0.4','∛125 √125','∛216 ∛200','√(50/2) √50','∛(1/8) √(1/8)', '∛64 √64','∛1 √1','√(3/12) √256','∛-27 √0.01', '∛4 √8','∛2 ∛16','∛25 √(1/5)','√250 ∛100', '∛-8 √-8','√-256 √256','∛-1 √-1','∛-64 √-64','√-225 √225','-√4 √-4','√-9 -√9','√-16 √16']
];
var OTHER=[
 ['3.14 π','0.121212… 0.121121112…','0.333… 0.303003000…','0.101101101… 0.1010010001…','0.25 0.24681012…','-7 -5/8','9 0.09','0.666… 0.75','0.303003000… 0.24681012…','0.121121112… π','3.1416 π','22/7 3.14','1.75 7/4','22/7 2π', '1/7 0.25','2/3 0.666…','-12 5/4','0.1666… 7','-3 1/3', 'π 2π','0.1010010001… π/2'],
 ['22/7 π','1.732 √3','0.444… √0.4','3.1416 2π', '1/7 -0.5','11/9 2.25','0.1666… -8', 'π/2 √7','0.121121112… 2π'],
 ['1/17 √17','22/7 π/2','0.121212… 0.121121112…','2.236 √5', '1/17 1/19','-2.5 0.1666…','1/13 0.05', 'π √10','0.303003000… 2π', '0/9 9/0','-6/0 -0.6','1/0 0/1','0/5 5/0','8/0 0.8']
];
var POISONS=[0,0,2];
function shuf(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function pairOf(t){return t.split(' ').map(info);}
function kinds(p){return p.map(function(x){return x.kind;}).sort().join('');}
function deal(visit){ // 7 pairs: hall, root room x2, sky x2, armory, dungeon
  var ot=OTHER[visit-1].map(pairOf),ro=visit===1?ot:ROOTS[visit-1].map(pairOf); // the first castle is in tier 1, before roots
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

// ── THE CASTLES ── three layouts that take turns. Each one is a loop of rooms that leads back to the king, so either way round works.
// tiles: # wall, s secret wall (looks solid, is not), ! edge of the sky, = platform and c cloud (jump up through them), ^v<> spikes, f fire, w water, D king's door
var T=48,GW,GH,ROOF,L,grid,themes;
// slots: 7 pairs of numbers [x,y,room]. Pair 1 and pair 7 are never poison; pairs 2 and 3 are always roots.
var LAYOUTS=[
{ // 1: a square castle with clouds above the roof
  w:64,h:57,roof:16,well:[26,48,28,53, 20,52,25,53],start:[3.5,47.5],king:[32,33],zone:[28.4,27,35.6,33],doors:[[26,31],[38,31]],
  rooms:[['GREAT HALL','hall',2,36,29,47],['ROOT ROOM','root',2,17,25,33],['THE SKY','sky',0,0,63,15],['ARMORY','arms',38,17,61,32],['DUNGEON','dun',30,36,55,47],['THE KING','king',28,27,35,32]],
  slots:[[8,43.9,0],[13,43.9,0],[11,28.9,1],[16,28.9,1],[11,22.9,1],[16,22.9,1],[15,10.9,2],[20,10.9,2],[39,6.9,2],[44,6.9,2],[43.5,25.9,3],[49,25.9,3],[43,42.9,4],[51,42.9,4]],
  bats:[[6,25,40,1],[5,21,26,1],[24,34,8,1.1],[47,58,8,1.2],[41,59,23,1.1]],spiders:[[3,20,36],[14,24,19],[50,55,19]],crocs:[[41,47],[54,47]],
  check:[[19.5,32.5],[9.5,15.5],[32,15.5],[60.5,15.5],[40.5,32.5],[47,43.5],[34.5,47.5]],
  secrets:[[30,39,30,40, 31,39,31,40],[36,21,37,22, 32,20,35,22]],
  build:function(put,v){
    put(2,36,29,47,' ');put(5,45,15,45,'=');put(18,42,26,42,'=');put(6,39,13,39,'=');put(20,38,26,38,'=');put(18,47,20,47,'^');put(15,36,16,36,'v');
    put(22,33,25,35,' ');put(22,35,25,35,'=');put(22,33,25,33,'=');
    put(2,19,25,32,' ');put(8,30,18,30,'=');put(20,27,24,27,'=');put(8,24,18,24,'=');put(3,21,6,21,'=');put(9,32,16,32,'^');put(12,19,13,19,'v');
    put(4,16,7,18,' ');put(4,18,7,18,'=');put(4,16,7,16,'=');
    put(12,12,22,12,'c');put(30,12,33,12,'c');put(36,8,46,8,'c');put(50,12,52,12,'c');put(22,15,29,15,'^');put(36,15,42,15,'^');put(47,15,53,15,'^');
    put(56,16,59,18,' ');put(38,19,61,32,' ');put(53,23,60,23,'=');put(41,27,51,27,'=');put(53,32,59,32,'^');put(48,19,49,19,'v');put(54,28,57,28,'=');put(53,20,57,20,'=');put(38,30,39,30,'=');
    put(46,33,48,35,' ');put(33,36,56,47,' ');put(38,47,56,48,'w');put(41,44,44,44,'=');put(46,44,48,44,'=');put(50,44,53,44,'=');put(36,45,37,45,'=');put(49,40,52,40,'=');put(48,37,50,37,'=');put(38,36,39,36,'v');
    put(30,44,32,47,' ');put(31,44,31,44,'v');
    put(28,27,35,32,' ');put(26,29,27,32,'D');put(36,29,37,32,'D');
    if(v>1){put(23,47,24,47,'f');put(2,25,2,28,'>');put(17,19,18,19,'v');put(43,19,44,20,'v');put(43,19,44,19,'#');}
    if(v>2){put(12,36,13,36,'v');put(25,21,25,24,'<');put(61,25,61,28,'<');put(34,15,35,15,'^');}
  }},
{ // 2: a wide castle; the king is back above the hall where you start
  w:122,h:41,roof:0,well:[55,32,57,37, 49,36,54,37],start:[3.5,31.5],king:[18.5,16],zone:[10,9,21.9,16],doors:[[15,19]],
  rooms:[['GREAT HALL','hall',2,18,29,31],['CRYPT','crypt',30,28,49,31],['TOWER','tower',50,3,59,31],['ROOT ROOM','root',60,3,101,13],['MOAT','moat',60,16,119,31],['THE KING','king',10,9,21,16]],
  slots:[[21,21.9,0],[26,21.9,0],[66,12.9,3],[71,12.9,3],[78.5,8.9,3],[83.5,8.9,3],[51.4,23.9,2],[58.6,18.9,2],[84,28.2,4],[89,28.2,4],[107,28.2,4],[112,28.2,4],[42,31.1,1],[47,31.1,1]],
  bats:[[5,28,25,1],[52,57,28,1.2],[52,57,14,1.4],[64,88,5.5,1]],spiders:[[3,13,18],[17,28,18],[76,85,3],[62,72,28]],crocs:[[81,31],[91,31],[104,31],[115,31]],
  check:[[31.5,31.5],[52.5,31.5],[63,13.5],[88,13.5],[99.5,27.5],[73,31.5]],
  secrets:[[30,20,31,21, 32,19,35,21],[102,8,103,9, 104,7,107,9]],
  build:function(put,v){
    put(2,18,29,31,' ');put(4,27,14,27,'=');put(17,23,28,23,'=');put(15,31,16,31,'^');put(8,18,9,18,'v');put(23,18,24,18,'v');
    put(10,9,21,15,' ');put(14,16,16,17,'D');
    put(30,28,49,31,' ');put(33,31,33,31,'#');put(36,31,37,31,'f');put(44,28,45,28,'v');
    put(50,3,59,31,' ');put(50,25,53,25,'#');put(56,20,59,20,'#');put(50,14,53,14,'#');put(56,9,59,9,'#');
    put(59,23,59,27,'<');put(50,17,50,21,'>');put(59,12,59,16,'<');put(50,7,50,10,'>');
    put(60,3,101,13,' ');put(60,9,60,9,'#');put(60,12,60,13,'#');put(74,14,86,15,' ');put(74,15,86,15,'f');put(75,10,85,10,'=');
    put(68,3,68,4,'#');put(68,5,68,5,'v');put(75,3,75,3,'v');put(86,3,86,5,'#');put(86,6,86,6,'v');put(93,3,94,3,'v');
    put(98,14,101,20,' ');put(78,21,119,31,' ');put(78,31,119,32,'w');put(78,21,94,22,'#');put(104,21,119,21,'#');
    put(97,28,102,28,'=');put(60,28,77,31,' ');put(68,28,69,28,'v');put(117,29,119,32,'#');
    if(v>1){put(24,31,26,31,'f');put(98,16,98,17,'>');put(64,31,65,31,'^');}
    if(v>2){put(40,28,40,28,'v');put(5,18,6,18,'v');put(80,3,80,4,'#');put(80,5,80,5,'v');put(101,15,101,16,'<');put(80,23,81,23,'v');put(115,22,116,22,'v');}
  }},
{ // 3: the moat runs under the whole castle
  w:64,h:46,roof:0,start:[35,14.5],king:[33.5,32],zone:[28.4,24,35.6,32],doors:[[25,30],[38.5,30]],
  rooms:[['LIBRARY','lib',2,3,36,14],['GREAT HALL','hall',2,15,24,33],['ROOT ROOM','root',37,3,61,33],['MOAT','moat',2,34,61,44],['THE KING','king',28,24,35,31]],
  slots:[[15,9.9,0],[20,9.9,0],[52,8.9,2],[57,8.9,2],[44.5,18.9,2],[49.5,18.9,2],[24.5,13.9,0],[29.5,13.9,0],[22,40.2,3],[27,40.2,3],[38,40.2,3],[43,40.2,3],[11,25.9,1],[16,25.9,1]],
  bats:[[5,30,7,1],[5,22,21,1],[42,59,15,1.2],[42,59,24,1]],spiders:[[11,22,3],[9,23,18],[46,60,3]],crocs:[[19,43],[30,43],[40.5,43],[47,43]],
  check:[[5.5,31.5],[11,40.5],[56,40.5],[41,31.5],[42,11.5],[8.5,14.5],[22.5,31.5]],
  secrets:[[25,19,26,20, 27,18,30,20],[37,17,38,18, 33,17,36,18]],
  build:function(put,v){
    put(2,3,36,14,' ');put(12,11,23,11,'=');put(8,3,9,3,'v');put(25,3,26,4,'v');put(25,3,26,3,'#');put(11,14,13,14,'f');put(17,14,19,14,'^');
    put(4,15,7,17,' ');put(2,18,24,31,' ');put(8,27,19,27,'=');put(18,23,24,23,'=');put(17,31,20,31,'^');put(14,18,15,18,'v');put(10,32,13,34,' ');
    put(37,8,38,11,' ');put(39,3,61,31,' ');put(39,12,43,12,'=');put(49,10,60,10,'=');put(41,20,52,20,'=');put(54,26,59,26,'=');put(61,13,61,17,'<');put(39,23,39,26,'>');put(47,3,47,5,'#');put(47,6,47,6,'v');put(44,31,50,31,'^');put(54,32,57,34,' ');
    put(28,24,35,31,' ');put(25,28,27,31,'D');put(36,28,38,31,'D');
    put(2,35,61,44,' ');put(2,43,61,44,'w');put(9,41,14,41,'=');put(53,41,58,41,'=');put(16,35,18,35,'#');put(31,35,34,35,'#');put(47,35,50,35,'#');
    if(v>1){put(29,3,30,3,'v');put(2,22,2,25,'>');put(55,3,56,3,'v');}
    if(v>2){put(24,24,24,26,'<');put(32,36,33,36,'v');put(61,20,61,23,'<');put(20,3,21,3,'v');}
  }}
];
function pickLayout(){ // the one this student has gone longest without seeing (first time: layouts in a random order)
  var f=+P.get('layout');if(AUTO&&f>=1&&f<=LAYOUTS.length)return f-1;
  var seen=[];try{seen=JSON.parse(localStorage.getItem('castleSeen'))||[];}catch(e){}
  if(!Array.isArray(seen))seen=[];
  var fresh=LAYOUTS.map(function(_,i){return i;}).filter(function(i){return seen.indexOf(i)<0;});
  var k=fresh.length?shuf(fresh)[0]:seen[0];if(!LAYOUTS[k])k=0;
  seen=seen.filter(function(i){return i!==k;}).concat(k);try{localStorage.setItem('castleSeen',JSON.stringify(seen));}catch(e){}
  return k;
}
function buildGrid(visit,k){
  L=k<0?ARENA:LAYOUTS[k];GW=L.w;GH=L.h;ROOF=L.roof;grid=[];
  for(var y=0;y<GH;y++){grid.push([]);for(var x=0;x<GW;x++)grid[y].push(y<ROOF?(x===0||x===GW-1||y===0?'!':' '):'#');}
  function put(x0,y0,x1,y1,c){for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++)grid[y][x]=c;}
  L.rooms.forEach(function(r){if(r[1]==='root')r[0]=visit===1?'PATTERN ROOM':'ROOT ROOM';}); // no roots yet in tier 1
  L.build(put,visit);
  if(L.well){var w=L.well;put(w[0],w[1],w[2],w[3],'p');} // the well is always there, so only a dive tells you if it hides anything
  var from=visit>1&&L.well?L.secrets.concat([L.well]):L.secrets,pick=+P.get('secret'),z=from[pick>0&&pick<=from.length?pick-1:Math.floor(Math.random()*from.length)],wet=z===L.well;
  if(!wet)put(z[0],z[1],z[2],z[3],'s');put(z[4],z[5],z[6],z[7],wet?'p':' ');
  L.gem={wet:wet,x:(z[4]+z[6]+1)/2*T,y:(z[7]+1)*T-34,wall:z,got:false};
  // every tile takes the look of the room nearest to it
  themes=[];for(y=0;y<GH;y++){themes.push([]);for(x=0;x<GW;x++){var b=1e9,t='hall';L.rooms.forEach(function(r){if(r[1]==='sky')return;var q=Math.max(r[2]-x,x-r[4],0)+Math.max(r[3]-y,y-r[5],0);if(q<b){b=q;t=r[1];}});themes[y].push(t);}}
}
function roomAt(x,y){for(var i=0;i<L.rooms.length;i++){var r=L.rooms[i];if(x>=r[2]&&x<r[4]+1&&y>=r[3]&&y<r[5]+1)return i;}return -1;}
function thin(c){return c==='='||c==='c';}
function at(x,y){return x<0||y<0||x>=GW||y>=GH?'#':grid[y][x];}
function solid(c){return c==='#'||c==='!'||(c==='D'&&!G.open);}

// ── STATE ──
var QUICK=2,RUN=300,ACC=2600,AIR=1500,GRAV=1500,JUMP=-600,FLAP=-450,GLIDE=105,FALL=700,HW=19,HH=19,HEALTH=5;
var DC10=['#b9b9c6','#ff5252','#ff9326','#ffe600','#7ed321','#2ecc71','#19d3d3','#5a9bff','#b57bff','#ff4fa3'];
var MONO="'Space Mono',monospace",HEAD='Orbitron,monospace',SANS='Syne,sans-serif',GOLD='#ffd700';
var root=null,cv,cx,S=1,W=0,H=0,VW=0,G={on:false},keys={},sprites={};
function fresh(visit,done,only){
  buildGrid(visit,only?0:pickLayout());var SLOTS=L.slots,BATS=L.bats;
  var pairs=deal(visit),nums=[];
  pairs.forEach(function(p,i){p.forEach(function(n,j){var s=SLOTS[i*2+j];nums.push({n:n,x:s[0]*T+T/2,y:s[1]*T,area:s[2],near:0,digits:0,seen:false,known:false,gone:false,shake:0,ph:Math.random()*6});});});
  return{on:true,only:only||false,visit:visit,done:done,state:'intro',card:null,cardT:0,t:0,points:0,fed:0,health:HEALTH,row:0,right:0,wrong:0,nums:nums,open:false,won:null,
    d:{x:L.start[0]*T,y:L.start[1]*T,late:0,glide:false,vx:0,vy:0,face:1,ground:true,flapT:0,fireT:0,mouth:0,inv:0,step:0,drop:0},safe:{x:L.start[0]*T,y:L.start[1]*T},time:visit===1?150:120,bonus:0,room:-1,title:null,titleT:9,gem:false,
    spiders:visit<2?[]:L.spiders.map(function(q,i){return{x0:(q[0]+0.5)*T,x1:(q[1]+0.5)*T,top:q[2]*T,x:(q[0]+0.5+(q[1]-q[0])*(i%2?0.8:0.2))*T,dir:i%2?-1:1,len:0,st:'walk',wait:0,dead:false};}),
    crocs:L.crocs.map(function(q){var y=q[1],a=Math.floor(q[0]),b=a,dp=1;while(at(a-1,y)==='w')a--;while(at(b+1,y)==='w')b++;while(at(Math.floor(q[0]),y+dp)==='w')dp++;return{hx:q[0]*T,x:q[0]*T,x0:a*T+34,x1:(b+1)*T-34,deep:dp*T-46,dy:0,v:0,sy:y*T+14,up:0,vy:0,st:'swim',wait:0.5,hp:2,hit:0,dead:false,dir:1};}),
    notes:[],dizzy:0,trail:[],tail:[],shots:[],parts:[],pops:[],streams:[],cam:null,shake:0,free:0,
    bats:BATS.map(function(b,i){return{x0:b[0]*T,x1:b[1]*T,y0:b[2]*T,sp:b[3]*(0.8+0.25*visit),ph:i*1.7,x:0,y:0,dead:false};})};
}
function tally(area){var a=G.nums.filter(function(q){return q.n.kind!=='poi'&&(area==null||q.area===area);});return{n:a.length,got:a.filter(function(q){return q.gone;}).length};}
function left(area){return G.nums.filter(function(q){return !q.gone&&q.n.kind!=='poi'&&(area==null||q.area===area);}).length;}

// ── RULES ──
function eat(q){
  var d=G.d;
  if(q.n.kind==='rat'){right(q);d.mouth=0.35;G.tail=tailOf(q.n);sing(q.n);
    var c=Number(q.n.v.n<0n?-q.n.v.n:q.n.v.n),m=Math.min(12,c||1);
    for(var i=0;i<m;i++)G.parts.push({k:'piece',x:q.x+(i-(m-1)/2)*18,y:q.y,vx:(Math.random()-0.5)*160,vy:-140-Math.random()*120,t:0,life:0.7});
    pop(q.x,q.y-60,eqText(q.n),'#7dffc4');return;}
  if(q.n.kind==='irr'){hush();G.state='dizzy';G.dizzy=0;G.sick=q;keys={};d.vx=d.vy=0;G.tail=tailOf(q.n);sing(q.n,function(){if(G.state==='dizzy')dizzyDone();});return;}
  thud();mistake(q,q.n.kind==='poi'?'POISON!':'You can’t eat '+mn(q.n.s)+'!',q.n.kind==='poi'?mn(q.n.s)+' is not a real number.':mn(q.n.s)+' is irrational. Burn it!','rational');
}
function dizzyDone(){if(G.boss){bossDizzyDone();return;}var q=G.sick;G.state='play';hush();G.tail=[];mistake(q,'What a headache!',mn(q.n.s)+' is irrational. Burn it!','rational');}
function burn(q){
  if(q.n.kind==='irr'){right(q);
    G.streams.push({x:q.x,y:q.y,s:q.n.dec.replace(/[^0-9]/g,''),t:0});
    for(var i=0;i<14;i++)G.parts.push({k:'spark',x:q.x,y:q.y,vx:(Math.random()-0.5)*420,vy:(Math.random()-0.5)*420,t:0,life:0.6,c:DC10[1+i%9]});
    pop(q.x,q.y-60,'digits never end!','#ffb3dc');return;}
  if(q.n.kind==='poi'){ // fire just fizzles: it is not irrational either
    thud();q.shake=0.5;G.row=0;puff(q.x,q.y,'#8d88ad');pop(q.x,q.y-60,'Fire won’t work! Not irrational.','#ff9aa8');
    if(!q.tried){q.tried=true;G.wrong++;try{if(window.MissLog)window.MissLog.add({display:q.n.s,answer:'neither',picked:'irrational'});}catch(e){}}return;}
  mistake(q,mn(q.n.s)+' won’t burn!',mn(q.n.s)+' is rational. Eat it!','irrational');
}
function right(q){
  var p=(q.known?0:q.near>QUICK?1:2)*G.visit;G.points+=p;q.gone=true;G.right++;if(q.n.kind==='rat')G.fed++;q.doneT=G.t;if(!left(q.area)&&left()){G.title=L.rooms[q.area][0];G.titleT=0;G.titleDone=true;}G.row=q.known?0:G.row+1;
  if(p)pop(q.x+50,q.y-20,(q.near>QUICK?'+':'Quick! +')+p,GOLD);
  if(G.row&&G.row%5===0&&G.health<HEALTH){G.health++;pop(G.d.x,G.d.y-70,'5 in a row: +1 ♥','#ff8fa3');}
  if(!left()&&!G.open){G.open=true;pop(G.d.x,G.d.y-100,'The king’s door is open!',GOLD);G.shake=0.5;}
}
function sortOf(n){ // which bin a number belongs to, in the sorting game's words
  if(n.kind==='poi')return 'neither';if(n.kind==='irr')return /[√∛]/.test(n.s)?'irr-sqrt':'irr-dec';
  if(n.v.d===1n)return 'whole';var b=low(n.v.n,n.v.d).d;while(b%2n===0n)b/=2n;while(b%5n===0n)b/=5n;return b===1n?'frac-term':'frac-rep';
}
function mistake(q,title,line,picked){ // picked: eating says 'rational', burning says 'irrational'
  try{if(window.MissLog)window.MissLog.add({display:q.n.s,answer:sortOf(q.n),picked:picked});}catch(e){}
  G.wrong++;G.row=0;q.known=true;q.shake=0.5;G.shake=0.3;
  var dead=q.n.kind==='poi'||G.health<=1;G.health=q.n.kind==='poi'?0:G.health-1;
  showCard({type:'why',title:title,num:q.n,line:line,why:q.n.why,then:dead?'lose':'back'});
}
function hurt(msg){
  if(G.d.inv>0)return;G.health--;G.shake=0.3;
  if(G.health<=0){showCard({type:'lose',msg:msg});return;}
  pop(G.d.x,G.d.y-50,msg,'#ff8fa3');toSafe();
}
function toSafe(){var d=G.d;if(G.boss){d.inv=2;return;}d.x=G.safe.x;d.y=G.safe.y;d.vx=d.vy=0;d.inv=1.5;G.shots=[];}
function showCard(c){G.card=c;G.cardT=0;G.state='card';keys={};}
var POI_HOLD=5;function poiEnd(c){return c.step===0?5.2:c.go?POI_HOLD+6.6:POI_HOLD;} // the 5/0 card has two halves, and waits for a click in between
// the cards before the castle opens. 'q' = a quick question, 'p' = a poison picture
function opening(v,only,ask){
  if(only===1)return ask?['q0','p0','q1']:['p0'];if(only===2)return ask?['p1','q2']:['p1'];if(only)return ask?['q0','p0','q1','p1','q2']:['p0','p1'];
  if(v<3)return[];var met=false;try{met=!AUTO&&!!localStorage.getItem('castlePoison');}catch(e){}
  return met?['q1','q2','r']:['q0','p0','q1','p1','q2','r']; // once they have seen the pictures, only the two questions come back. 'r' = the poison reminder, for the game only
}
function nextOpening(){
  var o=G.opening.shift();
  if(!o){if(G.visit>2&&G.only!==1)try{localStorage.setItem('castlePoison','1');}catch(e){}if(G.only)finish(true);else showCard({type:'intro'});return;}
  if(o==='r')showCard({type:'remind'});else if(o[0]==='q')showCard({type:'quiz',q:+o[1],pick:null,ok:false});else showCard({type:'poi',step:+o[1]});
}
function nextCard(){
  var c=G.card;if(!c||G.cardT<0.6)return;
  if(c.type==='quiz'){if(c.ok)nextOpening();return;}
  if(c.type==='remind'){nextOpening();return;}
  if(c.type==='poi'){if(G.cardT<poiEnd(c)){G.cardT=poiEnd(c);return;}if(c.step===1&&!c.go){c.go=true;return;}nextOpening();return;} // an early click shows the finished picture first
  G.card=null;
  if(c.type==='intro'||c.type==='boss'){G.state='play';return;}
  if(c.type==='pause'){G.state='play';return;}
  if(c.then==='back'){G.state='play';toSafe();return;}
  if(c.then==='lose'){showCard({type:'lose'});return;}
  finish(c.type==='win');
}
function finish(won){
  hush();  var g=G;G={on:false};root.style.display='none';
  if(g.done)g.done({won:won,points:g.points});
}
function pop(x,y,s,c){G.pops.push({x:x,y:y,s:s,c:c,t:0});}
function eqText(n){var v=n.v,f=v.d===1n?mn(String(v.n)):mn(v.n+'/'+v.d);return(mn(n.s)===f?f:mn(n.s)+' = '+f)+'  ✓';}
function tailOf(n){return(n.dec.replace(/[−.]/g,'')).slice(0,9).split('').map(Number);}

// ── PHYSICS ──
function flap(){
  if(G.state!=='play')return;var d=G.d;
  if(d.ground||d.late>0){d.vy=JUMP;d.ground=false;d.late=0;}else d.vy=d.wet?-330:FLAP;d.flapT=0.25;
}
function fire(){
  if(G.state!=='play')return;var d=G.d;if(d.fireT>0)return;d.fireT=0.34;d.mouth=0.2;
  G.shots.push({x:d.x+d.face*26,y:d.y+2,v:d.face*640+d.vx*0.3,t:0});
}
function step(dt){
  G.t+=dt;G.cardT+=dt;if(G.card&&G.card.type==='poi'&&G.card.step===1&&!G.card.go)G.cardT=Math.min(G.cardT,POI_HOLD);G.shake=Math.max(0,G.shake-dt);
  G.pops=G.pops.filter(function(p){p.t+=dt;return p.t<1.9;});
  G.notes=G.notes.filter(function(q){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;return q.t<(q.long?1.5:1.1);});
  if(G.state==='dizzy'){G.dizzy+=dt;G.d.mouth=Math.max(0,G.d.mouth-dt);if(G.dizzy>(G.boss?1.8:7))dizzyDone();return;}
  if(G.state==='steal'){stealStep(dt);return;}if(G.state==='fall'){G.free+=dt;if(G.free>2.6){G.state='free';G.free=0;}return;}
  if(G.state==='free'){G.free+=dt;ambient(dt);if(G.free>2)showCard({type:'win'});return;}
  if(G.state!=='play')return;
  var was=G.time;G.time-=dt;if(was>30&&G.time<=30)pop(G.d.x,G.d.y-80,'30 seconds left!','#ff5d73');if(G.time<=0){G.time=0;showCard({type:'lose',title:G.boss?'It got away!':'Time’s up!'});return;}
  var d=G.d,dir=(keys.right?1:0)-(keys.left?1:0);
  d.fireT-=dt;d.mouth-=dt;d.flapT-=dt;d.inv-=dt;d.drop-=dt;if(dir)d.face=dir;
  var want=dir*RUN,a=(d.ground?ACC:AIR)*dt;d.vx+=Math.max(-a,Math.min(a,want-d.vx));
  var wt=at(Math.floor(d.x/T),Math.floor((d.y+4)/T)),wet=wt==='p'||wt==='w';if(wet!==d.wet){d.wet=wet;puff(d.x,d.y+10,'#b8fff4');if(wet)d.vy*=0.35;}
  d.vy=Math.min(wet?190:FALL,d.vy+(wet?620:GRAV)*dt);if(wet)d.vx*=Math.pow(0.25,dt);d.glide=!!keys.up&&!d.ground&&d.vy>=GLIDE;if(d.glide)d.vy=GLIDE;d.late-=dt;d.step+=Math.abs(d.vx)*dt;
  // sideways, then up and down
  d.x+=d.vx*dt;
  if(d.vx){var ex=d.x+Math.sign(d.vx)*HW,tx=Math.floor(ex/T);
    for(var ty=Math.floor((d.y-HH+2)/T);ty<=Math.floor((d.y+HH-2)/T);ty++)if(solid(at(tx,ty))){d.x=d.vx>0?tx*T-HW-0.01:(tx+1)*T+HW+0.01;d.vx=0;break;}}
  var oldFoot=d.y+HH;d.y+=d.vy*dt;d.ground=false;
  var x0=Math.floor((d.x-HW+3)/T),x1=Math.floor((d.x+HW-3)/T),x;
  if(d.vy>=0){var fy=Math.floor((d.y+HH)/T);
    for(x=x0;x<=x1;x++){var c=at(x,fy);if(solid(c)||(thin(c)&&oldFoot<=fy*T+1&&d.drop<=0)){d.y=fy*T-HH;d.vy=0;d.ground=true;d.late=0.09;d.glide=false;break;}}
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
  if(G.boss){bossStep(dt);return;}
  if(d.ground){var fx=Math.floor(d.x/T),fl=Math.floor((d.y+HH+2)/T),ok=true;
    for(var i=-1;i<=1;i++)if('^vf<>w'.indexOf(at(fx+i,fl-1))>=0||(!solid(at(fx+i,fl))&&!thin(at(fx+i,fl))))ok=false;
    if(ok&&!G.nums.some(function(q){return !q.gone&&Math.abs(q.x-d.x)<95&&Math.abs(q.y-d.y)<80;}))G.safe={x:d.x,y:d.y};}
  L.check.forEach(function(c){if(Math.abs(d.x-c[0]*T)<130&&Math.abs(d.y-c[1]*T)<170)G.safe={x:c[0]*T,y:c[1]*T+T/2-HH-0.5};});
  // numbers
  for(var k=0;k<G.nums.length;k++){var q=G.nums[k];if(q.gone)continue;q.shake=Math.max(0,q.shake-dt);
    var dx=Math.abs(q.x-d.x),dy=Math.abs(q.y-d.y);
    if(Math.hypot(dx,dy)<235){q.near+=dt;if(q.near>0.4)q.digits=q.n.kind==='poi'?1:Math.min(q.n.dec.length,3+Math.floor((q.near-0.4)/0.15));q.glow=Math.min(1,(q.glow||0)+dt*4);}
    else{q.glow=Math.max(0,(q.glow||0)-dt*2);if(!q.digits)q.near=0;}
    if(dx<HW+34&&dy<HH+27&&d.inv<=0){eat(q);if(G.state!=='play')return;}
  }
  // the throne room
  var z=L.zone;if(G.open&&d.x>z[0]*T&&d.x<z[2]*T&&d.y>z[1]*T&&d.y<z[3]*T){G.bonus=Math.ceil(G.time/5)*G.visit;G.points+=10*G.visit+G.bonus;G.state='steal';G.free=0;keys={};hush();}
}
function ambient(dt){
  var d=G.d;
  G.bats.forEach(function(b){if(b.dead)return;var u=(1-Math.cos(G.t*0.55*b.sp+b.ph))/2;var nx=b.x0+(b.x1-b.x0)*u;b.dir=nx>=b.x?1:-1;b.x=nx;b.y=b.y0+Math.sin(G.t*2.2+b.ph)*34;
    if(G.state==='play'&&d.inv<=0&&Math.hypot(b.x-d.x,b.y-d.y)<32)hurt('Bat! −1 ♥');});
  creatures(dt);if(G.state==='card')return;
  // the room title, and the gem behind the secret wall
  var rm=roomAt(d.x/T,d.y/T);G.titleT+=dt;if(rm>=0&&rm!==G.room){G.room=rm;G.title=L.rooms[rm][0];G.titleT=0;G.titleDone=false;}
  if(!G.gem&&Math.hypot(L.gem.x-d.x,L.gem.y-d.y)<44){G.gem=true;G.points+=10*G.visit;var P=window.DragonPals,ng=null;pop(d.x,d.y-60,'Secret gem! +'+10*G.visit,'#7df3ff');for(var gi=0;gi<20;gi++)G.parts.push({k:'spark',x:d.x,y:d.y,vx:(Math.random()-0.5)*460,vy:(Math.random()-0.5)*460,t:0,life:0.8,c:gi%2?'#7df3ff':'#fff'});
    try{if(P&&P.gem)ng=P.gem(G.visit);else if(P)ng={hatched:P.hatch('gold')};}catch(e){} // one gem per castle level; all three hatch the golden egg
    var gs=!ng?'':ng.hatched?'A golden egg is hatching at home!':ng.isNew?'Gem '+ng.count+' of 3 for the golden egg!':ng.isNew===false&&ng.count<3?'You have this gem. '+ng.count+' of 3 so far.':'';
    if(gs)pop(d.x,d.y-104,gs,GOLD);}
  G.shots=G.shots.filter(function(s){
    s.t+=dt;s.x+=s.v*dt;if(s.t>0.5)return false;
    if(solid(at(Math.floor(s.x/T),Math.floor(s.y/T)))){puff(s.x,s.y);return false;}
    for(var i=0;i<G.bats.length;i++){var b=G.bats[i];if(!b.dead&&Math.hypot(b.x-s.x,b.y-s.y)<36){b.dead=true;puff(b.x,b.y);pop(b.x,b.y-30,'Poof!','#cbbcff');return false;}}
    for(i=0;i<G.spiders.length;i++){var sp=G.spiders[i],sy=sp.top+18+sp.len;if(!sp.dead&&Math.hypot(sp.x-s.x,sy-s.y)<38){sp.dead=true;puff(sp.x,sy);pop(sp.x,sy-30,'Poof!','#cbbcff');return false;}}
    for(i=0;i<G.crocs.length;i++){var cr=G.crocs[i];if(!cr.dead&&(cr.up>25&&Math.abs(cr.sy-cr.up+20-s.y)<55||cr.st==='hunt'&&Math.abs(cr.sy+cr.dy-s.y)<34)&&Math.abs(cr.x-s.x)<44){cr.hp--;cr.hit=0.25;puff(s.x,s.y);if(cr.hp<=0){cr.dead=true;puff(cr.x,cr.sy-cr.up);pop(cr.x,cr.sy-cr.up-30,'Chomp no more!','#cbbcff');}return false;}}
    for(var k=0;k<G.nums.length;k++){var q=G.nums[k];if(!q.gone&&G.state==='play'&&Math.abs(q.x-s.x)<44&&Math.abs(q.y-s.y)<40){burn(q);return false;}}
    return true;});
  G.parts=G.parts.filter(function(p){p.t+=dt;if(p.k==='piece'&&p.t>0.25){p.vx+=(d.x-p.x)*30*dt;p.vy+=(d.y-p.y)*30*dt;}else p.vy+=300*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.t<p.life;});
  G.streams=G.streams.filter(function(s){s.t+=dt;return s.t<1.8;});
}
function drop(q){var x=Math.floor(q.x/T),y=Math.floor(q.top/T);while(!solid(at(x,y))&&at(x,y)!=='w')y++;return y*T-q.top-36;} // how far a spider can come down: all the way to the floor
function creatures(dt){
  var d=G.d,live=G.state==='play'&&d.inv<=0;
  G.spiders.forEach(function(q){ // crawls along the ceiling; drops on a strand when the dragon passes below
    if(q.dead)return;var dx=d.x-q.x,below=d.y-q.top;q.wait-=dt;
    if(q.st==='walk'){q.x+=q.dir*(55+15*G.visit)*dt;if(q.x<q.x0){q.x=q.x0;q.dir=1;}if(q.x>q.x1){q.x=q.x1;q.dir=-1;}
      if(q.wait<=0&&Math.abs(dx)<105&&below>0&&below<drop(q)+20){q.st='aim';q.wait=0.35;}}
    else if(q.st==='aim'){if(q.wait<=0)q.st='drop';}
    else if(q.st==='drop'){q.len+=(270+50*G.visit+q.len*0.5)*dt;if(q.len>=drop(q)){q.len=drop(q);q.st='low';q.wait=0.4;}}
    else if(q.st==='low'){if(q.wait<=0)q.st='up';}
    else{q.len-=170*dt;if(q.len<=0){q.len=0;q.st='walk';q.wait=1.4;}}
    if(live&&Math.hypot(q.x-d.x,q.top+18+q.len-d.y)<36){live=false;hurt('Spider! −1 ♥');}});
  G.crocs.forEach(function(q){ // drifts under the dragon and leaps; the moment the dragon touches the water, it rushes at it
    if(q.dead)return;q.hit-=dt;q.wait-=dt;var dx=d.x-q.x,above=q.sy-d.y,swim=live&&above<14&&d.y<q.sy+q.deep+40&&d.x>q.x0-60&&d.x<q.x1+60;
    function move(v){q.x=Math.max(q.x0,Math.min(q.x1,q.x+v*dt));}
    if(q.st!=='hunt')q.dy=Math.max(0,q.dy-90*dt);
    if(q.st==='swim'||q.st==='bubble'){if(swim&&Math.abs(dx)<720){q.st='hunt';q.wait=0.45;q.v=0;}}
    if(q.st==='swim'){if(Math.abs(d.x-q.hx)<340&&Math.abs(dx)>12){q.dir=dx>0?1:-1;var nx=q.x+q.dir*(70+20*G.visit)*dt;if(Math.abs(nx-q.hx)<170)move(q.dir*(70+20*G.visit));}
      if(q.wait<=0&&Math.abs(dx)<95&&above>0&&above<200){q.st='bubble';q.wait=0.6;}}
    else if(q.st==='hunt'){if(!swim){q.st='swim';q.wait=0.8;}
      else if(q.wait<=0){if(Math.abs(dx)>10)q.dir=dx>0?1:-1;q.v=Math.min([190,225,260][G.visit-1],q.v+420*dt);if(Math.abs(dx)>8)move(q.dir*q.v);
        q.dy+=Math.max(-110*dt,Math.min(110*dt,Math.max(0,Math.min(q.deep,d.y-q.sy))-q.dy));if(Math.random()<dt*14)G.parts.push({k:'spark',x:q.x-q.dir*34,y:q.sy,vx:-q.dir*90,vy:-90-Math.random()*80,t:0,life:0.4,c:'#9fe4ff'});}}
    else if(q.st==='bubble'){if(q.wait<=0){q.st='leap';q.vy=[540,590,640][G.visit-1];for(var i=0;i<8;i++)G.parts.push({k:'spark',x:q.x,y:q.sy,vx:(Math.random()-0.5)*260,vy:-120-Math.random()*160,t:0,life:0.6,c:'#9fe4ff'});}}
    else{q.vy-=1450*dt;q.up+=q.vy*dt;if(q.up<=0){q.up=0;q.st='swim';q.wait=1.7-0.3*G.visit;}}
    if(live&&(q.up>20&&Math.abs(q.x-d.x)<34&&d.y>q.sy-q.up-14&&d.y<q.sy+10||q.st==='hunt'&&q.wait<=0&&Math.abs(q.x-d.x)<46&&Math.abs(q.sy+q.dy-d.y)<34)){live=false;q.st='swim';q.up=0;q.wait=1.2;hurt('Chomp! −1 ♥');}});
}
function puff(x,y,col){for(var i=0;i<8;i++)G.parts.push({k:'spark',x:x,y:y,vx:(Math.random()-0.5)*260,vy:(Math.random()-0.5)*260,t:0,life:0.4,c:col||(i%2?'#ff9326':'#ffe600')});}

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
  var C={hall:['#5a3350','#351c30','#7a4a6c','#25131f','#1b0d17','#2c1826'],root:['#355235','#1f331f','#4c7049','#14210f','#0e180b','#1a2a14'],arms:['#4c5666','#2c333f','#687487','#191d25','#12151b','#1f242d'],
    dun:['#5b3530','#371d1a','#7c4b43','#231110','#190b0a','#2b1615'],crypt:['#4a4a3c','#2c2c22','#656552','#1b1b13','#13130d','#222218'],tower:['#3b3f78','#22254c','#535a9c','#141733','#0e1026','#191d3d'],
    moat:['#2b5560','#183440','#3e7482','#0d2129','#08171d','#112a33'],lib:['#6a4a2a','#402b16','#8a6540','#26190d','#1a1108','#2e1f11'],king:['#7a6224','#4b3b12','#a3873a','#33280d','#261d08','#3d3012']};
  Object.keys(C).forEach(function(k){var c=C[k];tileSprite('#'+k,brick(c[0],c[1],c[2]));tileSprite('bg'+k,brick(c[3],c[4],c[5]));});
  tileSprite('=',function(g){g.fillStyle='#8a5a34';g.fillRect(0,0,T,13);g.fillStyle='#c08a55';g.fillRect(0,0,T,4);g.fillStyle='#5a381e';g.fillRect(0,11,T,3);g.fillRect(23,4,2,8);});
  function spike(rot){return function(g){g.translate(T/2,T/2);g.rotate(rot);g.translate(-T/2,-T/2);for(var i=0;i<3;i++){g.fillStyle='#c9d2e6';g.beginPath();g.moveTo(i*16,T);g.lineTo(i*16+8,10);g.lineTo(i*16+16,T);g.fill();g.fillStyle='#8390ad';g.beginPath();g.moveTo(i*16+8,10);g.lineTo(i*16+16,T);g.lineTo(i*16+9,T);g.fill();}};}
  tileSprite('^',spike(0));tileSprite('v',spike(Math.PI));tileSprite('<',spike(-Math.PI/2));tileSprite('>',spike(Math.PI/2));
  tileSprite('D',function(g){g.fillStyle='#6b4423';g.fillRect(0,0,T,T);g.fillStyle='#4a2d15';g.fillRect(15,0,2,T);g.fillRect(31,0,2,T);g.fillStyle=GOLD;g.fillRect(0,20,T,6);});
}
function cloud(x,y,w){cx.fillStyle='#e9ecff';for(var i=0;i<w;i++){var r=24+((i*37+x)%5)*3;cx.beginPath();cx.arc((x+i)*T+T/2,y*T+22,Math.min(r,30),0,7);cx.fill();}cx.fillStyle='#fff';rr(x*T-8,y*T,w*T+16,26,13);cx.fill();}
function spr(n,x,y){cx.drawImage(sprites[n],x,y,T+0.5,T+0.5);}
function draw(){
  if(G.only){cx.setTransform(S,0,0,S,0,0);cx.fillStyle='#0d0b1e';cx.fillRect(0,0,VW,768);if(G.card)card();return;}
  var d=G.d,vh=768,tx=Math.max(0,Math.min(GW*T-VW,d.x+d.face*70-VW/2)),ty=Math.max(0,Math.min(GH*T-vh,d.y-vh*0.55));
  if(!G.cam)G.cam={x:tx,y:ty};G.cam.x+=(tx-G.cam.x)*0.09;G.cam.y+=(ty-G.cam.y)*0.11;
  var cxo=G.cam.x+(G.shake>0?Math.sin(G.t*70)*G.shake*14:0),cyo=G.cam.y;
  cx.setTransform(S,0,0,S,0,0);cx.fillStyle='#0d0b1e';cx.fillRect(0,0,VW,vh);
  cx.save();if(G.state==='dizzy'){var zm=1+Math.min(0.9,G.dizzy*0.9),zx=d.x-cxo,zy=d.y-cyo;cx.translate(zx,zy);cx.scale(zm,zm);cx.translate(-zx,-zy);}
  cx.translate(-cxo,-cyo);
  var x0=Math.max(0,Math.floor(cxo/T)),x1=Math.min(GW-1,Math.floor((cxo+VW)/T)),y0=Math.max(0,Math.floor(cyo/T)),y1=Math.min(GH-1,Math.floor((cyo+vh)/T)),x,y,c;
  if(y0<=ROOF)sky(cxo,cyo,vh);
  for(y=Math.max(y0,ROOF);y<=y1;y++)for(x=x0;x<=x1;x++)if(at(x,y)!=='#')spr('bg'+themes[y][x],x*T,y*T);
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){if(y>ROOF&&x%8===3&&y%7===2&&at(x,y)===' '&&at(x,y+1)===' '&&at(x,y-1)===' ')decor(themes[y][x],(x>>3)+Math.floor(y/7),x*T+T/2,y*T+T/2);}
  king();
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){c=at(x,y);if(c===' '||c==='!')continue;
    if(c==='c'){if(at(x-1,y)!=='c'||x===x0){var w=1,sx=x;while(at(sx-1,y)==='c')sx--;while(at(sx+w,y)==='c')w++;cloud(sx,y,w);}continue;}
    if(c==='f'){flame(x,y);continue;}
    if(c==='w'||c==='p')continue;
    if(c==='#'||c==='s'){var hide=c==='s'&&(G.visit<2||G.gem||Math.abs(G.d.x-(x+0.5)*T)<30)&&Math.abs(G.d.x-(x+0.5)*T)<110&&Math.abs(G.d.y-(y+0.5)*T)<80;cx.globalAlpha=hide?0.35:1;spr('#'+themes[y][x],x*T,y*T);if(c==='s'&&G.visit<2){cx.strokeStyle='rgba(0,0,0,0.55)';cx.lineWidth=2;cx.beginPath();cx.moveTo(x*T+20,y*T+4);cx.lineTo(x*T+27,y*T+18);cx.lineTo(x*T+19,y*T+30);cx.lineTo(x*T+25,y*T+45);cx.stroke();}cx.globalAlpha=1;
      var ab=at(x,y-1);if(ab!=='#'&&ab!=='s'&&!hidden(x,y-1)){cx.fillStyle='rgba(255,255,255,0.32)';cx.fillRect(x*T,y*T,T+0.5,5);}continue;}
    if(c==='D'){if(!G.open)spr('D',x*T,y*T);continue;}
    spr(c,x*T,y*T);}
  if(!G.gem&&!G.boss)gem(L.gem.x,L.gem.y);
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++)if(at(x,y)==='p')pool(x,y);
  cover(L.gem.wall,L.gem.wet);
  G.nums.forEach(function(q){if(G.state==='dizzy'&&q===G.sick)return;if(!q.gone&&q.x>cxo-120&&q.x<cxo+VW+120)plaque(q);});
  G.bats.forEach(function(b){if(!b.dead)bat(b);});
  G.spiders.forEach(function(q){if(!q.dead)spider(q);});
  G.crocs.forEach(function(q){if(!q.dead)croc(q);});
  if(G.boss)bossArt();
  G.streams.forEach(function(s){font(26);cx.textAlign='center';cx.textBaseline='middle';for(var i=0;i<s.s.length;i++){var u=s.t*1.5-i*0.07;if(u<0)continue;cx.globalAlpha=Math.max(0,1-u/1.7);cx.fillStyle=DC10[+s.s[i]];cx.fillText(s.s[i],s.x+u*330,s.y-u*150+Math.sin(u*7+i)*18);}cx.globalAlpha=1;});
  dragon();
  var FL=G.shots.length?flames():null;G.shots.forEach(function(s){for(var i=0;i<5;i++){cx.globalAlpha=1-i*0.18;cx.fillStyle=FL[Math.max(0,FL.length-1-i)];cx.beginPath();cx.arc(s.x-Math.sign(s.v)*i*11,s.y+Math.sin(G.t*40+i)*3,13-i*1.8,0,7);cx.fill();}cx.globalAlpha=1;});
  G.parts.forEach(function(p){cx.globalAlpha=Math.max(0,1-p.t/p.life);cx.fillStyle=p.k==='piece'?'#7dffc4':p.c;if(p.k==='piece'){cx.fillRect(p.x-8,p.y-8,16,16);cx.strokeStyle='#0b3b28';cx.lineWidth=2;cx.strokeRect(p.x-8,p.y-8,16,16);}else{cx.beginPath();cx.arc(p.x,p.y,5,0,7);cx.fill();}cx.globalAlpha=1;});
  for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++)if(at(x,y)==='w')water(x,y);
  if(G.state==='steal'||G.state==='card'&&G.card.type==='win'&&G.kingAt){king();stealArt();}
  G.notes.forEach(function(q){var life=q.long?1.5:1.1,a=Math.min(1,(life-q.t)*2.2),z=q.long?1+q.t*0.5:1;cx.save();cx.globalAlpha=Math.max(0,a);cx.translate(q.x+Math.sin(q.t*q.w*4)*6,q.y);cx.scale(z,z);
    cx.fillStyle=DC10[q.d];cx.strokeStyle='#0a0818';cx.lineWidth=2.5;if(q.long){rr(-10,6,64+q.t*60,10,5);cx.fill();}cx.beginPath();cx.ellipse(0,10,13,11,-0.2,0,7);cx.fill();cx.stroke();cx.fillRect(9,-24,4,34);cx.beginPath();cx.moveTo(13,-24);cx.quadraticCurveTo(26,-18,22,-4);cx.quadraticCurveTo(21,-13,13,-14);cx.fill();
    font(16);cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#0a0818';cx.fillText(q.d,0,11);cx.restore();});
  if(G.state==='dizzy')dizzyArt();
  G.pops.forEach(function(p){cx.globalAlpha=Math.min(1,(1.9-p.t)*2);label(p.s,p.x,p.y-p.t*28,24,p.c);cx.globalAlpha=1;});
  cx.restore();hud(cxo,cyo);if(G.card){card();soundButton();}
}
function sky(ox,oy,vh){var g=cx.createLinearGradient(0,0,0,ROOF*T);g.addColorStop(0,'#141a4a');g.addColorStop(1,'#6a4a9c');cx.fillStyle=g;cx.fillRect(ox,oy,VW,vh);
  cx.fillStyle='#fff';for(var i=0;i<70;i++){cx.globalAlpha=0.3+0.5*Math.abs(Math.sin(i*7+G.t));cx.fillRect(((i*397)%(GW*T)+ox*0.4)%(GW*T),(i*211)%(12*T),3,3);}cx.globalAlpha=1;
  cx.fillStyle='#fff3c4';cx.beginPath();cx.arc(52*T+ox*0.2,3.4*T,58,0,7);cx.fill();
  for(var x=0;x<GW;x+=2)if(at(x,ROOF)==='#'){cx.fillStyle='#2b2850';cx.fillRect(x*T,(ROOF-1)*T+8,T,T);}}
function label(s,x,y,fs,col){font(fs);cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.strokeStyle='#0a0818';cx.lineWidth=fs*0.28;cx.strokeText(s,x,y);cx.fillStyle=col;cx.fillText(s,x,y);}
function marks(x,y,t,r,gap){gap=gap||20;for(var i=0;i<t.n;i++){var cxm=x+gap/2+i*gap,ok=i<t.got;cx.beginPath();cx.arc(cxm,y,r,0,7);cx.lineWidth=2;if(ok){cx.fillStyle='#2ecc8e';cx.fill();cx.strokeStyle='#06281b';cx.lineWidth=r*0.32;cx.lineCap='round';cx.lineJoin='round';cx.beginPath();cx.moveTo(cxm-r*0.45,y);cx.lineTo(cxm-r*0.1,y+r*0.4);cx.lineTo(cxm+r*0.5,y-r*0.4);cx.stroke();}else{cx.strokeStyle='#a9a3d6';cx.stroke();}}}
function soundButton(){
  if(!window.DigitSong)return;var on=window.DigitSong.on;SND.x=VW-SND.w-10;cx.fillStyle='rgba(8,6,20,0.88)';rr(SND.x,SND.y,SND.w,SND.h,9);cx.fill();cx.strokeStyle=on?'#7dffc4':'#5b5590';cx.lineWidth=2.5;cx.stroke();
  font(20);cx.textAlign='left';cx.textBaseline='middle';cx.fillStyle=on?'#7dffc4':'#cfcbe6';cx.fillText('♪ '+(on?'on':'off')+' (M)',SND.x+13,SND.y+22);
}
function secretShut(){ // from level 2 the hidden room looks like solid wall until the dragon is inside it
  if(G.visit<2||G.gem||G.boss)return false;var d=G.d,z=L.gem.wall,wet=L.gem.wet,x0=(wet?z[4]:Math.min(z[0],z[4]))*T,x1=((wet?z[6]:Math.max(z[2],z[6]))+1)*T,m=wet?16:4;
  return !(d.x>x0-m&&d.x<x1+m&&d.y>z[5]*T-20&&d.y<(z[7]+1)*T+20);
}
function hidden(x,y){var z=L.gem.wall;return x>=z[4]&&x<=z[6]&&y>=z[5]&&y<=z[7]&&secretShut();}
function cover(z,wet){
  if(!secretShut())return;var x,y;
  for(y=z[5];y<=z[7];y++)for(x=z[4];x<=z[6];x++)spr('#'+themes[y][x],x*T,y*T);
  if(!wet&&G.visit===2){var left=z[0]<z[4],vx=left?z[0]*T:(z[2]+1)*T,vy=z[1]*T-34,i;cx.strokeStyle='#4f9a45';cx.lineWidth=5;cx.lineCap='round';cx.beginPath();cx.moveTo(vx,vy);for(i=1;i<=6;i++)cx.lineTo(vx+(left?-1:1)*(7+Math.sin(i*1.7+G.t)*4),vy+i*18);cx.stroke();cx.fillStyle='#74c465';for(i=1;i<7;i++){cx.beginPath();cx.ellipse(vx+(left?-1:1)*(9+(i%2)*9),vy+i*17,8,5,i,0,7);cx.fill();}}
}
function pool(x,y){var X=x*T,Y=y*T,top=at(x,y-1)!=='p'&&at(x,y-1)!=='#';cx.fillStyle='rgba(40,190,180,0.34)';cx.fillRect(X,Y+(top?12:0),T+0.5,T+0.5-(top?12:0));
  if(top){cx.strokeStyle='#b8fff4';cx.lineWidth=3;cx.beginPath();for(var i=0;i<=4;i++)cx.lineTo(X+i*12,Y+12+Math.sin(G.t*2+(X+i*12)*0.05)*3);cx.stroke();
    [-1,1].forEach(function(u){if(at(x+u,y)==='#'){var px=u<0?X-14:X+T;cx.fillStyle='#8d93a8';cx.strokeStyle='#4c5168';cx.lineWidth=3;rr(px,Y-16,14,20,4);cx.fill();cx.stroke();}});}
  if((x*7+y*3)%5===0){cx.fillStyle='rgba(220,255,250,0.55)';cx.beginPath();cx.arc(X+24,Y+44-((G.t*26+x*17)%44),3.5,0,7);cx.fill();}}
function gem(x,y){var b=Math.sin(G.t*3)*4,c=L.gem.wall;if(!(G.d.x>Math.min(c[0],c[4])*T-60&&G.d.x<(Math.max(c[2],c[6])+1)*T+60&&G.d.y>c[5]*T-60&&G.d.y<(c[7]+1)*T+60))return;cx.fillStyle='rgba(125,243,255,0.2)';cx.beginPath();cx.arc(x,y+b,34,0,7);cx.fill();cx.fillStyle='#2fd6ea';cx.strokeStyle='#e4fdff';cx.lineWidth=3;cx.beginPath();cx.moveTo(x-20,y-6+b);cx.lineTo(x-10,y-18+b);cx.lineTo(x+10,y-18+b);cx.lineTo(x+20,y-6+b);cx.lineTo(x,y+20+b);cx.closePath();cx.fill();cx.stroke();cx.lineWidth=1.5;cx.beginPath();cx.moveTo(x-20,y-6+b);cx.lineTo(x+20,y-6+b);cx.stroke();}
function water(x,y){var top=at(x,y-1)!=='w',X=x*T,Y=y*T;cx.fillStyle='rgba(28,120,170,0.55)';if(!top){cx.fillRect(X,Y,T+0.5,T+0.5);return;}
  cx.beginPath();cx.moveTo(X,Y+T+0.5);for(var i=0;i<=4;i++)cx.lineTo(X+i*12+(i===4?0.5:0),Y+13+Math.sin(G.t*2.4+(X+i*12)*0.045)*5);cx.lineTo(X+T+0.5,Y+T+0.5);cx.fill();cx.strokeStyle='#a5ecff';cx.lineWidth=3;cx.beginPath();for(i=0;i<=4;i++)cx.lineTo(X+i*12,Y+13+Math.sin(G.t*2.4+(X+i*12)*0.045)*5);cx.stroke();}
function spider(q){var y=q.top+18+q.len,i;if(q.len>1){cx.strokeStyle='#e4e4ee';cx.lineWidth=2;cx.beginPath();cx.moveTo(q.x,q.top);cx.lineTo(q.x,y-8);cx.stroke();}
  cx.save();cx.translate(q.x+(q.st==='aim'?Math.sin(G.t*60)*3:0),y);cx.strokeStyle='#0c0814';cx.lineWidth=7;function legs(){for(i=0;i<4;i++)[-1,1].forEach(function(u){var w=Math.sin(G.t*12+i*1.6)*4;cx.beginPath();cx.moveTo(u*8,0);cx.lineTo(u*(20+i*2),-14+i*7+w);cx.lineTo(u*(27+i*2),-4+i*8+w);cx.stroke();});}legs();cx.strokeStyle='#a58adf';cx.lineWidth=3;legs();
  cx.fillStyle='#5e3f96';cx.strokeStyle='#c9b4ff';cx.lineWidth=2.5;cx.beginPath();cx.ellipse(0,0,16,14,0,0,7);cx.fill();cx.stroke();cx.fillStyle='#ff4d6d';[[-6,3],[6,3],[-3,-3],[3,-3]].forEach(function(e){cx.beginPath();cx.arc(e[0],e[1],2.6,0,7);cx.fill();});cx.restore();}
function croc(q){var y=q.sy-q.up+q.dy;if(q.st==='bubble'){cx.fillStyle='#d6f6ff';for(var i=0;i<5;i++){cx.beginPath();cx.arc(q.x-16+i*8,q.sy-((G.t*60+i*13)%26),3+i%3,0,7);cx.fill();}}
  cx.save();cx.translate(q.x,y);cx.fillStyle=q.hit>0?'#fff':'#4caf50';cx.strokeStyle='#143d18';cx.lineWidth=2.5;
  if(q.st==='hunt'){var bite=q.wait<=0?0.2+0.2*Math.sin(G.t*22):0.05; // the whole crocodile, side on
    if(q.wait>0)label('!',0,-40,40,'#ff4d6d');cx.fillStyle=q.hit>0?'#fff':'#4caf50';cx.strokeStyle='#143d18';cx.lineWidth=2.5;cx.scale(q.dir,1);
    cx.beginPath();cx.moveTo(4,-9);cx.quadraticCurveTo(-30,-16,-72,2+Math.sin(G.t*16)*7);cx.quadraticCurveTo(-34,16,4,12);cx.closePath();cx.fill();cx.stroke();
    [-1,1].forEach(function(u){cx.save();cx.translate(2,2);cx.rotate(u*bite);cx.fillStyle=q.hit>0?'#fff':'#4caf50';cx.beginPath();cx.moveTo(-4,u*11);cx.lineTo(46,u*7);cx.quadraticCurveTo(52,u*3,46,0);cx.lineTo(-4,0);cx.closePath();cx.fill();cx.stroke();cx.fillStyle='#fff';for(var t=0;t<4;t++){cx.beginPath();cx.moveTo(12+t*9,0);cx.lineTo(16+t*9,-u*6);cx.lineTo(20+t*9,0);cx.fill();}cx.restore();});
    cx.fillStyle='#ffe600';cx.beginPath();cx.arc(4,-13,6,0,7);cx.fill();cx.stroke();cx.fillStyle='#111';cx.beginPath();cx.arc(6,-13,2.6,0,7);cx.fill();}
  else if(q.up<=4){cx.scale(q.dir,1);cx.beginPath();cx.ellipse(-4,4,30,8,0,0,7);cx.fill();cx.stroke();[-6,8].forEach(function(e){cx.beginPath();cx.arc(e,-4,7,0,7);cx.fill();cx.stroke();cx.fillStyle='#ffe600';cx.beginPath();cx.arc(e,-5,3.5,0,7);cx.fill();cx.fillStyle='#4caf50';});}
  else{var o=q.vy>-100?0.42:0.12;rr(-17,24,34,Math.max(20,q.up),12);cx.fill();cx.stroke();[-1,1].forEach(function(u){cx.save();cx.translate(u*4,30);cx.rotate(u*o);cx.beginPath();cx.moveTo(u*15,6);cx.lineTo(u*11,-46);cx.quadraticCurveTo(u*4,-54,u*-1,-46);cx.lineTo(u*-3,6);cx.closePath();cx.fill();cx.stroke();cx.save();cx.fillStyle='#fff';for(var t=0;t<4;t++){cx.beginPath();cx.moveTo(-u*2,-44+t*11);cx.lineTo(-u*9,-39+t*11);cx.lineTo(-u*2,-34+t*11);cx.fill();}cx.restore();cx.restore();});
    cx.fillStyle='#ffe600';cx.beginPath();cx.arc(-12,24,5,0,7);cx.arc(12,24,5,0,7);cx.fill();cx.fillStyle='#111';cx.beginPath();cx.arc(-12,23,2.4,0,7);cx.arc(12,23,2.4,0,7);cx.fill();}
  cx.restore();}
function decor(th,k,x,y){ // what hangs on the walls gives each room its own look
  if(k%2===0&&th!=='root'&&th!=='tower'&&th!=='moat'){torch(x,y);return;}
  var i;cx.save();cx.translate(x,y);cx.globalAlpha=0.85;cx.lineWidth=3;
  if(th==='hall'||th==='king'){cx.fillStyle=th==='king'?'#b8322a':k%4===1?'#a3273d':'#3b4fa8';cx.beginPath();cx.moveTo(-22,-44);cx.lineTo(22,-44);cx.lineTo(22,34);cx.lineTo(0,18);cx.lineTo(-22,34);cx.fill();cx.fillStyle=GOLD;cx.fillRect(-27,-49,54,6);cx.beginPath();cx.moveTo(-12,4);cx.lineTo(-14,-14);cx.lineTo(-6,-6);cx.lineTo(0,-18);cx.lineTo(6,-6);cx.lineTo(14,-14);cx.lineTo(12,4);cx.fill();}
  else if(th==='arms'){cx.strokeStyle='#aab6c8';cx.lineWidth=6;[-1,1].forEach(function(u){cx.beginPath();cx.moveTo(u*34,34);cx.lineTo(-u*32,-38);cx.stroke();cx.strokeStyle='#8a5a34';cx.beginPath();cx.moveTo(u*34,34);cx.lineTo(u*22,22);cx.stroke();cx.strokeStyle='#aab6c8';});cx.fillStyle='#8e2f3c';cx.strokeStyle='#d7deea';cx.lineWidth=4;cx.beginPath();cx.moveTo(-20,-24);cx.lineTo(20,-24);cx.quadraticCurveTo(21,12,0,26);cx.quadraticCurveTo(-21,12,-20,-24);cx.fill();cx.stroke();}
  else if(th==='dun'){cx.strokeStyle='#8c8c98';[-16,16].forEach(function(u){for(i=0;i<5;i++){cx.beginPath();cx.ellipse(u,-44+i*13,4,8,0,0,7);cx.stroke();}cx.beginPath();cx.arc(u,28,10,0,7);cx.stroke();});}
  else if(th==='crypt'){cx.fillStyle='#d9d4bd';cx.beginPath();cx.arc(0,-4,17,0,7);cx.fill();cx.fillRect(-9,8,18,12);cx.fillStyle='#17170f';cx.beginPath();cx.arc(-7,-4,5,0,7);cx.arc(7,-4,5,0,7);cx.fill();for(i=-1;i<2;i++)cx.fillRect(i*6-1,13,2,7);}
  else if(th==='tower'){cx.fillStyle='#2c3f8f';cx.strokeStyle='#8790cf';cx.lineWidth=5;cx.beginPath();cx.moveTo(-20,38);cx.lineTo(-20,-14);cx.arc(0,-14,20,Math.PI,0);cx.lineTo(20,38);cx.closePath();cx.fill();cx.stroke();cx.fillStyle='#fff3c4';cx.beginPath();cx.arc(6,-12,7,0,7);cx.fill();cx.lineWidth=3;cx.beginPath();cx.moveTo(0,-34);cx.lineTo(0,38);cx.stroke();}
  else if(th==='moat'){cx.strokeStyle='#4f8f7a';cx.lineWidth=5;for(i=-1;i<2;i++){cx.beginPath();cx.moveTo(i*13,-44);cx.quadraticCurveTo(i*13+10,-14,i*13+Math.sin(G.t+i)*5,20+i*8);cx.stroke();}}
  else if(th==='lib'){cx.fillStyle='#4d3218';cx.fillRect(-52,-44,104,88);for(var q=0;q<2;q++)for(i=0;i<8;i++){var h=26+((i*5+q*3)%4)*3;cx.fillStyle=['#a33a3a','#3a6ea3','#3f8a52','#b08a2e','#7a4aa0'][(i+q*2)%5];cx.fillRect(-46+i*11.6,(q?38:-4)-h,10,h);}cx.fillStyle='#8a6540';cx.fillRect(-52,-4,104,5);cx.fillRect(-52,38,104,6);}
  else if(th==='root'){cx.strokeStyle='#7a5a36';cx.lineCap='round';for(i=-1;i<2;i++){cx.lineWidth=9-Math.abs(i)*3;cx.beginPath();cx.moveTo(i*22,-60);cx.bezierCurveTo(i*22+18,-26,i*22-20,4,i*26+8,44);cx.stroke();}cx.fillStyle='#5fae4c';[[-20,-20],[14,2],[26,30],[-22,30]].forEach(function(l){cx.beginPath();cx.ellipse(l[0],l[1],9,5,l[0],0,7);cx.fill();});}
  cx.restore();
}
function torch(x,y){var f=Math.sin(G.t*9+x)*3;cx.globalAlpha=0.10;cx.fillStyle='#ffb347';cx.beginPath();cx.arc(x,y,62+f,0,7);cx.fill();cx.globalAlpha=0.75;cx.fillStyle='#6b4423';cx.fillRect(x-3,y+4,6,20);cx.fillStyle='#ff9326';cx.beginPath();cx.ellipse(x,y-3,7,13+f,0,0,7);cx.fill();cx.fillStyle='#ffe98a';cx.beginPath();cx.ellipse(x,y,3.5,7,0,0,7);cx.fill();cx.globalAlpha=1;}
function flame(x,y){for(var i=0;i<3;i++){var h=30+Math.sin(G.t*8+x*3+i*2)*9,px=x*T+8+i*16;[['#d63a1e',1],['#ff9326',0.68],['#ffe600',0.36]].forEach(function(f){cx.fillStyle=f[0];cx.beginPath();cx.moveTo(px-10*f[1]-1,y*T+T);cx.quadraticCurveTo(px-9*f[1],y*T+T-h*f[1]*0.6,px,y*T+T-h*f[1]);cx.quadraticCurveTo(px+9*f[1],y*T+T-h*f[1]*0.6,px+10*f[1]+1,y*T+T);cx.fill();});}}
function rr(x,y,w,h,r){cx.beginPath();cx.roundRect(x,y,w,h,r);}
function plaque(q){
  var e=parse(q.n.s),b=box(e,36),w=Math.max(86,Math.min(176,b.w+26)),h=74,x=q.x+(q.shake>0?Math.sin(q.shake*60)*6:0),y=q.y+Math.sin(G.t*2+q.ph)*3;
  if(q.glow>0){for(var gl=3;gl>0;gl--){cx.fillStyle='rgba(255,226,110,'+q.glow*(0.13+0.05*Math.sin(G.t*6))+')';rr(x-w/2-gl*8,y-h/2-gl*8,w+gl*16,h+gl*16,12+gl*7);cx.fill();}}
  cx.lineWidth=3;cx.fillStyle='#0c0a1c';rr(x-w/2,y-h/2,w,h,12);cx.fill();cx.strokeStyle=GOLD;cx.stroke();
  putMid(q.n.s,x,y,36,w-16,h-12,'#ffffff');
  if(q.digits>0){cx.globalAlpha=Math.min(1,(q.near-0.3)*4);var s=q.n.kind==='poi'?'= ???':'= '+q.n.dec.slice(0,q.digits)+(q.n.more&&q.digits>=q.n.dec.length?'…':''),yy=y-h/2-24;
    font(25);var tw=cx.measureText(s).width;cx.fillStyle='rgba(8,6,20,0.88)';rr(x-tw/2-10,yy-18,tw+20,34,8);cx.fill();
    cx.textAlign='left';cx.textBaseline='middle';var px=x-tw/2;for(var i=0;i<s.length;i++){cx.fillStyle=/[0-9]/.test(s[i])?DC10[+s[i]]:'#fff';cx.fillText(s[i],px,yy);px+=cx.measureText(s[i]).width;}cx.globalAlpha=1;}
}
function bat(b){var f=Math.sin(G.t*16+b.ph)*12;cx.save();cx.translate(b.x,b.y);cx.fillStyle='#7a2c52';cx.beginPath();cx.moveTo(0,2);cx.quadraticCurveTo(-16,-20-f,-36,-4-f);cx.quadraticCurveTo(-22,2,-18,10);cx.quadraticCurveTo(-8,4,0,10);cx.quadraticCurveTo(8,4,18,10);cx.quadraticCurveTo(22,2,36,-4-f);cx.quadraticCurveTo(16,-20-f,0,2);cx.fill();
  cx.fillStyle='#a33a6c';cx.beginPath();cx.ellipse(0,3,10,13,0,0,7);cx.fill();cx.beginPath();cx.moveTo(-8,-6);cx.lineTo(-7,-17);cx.lineTo(-1,-9);cx.lineTo(1,-9);cx.lineTo(7,-17);cx.lineTo(8,-6);cx.fill();cx.fillStyle='#ffe600';cx.beginPath();cx.arc(-4,-1,2.6,0,7);cx.arc(4,-1,2.6,0,7);cx.fill();cx.restore();}
var FIRES={mama:['#c2281d','#ff9326','#ffe600','#fff6c2'],crystal:['#2f86c9','#58c8f0','#b5f1ff','#ffffff'],midnight:['#4a22b8','#8a4dff','#c9a6ff','#ffffff'],ember:['#8f1206','#e2341a','#ff7a1f','#ffd08a'],gold:['#b87a00','#ffc21f','#ffe98c','#fffdf0'],rainbow:['#a06bff','#38b6ff','#45d483','#ffe14d','#ff4d5e']};
function flames(){var k=null;try{k=window.DragonSkin&&window.DragonSkin.current();}catch(e){}return(k&&k.fires)||FIRES[k&&k.id]||FIRES.mama;} // outside to center
function skin(){var k=null;try{k=window.DragonSkin&&window.DragonSkin.current();}catch(e){}k=k||{};return{body:k.body||'#34347a',line:k.line||'#a79cff',horn:k.horn||k.line||'#a79cff',leg:k.leg||k.wing||'#6c63ff',eye:k.eye||'#1a0838',rainbow:k.id==='rainbow',wing:k.wing||'#6c63ff',jaw:k.dark||'#4a48a0',fire:k.fire||null};}
function dragon(){
  var K=skin();
  var d=G.d,R=21;if(d.inv>0&&Math.floor(d.inv*12)%2===0&&G.state==='play')return;
  // tail: the decimal of the last number eaten
  var beads=G.tail.length?G.tail:[null,null,null,null];
  for(var i=beads.length-1;i>=0;i--){var p=G.trail[Math.min(G.trail.length-1,5+i*4)];if(!p)continue;var r=12-i*0.5;cx.fillStyle='#14122c';cx.strokeStyle=beads[i]==null?'#6c63ff':DC10[beads[i]];cx.lineWidth=3;cx.beginPath();cx.arc(p.x,p.y+4,r,0,7);cx.fill();cx.stroke();
    if(beads[i]!=null){font(14);cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#fff';cx.fillText(beads[i],p.x,p.y+5);}}
  cx.save();cx.translate(d.x,d.y);if(G.state==='dizzy')cx.rotate(Math.sin(G.dizzy*(5+G.dizzy*4))*Math.min(0.5,G.dizzy*0.16));cx.scale(d.face,1);
  if(d.ground){for(i=0;i<2;i++){var st=Math.sin(d.step*0.055+i*Math.PI)*7*(Math.abs(d.vx)>20?1:0);cx.fillStyle=K.leg;cx.beginPath();cx.ellipse(-8+i*15+st,R-4,8,5,0,0,7);cx.fill();}}
  else if(!d.glide)cx.rotate(Math.max(-0.35,Math.min(0.4,d.vy/1200)));
  var wb=d.ground?6:d.glide?-14:d.flapT>0?20:-8+Math.sin(G.t*8)*4; // wings beat down on a flap
  cx.fillStyle=K.wing;cx.strokeStyle=K.line;cx.lineWidth=2;cx.beginPath();cx.moveTo(-2,-6);cx.quadraticCurveTo(-24,-34+wb,-46,-22+wb*1.6);cx.quadraticCurveTo(-34,-10+wb*0.8,-32,0+wb*0.5);cx.quadraticCurveTo(-20,-4,-8,6);cx.closePath();cx.fill();cx.stroke();
  cx.fillStyle=K.body;if(K.rainbow){var rg=cx.createLinearGradient(-R,-R,R,R);['#ff4d5e','#ff9a3d','#ffe14d','#45d483','#38b6ff','#a06bff'].forEach(function(c,i){rg.addColorStop(i/5,c);});cx.fillStyle=rg;}
  cx.strokeStyle=K.line;cx.lineWidth=2.5;cx.beginPath();cx.arc(0,0,R,0,7);cx.fill();cx.stroke();
  cx.fillStyle=K.horn;cx.beginPath();cx.moveTo(-9,-17);cx.lineTo(-15,-33);cx.lineTo(-1,-20);cx.fill();cx.beginPath();cx.moveTo(3,-20);cx.lineTo(3,-34);cx.lineTo(11,-17);cx.fill();
  var o=d.mouth>0?0.32:0.05;
  cx.fillStyle=K.jaw;[-1,1].forEach(function(u){cx.save();cx.translate(13,3);cx.rotate(u*o);cx.beginPath();cx.moveTo(0,u<0?-11:0);cx.quadraticCurveTo(18,u<0?-10:1,30,u<0?-3:1);cx.lineTo(30,u<0?0:4);cx.quadraticCurveTo(16,u<0?0:12,0,u<0?0:10);cx.closePath();cx.fill();cx.stroke();
    cx.fillStyle='#fff';for(var t=0;t<3;t++){cx.beginPath();cx.moveTo(9+t*7,0);cx.lineTo(12+t*7,-u*5);cx.lineTo(15+t*7,0);cx.fill();}cx.restore();cx.fillStyle=K.jaw;});
  if(G.state==='dizzy'){swirl(7,-9,11,G.dizzy*(6+G.dizzy*5));}
  else{cx.fillStyle='#fff';cx.beginPath();cx.ellipse(7,-8,6.5,6,0,0,7);cx.fill();cx.fillStyle=K.eye;cx.beginPath();cx.arc(9,-8,3.2,0,7);cx.fill();}
  cx.restore();
}
function swirl(x,y,r,a){cx.save();cx.translate(x,y);cx.rotate(a);cx.fillStyle='#fff';cx.beginPath();cx.arc(0,0,r,0,7);cx.fill();cx.strokeStyle='#d6246e';cx.lineWidth=2.6;cx.beginPath();for(var i=0;i<=40;i++){var t=i/40*Math.PI*4.4,q=r*0.92*i/40;cx.lineTo(Math.cos(t)*q,Math.sin(t)*q);}cx.stroke();cx.restore();}
function dizzyArt(){var d=G.d,t=G.dizzy;for(var i=0;i<5;i++){var a=t*(3+t*1.6)+i*1.257;label('★',d.x+Math.cos(a)*42,d.y-44+Math.sin(a)*12,22,'#ffe600');}
  label(mn(G.sick.n.s)+' never settles…',d.x,d.y-104,28,'#ff9ad0');}
function king(){ // King Rational is the 1
  var K=G.kingAt,x=K?K[0]:L.king[0]*T,y=K?K[1]:L.king[1]*T-40,f=G.state==='free'?Math.abs(Math.sin(G.free*6))*26:0;
  cx.save();cx.translate(x,y-f);cx.fillStyle='#2ecc8e';cx.strokeStyle='#d8ffee';cx.lineWidth=3;rr(-34,-34,68,68,8);cx.fill();cx.stroke();
  cx.fillStyle=GOLD;cx.beginPath();cx.moveTo(-30,-38);cx.lineTo(-34,-68);cx.lineTo(-15,-52);cx.lineTo(0,-74);cx.lineTo(15,-52);cx.lineTo(34,-68);cx.lineTo(30,-38);cx.fill();
  font(46);cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle='#06281b';cx.fillText('1',0,2);
  cx.beginPath();cx.arc(-21,-10,4.5,0,7);cx.arc(21,-10,4.5,0,7);cx.fill();cx.strokeStyle='#06281b';cx.beginPath();cx.arc(0,14,14,0.5,2.64);cx.stroke();cx.restore();
  if(G.state!=='free'&&!K){cx.fillStyle='#8a93ad';for(var i=-3;i<=3;i++)cx.fillRect(x+i*18-2.5,L.king[1]*T-160,5,160);cx.fillRect(x-62,L.king[1]*T-164,124,8);}
}
function roomHud(){
  var x;
  // one tab per room: a mark for every number in it, checked off as it is cleared
  var cur=G.room,tabs=[];L.rooms.forEach(function(q,k){if(q[1]!=='king')tabs.push({k:k,s:q[0].replace('GREAT ','').replace('THE ',''),t:tally(k)});});
  var room=VW-HEALTH*30-24-160-(G.gem?44:0)*2,fs=19,sum;function wide(){sum=-8;tabs.forEach(function(a){font(fs,HEAD,800);a.w=cx.measureText(a.s).width+a.t.n*20+30;sum+=a.w+8;});}
  wide();while(sum>room-20&&fs>12){fs--;wide();}x=VW/2-sum/2;
  tabs.forEach(function(a){var full=a.t.got===a.t.n,on=a.k===cur;cx.fillStyle=full?'#0f4a33':'rgba(8,6,20,0.9)';rr(x,12,a.w,42,10);cx.fill();cx.lineWidth=on?4:1.5;cx.strokeStyle=on?GOLD:full?'#2ecc8e':'#5b5590';cx.stroke();
    font(fs,HEAD,800);cx.textAlign='left';cx.fillStyle=full?'#7dffc4':'#fff';cx.fillText(a.s,x+10,34);marks(x+a.w-a.t.n*20-6,33,a.t,8);x+=a.w+8;});
  // beside the clock: this room on the left, the whole castle on the right
  var all=tally(),here=cur>=0&&L.rooms[cur][1]!=='king'?tally(cur):null,pw=Math.min(250,VW/2-112-(VW<1250?20:0));
  if(here){var fin=here.got===here.n;cx.fillStyle=fin?'#0f4a33':'rgba(8,6,20,0.88)';rr(VW/2-112-pw,62,pw,62,12);cx.fill();cx.lineWidth=2.5;cx.strokeStyle=fin?'#2ecc8e':'#8d86c9';cx.stroke();
    font(20,HEAD,800);cx.textAlign='center';cx.fillStyle=fin?'#7dffc4':GOLD;cx.fillText(L.rooms[cur][0]+(fin?' CLEAR':''),VW/2-112-pw/2,80);marks(VW/2-112-pw/2-here.n*17,106,here,12,34);}
  cx.fillStyle='rgba(8,6,20,0.88)';rr(VW/2+112,62,Math.min(pw,210),62,12);cx.fill();cx.lineWidth=2.5;cx.strokeStyle='#8d86c9';cx.stroke();var bw=Math.min(pw,210)-24;
  font(25);cx.textAlign='center';cx.fillStyle='#fff';cx.fillText(all.got+' of '+all.n,VW/2+124+bw/2,82);cx.fillStyle='#37325c';rr(VW/2+124,102,bw,12,6);cx.fill();if(all.got){cx.fillStyle='#2ecc8e';rr(VW/2+124,102,Math.max(12,bw*all.got/all.n),12,6);cx.fill();}
}
function hud(ox,oy){
  var i,x;cx.textBaseline='middle';
  cx.fillStyle='rgba(8,6,20,0.82)';rr(10,14,HEALTH*30+14,38,9);cx.fill();font(26);x=cx.measureText(G.points+' pts').width;rr(VW-30-x,14,x+20,38,9);cx.fill();
  font(30);cx.textAlign='left';for(i=0;i<HEALTH;i++){cx.fillStyle=i<G.health?'#ff4d6d':'#3a3558';cx.fillText('♥',20+i*30,34);}
  if(G.gem){cx.save();cx.translate(HEALTH*30+52,33);cx.fillStyle='#2fd6ea';cx.strokeStyle='#e4fdff';cx.lineWidth=2;cx.beginPath();cx.moveTo(-13,-4);cx.lineTo(-6,-12);cx.lineTo(6,-12);cx.lineTo(13,-4);cx.lineTo(0,13);cx.closePath();cx.fill();cx.stroke();cx.restore();}
  cx.textAlign='right';cx.fillStyle=GOLD;font(26);cx.fillText(G.points+' pts',VW-20,34);
  if(G.boss)bossHud();else roomHud();
  var sec=Math.ceil(G.time),hurry=sec<=30,tm=Math.floor(sec/60)+':'+('0'+sec%60).slice(-2),big=hurry?60+Math.sin(G.t*10)*5:52,fl=hurry&&Math.sin(G.t*10)>0;
  cx.fillStyle=fl?'#7a0f24':'rgba(8,6,20,0.88)';rr(VW/2-100,58,200,70,14);cx.fill();cx.lineWidth=4;cx.strokeStyle=hurry?'#ff4d6d':GOLD;cx.stroke();label(tm,VW/2,94,big,hurry?'#ff8fa0':'#fff');
  if(hurry&&G.state==='play'){var eg=cx.createRadialGradient(VW/2,384,VW*0.33,VW/2,384,VW*0.62);eg.addColorStop(0,'rgba(255,20,50,0)');eg.addColorStop(1,'rgba(255,20,50,'+(0.28+0.18*Math.sin(G.t*(sec<=10?12:6)))+')');cx.fillStyle=eg;cx.fillRect(0,0,VW,768);}
  if(G.title&&G.titleT<1.4&&G.state==='play'){ // the room's name flashes away from the dragon (low, or high when the dragon is low) as you enter or finish a room
    var ta=Math.min(1,G.titleT*9,(1.4-G.titleT)*4),pz=1+Math.max(0,0.16-G.titleT)*3,tc=G.titleDone?'#7dffc4':GOLD;if(G.titleT<0.05||!G.titleY)G.titleY=G.d.y-oy>520?212:690;var ny=G.titleY;cx.save();cx.globalAlpha=ta*0.6;cx.fillStyle=G.titleDone?'#0b3b29':'#0a0818';cx.fillRect(0,ny-56,VW,134);cx.globalAlpha=ta;cx.fillStyle=tc;cx.fillRect(0,ny-56,VW,4);cx.translate(VW/2,ny);cx.scale(pz,pz);cx.translate(-VW/2,-ny);
    para((G.titleDone?'✓ ':'')+G.title,VW/2,ny-8,VW,62,tc,HEAD,900);var tn=null;L.rooms.forEach(function(q,k){if(q[0]===G.title&&q[1]!=='king')tn=tally(k);});
    var tl=G.titleDone?'Room clear!':!tn?'':tn.got===tn.n?'All clear here':(tn.n-tn.got)+(tn.n-tn.got===1?' number':' numbers')+' to find';para(tl,VW/2,ny+44,VW,28,'#fff',SANS,700);cx.restore();}
  soundButton();
  // an arrow when everything left is off screen
  if(G.state!=='play')return;
  var d=G.d,tg=null,best=1e9;
  if(G.open)L.doors.forEach(function(q){var z=Math.hypot(q[0]*T-d.x,q[1]*T-d.y);if(z<best){best=z;tg={x:q[0]*T,y:q[1]*T};}});
  else if(left()<=5)G.nums.forEach(function(q){if(q.gone||q.n.kind==='poi')return;var z=Math.hypot(q.x-d.x,q.y-d.y);if(z<best){best=z;tg=q;}});
  if(tg&&(tg.x<ox||tg.x>ox+VW||tg.y<oy||tg.y>oy+768)){var a=Math.atan2(tg.y-d.y,tg.x-d.x);cx.save();cx.translate(d.x-ox+Math.cos(a)*92,d.y-oy+Math.sin(a)*92);cx.rotate(a);cx.fillStyle=GOLD;cx.beginPath();cx.moveTo(18+Math.sin(G.t*7)*4,0);cx.lineTo(-10,-14);cx.lineTo(-10,14);cx.fill();cx.restore();}
}


// ── CARDS ── nothing moves on until the student clicks
function lines(s,maxW){var out=[],l='';s.split(' ').forEach(function(w){if(l&&cx.measureText(l+' '+w).width>maxW){out.push(l);l=w;}else l=l?l+' '+w:w;});out.push(l);return out;}
function para(s,x,y,maxW,fs,col,f,wt){font(fs,f,wt);cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=col;var L=lines(s,maxW);font(fs,f,wt);L.forEach(function(l,i){cx.fillText(l,x,y+i*fs*1.3);});return y+L.length*fs*1.3;}
function card(){
  var c=G.card,three=c.type==='intro'&&G.visit>2||c.type==='boss',w=Math.min(three?1240:900,VW-60),h=c.type==='intro'?610:c.type==='quiz'?560:c.type==='boss'||c.type==='remind'?630:c.type==='poi'?690:480,x=VW/2,y0=384-h/2,y;
  cx.fillStyle='rgba(5,4,14,0.72)';cx.fillRect(0,0,VW,768);
  cx.fillStyle='#12102a';rr(x-w/2,y0,w,h,22);cx.fill();cx.lineWidth=4;cx.strokeStyle=c.type==='why'||c.type==='lose'||c.type==='poi'||c.type==='boss'||c.type==='remind'?'#ff4d6d':GOLD;cx.stroke();
  if(c.type==='intro'){
    para('THE CASTLE',x,y0+58,w,50,GOLD,HEAD,900);para('Clear every number. Reach the king. Beat the clock!',x,y0+116,w-60,28,'#fff',SANS,700);
    var nb=three?3:2,gap=(w-30)/nb,bw=Math.min(three?390:380,gap-16);
    [['EAT','the rationals','Touch them.','#7dffc4',['3/4']],['BURN','the irrationals','Fire at them.','#ff9ad0',[G.visit<2?'π':'√2']],['AVOID','the poison','Fire won’t work.','#ff5d73',['√-4','5/0']]].slice(0,nb).forEach(function(q,i){rule(x+(i-(nb-1)/2)*gap,y0+172,bw/380,q);});
    y=y0+400;
    para('← → run      ↓ drop down      SPACE fire',x,y+6,w-40,25,'#fff',MONO,700);
    para('↑ jump      ↑ ↑ ↑ fly      hold ↑: glide',x,y+46,w-40,25,'#fff',MONO,700);
    para('Decide quickly: double points.',x,y+94,w-40,24,'#cbbcff',SANS,700);
  }else if(c.type==='boss'){
    para('THE UNDEFINED',x,y0+56,w,48,'#ff4d6d',HEAD,900);para('It is 5/0. It can’t be a number, so it stole the 1!',x,y0+112,w-60,Math.min(27,w/34),'#fff',SANS,700);
    var g3=(w-30)/3,k3=Math.min(390,g3-16)/380;
    [['EAT','the rationals','Its armor, and to heal.','#7dffc4',['3/4']],['BURN','the irrationals','Then the bare monster!','#ff9ad0',['√2']],['DODGE','lasers and rams','Watch for the warning.','#ff5d73',['1.41…']]].forEach(function(q,i){rule(x+(i-1)*g3,y0+160,k3,q);});
    para('Eat every rational piece of armor. Then burn it!',x,y0+390,w-40,Math.min(26,w/34),'#fff',MONO,700);para('Three rounds. It learns new moves.',x,y0+434,w-40,Math.min(26,w/34),'#ff9aa8',MONO,700);
    para('All your hearts are back. Three minutes!',x,y0+490,w-40,24,'#cbbcff',SANS,700);
  }else if(c.type==='why'){
    para(c.title,x,y0+60,w-60,42,'#ff8fa3',HEAD,900);
    putMid(c.num.s,x,y0+168,86,w-120,120,'#fff');
    para(c.line,x,y0+268,w-60,33,'#fff',MONO,700);para(c.num.kind==='rat'&&c.num.v?whyRat(c.num):c.num.why,x,y0+324,w-100,27,'#cbd0ff',MONO,700);
  }else if(c.type==='quiz'){quiz(c,x,y0,w);
  }else if(c.type==='remind'){ // the only place that calls them poison: what they do in this game
    para('In the castle, these are POISON',x,y0+58,w-40,Math.min(38,w/20),'#ff4d6d',HEAD,900);
    [['√-4','No real number times','itself makes −4.'],['5/0','No number of','0s makes 5.']].forEach(function(q,i){var px=x+(i?1:-1)*w/4,fr=Math.min(27,w/33);cx.fillStyle='#0c0a1c';rr(px-90,y0+104,180,130,16);cx.fill();cx.lineWidth=4;cx.strokeStyle='#ff4d6d';cx.stroke();putMid(q[0],px,y0+169,70,150,108,'#fff');para(q[1],px,y0+268,w/2,fr,'#cbd0ff',MONO,700);para(q[2],px,y0+304,w/2,fr,'#cbd0ff',MONO,700);});
    var fr=Math.min(29,w/31);para('Don’t eat them.',x,y0+386,w-40,fr,'#fff',MONO,700);para('Fire won’t work. They aren’t irrational.',x,y0+430,w-40,fr,'#fff',MONO,700);para('Just stay away!',x,y0+488,w-40,38,GOLD,HEAD,900);
  }else if(c.type==='poi'){poison(c.step,x,y0,w);
  }else if(c.type==='lose'){
    para(c.title||'The dragon is worn out!',x,y0+90,w-60,46,'#ff8fa3',HEAD,900);para(G.fed+(G.fed===1?' rational':' rationals')+' for your baby dragons',x,y0+200,w-60,36,'#fff',MONO,700);para(G.points+' points',x,y0+270,w-60,48,GOLD,MONO,700);
  }else if(c.type==='win'){
    para(G.boss?'The king is free!':'The king was stolen!',x,y0+80,w-60,Math.min(50,w/16),G.boss?GOLD:'#ff8fa3',HEAD,900);para(G.boss?'The Undefined is defeated!':'Chase The Undefined to the next castle!',x,y0+132,w-60,Math.min(26,w/34),'#fff',SANS,700);para(G.fed+' rationals for your baby dragons!',x,y0+180,w-60,32,'#fff',MONO,700);para('Time bonus: +'+G.bonus,x,y0+232,w-60,32,'#7dffc4',MONO,700);para(G.gem?'Secret gem: found!':'Secret gem: still hidden…',x,y0+366,w-60,27,G.gem?'#7df3ff':'#8d88ad',MONO,700);para(G.points+' points',x,y0+302,w-60,48,GOLD,MONO,700);
  }else if(c.type==='pause')para('Paused',x,y0+200,w,52,GOLD,HEAD,900);
  if(c.type==='quiz'?c.ok:G.cardT>=(c.type==='poi'?poiEnd(c):0.6)){cx.globalAlpha=0.65+0.35*Math.sin(G.t*5);para(c.type==='intro'?'Click to start':c.type==='boss'?'Click to fight':'Click for next',x,y0+h-42,w,30,GOLD,HEAD,800);cx.globalAlpha=1;}
}
function poison(step,x,y0,w){ // why these are not real numbers: try to find an answer, and nothing works
  var t=G.cardT,rows=[['2 × 2','= 4'],['0 × 0','= 0'],['−2 × −2','= 4']];
  function show(at,fn){if(t<at)return;var k=Math.min(1,(t-at)*4);cx.save();cx.globalAlpha=k;fn(k);cx.restore();}
  if(step===1){byZero(x,y0,w,t,show);return;}
  para('Something new…',x,y0+44,w,30,'#cbbcff',SANS,700);
  putMid('√-4',x,y0+130,84,300,130,'#fff');
  show(0.7,function(){para('What number times itself makes −4?',x,y0+234,w-60,31,GOLD,MONO,700);});
  rows.forEach(function(q,i){show(1.3+i*0.75,function(){var y=y0+298+i*52;font(34);cx.textBaseline='middle';cx.fillStyle='#fff';cx.textAlign='right';cx.fillText(q[0],x-30,y);cx.textAlign='left';cx.fillText(q[1],x-8,y);
    if(t>1.65+i*0.75){cx.fillStyle='#ff6b81';cx.fillText('✗',x+110,y);font(25);cx.fillText('not −4',x+150,y);}});});
  show(3.7,function(k){stamp(x,y0+490,k,'NOT REAL');});
  show(4.5,function(){para('Not rational. Not irrational.',x,y0+562,w-60,28,'#fff',MONO,700);para('Not a real number.',x,y0+602,w-60,28,'#cbd0ff',MONO,700);});
}
function stamp(x,y,k,s,col,bg){col=col||'#ff4d6d';var z=1+(1-k)*0.6;cx.translate(x,y);cx.scale(z,z);cx.rotate(-0.05);cx.strokeStyle=col;cx.lineWidth=6;rr(-170,-38,340,76,12);cx.fillStyle=bg||'#2b1020';cx.fill();cx.stroke();para(s,0,3,400,s.length>8?41:46,col,HEAD,900);}
function byZero(x,y0,w,t,show){ // 12/3 first, a division they know, then the same question about 5/0
  var a=x-w/4,b=x+w/4,B=POI_HOLD,fs=Math.min(27,w/33);
  function side(at,cxm,head,num,ask,digit,col){
    show(at,function(){para(head,cxm,y0+44,w/2-30,28,'#cbbcff',SANS,700);putMid(num,cxm,y0+128,80,300,124,'#fff');});
    show(at+0.6,function(){para(ask,cxm,y0+226,w/2-20,fs,GOLD,MONO,700);});
    for(var i=0;i<4;i++)(function(i){show(at+1.2+i*0.5,function(){var px=cxm+(i-1.5)*84;cx.strokeStyle=col;cx.lineWidth=3;rr(px-32,y0+262,64,60,9);cx.stroke();para(digit,px,y0+293,60,36,'#fff',MONO,700);if(i)para('+',px-42,y0+293,30,24,'#bdb8dc',MONO,700);para(String(digit*(i+1)),px,y0+350,80,28,col,MONO,700);});})(i);
  }
  side(0,a,'A division you know','12/3','How many 3s make 12?','3','#7dffc4');
  show(3.3,function(){para('Four 3s make 12.',a,y0+400,w/2-30,fs,'#fff',MONO,700);para('12 ÷ 3 = 4  ✓',a,y0+440,w/2-30,34,'#7dffc4',MONO,700);});
  show(4.2,function(k){stamp(a,y0+500,k,'RATIONAL','#7dffc4','#0b3b29');});
  if(t<=B)return;
  show(B,function(){cx.fillStyle='#3a3558';cx.fillRect(x-1,y0+34,2,466);});
  side(B,b,'Something new…','5/0','How many 0s make 5?','0','#ff9aa8');
  show(B+3.1,function(){var n=Math.min(1000000,Math.floor(Math.pow(10,0.7+(t-B-3.1)*3.6)));para(n.toLocaleString('en-US')+' zeros',b,y0+400,w/2-30,fs,'#fff',MONO,700);para('still 0',b,y0+438,w/2-30,fs,'#ff9aa8',MONO,700);});
  show(B+5,function(k){stamp(b,y0+500,k,'UNDEFINED');});
  show(B+5.8,function(){para('No number of 0s makes 5, so 5/0 is undefined.',x,y0+572,w-40,Math.min(28,w/31),'#fff',MONO,700);para('Not rational. Not irrational. Not a real number.',x,y0+610,w-40,Math.min(26,w/33),'#cbd0ff',MONO,700);});
}
function rule(x,y,k,q){var col=q[3];cx.save();cx.translate(x,y);cx.scale(k,k);cx.strokeStyle=col;cx.lineWidth=3;rr(-190,0,380,176,14);cx.stroke();para(q[0],-66,48,250,q[0].length>4?40:44,col,HEAD,900);para(q[1],-66,96,250,23,'#fff',SANS,700);para(q[2],-66,136,250,19,'#d5d1ee',SANS,700);
  q[4].forEach(function(e,i){var two=q[4].length>1,h=two?70:86,ey=two?14+i*78:44;cx.fillStyle='#0c0a1c';rr(72,ey,100,h,12);cx.fill();cx.lineWidth=3;cx.strokeStyle=two?col:GOLD;cx.stroke();putMid(e,122,ey+h/2,40,84,h-14,'#fff');});cx.restore();}
// ── QUICK QUESTIONS ── two choices; a wrong pick says why, then you pick again
var QUIZ=[
  {ask:'What is −2 × −2?',a:['-4','4'],right:1,no:['Two negatives multiply to a positive.','Try the other one.'],yes:['Yes! Two negatives multiply to a positive.','Remember that for the next number.']},
  {ask:'Which one is not a real number?',a:['-√4','√-4'],right:1,no:['This minus is outside. √4 = 2, so −√4 = −2.','−2 is rational. Pick again.'],yes:['Yes! The minus is inside the root.','−√4 is fine: √4 = 2, so −√4 = −2.']},
  {ask:'Which one is undefined?',a:['5/0','0/5'],right:0,no:['How many 5s make 0? Zero of them, so 0/5 = 0.','0 is rational. Pick again.'],yes:['Yes! No number of 0s makes 5.','0/5 is fine: it equals 0.']}
];
function quizBox(i){var w=Math.min(900,VW-60),bw=Math.min(300,w/2-40);return{x:VW/2+(i?24:-24-bw),y:234,w:bw,h:180};}
function quiz(c,x,y0,w){
  var q=QUIZ[c.q];para(q.ask,x,y0+66,w-40,Math.min(40,w/22),GOLD,HEAD,900);
  q.a.forEach(function(e,i){var b=quizBox(i),picked=c.pick===i,good=i===q.right,col=c.ok&&good?'#7dffc4':picked&&!good?'#ff4d6d':'#8d86c9';cx.fillStyle=c.ok&&good?'#0b3b29':picked&&!good?'#2b1020':'#0c0a1c';rr(b.x,b.y,b.w,b.h,16);cx.fill();cx.lineWidth=c.ok&&good||picked?6:4;cx.strokeStyle=col;cx.stroke();putMid(e,b.x+b.w/2,b.y+b.h/2,84,b.w-60,b.h-36,'#fff');
    font(24);cx.textAlign='center';cx.fillStyle='#8d86c9';if(c.pick===null)cx.fillText(i?'→':'←',b.x+b.w/2,b.y+b.h+26);});
  if(c.pick!==null){var m=c.ok?q.yes:q.no,fs=Math.min(29,w/31);para(m[0],x,y0+372,w-40,fs,c.ok?'#7dffc4':'#ff9aa8',MONO,700);para(m[1],x,y0+420,w-40,fs,'#fff',MONO,700);}
}
function choose(i){var c=G.card;if(!c||c.type!=='quiz'||c.ok||G.cardT<0.4)return;c.pick=i;c.ok=i===QUIZ[c.q].right;if(c.ok)G.cardT=0;else thud();}
function quizAt(px,py){for(var i=0;i<2;i++){var b=quizBox(i);if(px>b.x&&px<b.x+b.w&&py>b.y&&py<b.y+b.h)choose(i);}}
function whyRat(n){var v=n.v,f=mn(v.d===1n?String(v.n):v.n+'/'+v.d);return(f===mn(n.s)?'':mn(n.s)+' = '+f+'. ')+'That is '+(v.n===0n?'0 copies of 1.':n.why);}

// ── THE BOSS ── The Undefined is 5/0: not rational, not irrational. It steals the king (the 1), and the last castle ends in a fight.
// Three rounds, each with new moves. In every round: eat all the rational pieces of its armor ring, then burn the bare monster until a third of its life is gone.
// About 1 in 4 of the blocks it spits is rational: eat that one to heal. Burn a rational and it comes back at you.
var ARENA={w:30,h:16,roof:0,boss:true,start:[4,13.5],king:[27,15],zone:[0,0,0,0],doors:[],rooms:[['THE UNDEFINED','king',1,1,28,14]],slots:[],bats:[],spiders:[],crocs:[],check:[],
  secrets:[[0,0,0,0,0,0,0,0]],build:function(put){put(1,1,28,14,' ');put(3,11,7,11,'=');put(12,12,17,12,'=');put(22,11,26,11,'=');}};
var STAGES=[ // moves: row = three in a line, fan, laser = one line of endless digits, lasers = three, spread = a big wave
  {rat:3,irr:1,spin:0.2,every:3.8,sp:190,hover:2.0,moves:['row','fan'],hits:6,fly:170,dodge:0.35,ram:620,rams:1,bare:[]},
  {rat:3,irr:2,spin:-0.26,every:3.4,sp:215,hover:1.7,moves:['laser','row','fan','laser','spread'],hits:7,fly:210,dodge:0.5,ram:700,rams:1,bare:['row'],news:'New move: decimal lasers!'},
  {rat:4,irr:2,spin:0.32,every:3.0,sp:240,hover:1.5,moves:['lasers','spread','row','laser'],hits:8,fly:245,dodge:0.6,ram:780,rams:2,bare:['laser','row'],news:'New moves: triple lasers, double rams!'}];
var B_RAT='√4 √9 √16 √25 √36 √49 √64 √81 √100 1/3 3/4 0.5 5/4 -2 0.25 0.333… 2/3 -√9 √0.25 √(1/4) √(4/9) ∛8 ∛27 7 -3 22/7 3.14'.split(' '),
  B_IRR='√2 √3 √5 √6 √7 √8 √10 √15 √17 √20 √24 √50 π 2π π/2 -√5 √0.4 √(1/2) ∛9 ∛4 √(2/3) √30 √40'.split(' ');
var RING0=92,RING1=208; // the armor ring, inner and outer edge
function laserDigits(s){return s==='π'?ten(PI60,60):ten(iroot(BigInt(s.slice(1))*10n**120n,2n),60);} // 60 true digits, enough to cross the hall
function bossNumber(rational){ // one that is not on the screen already
  var used={};G.boss.plates.concat(G.boss.spit,G.boss.queue).forEach(function(q){if(q.n)used[q.n.s]=1;});
  var list=shuf(rational?B_RAT:B_IRR).filter(function(s){return !used[s];});return info(list[0]);
}
function nextIsRational(){var b=G.boss;if(!b.bag.length)b.bag=shuf([true,false,false,false]);return b.bag.pop();} // exactly 1 in every 4
function block(n,x,y){return{n:n,x:x,y:y,near:0,digits:0,glow:0,shake:0,ph:Math.random()*6,vx:0,vy:0,t:0};}
function startBoss(){
  var g=G;buildGrid(3,-1);L.gem={wet:false,x:-9999,y:-9999,wall:[-9,-9,-9,-9,-9,-9,-9,-9]};
  g.nums=[];g.bats=[];g.spiders=[];g.crocs=[];g.shots=[];g.pops=[];g.parts=[];g.streams=[];g.trail=[];g.tail=[];g.kingAt=null;g.cam=null;g.room=-1;g.open=true;g.time=180;g.health=HEALTH;
  g.d.x=ARENA.start[0]*T;g.d.y=ARENA.start[1]*T;g.d.vx=g.d.vy=0;g.d.face=1;g.d.inv=1.5;
  var st=AUTO?Math.max(1,Math.min(3,+P.get('boss')||1))-1:0;
  g.boss={x:20*T,y:7*T,stage:st,mode:'armor',plates:[],spit:[],lasers:[],queue:[],bag:[],a:0,t:0,next:2.4,inhale:0,move:0,hover:0,claw:0,swing:0,hurt:0,rest:0,out:0,vx:0,vy:0,hits:0,go:null,ram:0,rev:0,dash:0,stun:0,ramsLeft:0,dodgeT:0,clink:0};
  arm();showCard({type:'boss'});
}
function arm(){
  var b=G.boss,s=STAGES[b.stage],i,list=[];b.mode='armor';b.plates=[];b.count=s.rat+s.irr;
  for(i=0;i<b.count;i++)list.push(i<s.rat);
  shuf(list).forEach(function(r,k){var q=block(bossNumber(r),b.x,b.y);q.at=k/b.count*Math.PI*2;b.plates.push(q);});
  b.out=0;b.hits=0;b.move=0;b.next=2.6;b.hover=0;b.claw=0;b.rev=b.dash=b.stun=0;
}
function platesLeft(){return G.boss.plates.filter(function(q){return q.n.kind==='rat';}).length;}
function wedgeAt(x,y,pad){ // which armor piece is at this point? Near a seam, a rational piece wins.
  var b=G.boss,r=Math.hypot(x-b.x,y-b.y);if(b.out<1||r>RING1+pad||r<RING0-20)return null;
  var a=Math.atan2(y-b.y,x-b.x),half=Math.PI/b.count,hit=null;
  b.plates.forEach(function(q){var u=a-q.at-b.a;u=Math.abs(u-Math.round(u/(Math.PI*2))*Math.PI*2);if(u<half*(q.n.kind==='rat'?1.08:0.78)&&(!hit||q.n.kind==='rat'))hit=q;});return hit;
}
function bossMiss(q,picked,msg){ // a heart, and the reason, without stopping the fight
  try{if(window.MissLog)window.MissLog.add({display:q.n.s,answer:sortOf(q.n),picked:picked});}catch(e){}
  G.wrong++;hurt(msg);
}
function push(x,y,v){var d=G.d,a=Math.atan2(d.y-y,d.x-x);d.vx=Math.cos(a)*v;d.vy=Math.sin(a)*v-60;}
function plateGone(q){
  var b=G.boss;b.plates=b.plates.filter(function(p){return p!==q;});G.points+=5;G.right++;G.fed++;b.hurt=0.4;pop(q.x+50,q.y-20,'+5',GOLD);
  if(platesLeft())return;
  b.plates.forEach(function(p){puff(p.x,p.y,'#cfd6ea');});b.plates=[];clearAir();b.mode='bare';b.hits=0;b.rest=1.2;b.next=3;b.ram=2.4;b.go=null;G.shake=0.6;
  pop(b.x,b.y-130,'Armor gone! Burn it!','#ff9326');
}
function clearAir(){var b=G.boss;b.spit.forEach(function(p){puff(p.x,p.y);});b.spit=[];b.lasers=[];b.queue=[];b.inhale=0;b.claw=0;b.hover=0;}
function burnBoss(x,y){ // a flame lands on the bare monster
  var b=G.boss,s=STAGES[b.stage];b.hits++;b.hurt=0.25;G.points+=2;puff(x,y);
  if(b.hits<s.hits)return;
  clearAir();b.stage++;G.shake=0.6;
  if(b.stage>=STAGES.length){G.state='fall';G.free=0;G.shots=[];hush();G.bonus=Math.ceil(G.time/5)*3;G.points+=50+G.bonus;return;}
  b.mode='regrow';b.rest=2.2;b.rev=b.dash=b.stun=0;G.health=Math.min(HEALTH,G.health+2);pop(b.x,b.y-150,'One third gone! +2 ♥',GOLD);pop(b.x,b.y-110,STAGES[b.stage].news,'#ff9aa8');
}
function attack(kind){
  var b=G.boss,s=STAGES[b.stage],d=G.d,aim=Math.atan2(d.y-b.y,d.x-b.x),i,n;
  function add(a,wait,v){var q=block(bossNumber(nextIsRational()),0,0);q.wait=wait;q.a=a;q.v=v;b.queue.push(q);}
  if(kind==='row')for(i=0;i<3;i++)add(aim,i*0.42,s.sp*1.25);
  else if(kind==='fan')for(i=0;i<3;i++)add(aim+(i-1)*0.38,0,s.sp);
  else if(kind==='spread'){n=8;for(i=0;i<n;i++)add(aim+(i-(n-1)/2)*0.27,0,s.sp*0.72);}
  else shuf(['√2','√3','√5','√7','√10','π']).slice(0,kind==='lasers'?3:1).forEach(function(v,k){b.lasers.push({s:v,ds:laserDigits(v),a:aim+(kind==='lasers'?(k-1)*0.42:0),x:b.x,y:b.y,t:-1.05,hit:false});}); // the line shows for a second before it fires
}
function touching(q,rx,ry){return Math.abs(q.x-G.d.x)<HW+rx&&Math.abs(q.y-G.d.y)<HH+ry;}
function inHall(b){b.x=Math.max(130,Math.min(GW*T-130,b.x));b.y=Math.max(190,Math.min(610,b.y));}
function drift(b,dt){ // armored: it floats around the hall
  var tx=(15+8.5*Math.sin(b.t*0.27+1.2))*T,ty=(8+0.8*Math.sin(b.t*0.61))*T;
  if(b.claw<=0){b.x+=Math.max(-130*dt,Math.min(130*dt,tx-b.x));b.y+=Math.max(-90*dt,Math.min(90*dt,ty-b.y));}
}
function flyBare(b,s,d,dt){ // bare: it keeps its distance, dodges flames, then revs up and rams
  b.ram-=dt;b.dodgeT-=dt;
  if(b.stun>0){b.stun-=dt;return;}
  if(b.dash>0){b.dash-=dt;var ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;inHall(b);if(Math.abs(b.x-ox-b.vx*dt)>0.5||Math.abs(b.y-oy-b.vy*dt)>0.5&&Math.abs(b.vy)>200){b.dash=0;G.shake=0.4;puff(b.x,b.y,'#ff9aa8');}
    if(b.dash<=0){if(--b.ramsLeft>0){b.rev=0.6;}else{b.stun=1.1;b.ram=3.2;}}return;}
  if(b.rev>0){b.rev-=dt;if(b.rev>0.25)b.aim=Math.atan2(d.y-b.y,d.x-b.x);b.x-=Math.cos(b.aim)*45*dt;b.y-=Math.sin(b.aim)*45*dt;inHall(b); // the aim locks a quarter second before it goes
    if(b.rev<=0){b.vx=Math.cos(b.aim)*s.ram;b.vy=Math.sin(b.aim)*s.ram;b.dash=1.0;}return;}
  if(b.ram<=0&&b.inhale<=0&&!b.queue.length&&!b.lasers.length){b.rev=0.95;b.ramsLeft=s.rams;return;}
  if(b.dodgeT<=0)G.shots.forEach(function(f){if(b.dodgeT<=0&&(b.x-f.x)*f.v>0&&Math.abs(b.x-f.x)<230&&Math.abs(b.y-f.y)<95){b.dodgeT=0.9;if(Math.random()<s.dodge){b.slip=0.28;b.slipV=(b.y>400?-1:1)*(f.y>b.y===b.y>400?1:0.8)*430;}}});
  if(b.slip>0){b.slip-=dt;b.y+=b.slipV*dt;inHall(b);return;}
  if(!b.go||Math.hypot(b.go[0]-b.x,b.go[1]-b.y)<30||b.t>b.goT){var side=d.x<GW*T/2?1:-1;b.go=[d.x+side*(300+Math.random()*170),Math.max(200,Math.min(600,d.y+(Math.random()-0.5)*260))];b.goT=b.t+2.2;}
  var gx=b.go[0]-b.x,gy=b.go[1]-b.y,gl=Math.hypot(gx,gy)||1;b.x+=gx/gl*s.fly*dt;b.y+=gy/gl*s.fly*dt;inHall(b);
}
function bossStep(dt){
  var b=G.boss,s=STAGES[b.stage],d=G.d,k,q;b.t+=dt;b.hurt-=dt;b.clink-=dt;b.a+=s.spin*dt;b.swing=Math.max(0,b.swing-dt);
  if(b.mode==='bare'&&b.rest<=0)flyBare(b,s,d,dt);else if(b.mode!=='bare')drift(b,dt);
  if(b.rest>0){b.rest-=dt;if(b.rest<=0&&b.mode==='regrow')arm();}
  b.out=Math.min(1,b.out+dt*1.4);
  b.plates.forEach(function(p){var a=p.at+b.a,r=(RING0+RING1)/2;p.x=b.x+Math.cos(a)*r;p.y=b.y+Math.sin(a)*r;p.shake=Math.max(0,p.shake-dt);
    if(Math.hypot(p.x-d.x,p.y-d.y)<230){p.near+=dt;if(p.near>0.4)p.digits=Math.min(p.n.dec.length,3+Math.floor((p.near-0.4)/0.15));p.glow=Math.min(1,p.glow+dt*4);}else p.glow=Math.max(0,p.glow-dt*2);});
  // its next move: a deep breath first, so students see it coming
  var moves=b.mode==='armor'?s.moves:b.mode==='bare'?s.bare:[],busy=b.rev>0||b.dash>0||b.stun>0;
  if(b.rest<=0&&moves.length&&!busy){b.next-=dt;b.inhale=b.next<0.8?1-Math.max(0,b.next)/0.8:0;if(b.next<=0){attack(moves[b.move++%moves.length]);b.next=s.every+(b.mode==='bare'?1:0);b.inhale=0;}}
  b.queue=b.queue.filter(function(p){p.wait-=dt;if(p.wait>0)return true;var r0=b.mode==='armor'?RING1-10:70;p.x=b.x+Math.cos(p.a)*r0;p.y=b.y+Math.sin(p.a)*r0;p.vx=Math.cos(p.a)*p.v;p.vy=Math.sin(p.a)*p.v;b.spit.push(p);return false;});
  b.spit=b.spit.filter(function(p){p.t+=dt;
    if(p.back){var a=Math.atan2(d.y-p.y,d.x-p.x);p.vx+=(Math.cos(a)*330-p.vx)*2.2*dt;p.vy+=(Math.sin(a)*330-p.vy)*2.2*dt;}
    p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.t>(p.back?2.4:8)||solid(at(Math.floor(p.x/T),Math.floor(p.y/T)))){puff(p.x,p.y,'#cfd6ea');return false;}return true;});
  b.lasers=b.lasers.filter(function(z){z.t+=dt;if(z.t<0){z.x=b.x;z.y=b.y;}return z.t<0.8;});
  // your fire
  G.shots=G.shots.filter(function(f){
    for(var i=0;i<b.spit.length;i++){var p=b.spit[i];if(p.back||Math.abs(p.x-f.x)>48||Math.abs(p.y-f.y)>42)continue;
      if(p.n.kind==='irr'){b.spit.splice(i,1);G.points+=1;burst(p);}else bounce(p);return false;}
    p=wedgeAt(f.x,f.y,6);
    if(p){if(p.n.kind==='irr'){b.plates.splice(b.plates.indexOf(p),1);G.points+=2;burst(p);}else{p.shake=0.5;var c=block(p.n,p.x,p.y);b.spit.push(c);bounce(c);}return false;}
    if(Math.hypot(b.x-f.x,b.y-f.y)<88){if(b.mode==='bare')burnBoss(f.x,f.y);else{puff(f.x,f.y,'#cfd6ea');if(b.clink<=0){b.clink=2;pop(b.x,b.y-120,'Eat the rational armor first!','#cfd6ea');}}return false;}return true;});
  if(G.state!=='play'||d.inv>0)return;
  for(k=0;k<b.spit.length;k++){q=b.spit[k];
    if(!(q.n.kind==='rat'&&!q.back?touching(q,30,26):touching(q,17,16)))continue; // a near miss with a bad block counts as a miss
    b.spit.splice(k,1);
    if(q.back){push(q.x,q.y,320);bossMiss(q,'irrational',mn(q.n.s)+' is rational. Eat it! −1 ♥');return;}
    if(q.n.kind==='rat'){d.mouth=0.35;G.tail=tailOf(q.n);sing(q.n);G.right++;G.fed++;G.points+=2;if(G.health<HEALTH){G.health++;pop(q.x,q.y-50,eqText(q.n)+'  +1 ♥','#7dffc4');}else pop(q.x,q.y-50,eqText(q.n),'#7dffc4');k--;continue;}
    bossMiss(q,'rational',mn(q.n.s)+' is irrational! −1 ♥');return;}
  for(k=0;k<b.lasers.length;k++){var z=b.lasers[k];if(z.t<0.06||z.t>0.65)continue;var ux=Math.cos(z.a),uy=Math.sin(z.a),along=(d.x-z.x)*ux+(d.y-z.y)*uy,off=Math.abs((d.x-z.x)*uy-(d.y-z.y)*ux);
    if(along>60&&off<32){hurt(z.s+' never ends! −1 ♥');return;}}
  q=wedgeAt(d.x,d.y,14);
  if(q){if(q.n.kind==='rat'){d.mouth=0.35;G.tail=tailOf(q.n);sing(q.n);pop(q.x,q.y-60,eqText(q.n),'#7dffc4');plateGone(q);return;}
    hush();G.state='dizzy';G.dizzy=0;G.sick=q;keys={};d.vx=d.vy=0;G.tail=tailOf(q.n);sing(q.n);return;}
  var far=Math.hypot(b.x-d.x,b.y-d.y);
  if(far<84&&b.dash>0){push(b.x,b.y,600);hurt('Rammed! −1 ♥');return;}
  if(far<84&&b.mode!=='armor'){push(b.x,b.y,300);return;} // bare, it only hurts when it rams; otherwise you bounce off
  if(far<80){push(b.x,b.y,420);hurt('Too close! −1 ♥');return;}
  // hover near the armor for too long and it swipes
  if(b.mode!=='armor'){b.hover=0;b.claw=0;return;}
  if(b.claw>0){b.claw-=dt;if(b.claw<=0){b.hover=0;b.swing=0.3;G.shake=0.25;if(far<270){push(b.x,b.y,520);hurt('Swipe! −1 ♥');return;}}}
  else{b.hover=Math.max(0,b.hover+(far<300?dt:-dt*1.5));if(b.hover>s.hover)b.claw=0.75;}
}
function burst(q){G.streams.push({x:q.x,y:q.y,s:q.n.dec.replace(/[^0-9]/g,''),t:0.5});puff(q.x,q.y);G.right++;}
function bounce(q){q.back=true;q.t=0;q.vx=(G.d.x>q.x?1:-1)*120;q.vy=-160;pop(q.x,q.y-50,mn(q.n.s)+' won’t burn!','#ff9aa8');}
function bossDizzyDone(){ // an irrational piece of armor: a short headache, then back into the fight
  var q=G.sick,b=G.boss;hush();G.state='play';G.tail=[];b.plates=b.plates.filter(function(p){return p!==q;});b.hover=0;b.claw=0;push(b.x,b.y,420);bossMiss(q,'rational',mn(q.n.s)+' is irrational! −1 ♥');
}
function stealStep(dt){ // 5.2 seconds: it drops in, grabs the king, and is gone (or waits for you in the last castle)
  G.free+=dt;var t=G.free,kx=L.king[0]*T,ky=L.king[1]*T-40;if(t-dt<0.05)thud();
  if(t>1.9)G.kingAt=[kx,ky-Math.pow(Math.max(0,t-2.5),2)*260];
  if(t-dt<1.9&&t>=1.9){G.shake=0.5;pop(kx+90,ky-70,'Help!','#fff');}
  if(t>4.6){if(G.visit>2)startBoss();else showCard({type:'win'});}
}
function stealArt(){var t=G.free,x=L.king[0]*T,y=L.king[1]*T-40,drop=Math.min(1,t/1.1),up=Math.pow(Math.max(0,t-2.5),2)*260;monster(x,y-150-(1-drop)*(1-drop)*520-up,0.85,{claw:t>1.5&&t<2.1?1:0.4,inhale:t>1.9?0.5:0});if(t>0.9&&t<2.5)label('THE UNDEFINED',x,y-290,40,'#ff4d6d');}
function monster(x,y,z,o){ // a broken 5/0. Its fraction bar is its mouth.
  var tick=Math.floor(G.t*9),R=function(i){var v=Math.sin(i*127.1+tick*311.7)*43758.5;return v-Math.floor(v);};
  cx.save();cx.translate(x,y+Math.sin(G.t*2.2)*6);cx.scale(z,z);if(o.hit)cx.rotate(Math.sin(G.t*50)*0.08);
  [-1,1].forEach(function(u){var a=u*(0.5-1.5*(o.claw||0)),s=o.swing>0?u*o.swing*4:0;cx.save();cx.translate(u*70,10);cx.rotate(a*0.7+s);cx.strokeStyle='#2a1440';cx.lineWidth=20;cx.lineCap='round';cx.beginPath();cx.moveTo(0,0);cx.lineTo(u*46,18);cx.lineTo(u*66,-22);cx.stroke();
    cx.fillStyle=o.claw>0.5?'#ff4d6d':'#e8e4ff';for(var i=-1;i<=1;i++){cx.beginPath();cx.moveTo(u*66+i*15-6,-24);cx.lineTo(u*66+i*19+u*8,-66);cx.lineTo(u*66+i*15+6,-24);cx.fill();}cx.restore();});
  function shape(){cx.beginPath();for(var i=0;i<18;i++){var a=i/18*Math.PI*2,r=(i%2?82:100)+R(i)*12;cx.lineTo(Math.cos(a)*r,Math.sin(a)*r*1.12);}cx.closePath();}
  cx.globalAlpha=0.55;cx.fillStyle='#19d3d3';cx.save();cx.translate(-7-R(40)*7,0);shape();cx.fill();cx.restore();cx.fillStyle='#ff2e93';cx.save();cx.translate(7+R(41)*7,0);shape();cx.fill();cx.restore();cx.globalAlpha=1;
  cx.fillStyle=o.hit?'#ffffff':'#160a26';shape();cx.fill();cx.strokeStyle='#ff4d6d';cx.lineWidth=4;cx.stroke();
  var open=8+(o.inhale||0)*26,j=(R(50)-0.5)*7;cx.textAlign='center';cx.textBaseline='middle';font(74,HEAD,900);
  [['#19d3d3',-4],['#ff2e93',4],[o.hit?'#160a26':'#ffffff',0]].forEach(function(c){cx.fillStyle=c[0];cx.fillText('5',c[1]+j,-48-open*0.4);cx.fillText('0',c[1]-j,56+open*0.4);});
  cx.fillStyle='#ff4d6d';rr(-60,-open/2-4,120,open+8,6);cx.fill();cx.fillStyle='#2b0010';rr(-54,-open/2,108,open,4);cx.fill();cx.fillStyle='#fff';for(var i=0;i<7;i++){cx.beginPath();cx.moveTo(-52+i*15,-open/2);cx.lineTo(-44+i*15,-open/2+8);cx.lineTo(-37+i*15,-open/2);cx.moveTo(-52+i*15,open/2);cx.lineTo(-44+i*15,open/2-8);cx.lineTo(-37+i*15,open/2);cx.fill();}
  [-1,1].forEach(function(u){cx.fillStyle='#ffe600';cx.beginPath();cx.moveTo(u*66,-52);cx.lineTo(u*36,-36);cx.lineTo(u*62,-26);cx.closePath();cx.fill();cx.fillStyle='#7a0f24';cx.beginPath();cx.arc(u*54,-37,5,0,7);cx.fill();});
  cx.fillStyle='#160a26';for(i=0;i<3;i++){var gy=-90+R(60+i)*180;cx.globalAlpha=0.5;cx.fillRect(-105+R(70+i)*20,gy,190,4);}cx.restore();
}
function wedge(q){ // one piece of the armor ring, with its number upright
  var b=G.boss,half=Math.PI/b.count-0.035,a=q.at+b.a,k=0.35+0.65*b.out,j=q.shake>0?Math.sin(q.shake*60)*5:0,r0=RING0*k,r1=RING1*k,r=(r0+r1)/2;
  cx.save();cx.translate(b.x+j,b.y);cx.beginPath();cx.arc(0,0,r1,a-half,a+half);cx.arc(0,0,r0,a+half,a-half,true);cx.closePath();
  if(q.glow>0){cx.strokeStyle='rgba(255,226,110,'+q.glow*0.5+')';cx.lineWidth=16;cx.stroke();}
  cx.fillStyle='#262c44';cx.fill();cx.strokeStyle='#cfd6ea';cx.lineWidth=5;cx.stroke();
  cx.fillStyle='#8d97b8';[[-1,r0+13],[1,r0+13],[-1,r1-13],[1,r1-13]].forEach(function(e){var t=a+e[0]*(half-13/e[1]);cx.beginPath();cx.arc(Math.cos(t)*e[1],Math.sin(t)*e[1],4,0,7);cx.fill();});
  putMid(q.n.s,Math.cos(a)*r,Math.sin(a)*r,40*k,112,76,'#ffffff');cx.restore();
}
function wedgeDigits(q){ // its decimal, just outside the ring, once the dragon has been near for a moment
  if(!q.digits||q.glow<=0)return;var b=G.boss,a=q.at+b.a,s='= '+q.n.dec.slice(0,q.digits)+(q.n.more&&q.digits>=q.n.dec.length?'…':'');cx.globalAlpha=q.glow;font(25);var w=cx.measureText(s).width,x=b.x+Math.cos(a)*(RING1+26+w/2*Math.abs(Math.cos(a))),y=b.y+Math.sin(a)*(RING1+28);
  cx.fillStyle='rgba(8,6,20,0.88)';rr(x-w/2-10,y-18,w+20,36,8);cx.fill();cx.textAlign='left';cx.textBaseline='middle';var px=x-w/2;for(var i=0;i<s.length;i++){cx.fillStyle=/[0-9]/.test(s[i])?DC10[+s[i]]:'#fff';cx.fillText(s[i],px,y);px+=cx.measureText(s[i]).width;}cx.globalAlpha=1;
}
function laser(z){ // first a thin line shows where it will go, then the digits come, and never end
  cx.save();cx.translate(z.x,z.y);cx.rotate(z.a);
  if(z.t<0){var f=0.6+0.35*Math.sin(G.t*26);cx.strokeStyle='rgba(255,46,147,'+f+')';cx.lineWidth=5+(1+z.t)*5;cx.setLineDash([18,12]);cx.beginPath();cx.moveTo(80,0);cx.lineTo(1900,0);cx.stroke();cx.setLineDash([]);}
  else{var fade=z.t>0.65?(0.8-z.t)/0.15:1,len=Math.min(1900,80+z.t*9000);cx.globalAlpha=Math.max(0,fade);cx.fillStyle='rgba(255,46,147,0.45)';rr(70,-30,len-70,60,30);cx.fill();cx.fillStyle='#1a0420';rr(70,-21,len-70,42,21);cx.fill();
    // the digits always read left to right: fired to the left, the number starts at the far wall
    var left=Math.cos(z.a)<0,ux=Math.cos(z.a),uy=Math.sin(z.a),wall=Math.min(left?(z.x-T)/-ux:ux>0.01?(GW*T-T-z.x)/ux:1e9,Math.abs(uy)<0.01?1e9:uy>0?(GH*T-T-z.y)/uy:(z.y-T)/-uy),fit=Math.min(z.ds.length,Math.floor((wall-90)/24));
    font(36);cx.textAlign='center';cx.textBaseline='middle';for(var i=0;i<z.ds.length;i++){var px=96+(left?fit-1-i:i)*24;if(px<90||px>len-16)continue;cx.save();cx.translate(px,0);if(left)cx.rotate(Math.PI);cx.fillStyle=/[0-9]/.test(z.ds[i])?DC10[+z.ds[i]]:'#fff';cx.fillText(z.ds[i],0,1);cx.restore();}}
  cx.restore();var lx=z.x+Math.cos(z.a)*280,ly=z.y+Math.sin(z.a)*280-52;if(z.t<0.65)label(z.s,lx,ly,32,'#ff9ad0');
}
function bossArt(){
  var b=G.boss,fall=G.state==='fall'||G.state==='free',s=STAGES[Math.min(2,b.stage)];
  if(!fall){b.lasers.forEach(laser);
    if(b.mode==='armor'&&(b.claw>0||b.hover>0.45)){ // the warning ring only appears once you are close, then closes in, pulsing faster
      var u=b.claw>0?1:(b.hover-0.45)/(s.hover-0.45),pr=345-85*u+Math.sin(G.t*(6+u*14))*7;cx.strokeStyle='rgba(255,77,109,'+(b.claw>0?0.9:0.12+0.55*u)+')';cx.lineWidth=b.claw>0?8:2+u*4;cx.beginPath();cx.arc(b.x,b.y,pr,0,7);cx.stroke();}
    if(b.rev>0){var L0=b.rev<=0.25;cx.save();cx.translate(b.x,b.y);cx.rotate(b.aim||0);cx.fillStyle=L0?'rgba(255,77,109,0.7)':'rgba(255,77,109,0.32)';for(var i=0;i<4;i++){cx.beginPath();cx.moveTo(120+i*52,-26);cx.lineTo(152+i*52,0);cx.lineTo(120+i*52,26);cx.lineTo(136+i*52,0);cx.fill();}cx.restore();}
    if(b.dash>0)for(i=1;i<4;i++){cx.globalAlpha=0.3-i*0.07;monster(b.x-b.vx*0.05*i,b.y-b.vy*0.05*i,0.8,{claw:1,inhale:1});cx.globalAlpha=1;}}
  if(G.state==='fall'){var k=Math.min(1,G.free/2.6);cx.globalAlpha=1-k*0.9;monster(b.x+Math.sin(G.t*60)*10,b.y+k*120,1-k*0.55,{hit:Math.sin(G.t*30)>0,inhale:1});cx.globalAlpha=1;label('NOT A NUMBER!',b.x,b.y-150,40,'#ff4d6d');}
  else if(!fall){var shake=b.rev>0?Math.sin(G.t*70)*6:0;monster(b.x+shake,b.y,b.mode==='armor'?0.72:0.86,{claw:b.claw>0||b.rev>0||b.dash>0?1:0,swing:b.swing,inhale:Math.max(b.inhale,b.dash>0?1:0,b.stun>0?0.6:0),hit:b.hurt>0||b.mode==='regrow'&&b.rest>1.2});}
  if(b.stun>0&&!fall)for(i=0;i<5;i++)label('★',b.x+Math.cos(G.t*5+i*1.257)*70,b.y-110+Math.sin(G.t*5+i*1.257)*16,24,'#ffe600');
  b.plates.forEach(function(p){if(G.state!=='dizzy'||p!==G.sick)wedge(p);});b.plates.forEach(wedgeDigits);
  if((b.claw>0||b.rev>0)&&!fall)label('!',b.x,b.y-(b.claw>0?235:130),64,'#ff4d6d');
  b.spit.forEach(function(p){if(p.back){cx.fillStyle='rgba(255,77,45,0.55)';for(var i=0;i<3;i++){cx.beginPath();cx.arc(p.x-p.vx*0.03*i,p.y-p.vy*0.03*i,50-i*9+Math.sin(G.t*30)*3,0,7);cx.fill();}}plaque(p);});
}
function bossHud(){
  var b=G.boss,n=platesLeft(),i,x=VW/2-330,s=STAGES[Math.min(2,b.stage)],gone=b.stage/3+(b.mode==='bare'&&b.stage<3?b.hits/s.hits/3:0),bare=b.mode==='bare';
  cx.fillStyle='rgba(8,6,20,0.88)';rr(x,58,216,70,12);cx.fill();cx.lineWidth=2.5;cx.strokeStyle='#ff4d6d';cx.stroke();para('THE UNDEFINED',x+108,78,206,18,'#ff9aa8',HEAD,800);
  cx.fillStyle='#37233a';rr(x+14,94,188,22,8);cx.fill();if(gone<1){cx.fillStyle=bare?'#ff4d6d':'#b4405a';rr(x+14,94,Math.max(10,188*(1-gone)),22,8);cx.fill();}cx.fillStyle='#0a0818';for(i=1;i<3;i++)cx.fillRect(x+13+188*i/3,94,4,22);
  x=VW/2+114;var col=bare?'#ff9326':'#7dffc4';cx.fillStyle='rgba(8,6,20,0.88)';rr(x,58,216,70,12);cx.fill();cx.strokeStyle=col;cx.stroke();
  para(b.mode==='regrow'||b.stage>2?'ROUND '+Math.min(3,b.stage+1):bare?'BURN IT':'EAT',x+108,78,200,20,col,HEAD,800);para(b.stage>2?'done!':b.mode==='regrow'?'new armor…':bare?(s.hits-b.hits)+(s.hits-b.hits===1?' more hit':' more hits'):n+(n===1?' rational piece':' rational pieces'),x+108,107,206,19,'#fff',MONO,700);
}

// ── RUNNING ──
function size(){var r=Math.min(window.devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*r;cv.height=H*r;S=cv.height/768;VW=cv.width/S;makeSprites();}
var last=0,acc=0,manual=false;
function loop(t){if(!G.on)return;if(!manual){var dt=Math.min(0.05,(t-last)/1000||0);last=t;acc+=dt;while(acc>=1/120&&G.on){step(1/120);acc-=1/120;}if(G.on)draw();}requestAnimationFrame(loop);}
function onKey(e){
  if(!G.on)return;var down=e.type==='keydown',k=e.key,n={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'up',' ':'fire',f:'fire',F:'fire',Enter:'go',Escape:'esc',m:'snd',M:'snd'}[k];
  if(e.ctrlKey||e.metaKey||e.altKey)return;e.stopImmediatePropagation();if(!n)return;e.preventDefault();
  if(!down){keys[n]=false;return;}if(e.repeat)return;
  if(n==='snd'){toggleSound();return;}
  if(G.state==='dizzy'){if(n==='go'&&G.dizzy>0.8)dizzyDone();return;}
  if(G.state==='card'){if(G.card.type==='quiz'&&(n==='left'||n==='right'))choose(n==='left'?0:1);else if(n==='go'||n==='fire')nextCard();else keys[n]=true;return;}
  keys[n]=true;if(n==='up')flap();if(n==='fire')fire();if(n==='esc'&&G.state==='play')showCard({type:'pause'});
}
function build(){
  root=document.createElement('div');root.id='castle-round';root.style.cssText='position:fixed;inset:0;z-index:400;background:#0d0b1e;';
  cv=document.createElement('canvas');cv.style.cssText='width:100%;height:100%;display:block;';root.appendChild(cv);document.body.appendChild(root);cx=cv.getContext('2d');
  cv.addEventListener('pointerdown',function(e){e.preventDefault();var k=768/innerHeight,px=e.clientX*k,py=e.clientY*k;if(!G.only&&window.DigitSong&&px>SND.x&&px<SND.x+SND.w&&py>SND.y&&py<SND.y+SND.h){toggleSound();return;}if(G.state==='card'){if(G.card.type==='quiz'&&!G.card.ok)quizAt(px,py);else nextCard();}else if(G.state==='dizzy'&&G.dizzy>0.8)dizzyDone();});
  ['keydown','keyup'].forEach(function(t){window.addEventListener(t,onKey,true);});
  window.addEventListener('blur',function(){keys={};if(G.on&&G.state==='play')showCard({type:'pause'});});
  window.addEventListener('resize',function(){if(G.on)size();});
}
function open(o,done,only,ask){
  var v=Math.max(1,Math.min(3,Math.floor(o&&o.level)||1));if(!root)build();
  G=fresh(v,done,only);keys={};root.style.display='block';size();G.opening=opening(v,only,ask);if(AUTO&&P.get('boss')&&v>2&&!only)startBoss();else nextOpening();last=performance.now();acc=0;requestAnimationFrame(loop);
}
window.PoisonIntro={open:function(done,o){open({level:3},function(){if(done)done();},(o&&o.card)||true,!!(o&&o.quiz));}}; // the poison cards by themselves: both, or {card:1} for √−4, {card:2} for 5/0; {quiz:true} adds the quick questions; done() runs once, after they are gone
window.CastleRound={open:open,isOpen:function(){return G.on;},_test:{laserDigits:laserDigits,wedgeAt:wedgeAt,B_RAT:B_RAT,B_IRR:B_IRR,startBoss:startBoss,songOf:songOf,L:function(){return L;},grid:function(){return grid;},info:info,ROOTS:ROOTS,OTHER:OTHER,deal:deal,G:function(){return G;},step:step,draw:draw,keys:function(){return keys;},flap:flap,fire:fire,next:function(){var c=G.card;if(c&&c.type==='quiz'&&!c.ok)choose(QUIZ[c.q].right);else nextCard();},choose:choose,at:at,manual:function(m){manual=m;}}};
if(AUTO){var go=function(v){open({level:v},function(r){go(r.won?Math.min(3,v+1):v);});};go(+AUTO||1);}
})();
