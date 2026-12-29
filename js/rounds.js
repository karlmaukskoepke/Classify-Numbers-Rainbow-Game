/* ROUNDS (?rd5=1): the numbered run. Odd rounds sort 8 numbers, even rounds are a mini game. 6 rounds = 1 tier (Fly, Meteors, Castle).
   3 hearts for the whole run; a finished tier adds one. Losing a mini game costs a heart and the run goes on.
   This file owns hearts, score and order. The games only report done({won,points}). Scores are NOT sent to the class board while this is a test.
   Test helpers: &round=N starts there; &hearts=N. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('rd5')!=='1'||typeof BANK==='undefined'||!window.__rd3)return;
if(['fly','sky','castle','dragon','meteors','choose','mode','streak','explain','training'].some(function(k){return P.get(k);}))return; // those links open one piece

// ── NUMBERS ──
ZONE_PARENT.neither='neither';ZONE_NAMES.neither='NEITHER';
function N(d,a,x){var o={display:d,dec:'',cat:a,answer:a};for(var k in x||{})o[k]=x[k];return o;}
function bank(f){return BANK.filter(f);}
function each(s,a){return s.split(' ').map(function(d){return N(d,a);});}
// Kept out of every list, because the lessons work them out: √36, √30, √400, √1.69, √0.0121, √0.4.
function noRoot(b){return!/[√∛]/.test(b.display);}
var ALL=bank(function(b){return b.display!=='√36';}),N5=window.N5||{pats:[],dots:[]};
// Tier 1 has no roots (Karl, 12/29): integers, fractions, decimals, π and patterns. Repeating decimals written with dots keep "strange dots" from giving it away.
var T1=ALL.filter(noRoot).concat(N5.pats,N5.dots),EASY=T1.filter(function(b){return b.tier===1&&!/^(0\.24|0\.149|0\.58|0\.1428|0\.456|2\.6)/.test(b.display)||/^(2π|0\.1010010001…|0\.313113111…)$/.test(b.display);}),MID=T1.filter(function(b){return b.tier<=2;});
var DOTS=N5.dots,LIKE1=each('3.14 3.1416 6.28 0.33 0.101 0.12','frac-term').concat(each('22/7','frac-rep'),DOTS,T1.filter(function(b){return b.answer==='irr-dec';}));
var ROOTS=each('√64 √81 √121 √144 √169 √196 √225 √256','whole').concat(each('√17 √50 √90 √120 √150 √200 √224 √250','irr-sqrt'));
var CUBES=each('∛1 ∛8 ∛27 ∛64 ∛125 ∛216','whole').concat(each('∛2 ∛4 ∛9 ∛16 ∛25 ∛100','irr-sqrt'));
var FRACROOTS=each('√(1/4) √(9/16)','frac-term').concat(each('√(4/9) √(1/9)','frac-rep'),each('√(2/3) √(1/2) √(2/25)','irr-sqrt'),each('√(36/4) √(64/16)','whole'));
var DECROOTS=each('√1.44 √0.09 √0.25 √2.25 √0.01 √1.21 √0.0144','frac-term').concat(each('√0.9 √1.6 √2.5 √14.4 √0.1','irr-sqrt'));
var ALIKE=each('3.14 3.1416 0.33 1.414 2.236 0.101','frac-term').concat(each('22/7','frac-rep'),bank(function(b){return/^(π|1\/3|√2|√5|0\.1010010001…|0\.313113111…|2π)$/.test(b.display);}),each('√16 √49','whole'),each('√15 √50','irr-sqrt'));
var SIGNS=each('−√4 −√25 0/5 ∛−8 ∛−27 −7 8/4','whole').concat(each('−√5 −√10 ∛−9','irr-sqrt'),each('−3/4 −0.5','frac-term'),each('−1/3','frac-rep'),bank(function(b){return/^(π\/2|0\.1221221122111…)$/.test(b.display);}));
var NEI=each('√−4 √−9 √−1 √−25 √−7 5/0 1/0 12/0','neither');
var TWINS=each('−√4 −√9 0/5 0/12 ∛−8 ∛−64','whole').concat(each('−√7 √7','irr-sqrt'));

// ── TIER 4: WORKED NUMBERS ── w: 'display > step > step # why @ value'. {a|b} is a tall fraction. The value is what it equals (js/explain.js, valOf).
function sup(x){return x.replace(/[⁻⁰¹²³⁴⁵]+/g,function(m){return'<sup>'+m.replace(/./g,function(c){return'−012345'['⁻⁰¹²³⁴⁵'.indexOf(c)];})+'</sup>';});}
function w(list){return list.map(function(x){
  var v=x.split(' @ '),y=v[0].split(' # '),p=y[0].split(' > '),q=window.__rd3.valOf(v[1]),a='irr-dec';
  if(q.rational){var d=q.d,g=function(k){while(d%k===0n)d/=k;};if(q.n%q.d===0n)a='whole';else{g(2n);g(5n);a=d===1n?'frac-term':'frac-rep';}} // the values are in lowest terms
  return N(p[0],a,{displayHTML:sup(p[0]),val:v[1],why:y[1]||'',steps:p.slice(1).map(function(z){return sup(z).replace(/\{([^|{}]+)\|([^|{}]+)\}/g,'<span class="r4f"><b>$1</b><i></i><u>$2</u></span>');})});
});}
var POW=w(['2⁻³ > {1|2³} > {1|8} @ 1/8','2⁻¹ > {1|2} @ 1/2','5⁻² > {1|5²} > {1|25} @ 1/25','10⁻² > {1|10²} > {1|100} @ 1/100','4⁻² > {1|4²} > {1|16} @ 1/16','3⁻² > {1|3²} > {1|9} @ 1/9','3⁻¹ > {1|3} @ 1/3','6⁻¹ > {1|6} @ 1/6','3⁻³ > {1|3³} > {1|27} @ 1/27',
  '(1/2)⁻² > 2² > 4 # A negative power flips the fraction. @ 4','(1/3)⁻² > 3² > 9 # A negative power flips the fraction. @ 9','(1/5)⁻¹ > 5 # A negative power flips the fraction. @ 5','1⁻⁴ > {1|1⁴} > 1 @ 1','(2/3)⁻¹ > {3|2} # A negative power flips the fraction. @ 3/2','(3/4)⁻¹ > {4|3} # A negative power flips the fraction. @ 4/3',
  '(√5)⁻² > {1|(√5)²} > {1|5} # √5 × √5 = 5 @ 1/5','(√3)⁻² > {1|(√3)²} > {1|3} # √3 × √3 = 3 @ 1/3','(√2)⁻¹ > {1|√2} # 1 ÷ an irrational number is still irrational. @ √(1/2)','(√3)⁻¹ > {1|√3} # 1 ÷ an irrational number is still irrational. @ √(1/3)','(√7)⁻¹ > {1|√7} # 1 ÷ an irrational number is still irrational. @ √(1/7)','π⁻¹ > {1|π} # 1 ÷ an irrational number is still irrational. @ 1/π']);
var MUL=w(['√2 × √8 > √16 > 4 @ 4','√3 × √12 > √36 > 6 @ 6','√5 × √5 > √25 > 5 @ 5','√27 ÷ √3 > √9 > 3 @ 3','√50 ÷ √2 > √25 > 5 @ 5','√2 ÷ √8 > √(1/4) > {1|2} @ 1/2','√9 ÷ √16 > {3|4} @ 3/4','√18 ÷ √8 > √(9/4) > {3|2} @ 3/2','√2 ÷ √18 > √(1/9) > {1|3} @ 1/3','√8 ÷ √18 > √(4/9) > {2|3} @ 2/3','√5 ÷ √45 > √(1/9) > {1|3} @ 1/3',
  '√2 × √3 > √6 # 6 is not a perfect square. @ √6','√2 × √5 > √10 # 10 is not a perfect square. @ √10','√15 ÷ √3 > √5 # 5 is not a perfect square. @ √5','√4 × √3 > 2 × √3 > √12 # 12 is not a perfect square. @ √12','√2 × √7 > √14 # 14 is not a perfect square. @ √14','√12 ÷ √2 > √6 # 6 is not a perfect square. @ √6']);
var ADD=w(['√9 + √16 > 3 + 4 > 7 # Not √25! Find each root first. @ 7','√25 − √9 > 5 − 3 > 2 # Not √16! Find each root first. @ 2','√7 − √7 > 0 # Two irrational numbers can cancel. @ 0','√8 − 2√2 > 2√2 − 2√2 > 0 # √8 = √4 × √2 = 2√2 @ 0','√(4/9) + √(1/9) > {2|3} + {1|3} > 1 @ 1',
  '√2 + √8 > √2 + 2√2 > 3√2 # Not √10. The √2 never goes away. @ √18','√2 + √2 > 2√2 # Not √4. It is two of the same root. @ √8','√3 + √12 > √3 + 2√3 > 3√3 # Not √15. The √3 never goes away. @ √27','1 + √2 > 1 + 1.414… # Rational + irrational is always irrational. @ 1+√2','√4 + √5 > 2 + √5 # Rational + irrational is always irrational. @ 2+√5','√9 + √7 > 3 + √7 # Rational + irrational is always irrational. @ 3+√7',
  '√1 + √(1/4) > 1 + {1|2} > {3|2} @ 3/2','√(1/4) + √(1/16) > {1|2} + {1|4} > {3|4} @ 3/4','√(9/4) − √1 > {3|2} − 1 > {1|2} @ 1/2','√(1/9) + √1 > {1|3} + 1 > {4|3} @ 4/3','√(4/9) − √(1/9) > {2|3} − {1|3} > {1|3} @ 1/3','√(1/9) + √(1/4) > {1|3} + {1|2} > {5|6} @ 5/6']);
var FOUR=['whole','frac-term','frac-rep','irrational'];

// ── ROUNDS ── fresh = the new kind of number, about 5 of the 8
var FIVE=['whole','frac-term','frac-rep','irr-sqrt','irr-dec'];
var T1B=['whole','frac-term','frac-rep','irr-dec'];
function sortCfg(r){
  var c={1:{bins:['rational','irrational'],pool:EASY,fresh:EASY.filter(function(b){return DOTS.indexOf(b)>=0;}),few:2,strip:true,sub:'Two bins',news:'Rational or irrational?'},
    3:{bins:T1B,lesson:'twofive',pool:MID,fresh:DOTS,few:2,strip:true,labels:true,groups:true,eg:'rd5-examples',help:'digits',sub:'Four bins',news:'Does it stop? Does it repeat?'},
    5:{bins:T1B,pool:T1,fresh:LIKE1,help:'digits',sub:'Look-alikes',news:'3.14 is not π. And 0.121212… is not 0.1221221122…'},
    7:{bins:['whole','irrational'],line:true,title:'PLACE IT',lesson:'squares',calm:'number line',pool:[],sub:'Square roots on a number line',news:'Where does it go? Does it land on an integer?'},
    9:{pool:ALL.concat(ROOTS),fresh:FRACROOTS,few:3,half:{lesson:'decroot',fresh:DECROOTS,news:'Now decimals: 1.44 = 144/100'},lesson:'rootfrac',labels:true,eg:'rd5-examples2',help:'bottom',sub:'Roots of fractions and decimals',news:'Careful! √(25/4) = 5/2 = 2.5.<br>Between two integers, but rational.'},
    11:{lesson:'cuberoot',pool:ALL.concat(ROOTS),fresh:CUBES,few:3,also:SIGNS,shuffle:true,help:'bottom',sub:'New: cube roots, and the bins move!',news:'∛8 = 2. And watch the signs: −√4 = −2'},
    13:{pool:ALL.concat(ROOTS,N5.pats,DOTS),fresh:ALIKE.concat(CUBES,DECROOTS),shuffle:true,timer:7000,sub:'Beat the clock',news:'7 seconds each'},
    15:{lesson:'neither',pool:ROOTS.concat(CUBES),fresh:NEI,mix:TWINS,neither:true,shuffle:true,sub:'New bin: NEITHER',news:'√−4: no real number times itself is −4.<br>5/0: nothing times 0 is 5.<br><b style="color:#ff9fb4">Eating one is poison, and fire doesn\u2019t work. Put it in NEITHER.</b>'},
    17:{pool:ALL.concat(ROOTS,CUBES,DECROOTS,N5.pats,DOTS),fresh:NEI,mix:TWINS,neither:true,shuffle:true,timer:6000,sub:'Everything, with the clock',news:'6 seconds each'},
    19:{bins:FOUR,pool:POW,lesson:'negpow',calm:'powers',labels:true,sub:'Negative powers',news:sup('2⁻³')+' = 1/'+sup('2³')+' = 1/8. No clock. Work it out!'},
    21:{bins:FOUR,pool:MUL,lesson:'rootmult',calm:'× and ÷',labels:true,sub:'Multiply and divide roots',news:'√2 × √8 = √16 = 4'},
    23:{bins:FOUR,pool:ADD,lesson:'rootadd',calm:'+ and −',labels:true,sub:'Add and subtract roots',news:'Find each root first. Do they combine?'}}[r];
  if(!c)c={bins:FOUR,pool:POW.concat(MUL,ADD),calm:'mixed',labels:true,sub:'Powers and roots, all mixed',news:'No clock. Work it out!'}; // after tier 4, until tiers 5 and 6 are built
  if(!c.bins)c.bins=FIVE.concat(c.neither?['neither']:[]);
  return c;
}
function wantOf(c,n){return c.bins.indexOf(n.answer)>=0?n.answer:ZONE_PARENT[n.answer];} // the right bin
function tierOf(r){return Math.ceil(r/6);}
function gameOf(r){return['','FLY','','METEORS','','CASTLE'][(r-1)%6];}
function mix(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
// Level 7: four roots on a line from 0 to 8, then four on a line from 0 to 16. One to three of each four are perfect squares.
function lineDeck(){
  function half(p,q){var a=1+Math.floor(Math.random()*3),x=mix(p),y=mix(q);return{c:mix(x.slice(0,a).concat(y.slice(0,4-a))),r:[x[a],y[4-a]]};}
  function R(s){return s.split(' ').map(function(k){var r=Math.sqrt(+k);return N('√'+k,r%1?'irr-sqrt':'whole');});}
  var a=half(R('4 9 16 25 49 64'),R('3 8 12 14 20 24 27 40 45 55 60')),b=half(R('81 100 121 144 169 196 225 256'),R('72 90 99 110 130 150 175 200 220 250'));
  return{cards:a.c.concat(b.c),spare:b.r};
}
function makeDeck(c){ // spread over the bins, new kinds first in number, no repeats
  var seen={},out=[];
  function take(list,n){
    var by={};mix(list).forEach(function(x){var k=wantOf(c,x);(by[k]=by[k]||[]).push(x);});
    var keys=mix(Object.keys(by)),g=0;while(n>0&&g++<200){var l=by[keys[g%keys.length]],x=l.pop();if(x&&!seen[x.display]){seen[x.display]=1;out.push(x);n--;}}
  }
  if(c.line)return lineDeck();
  if(c.half){ // first half: roots of fractions. After 4 right answers a short lesson, then roots of decimals
    var a;take(c.fresh,3);take(c.pool,1);a=mix(out);out=[];take(c.half.fresh,3);take(c.pool,1);var b=mix(out);out=[];take(c.pool,6);return{cards:a,later:b,spare:out};
  }
  if(c.also){take(c.fresh,3);take(c.also,3);take(c.pool,2);}else if(c.mix){take(c.fresh,3);take(c.mix,3);take(c.pool,2);}else if(c.fresh){take(c.fresh,c.few||5);take(c.pool,8-(c.few||5));}else take(c.pool,8);
  out=mix(out);var spare=out.length;take(c.pool,6);return{cards:out.slice(0,spare),spare:out.slice(spare)};
}

// ── LOOK ──
var COL={rational:'#2ecc8e',irrational:'#ff4fa0',neither:'#dfe4ff'};ZONES.forEach(function(z){COL[z.id]=z.color;});COL['frac-rep']='#a596ff';COL.whole='#4fb4f0';
var TITLE={rational:['RATIONAL'],irrational:['IRRATIONAL'],whole:['INTEGER'],'frac-term':['TERMINATES','(stops)'],'frac-rep':['REPEATS'],'irr-sqrt':['NON-','PERFECT','ROOT'],'irr-dec':['NEVER','STOPS or','REPEATS'],neither:['NEITHER']};
var css=document.createElement('style');css.textContent=[
'.rr{position:fixed;inset:0;z-index:91;display:none;flex-direction:column;background:#12121f;color:#f4f4fb;font-family:Syne,sans-serif;user-select:none;-webkit-user-select:none;overflow:hidden;}',
'.rr.on{display:flex;}.rr *{box-sizing:border-box;}',
'.rr-top{display:flex;align-items:center;gap:2vw;padding:1vh 1.6vw;height:8.5vh;border-bottom:2px solid #2c2c48;font-weight:800;font-size:min(3.4vh,2.3vw);white-space:nowrap;}',
'.rr-top button{font:inherit;font-size:0.72em;color:#c9c9e2;background:none;border:2px solid #4a4a6c;border-radius:10px;padding:0.2em 0.8em;cursor:pointer;}',
'.rr-round{font-family:Orbitron,sans-serif;font-weight:900;color:#ffd700;}.rr-dots{display:flex;gap:0.35em;}.rr-dots i{width:0.8em;height:0.8em;border-radius:50%;border:3px solid #6a6a92;}.rr-dots i.on{background:#ffd700;border-color:#ffd700;}',
'.rr-sp{flex:1;}.rr-score{font-family:Orbitron,sans-serif;font-weight:900;font-size:1.35em;color:#35e39d;}',
'.rr-clock{height:1.6vh;background:#23233c;}.rr-clock i{display:block;height:100%;width:100%;background:#35e39d;transform-origin:0 50%;}.rr-clock i.low{background:#ff4f6d;}',
'.rr-tray{position:relative;height:39vh;}.rr-left{position:absolute;left:0;width:54vw;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.8vh;z-index:7;}',
'.rr-tile{min-width:22vw;padding:1.4vh 2.4vw;border:3px solid #7d7da8;border-radius:22px;background:#23233f;text-align:center;cursor:grab;touch-action:none;font-family:"Space Mono",monospace;font-weight:700;font-size:min(13vh,8vw);line-height:1.12;box-shadow:0 10px 34px rgba(0,0,0,0.5);z-index:5;}',
'.rr-tile.drag{cursor:grabbing;opacity:0.94;border-color:#ffd700;}.rr-tile.in{animation:rrIn 0.22s ease-out;}@keyframes rrIn{from{transform:scale(0.7);opacity:0;}}',
'.rr-strip{display:flex;justify-content:center;gap:3px;margin-top:0.6vh;}.rr-strip b{width:1.45em;line-height:1.5em;border-radius:5px;color:#14141f;font-size:min(2.3vh,1.5vw);}.rr-strip b.p{width:auto;color:#fff;background:none!important;}',
'.rr-bins{flex:1;display:flex;position:relative;padding:0 0.6vw 1vh;gap:0.6vw;min-height:0;}',
'.rr-bin{flex:1 1 0;min-width:0;container-type:inline-size;border:3px solid var(--c);border-radius:18px;background:color-mix(in srgb,var(--c) 13%,#12121f);display:flex;flex-direction:column;align-items:center;cursor:pointer;overflow:hidden;}',
'.rr-bin.over{background:color-mix(in srgb,var(--c) 38%,#12121f);}.rr-bin.good{animation:rrGood 0.5s;}.rr-bin.bad{animation:rrBad 0.4s;}',
'@keyframes rrGood{30%{background:color-mix(in srgb,var(--c) 70%,#12121f);}}@keyframes rrBad{20%,60%{transform:translateX(-8px);}40%,80%{transform:translateX(8px);}}',
'.rr-t{color:color-mix(in srgb,var(--c) 82%,#fff);font-weight:800;text-align:center;line-height:1.12;height:17vh;display:flex;flex-direction:column;justify-content:center;white-space:nowrap;}',
'.rr-two .rr-t{height:26vh;font-family:Orbitron,sans-serif;font-weight:900;}',
'.rr-got{display:flex;flex-wrap:wrap;gap:0.5vw;justify-content:center;padding:0 0.6vw;font-family:"Space Mono",monospace;font-weight:700;font-size:min(3vh,1.8vw);}.rr-got span{border:2px solid color-mix(in srgb,var(--c) 60%,#12121f);border-radius:9px;padding:0 0.45em;background:#12121f;}',
'.rr-groups{display:flex;gap:0.6vw;padding:0 0.6vw 0.6vh;font-family:Orbitron,sans-serif;font-weight:900;font-size:min(3.6vh,2.4vw);text-align:center;letter-spacing:0.08em;}.rr-groups div{border-bottom:4px solid currentColor;}',
'.rr-say{position:absolute;left:50%;top:88%;transform:translate(-50%,-50%);z-index:20;pointer-events:none;font-weight:800;font-size:min(5.4vh,3.8vw);padding:0.3em 0.9em;border-radius:16px;background:#ffd700;color:#14141f;white-space:nowrap;opacity:0;}',
'.rr-say.show{animation:rrSay 1.9s ease both;}@keyframes rrSay{0%{opacity:0;transform:translate(-50%,-50%) scale(1.3);}8%{opacity:1;transform:translate(-50%,-50%);}80%{opacity:1;}100%{opacity:0;}}',
'.rr-pts{white-space:nowrap;position:absolute;z-index:21;pointer-events:none;font-family:Orbitron,sans-serif;font-weight:900;font-size:min(6vh,4vw);color:#ffd700;text-shadow:0 3px 10px #000;animation:rrPts 1s ease-out forwards;transform:translate(-50%,0);}@keyframes rrPts{to{transform:translate(-50%,-9vh);opacity:0;}}',
'.rr-card{position:absolute;inset:0;z-index:30;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,#1d1846,#07060f);cursor:pointer;}.rr-card.on{display:flex;}',
'.rr-in{width:min(86vw,150vh);text-align:center;display:flex;flex-direction:column;align-items:center;gap:2.2vh;}',
'.rr-in .res{font-weight:800;font-size:min(5vh,3.4vw);}.rr-in .hs{font-size:min(6vh,4vw);letter-spacing:0.1em;line-height:1.1;}',
'.rr-in .k{font-family:Orbitron,sans-serif;font-weight:900;font-size:min(4.4vh,3vw);color:#ffd700;letter-spacing:0.1em;}.rr-in .h{font-family:Orbitron,sans-serif;font-weight:900;font-size:min(13vh,9vw);line-height:1.05;}',
'.rr-in .s{font-weight:800;font-size:min(5.6vh,3.7vw);}.rr-in .n{font-weight:700;font-size:min(4.4vh,2.9vw);color:#c9c9e2;}',
'.rr-in .go{font-weight:800;font-size:min(5vh,3.3vw);color:#ffd700;animation:r5Blink 1.1s ease-in-out infinite;margin-top:1.5vh;}',
'.rr-map{display:flex;gap:1.2vw;font-weight:800;font-size:min(2.6vh,1.7vw);}.rr-map{margin-bottom:0.6vh;}.rr-map div{display:flex;flex-direction:column;align-items:center;line-height:1.15;min-width:11.6vw;padding:0.4em 0.5em;border-radius:14px;border:3px solid #4a4a6c;color:#9a9abf;}.rr-map .d{border-color:#35e39d;color:#35e39d;}.rr-map .x{border-color:#ff4f6d;color:#ff4f6d;}.rr-map .c{border-color:#ffd700;color:#14141f;background:#ffd700;}',
'.rr-map small{font-size:0.78em;letter-spacing:0.06em;}.rr-map em{font-style:normal;font-size:0.78em;font-weight:700;}.rr-map .c{transform:scale(1.08);}','.rr-dragon{position:absolute;left:0;z-index:6;pointer-events:none;}',
'.rr-in button{font-family:Syne,sans-serif;font-weight:800;font-size:min(4.4vh,2.9vw);padding:0.45em 1.1em;border-radius:16px;border:3px solid #7a6cff;background:#2a2360;color:#fff;cursor:pointer;}.rr-in .row{display:flex;gap:1.5vw;flex-wrap:wrap;justify-content:center;}',
'.rr-card>.rr-snd{position:absolute;right:2vw;top:2.4vh;font-family:Syne,sans-serif;font-weight:800;font-size:min(3vh,2vw);padding:0.4em 0.9em;border-radius:12px;border:2px solid #7a6cff;background:#1b1738;color:#fff;cursor:pointer;}',
'.rr-do{font-family:Syne,sans-serif;font-weight:800;font-size:0.42em;color:#fff;letter-spacing:0.04em;margin-top:0.35em;}',
'.rr-ov{border-top:0.075em solid currentColor;display:inline-block;line-height:1;font-style:normal;}.rr-tile .rr-ov{margin-top:0.1em;}','.rr-eg{text-align:center;font-family:"Space Mono",monospace;font-weight:700;font-size:min(5.6vh,2.7vw);line-height:1.2;color:#fff;margin:0 0 1vh;}.rr-bin[data-id=irr-dec] .rr-eg{font-size:min(4.4vh,2vw);}.rr-eg small{display:block;font-family:Syne,sans-serif;font-size:min(2.6vh,1.5vw);color:#b9b5d6;}',
'.rr-tile sup{font-size:0.6em;vertical-align:0.6em;line-height:0;}.rr-got sup{font-size:0.7em;line-height:0;}',
'.rr-help{display:flex;align-items:center;gap:0.7em;font-family:"Space Mono",monospace;font-weight:700;font-size:min(4.6vh,2.6vw);min-height:1.9em;white-space:nowrap;}.rr-help button{font-family:Syne,sans-serif;font-weight:800;font-size:0.72em;padding:0.35em 0.9em;border-radius:12px;border:2px solid #7a6cff;background:#2a2360;color:#fff;cursor:pointer;}.rr-help b{color:#ffd700;}',
'.rr-sing{display:flex;flex-direction:column;align-items:center;gap:1.4vh;font-family:"Space Mono",monospace;font-weight:700;font-size:min(9.5vh,5vw);white-space:nowrap;line-height:1.12;}.rr-sing .ch{display:flex;align-items:center;gap:0.35em;font-size:0.8em;}.rr-sing sup{font-size:0.62em;vertical-align:0.55em;line-height:0;}.rr-sing .bar{border-top:0.08em solid #fff;}.rr-sing .r5d.z{visibility:hidden;}',
'.rr-lineh{display:none;flex:1;min-height:0;}.rr-line .rr-lineh{display:block;}.rr-line .rr-tray,.rr-line .rr-bins,.rr-line .rr-groups,.rr-line .rr-clock{display:none!important;}',
'.rr-321{position:absolute;inset:0;z-index:25;display:none;align-items:center;justify-content:center;background:rgba(7,6,15,0.72);font-family:Orbitron,sans-serif;font-weight:900;font-size:34vh;color:#ffd700;}.rr-321.on{display:flex;}'
].join('\n');document.head.appendChild(css);

function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;}
var root=el('div','rr'),top=el('div','rr-top'),clock=el('div','rr-clock','<i></i>'),tray=el('div','rr-tray'),groups=el('div','rr-groups'),bins=el('div','rr-bins'),say=el('div','rr-say'),card=el('div','rr-card'),count=el('div','rr-321');
[top,clock,tray,groups,bins,say,count,card].forEach(function(e){root.appendChild(e);});document.body.appendChild(root);

// ── STATE ──
var R=null,G=null; // R = the run, G = the sorting round on screen
// Saved progress lives behind these two, so it can move to a signed-in account later.
var KEY='rd5-tiers';
window.RoundProgress=window.RoundProgress||{ // {tier finished: best score at that point}
  load:function(){try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(e){return{};}},
  save:function(o){try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}}
};
function saved(){return window.RoundProgress.load()||{};}
// Short lessons before a new kind of number (js/lessons.js, another build): NumberLesson.open(id,done) returns at once if it was seen before.
function lesson(id,cb){
  if(!id||!window.NumberLesson)return cb();
  var used=false;root.classList.remove('on');
  window.NumberLesson.open(id,function(){if(used)return;used=true;root.classList.add('on');cb();});
}
function newRun(tier,score){R={round:(tier-1)*6+1,tier0:tier,hearts:3,score:score||0,results:{},over:false};G=null;}
function hearts(){return R.hearts>0?'❤️'.repeat(R.hearts):'💔';}
function drawTop(){
  top.innerHTML='<button type="button">Home</button><span class="rr-round">LEVEL '+R.round+'</span><span class="rr-dots">'+(G?Array.apply(null,Array(8)).map(function(_,i){return'<i'+(i<G.right?' class="on"':'')+'></i>';}).join(''):'')+'</span><span class="rr-sp"></span><span>'+hearts()+'</span><span class="rr-score">'+R.score+'</span>';
  top.firstChild.onclick=function(){home();};top.insertBefore(soundBtn(),top.children[1]);
}
function home(){if(R&&R.hearts<=0)R.over=true;stopClock();stopCount();root.classList.remove('on');if(G)G.left=true;lineOff();window.goToSplash();}

// ── SOUND ── one setting for every game (js/song.js)
function soundBtn(){var b=el('button','rr-snd'),S=window.DigitSong;b.type='button';if(!S){b.style.display='none';return b;}b.textContent=S.on?'🔊 Sound on':'🔇 Sound off';b.onclick=function(e){e.stopPropagation();b.blur();S.setOn(!S.on);if(S.on)S.play('1/3',{max:1500});};return b;}
if(window.DigitSong&&DigitSong.onChange)DigitSong.onChange(function(on){[].forEach.call(root.querySelectorAll('.rr-snd'),function(b){b.textContent=on?'🔊 Sound on':'🔇 Sound off';});});

// ── CARDS ── between rounds: also the place to pause
var onCard=null,cardAt=0;
function openCard(html,next){card.innerHTML='<div class="rr-in">'+html+'</div>';card.appendChild(soundBtn());card.classList.add('on');onCard=next;}
function go(){if(!onCard)return;var f=onCard;onCard=null;card.classList.remove('on');f();}
card.addEventListener('click',function(e){if(e.target.closest('button'))return;go();});
function sortTag(r){var c=sortCfg(r);return c.calm?c.calm:c.bins.length===2?'2 bins':c.timer?c.timer/1000+' seconds':c.neither?'6 bins':c.bins.length===4?(c.eg?'4 bins':'look-alikes'):c.half?'5 bins':c.shuffle?'moving bins':c.calm?c.calm:c.strip?'5 bins':'fewer hints';}
function map(){var t=tierOf(R.round),s='';for(var i=1;i<=6;i++){var r=(t-1)*6+i,x=R.results[r];s+='<div class="'+(r===R.round?'c':x===undefined?'':x?'d':'x')+'"><small>LEVEL '+r+'</small>'+(gameOf(r)||'SORT')+'<em>'+(gameOf(r)?'game':sortTag(r))+'</em></div>';}return'<div class="rr-map">'+s+'</div>';}
function roundCard(res,back){ // back: two more numbers are waiting on the home screen
  var r=R.round,g=gameOf(r),c=g?null:sortCfg(r),lv=Math.min(3,tierOf(r));
  var sub=g?{FLY:'Fly or run through the right number',METEORS:'Protect the castle',CASTLE:'Eat rationals. Burn irrationals.'}[g]:c.sub;
  var news=g?(lv>1?'Harder this time':''):c.news;
  drawTop();
  openCard((res?'<div class="res">'+res+'</div>':'')+'<div class="hs">'+hearts()+'</div>'+map()+'<div class="k">TIER '+tierOf(r)+' · LEVEL '+r+'</div><div class="h">'+(g||c.title||'SORT')+'</div><div class="s">'+sub+'</div>'+(news?'<div class="n">'+news+'</div>':'')+(back?'<button type="button" class="rr-back">🐉 Back to the dragons</button>':'')+'<div class="go">Click for next ▶</div>',
    function(){g?playGame(g,lv):lesson(c.lesson,startSort);});
  if(back)card.querySelector('.rr-back').onclick=function(){onCard=null;card.classList.remove('on');home();};
}
function gate(f,a,b){try{return window.HomeGate&&HomeGate[f]?HomeGate[f](a,b):false;}catch(e){return false;}} // js/gallery.js: when it is time to go back and wake more numbers
function endRound(won,line){ // what happens after any round
  R.results[R.round]=won;if(G&&G.eg)try{localStorage.setItem(G.eg,'1');}catch(e){}
  if(G&&G.line)lineOff();  G=null;gate('roundDone',R.round,won);
  if(R.hearts<=0)return gameOver(line);
  if(R.round%6===0){
    var t=tierOf(R.round),s=saved();R.hearts++;if(!(s[t]>=R.score)){s[t]=R.score;window.RoundProgress.save(s);}
    var full=map();R.round++;drawTop();var due=gate('due',R);
    return openCard('<div class="res">'+line+'</div>'+full.replace(/class="c"/,won?'class="d"':'class="x"')+'<div class="h">TIER '+t+' DONE!</div><div class="s">Extra life</div><div class="hs">'+hearts()+'</div><div class="n">Score '+R.score+'</div><div class="go">'+(due?'Back to the dragons ▶':'Click for next ▶')+'</div>',function(){due?home():roundCard('');});
  }
  R.round++;roundCard(line,!!gameOf(R.round-1)&&gate('due',R));
}
function gameOver(line){
  R.over=true;drawTop();
  openCard((line?'<div class="res">'+line+'</div>':'')+'<div class="h" style="color:#ff5577">GAME OVER</div><div class="s">You reached level '+R.round+'</div><div class="k" style="font-size:min(9vh,6vw)">'+R.score+' points</div><div class="n">Test version: this score is not saved to the class board.</div>'+(window.HomeGate?'<div class="go">Back to the dragons ▶</div>':'<div class="row"><button type="button" data-a="again">Play again</button><button type="button" data-a="home">Home</button></div>'),window.HomeGate?function(){R=null;home();}:null);
  if(window.HomeGate)return; // the home screen shows what to do before the next run
  card.querySelector('[data-a=again]').onclick=function(){R=null;card.classList.remove('on');begin();};
  card.querySelector('[data-a=home]').onclick=function(){R=null;card.classList.remove('on');root.classList.remove('on');window.goToSplash();};
}
function begin(){
  if(document.activeElement)document.activeElement.blur(); // the Play button keeps the focus, and the space bar would press it again
  root.classList.add('on');window.gameActive=true;
  if(R&&!R.over){if(G||!card.classList.contains('on')){G=null;roundCard('');}return;} // came back from Home: the round starts again
  var s=saved(),ts=Object.keys(s).map(Number).sort(function(a,b){return a-b;}),q=parseInt(P.get('round')||'',10);
  if(q>0){newRun(1,0);R.round=q;R.hearts=parseInt(P.get('hearts')||'3',10);return roundCard('');}
  if(!ts.length){newRun(1,0);return roundCard('');}
  newRun(1,0);drawTop();
  openCard('<div class="h">START AT</div><div class="row"><button type="button" data-t="1">Tier 1</button>'+ts.map(function(t){return'<button type="button" data-t="'+(t+1)+'">Tier '+(t+1)+'<br><small>with your best: '+s[t]+'</small></button>';}).join('')+'</div>',null);
  [].forEach.call(card.querySelectorAll('button'),function(b){b.onclick=function(){var t=+b.dataset.t;newRun(t,t>1?s[t-1]:0);roundCard('');};});
}

// ── MINI GAMES ──
function playGame(g,lv){
  var api={FLY:window.DragonRound5,METEORS:window.MeteorRound5,CASTLE:window.CastleRound}[g],used=false,round=R.round;
  if(!api){return endRound(true,g+' is not here yet');}
  root.classList.remove('on');
  api.open({level:lv,round:round,hearts:R.hearts},function(res){
    if(used||!R||R.round!==round)return;used=true;
    var won=!!(res&&res.won),p=Math.max(0,Math.round(res&&res.points||0));
    R.score+=p;if(!won)R.hearts--;
    root.classList.add('on');endRound(won,won?g+' cleared! <span style="color:#35e39d">+'+p+'</span>':'<span style="color:#ff7d95">You lost a heart.</span> <span style="color:#35e39d">+'+p+'</span>');
  });
}

// ── SORTING ──
// Karl, 12/29: the first time a student meets the five bins, each one shows an example. They stay until that level has been finished once. None of these is in a level's list.
var EG={'whole':'12','frac-term':'1/5 = 0.2','frac-rep':'5/9 = 0.555…','irr-sqrt':'√19','irr-dec':'0.12345678910…'};if(P.get('fresh')==='1')try{localStorage.removeItem('rd5-examples');localStorage.removeItem('rd5-examples2');}catch(e){}
function egNeeded(c){try{return c.eg&&!localStorage.getItem(c.eg)?c.eg:'';}catch(e){return'';}}
// 0.09̄ with a real line over the digits that repeat, so the line is part of the number's box
function barred(n){var d=n.display,k=barLen(n);if(!k)return n.displayHTML||d;d=d.replace(/[\u0304\u0305]/g,'');return d.slice(0,-k)+'<i class="rr-ov">'+d.slice(-k)+'</i>';}
function barLen(n){return/[\u0304\u0305]/.test(n.display)?(n.repeat||'1').length:0;} // the list marks only the last digit: 0.09̄ repeats 09
function startSort(){
  var c=sortCfg(R.round),d=makeDeck(c);
  G={c:c,cards:d.cards,spare:d.spare,right:0,order:c.bins.slice(),cur:null,busy:true,perBin:{},first:true};
  G.later=d.later;root.classList.toggle('rr-line',!!c.line);
  if(c.line)return startLine();
  root.classList.toggle('rr-two',c.bins.length===2);
  clock.style.visibility=c.timer?'visible':'hidden';clockBar(1);
  groups.style.display=c.groups?'flex':'none';
  groups.innerHTML='<div style="flex:3;color:'+COL.rational+'">RATIONAL: feed</div><div style="flex:2;color:'+COL.irrational+'">IRRATIONAL: fire</div>';if(c.bins.length===4){groups.lastChild.style.flex=1;groups.lastChild.style.fontSize='0.74em';}
  bins.innerHTML='';tray.innerHTML='';G.eg=egNeeded(c);
  c.bins.forEach(function(id){
    var b=el('div','rr-bin','<div class="rr-t">'+TITLE[id].map(function(l){return'<div>'+l+'</div>';}).join('')+(c.bins.length===2?'<div class="rr-do">'+(id==='rational'?'Feed it to the dragon':'Set it on fire')+'</div>':'')+'</div>'+(G.eg?'<div class="rr-eg"><small>like</small>'+EG[id].split(' = ').join('<br>= ')+'</div>':'')+'<div class="rr-got"></div>');b.dataset.id=id;b.style.setProperty('--c',COL[id]);
    b.addEventListener('click',function(){drop(id);});bins.appendChild(b);
  });
  fit();drawTop();
  if(c.timer)count321(nextCard);else nextCard();
}
// ── LEVEL 7: THE NUMBER LINE (js/rootline.js) ── one tap answers both: which bin, and where. A wrong kind costs a heart. The right kind in the wrong place does not, but it doesn't count either.
var lineEl=el('div','rr-lineh');root.insertBefore(lineEl,say);
function lineOff(){if(G&&G.line){G.line.stop();G.line=null;}root.classList.remove('rr-line');}
function startLine(){
  lineEl.innerHTML='';G.line=RootLine.open(lineEl);G.line.size(8,true);drawTop();clock.style.visibility='hidden';nextLine();
}
function nextLine(){
  if(!G||G.left||!G.line)return;var me=G;if(!G.cards.length)G.cards.push(G.spare.pop()||lineDeck().cards[7]);
  var n=G.cur=G.cards.shift(),k=+n.display.slice(1);if(k>64)G.line.size(16);
  G.busy=false;G.live=true;G.line.ask(k,function(v){if(G===me)lineAnswer(n,k,v);});
}
function lineAnswer(n,k,v){
  var me=G,dot=v%1===0,r=Math.sqrt(k),pf=r%1===0,type=dot===pf,right=pf?v===r:!dot&&Math.floor(r)===Math.floor(v),lo=Math.floor(v),msg='';G.busy=true;
  if(right){var p=5*tierOf(R.round);R.score+=p;G.right++;drawTop();var e=el('div','rr-pts','+'+p),q=G.line.xOf(v);e.style.left=q.x+'px';e.style.top=q.y-260+'px';root.appendChild(e);setTimeout(function(){e.remove();},1000);}
  else{
    msg=dot?v+' × '+v+' = '+v*v+', not '+k+'.':pf?'It lands on a dot: '+r+' × '+r+' = '+k+'.':k+' is not between '+lo*lo+' and '+(lo+1)*(lo+1)+'.';
    if(type)msg=(pf?'An integer, yes. ':'Irrational, yes. But ')+msg;
    else{R.hearts--;drawTop();msg='❤️ −1   '+msg;try{if(window.MissLog)MissLog.add({display:n.display,answer:n.answer,picked:dot?'whole':'irr-sqrt'});}catch(e){}}
  }
  G.line.show({v:v,right:right,type:type,msg:msg},function(){
    if(G!==me||me.left)return;
    if(R.hearts<=0)return endRound(false,'');
    if(!right)G.cards.splice(Math.min(2,G.cards.length),0,n);
    G.right>=8?endRound(true,'8 roots placed! Score <span style="color:#35e39d">'+R.score+'</span>'):nextLine();
  });
}
function binEl(id){return bins.querySelector('[data-id="'+id+'"]');}
function fit(){ // titles as big as their column allows
  if(!G)return;var cx=document.createElement('canvas').getContext('2d'),two=G.c.bins.length===2;cx.font=two?'900 100px Orbitron, sans-serif':'800 100px Syne, sans-serif';
  G.c.bins.forEach(function(id){var b=binEl(id),w=Math.max.apply(null,TITLE[id].map(function(l){return cx.measureText(l).width;}))/100;b.querySelector('.rr-t').style.fontSize='min('+(90/w).toFixed(1)+'cqw,'+(two?'9vh':'5.4vh')+')';});
}
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',fit);
function shuffleBins(cb){
  var c=G.c;if(!c.shuffle||G.first){G.first=false;return cb();}
  var o,g=0;do{o=mix(G.order);}while(o.filter(function(x,i){return x!==G.order[i];}).length<4&&g++<99);
  var from={};c.bins.forEach(function(id){from[id]=binEl(id).getBoundingClientRect().left;});G.order=o;
  o.forEach(function(id){bins.appendChild(binEl(id));});
  o.forEach(function(id){var b=binEl(id),dx=from[id]-b.getBoundingClientRect().left;b.animate([{transform:'translateX('+dx+'px)'},{transform:'none'}],{duration:450,easing:'cubic-bezier(0.45,0,0.2,1)'});});
  var me=G;setTimeout(function(){if(G===me)cb();},460);
}
function strip(n){ // the first digits, colored
  var s=n.dec||'',M=n.pattern?16:11;if(!s)return'';if(n.repeat)while(s.length<11)s+=n.repeat;var more=n.repeat||n.pattern||/^irr/.test(n.answer);
  return'<div class="rr-strip">'+s.slice(0,M).split('').map(function(ch){return/\d/.test(ch)?'<b style="background:'+DC[+ch]+'">'+ch+'</b>':'<b class="p">'+(ch==='-'?'−':ch)+'</b>';}).join('')+(more?'<b class="p">…</b>':'')+'</div>';
}
// ── HELP WITH FRACTIONS ── the student does the finding: divide it out one digit at a time, or look at what the bottom is made of
function help(box){
  var c=G.c,n=G.cur,m=/^−?(\d+)\/(\d+)$/.exec(n.display);if(!c.help||!m||n.answer.slice(0,4)!=='frac')return;
  var h=el('div','rr-help'),b=el('button','',c.help==='digits'?m[1]+' ÷ '+m[2]+' = ?':'What is '+m[2]+' made of?'),tx=el('span','');b.type='button';h.appendChild(tx);h.appendChild(b);box.appendChild(h);
  if(c.help==='bottom'){b.onclick=function(){var d=+m[2],a=[],p=2;while(d>1){while(d%p===0){a.push(p);d/=p;}p++;}tx.innerHTML=m[2]+(a.length===1?' is prime':' = <b>'+a.join(' × ')+'</b>');b.remove();};return;}
  var q=window.__rd3.decimalOf(n),all=q.s.replace('−','').split('.'),d=all[1]||'',k=0;while(q.block&&d.length<9)d+=q.block;
  b.onclick=function(){
    b.blur();if(k>=d.length||k>=9){tx.innerHTML+=q.block?'…':'<span style="color:#ff7d95">|</span>';b.remove();return;}
    k++;tx.innerHTML=m[1]+' ÷ '+m[2]+' = '+all[0]+'.'+d.slice(0,k-1)+'<b class="r5d r5lit">'+d[k-1]+'</b>';b.textContent='next digit';if(window.DigitSong)try{DigitSong.note(+d[k-1]);}catch(e){}
  };
}
function nextCard(){
  if(!G||G.left)return;var me=G;
  if(G.later&&G.right>=4){ // the second half of level 9
    var more=G.later,h=G.c.half;G.later=null;G.cards=mix(G.cards.concat(more));G.busy=true;tray.innerHTML='';drawTop();
    return openCard('<div class="hs">'+hearts()+'</div><div class="k">HALFWAY</div><div class="h">√1.44</div><div class="s">Next: roots of decimals</div><div class="n">'+h.news+'</div><div class="go">Click for next ▶</div>',function(){lesson(h.lesson,function(){if(G===me&&!me.left)nextCard();});});
  }
  tray.innerHTML='';G.busy=true;
  if(!G.cards.length)G.cards.push(G.spare.pop()||mix(G.c.pool)[0]);
  G.cur=G.cards.shift();
  shuffleBins(function(){
    if(G!==me||G.left)return;
    var t=el('div','rr-tile in',(window.__rd3.rootHTML(G.cur.display)||barred(G.cur))+(G.c.strip&&!(G.c.help&&/^−?\d+\/\d+$/.test(G.cur.display))?strip(G.cur):''));
    var tall=window.__rd3.rootHTML(G.cur.display),len=G.cur.display.replace(/[\u0304\u0305]/g,'').length;t.style.fontSize=tall?'min(7.6vh,5vw)':len>8?'min(10.5vh,'+(40/(len*0.6)).toFixed(2)+'vw)':'';if(tall)t.style.lineHeight=1;var left=el('div','rr-left');left.appendChild(t);tray.appendChild(left);help(left);G.tile=t;G.live=false;G.busy=false;G.t0=performance.now();G.paused=0;dragOn(t);
    if(G.c.timer)startClock(G.c.timer);
  });
}
// drag with mouse, pen or finger; or just click a bin
function dragOn(t){
  var sx,sy,on=false;
  function over(e){var b=document.elementsFromPoint(e.clientX,e.clientY).filter(function(x){return x.closest&&x.closest('.rr-bin');})[0];return b?b.closest('.rr-bin'):null;}
  function hi(b){[].forEach.call(bins.children,function(x){x.classList.toggle('over',x===b);});}
  t.addEventListener('pointerdown',function(e){if(!G||G.busy)return;on=true;sx=e.clientX;sy=e.clientY;t.setPointerCapture(e.pointerId);t.classList.add('drag');t.classList.remove('in');e.preventDefault();});
  t.addEventListener('pointermove',function(e){if(!on)return;t.style.transform='translate('+(e.clientX-sx)+'px,'+(e.clientY-sy)+'px) scale(0.8)';hi(over(e));});
  function end(e){if(!on)return;on=false;t.classList.remove('drag');var b=e.type==='pointerup'?over(e):null;hi(null);G&&(G.at=b?t.getBoundingClientRect():null);t.style.transform='';if(b)drop(b.dataset.id);if(G)G.at=null;}
  t.addEventListener('pointerup',end);t.addEventListener('pointercancel',end);
}
var SOFT={'whole':'frac-term','irr-sqrt':'irr-dec'};
function drop(id){
  if(!G||G.busy||!G.cur)return;
  if(G.line){var rt=Math.sqrt(+G.cur.display.slice(1));return G.line.tap(id==='whole'?Math.round(rt):Math.floor(rt)+0.5);} // for the test scripts
  var n=G.cur,want=wantOf(G.c,n);
  if(SOFT[want]===id){tell("True! But there's a more exact bin.");return;} // the clock keeps going
  var right=id===want,secs=(performance.now()-G.t0)/1000;
  G.busy=true;stopClock();
  if(right){
    var t=tierOf(R.round),p=5*t,fast=!G.c.calm&&G.missed!==n.display&&secs<5?(secs<3?3:1)*t:0,b=binEl(id);
    R.score+=p+fast;G.right++;G.perBin[id]=(G.perBin[id]||0)+1;
    b.classList.remove('good');void b.offsetWidth;b.classList.add('good');
    if(G.c.labels)b.querySelector('.rr-got').appendChild(el('span','',barred(n)));
    points(b,'+'+p+(fast?' +'+fast+' fast':''));drawTop();
    var done=function(){G.right>=8?endRound(true,'8 sorted! Score <span style="color:#35e39d">'+R.score+'</span>'):nextCard();};
    if(firstTime(n)){feed(kindOf(id),true);after(n,'learn',done,1650);}
    else{feed(kindOf(id),true);sing(n,done);}
  }else miss(n,id);
}
// Karl, 12/28: a right answer gets no picture. Only on level 1, and only the first time ever for each kind of number.
var SEEN='rd5-pictures';if(P.get('fresh')==='1')try{localStorage.removeItem(SEEN);}catch(e){}
function firstTime(n){if(R.round!==1)return false;var s={};try{s=JSON.parse(localStorage.getItem(SEEN))||{};}catch(e){}if(s[n.answer])return false;s[n.answer]=1;try{localStorage.setItem(SEEN,JSON.stringify(s));}catch(e){}return true;}
function kindOf(id){return id==='neither'?'neither':id==='rational'||id==='irrational'?id:ZONE_PARENT[id];}
// a right answer: its decimal lights up with its song where the number was, then the next number comes. A click goes on at once.
function rootSteps(a,b){ // '= √9/√16' and, when both are perfect squares, '= 3/4'. Each part appears on its own beat
  function f(x,y){return'<span class="st" style="visibility:hidden;display:flex;align-items:center;gap:0.35em"><span>=</span><span class="r4f"><b>'+x+'</b><i></i><u>'+y+'</u></span></span>';}
  var p=Math.sqrt(a),q=Math.sqrt(b);return f('√'+a,'√'+b)+(p%1===0&&q%1===0?f(p,q):'');
}
function sing(n,done){
  var me=G,over=false,song=null,T0=620,max=G.c.timer?750:1250,box=el('div','rr-left'),r=el('div','rr-sing'),D=n.answer==='neither'?null:window.__rd3.decimalOf(n),rf=/^√\((\d+)\/(\d+)\)$/.exec(n.display)||window.__rd3.decRoot(n.display),lag=rf?1500:0,total=T0+lag+(n.val?2600:max+(rf?900:450));
  function end(){if(over)return;over=true;tray.onclick=null;if(song)song.stop();if(G===me&&!me.left){act=null;done();}}
  tray.onclick=end;
  setTimeout(function(){
    if(over||G!==me||me.left)return;tray.innerHTML='';box.appendChild(r);tray.appendChild(box);
    if(!D){r.innerHTML='<div>'+n.display+'</div><div class="ch">not a real number</div>';}
    else{
      var name=window.__rd3.rootHTML(n.display)||barred(n),ch=el('div','ch',n.val?[name].concat(n.steps).map(function(x){return'<span>'+x+'</span>';}).join('<span>=</span>'):'<span>'+(name)+'</span>'+(rf?rootSteps(+rf[1],+rf[2]):'')),s=D.s.replace('-','−'),dg;
      while(D.block&&s.length<13)s+=D.block;s=s.slice(0,D.block?Math.max(13,D.s.length+D.block.length):D.more?13:20);
      dg=el('div','','<span>= </span>'+s.split('').map(function(c){return'<span class="r5d z">'+c+'</span>';}).join('')+(D.more?'<span class="r5d z">…</span>':''));
      r.appendChild(ch);var same=s===n.display;if(!same)r.appendChild(dg);
      if(r.offsetWidth>box.clientWidth*0.96)r.style.fontSize=(parseFloat(getComputedStyle(r).fontSize)*box.clientWidth*0.96/r.offsetWidth)+'px';
      var sp=[].slice.call(dg.querySelectorAll('.r5d')),ix=[],lead=/^−?0\./.test(s);s.split('').forEach(function(c,i){if(/\d/.test(c)){if(lead){lead=false;return;}ix.push(i);}});
      var show=function(k){for(var i=0;i<=k;i++)if(sp[i])sp[i].classList.remove('z');};
      
      [].forEach.call(ch.querySelectorAll('.st'),function(e,i){setTimeout(function(){e.style.visibility='visible';},450+i*650);});var eq=dg.firstChild;if(lag)eq.style.visibility='hidden';
      setTimeout(function(){if(over)return;eq.style.visibility='';if(/^−?0\./.test(s))show(s.indexOf('.'));
      try{song=window.DigitSong&&DigitSong.play(window.__rd3.songNum(n),{max:max,onNote:function(d,i){if(over)return;var k=ix[i];if(k==null){show(sp.length);return;}show(k);sp[k].classList.remove('r5lit');void sp[k].offsetWidth;sp[k].classList.add('r5lit');},onEnd:function(){show(sp.length);}});}catch(e){show(sp.length);}
      },lag);
      if(same)ch.firstChild.className='r5d r5lit';
    }
  },T0);
  setTimeout(end,total);
}
function miss(n,id){
  R.hearts--;G.missed=n.display;drawTop();
  if(id){var b=binEl(id);b.classList.remove('bad');void b.offsetWidth;b.classList.add('bad');}
  var ate=id&&kindOf(id),bad=n.answer==='neither',real=kindOf(n.answer);feed(ate||'no',false,real);
  tell((!id?'Too slow.':ate==='rational'?(bad?'Poison!':real==='irrational'?'Dizzy! It never ends.':'Not that bin.'):ate==='irrational'?(bad?'Fire doesn\u2019t work on it.':real==='rational'?'That one was food!':'Not that bin.'):'It is a real number.')+' ❤️ −1');
  try{if(window.MissLog&&!n.val)MissLog.add({display:n.display,answer:n.answer,picked:id||null});}catch(e){} // the home screen lights up a lesson after repeated misses
  var me=G;
  setTimeout(function(){if(!me||G!==me||me.left)return;after(n,'miss',function(){
    if(R.hearts<=0)return endRound(false,'');
    G.cards.splice(Math.min(2,G.cards.length),0,n); // it comes back two cards later
    var key=id+'>'+n.answer,q=id&&!n.val&&G.c.bins.length>2&&!/∛|−√|√\(|√\d*\.|…/.test(n.display)&&(VOCAB_Q[key]||VOCAB_ALIASES[key]);
    if(q){current=n;vocabNext=nextCard;showVocabPopup(id,n.answer,n.display);}else nextCard();
  });},id?(ate==='rational'&&real!=='rational'?2300:1500):900);
}
function after(n,kind,cb,wait){var me=G;setTimeout(function(){if(G!==me||me.left)return;tray.innerHTML='';act=null;bits=[];window.__rd3.open(n,kind,function(){if(G===me&&!me.left)cb();});},wait||0);} // the picture plays the number's song itself

// ── THE DRAGON ── the big head from the title (js/head.js) looks at the number, then does what the student chose:
// RATIONAL = eat it (an irrational makes it dizzy), IRRATIONAL = burn it, NEITHER = let it drop. Nothing here says whether that was right before the student answers.
var dc=el('canvas','rr-dragon'),dx=dc.getContext('2d'),act=null,dT=0,bits=[],pose={yaw:-0.6,pitch:0,open:0,x:0},jet=null;root.appendChild(dc);
function k01(t,a,d){t=(t-a)/d;return t<0?0:t>1?1:t*t*(3-2*t);}
function dGeo(){var r=tray.getBoundingClientRect(),dpr=Math.min(1.5,window.devicePixelRatio||1),w=innerWidth,h=Math.round(r.height);if(dc.width!==Math.round(w*dpr)||dc.height!==Math.round(h*dpr)){dc.width=Math.round(w*dpr);dc.height=Math.round(h*dpr);dc.style.width=w+'px';dc.style.height=h+'px';}dc.style.top=r.top+'px';dx.setTransform(dpr,0,0,dpr,0,0);return{w:w,h:h,u:Math.min(h*0.235,w*0.085),x:w*0.76,y:h*0.47,top:r.top};}
// kind = what the dragon does; good = the student was right; real = what the number really is
function feed(kind,good,real){
  var g=dGeo(),t=G.tile,r=t?t.getBoundingClientRect():{left:g.w*0.27,top:g.top+g.h/2,width:0,height:0},f=G.at||r;
  act={kind:kind,good:good,real:real||kind,t0:performance.now(),x:f.left+f.width/2,y:Math.min(g.h*0.92,f.top+f.height/2-g.top),s:G.cur?G.cur.display:'',px:Math.min(g.h*0.34,g.w*0.09)};act.fit=Math.min(0.85,g.u*1.5/wide(act.s,act.px));
  if(t&&kind!=='no'){t.style.visibility='hidden';var h=tray.querySelector('.rr-help');if(h)h.style.visibility='hidden';}
}
function wide(s,px){s=s.replace(/[\u0304\u0305]/g,'');if(/^−?\d+\/\d+$/.test(s))return px;return s.length*0.6*Math.min(px*1.25,px*9/Math.max(4,s.length));}
function solid(s,x,y,px,o){ // a thick number, lit from the top left
  o=o||{};var i,m=/^(−?\d+)\/(\d+)$/.exec(s);dx.save();dx.translate(x,y);dx.rotate(o.rot||0);dx.scale((o.k==null?1:o.k)*(o.sq||1),o.k==null?1:o.k);dx.globalAlpha=o.a==null?1:o.a;dx.textAlign='center';dx.textBaseline='middle';dx.lineJoin='round';
  function txt(q,x,y,z,stroke){ // a small raised power, drawn by hand because the font has none
    var a=q.split(/([⁻⁰¹²³⁴⁵]+)/).filter(Boolean),big=dx.font,small='700 '+z*0.6+'px "Space Mono",monospace',ws=a.map(function(p){dx.font=/[⁻⁰¹²³⁴⁵]/.test(p)?small:big;return dx.measureText(sq(p)).width;}),X=x-ws.reduce(function(m,n){return m+n;},0)/2;
    a.forEach(function(p,i){var up=/[⁻⁰¹²³⁴⁵]/.test(p);dx.font=up?small:big;dx[stroke?'strokeText':'fillText'](sq(p),X+ws[i]/2,y-(up?z*0.34:0));X+=ws[i];});dx.font=big;
  }
  function sq(p){return p.replace(/[⁻⁰¹²³⁴⁵]/g,function(c){return'−012345'['⁻⁰¹²³⁴⁵'.indexOf(c)];});}
  var ov=/[\u0304\u0305]/.test(s)&&G&&G.cur?barLen(G.cur)||1:0;s=s.replace(/[\u0304\u0305]/g,'');
  function put(q,Y,z,face,side){dx.font='700 '+z+'px "Space Mono",monospace';for(i=9;i>0;i--){dx.fillStyle=side;txt(q,i*z*0.014,Y+i*z*0.016,z);}dx.lineWidth=z*0.035;dx.strokeStyle='rgba(255,255,255,0.75)';dx.fillStyle=face;txt(q,0,Y,z);txt(q,-z*0.008,Y-z*0.01,z,true);if(ov){var W=z*0.6;dx.fillStyle=face;dx.fillRect((q.length/2-ov)*W+W*0.06,Y-z*0.56,ov*W-W*0.12,z*0.08);}}
  var A=o.face||'#ffd75e',B=o.side||'#8a5a10';
  if(m){put(m[1],-px*0.56,px*0.95,o.face||'#7cbcff',o.side||'#1f4f8f');put(m[2],px*0.6,px*0.95,o.face||'#ff777b',o.side||'#8f1f28');dx.fillStyle=o.side||'#77738f';dx.fillRect(-px*0.5,-px*0.02,px,px*0.12);dx.fillStyle=o.face||'#fff';dx.fillRect(-px*0.52,-px*0.05,px,px*0.09);}
  else put(s,0,Math.min(px*1.25,px*9/Math.max(4,s.length)),A,B);
  dx.restore();
}
function crumb(x,y,o){bits.push(Object.assign({x:x,y:y,vx:(Math.random()-0.5)*220,vy:-60-Math.random()*170,a:1,g:560,r:3+Math.random()*4,c:'#ffd75e'},o));}
function dLoop(now){
  requestAnimationFrame(dLoop);
  var on=root.classList.contains('on')&&G&&!G.c.line&&!card.classList.contains('on')&&window.DragonHead&&!document.getElementById('rd3x');
  if(!on){if(dc.style.display!=='none')dc.style.display='none';return;}
  dc.style.display='block';
  var dt=Math.min(0.05,(now-dT)/1000);dT=now;var g=dGeo(),e=act?now-act.t0:0,W={yaw:-0.62,pitch:0.02+Math.sin(now/900)*0.02,open:0.04,x:0},dizzy=false,shut=false,gulp=null,item=null,fire=0,i,A=act;if(!jet)jet=DragonHead.flames();
  if(G.tile&&!A){var r=G.tile.getBoundingClientRect(),X=r.left+r.width/2,Y=r.top+r.height/2-g.top;W.yaw=Math.max(-0.95,Math.min(0.6,(X-g.x)/g.w*1.35));W.pitch=Math.max(-0.2,Math.min(0.5,(Y-g.h*0.45)/g.h*0.5));}
  if(A){
    if(A.kind==='rational'){W.yaw=-0.95;W.pitch=0.06;W.x=e>300&&e<620?-0.55:0;W.open=e<140?0.3:e<640?1:e<1150?0.17+0.17*Math.sin((e-640)/55):0.03;shut=e>660&&e<1500&&A.good;if(e>1050&&e<1750)gulp=(e-1050)/700;
      var bt=k01(e,430,200);if(bt>0&&e<650)item={z:1.95-1.75*bt,draw:function(cx,x,y,u){solid(A.s,x,y,A.px,{k:A.fit*(1-0.6*bt),rot:-0.25});}};dizzy=!A.good&&A.real!=='rational'&&e>1000;if(dizzy){W.yaw=-0.45+Math.sin(e/150)*0.35;W.pitch=Math.cos(e/150)*0.16;W.open=0.25;}}
    else if(A.kind==='irrational'){W.yaw=-0.95;W.pitch=0.02;W.open=e<200?0.1:e<1000?1:0.05;fire=k01(e,330,110)*(1-k01(e,880,150));W.x=e<330?0.25:0;if(!A.good&&e>1050){W.pitch=0.35;W.yaw=-0.5;}}
    else if(A.kind==='neither'){W.yaw=e<350?-0.8:0.35;W.pitch=-0.12;W.open=0;}
    else{W.yaw=-0.5+Math.sin(e/95)*0.35;}
    if(e>3400)A=act=null;
  }
  for(var k in pose)pose[k]+=(W[k]-pose[k])*Math.min(1,dt*(k==='open'?17:dizzy?14:k==='x'?11:8));
  dx.clearRect(0,0,g.w,g.h);
  var m=DragonHead.draw(dx,{x:g.x+pose.x*g.u,y:g.y,u:g.u,yaw:pose.yaw,pitch:pose.pitch,open:pose.open,t:now/1000,dizzy:dizzy,shut:shut,gulp:gulp,item:item,fire:fire});
  if(A&&A.s){
    if(A.kind==='rational'){
      if(!item&&e<440){var a=k01(e,0,430);solid(A.s,A.x+(m.mx-A.x)*a,A.y+(m.my-A.y)*a-Math.sin(a*Math.PI)*g.h*0.1,A.px,{k:1-(1-A.fit)*a,rot:-0.25*a});}
      if(e>600&&e<1150&&Math.random()<dt*34)crumb(m.mx,m.my,{c:['#7cbcff','#ff777b','#ffd75e'][Math.floor(Math.random()*3)]});
    }else if(A.kind==='irrational'){
      var q=k01(e,0,300),hx=m.mx-g.u*1.5-wide(A.s,A.px)/2,hy=m.my+g.u*0.12,x=A.x+(hx-A.x)*q,y=A.y+(hy-A.y)*q,h=k01(e,430,480),safe=!A.good&&A.real==='neither';
      if(safe||e<1000||(!A.good&&e<1500))solid(A.s,x,y+(e>1000&&!safe?(e-1000)*0.12:0),A.px,safe?{rot:Math.sin(e/40)*0.03*(fire>0?1:0)}:{k:1-0.35*h*(A.good?1:0.4),a:A.good?1-k01(e,760,240):1-k01(e,1300,200),face:h>0.55?'#7a5340':h>0.1?'#ff9a3d':undefined,side:h>0.55?'#3a2418':h>0.1?'#a83210':undefined,rot:0.12*h});
      if(fire>0.25)jet.emit(m,{to:{x:x-(safe?0:A.px*0.6),y:y},dt:dt,u:g.u,spread:g.u*0.5});
      if(e>460&&e<1000&&!safe)for(i=0;i<2;i++)crumb.apply(null,A.real==='rational'?[x+(Math.random()-0.5)*A.px,y,{c:i?'#5b5566':'#ff9a3d',vy:-60-Math.random()*120,vx:-(20+Math.random()*110),g:-50}]:[x+(Math.random()-0.5)*A.px*1.6,y,{ch:String(Math.floor(Math.random()*10)),r:11+Math.random()*11,vy:-70-Math.random()*150,vx:-(20+Math.random()*130),g:-60}]);
    }else if(A.kind==='neither'){
      var z=k01(e,0,280),fall=Math.max(0,e-420);solid(A.s,A.x+(g.w*0.45-A.x)*z,A.y+(g.h*0.4-A.y)*z+fall*fall*0.0011,A.px,{rot:fall*0.0016,a:1-k01(e,900,250),face:'#c9cde8',side:'#54586f'});
    }
  }
  jet.draw(dx,dt);
  bits=bits.filter(function(p){p.a-=dt*1.35;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.a<=0)return false;dx.globalAlpha=p.a;dx.fillStyle=p.ch?DC[+p.ch]:p.c;if(p.ch){dx.font='700 '+p.r*1.4+'px "Space Mono",monospace';dx.fillText(p.ch,p.x,p.y);}else{dx.beginPath();dx.arc(p.x,p.y,p.r,0,7);dx.fill();}return true;});dx.globalAlpha=1;
}
requestAnimationFrame(dLoop);

var vocabNext=null,oDis=window.dismissVocab;
window.dismissVocab=function(){if(!vocabNext)return oDis.apply(this,arguments);var f=vocabNext;vocabNext=null;if(vocabTimer){clearTimeout(vocabTimer);vocabTimer=null;}document.getElementById('vocab-overlay').classList.remove('show');f();};
function tell(s){say.textContent=s;say.classList.remove('show');void say.offsetWidth;say.classList.add('show');}
function points(b,s){var r=b.getBoundingClientRect(),e=el('div','rr-pts',s);e.style.left=r.left+r.width/2+'px';e.style.top=r.top+r.height*0.72+'px';root.appendChild(e);setTimeout(function(){e.remove();},1000);}

// ── CLOCK ── runs only while a number is waiting
var tick=null,left=0,last=0,full=0;
function clockBar(k){var i=clock.firstChild;i.style.transform='scaleX('+k+')';i.classList.toggle('low',k<0.35);}
function startClock(ms){stopClock();full=left=ms;last=performance.now();tick=requestAnimationFrame(step);}
function step(now){if(!tick)return;left-=Math.min(now-last,120);last=now;clockBar(Math.max(0,left/full));if(left<=0){stopClock();if(G&&!G.busy){G.busy=true;miss(G.cur,null);}return;}tick=requestAnimationFrame(step);} // a hidden tab stops it
function stopClock(){if(tick)cancelAnimationFrame(tick);tick=null;}
var cT=null;
function count321(cb){var a=['3','2','1','GO!'],i=0;count.classList.add('on');(function f(){if(i===4){stopCount();return cb();}count.textContent=a[i++];count.style.fontSize=i===4?'22vh':'34vh';cT=setTimeout(f,i===4?450:650);})();}
function stopCount(){clearTimeout(cT);count.classList.remove('on');}

// ── KEYS, START ──
window.addEventListener('keydown',function(e){
  if(!root.classList.contains('on')||document.getElementById('rd3x')||document.getElementById('vocab-overlay').classList.contains('show'))return;
  if(G&&G.line&&G.line.busy&&!card.classList.contains('on')&&(e.key===' '||e.key==='Enter')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)G.line.next();return;}
  if(card.classList.contains('on')&&(e.key===' '||e.key==='Enter')&&!e.repeat&&onCard){e.preventDefault();e.stopImmediatePropagation();go();}
},true);
root.querySelector('.rr-top').addEventListener('click',function(){if(document.activeElement)document.activeElement.blur();}); // or the space bar would press Home again
window.addEventListener('resize',fit);
var vo=document.getElementById('vocab-overlay');if(vo)vo.style.zIndex=95;
window.startGame=function(){
  closeTitleMenu();stopBubbles();
  document.getElementById('splash-screen').classList.add('hidden');
  if(typeof lbRotateTimer!=='undefined'&&lbRotateTimer){clearInterval(lbRotateTimer);lbRotateTimer=null;}
  begin();
};
window.__rounds={next:function(n){G.cards.unshift(n);nextCard();},get R(){return R;},get G(){return G;},drop:drop,go:go,sortCfg:sortCfg,makeDeck:makeDeck,endRound:endRound,gameOf:gameOf,get left(){return left;}};
})();
