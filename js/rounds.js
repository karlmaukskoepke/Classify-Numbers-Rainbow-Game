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
var EASY=bank(function(b){return b.tier===1;}),MID=bank(function(b){return b.tier<=2;}),ALL=BANK.slice();
var ROOTS=each('√64 √81 √121 √144 √169 √196 √225 √256','whole').concat(each('√17 √50 √90 √120 √150 √200 √224 √250','irr-sqrt'));
var CUBES=each('∛1 ∛8 ∛27 ∛64 ∛125 ∛216','whole').concat(each('∛2 ∛4 ∛9 ∛16 ∛25 ∛100','irr-sqrt'));
var FRACROOTS=each('√(1/4) √(9/16)','frac-term').concat(each('√(4/9) √(1/9)','frac-rep'),each('√(2/3) √(1/2)','irr-sqrt'));
var ALIKE=each('3.14 3.1416 0.33 1.414 2.236 0.101','frac-term').concat(each('22/7','frac-rep'),bank(function(b){return/^(π|1\/3|√2|√5|0\.1010010001…|0\.313113111…|2π)$/.test(b.display);}),each('√16 √36','whole'),each('√15 √37','irr-sqrt'));
var SIGNS=each('−√4 −√25 0/5 ∛−8 ∛−27 −7 8/4','whole').concat(each('−√5 −√10 ∛−9','irr-sqrt'),each('−3/4 −0.5','frac-term'),each('−1/3','frac-rep'),bank(function(b){return/^(π\/2|0\.1221221122111…)$/.test(b.display);}));
var NEI=each('√−4 √−9 √−1 √−25 √−7 5/0 1/0 12/0','neither');
var TWINS=each('−√4 −√9 0/5 0/12 ∛−8 ∛−64','whole').concat(each('−√7 √7','irr-sqrt'));

// ── ROUNDS ── fresh = the new kind of number, about 5 of the 8
var FIVE=['whole','frac-term','frac-rep','irr-sqrt','irr-dec'];
function sortCfg(r){
  var c={1:{bins:['rational','irrational'],pool:EASY,strip:true,sub:'Two bins',news:'Rational or irrational?'},
    3:{lesson:'twofive',pool:MID,strip:true,labels:true,groups:true,sub:'Five bins',news:'Does it stop? Does it repeat?'},
    5:{pool:ALL,fresh:FRACROOTS,few:3,lesson:'rootfrac',sub:'Five bins, no hints',news:'You find the digits.'},
    7:{lesson:'cuberoot',pool:ALL,fresh:ROOTS.concat(CUBES),shuffle:true,sub:'New: the bins move!',news:'The colors stay. Bigger roots too: ∛8 = 2'},
    9:{pool:ALL,fresh:ALIKE,shuffle:true,sub:'Look-alikes',news:'3.14 is not π.'},
    11:{pool:ROOTS.concat(CUBES),fresh:SIGNS,shuffle:true,sub:'Watch the signs and the zeros',news:'−√4 = −2'},
    13:{pool:ALL.concat(ROOTS),fresh:ALIKE.concat(CUBES),shuffle:true,timer:7000,sub:'Beat the clock',news:'7 seconds each'},
    15:{lesson:'neither',pool:ROOTS.concat(CUBES),fresh:NEI,mix:TWINS,neither:true,shuffle:true,sub:'New bin: NEITHER',news:'Not a real number at all: √−4 or 5/0'},
    17:{pool:ALL.concat(ROOTS,CUBES),fresh:NEI,mix:TWINS,neither:true,shuffle:true,timer:6000,sub:'Everything, with the clock',news:'6 seconds each'}}[r];
  if(!c)c={pool:ALL.concat(ROOTS,CUBES,ALIKE,SIGNS),fresh:NEI,mix:TWINS,neither:true,shuffle:true,timer:Math.max(3500,6000-(r-17)*250)};
  if(!c.sub){c.sub='Everything, faster';c.news=c.timer/1000+' seconds each';}
  if(!c.bins)c.bins=FIVE.concat(c.neither?['neither']:[]);
  return c;
}
function tierOf(r){return Math.ceil(r/6);}
function gameOf(r){return['','FLY','','METEORS','','CASTLE'][(r-1)%6];}
function mix(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function makeDeck(c){ // spread over the bins, new kinds first in number, no repeats
  var seen={},out=[];
  function take(list,n){
    var by={};mix(list).forEach(function(x){(by[c.bins.length===2?ZONE_PARENT[x.answer]:x.answer]=by[c.bins.length===2?ZONE_PARENT[x.answer]:x.answer]||[]).push(x);});
    var keys=mix(Object.keys(by)),g=0;while(n>0&&g++<200){var l=by[keys[g%keys.length]],x=l.pop();if(x&&!seen[x.display]){seen[x.display]=1;out.push(x);n--;}}
  }
  if(c.mix){take(c.fresh,3);take(c.mix,3);take(c.pool,2);}else if(c.fresh){take(c.fresh,c.few||5);take(c.pool,8-(c.few||5));}else take(c.pool,8);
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
'.rr-tray{position:relative;height:24vh;display:flex;align-items:center;justify-content:center;}',
'.rr-tile{min-width:22vw;padding:1.4vh 2.4vw;border:3px solid #7d7da8;border-radius:22px;background:#23233f;text-align:center;cursor:grab;touch-action:none;font-family:"Space Mono",monospace;font-weight:700;font-size:min(10.5vh,7vw);line-height:1.15;box-shadow:0 10px 34px rgba(0,0,0,0.5);z-index:5;}',
'.rr-tile.drag{cursor:grabbing;opacity:0.94;border-color:#ffd700;}.rr-tile.in{animation:rrIn 0.22s ease-out;}@keyframes rrIn{from{transform:scale(0.7);opacity:0;}}',
'.rr-strip{display:flex;justify-content:center;gap:3px;margin-top:0.6vh;}.rr-strip b{width:1.45em;line-height:1.5em;border-radius:5px;color:#14141f;font-size:min(2.3vh,1.5vw);}.rr-strip b.p{width:auto;color:#fff;background:none!important;}',
'.rr-bins{flex:1;display:flex;position:relative;padding:0 0.6vw 1vh;gap:0.6vw;min-height:0;}',
'.rr-bin{flex:1 1 0;min-width:0;container-type:inline-size;border:3px solid var(--c);border-radius:18px;background:color-mix(in srgb,var(--c) 13%,#12121f);display:flex;flex-direction:column;align-items:center;cursor:pointer;overflow:hidden;}',
'.rr-bin.over{background:color-mix(in srgb,var(--c) 38%,#12121f);}.rr-bin.good{animation:rrGood 0.5s;}.rr-bin.bad{animation:rrBad 0.4s;}',
'@keyframes rrGood{30%{background:color-mix(in srgb,var(--c) 70%,#12121f);}}@keyframes rrBad{20%,60%{transform:translateX(-8px);}40%,80%{transform:translateX(8px);}}',
'.rr-t{color:color-mix(in srgb,var(--c) 82%,#fff);font-weight:800;text-align:center;line-height:1.12;height:21vh;display:flex;flex-direction:column;justify-content:center;white-space:nowrap;}',
'.rr-two .rr-t{height:34vh;font-family:Orbitron,sans-serif;font-weight:900;}',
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
function home(){stopClock();stopCount();root.classList.remove('on');if(G)G.left=true;window.goToSplash();}

// ── SOUND ── one setting for every game (js/song.js)
function soundBtn(){var b=el('button','rr-snd'),S=window.DigitSong;b.type='button';if(!S){b.style.display='none';return b;}b.textContent=S.on?'🔊 Sound on':'🔇 Sound off';b.onclick=function(e){e.stopPropagation();b.blur();S.setOn(!S.on);if(S.on)S.play('1/3',{max:1500});};return b;}
if(window.DigitSong&&DigitSong.onChange)DigitSong.onChange(function(on){[].forEach.call(root.querySelectorAll('.rr-snd'),function(b){b.textContent=on?'🔊 Sound on':'🔇 Sound off';});});

// ── CARDS ── between rounds: also the place to pause
var onCard=null,cardAt=0;
function openCard(html,next){card.innerHTML='<div class="rr-in">'+html+'</div>';card.appendChild(soundBtn());card.classList.add('on');onCard=next;}
function go(){if(!onCard)return;var f=onCard;onCard=null;card.classList.remove('on');f();}
card.addEventListener('click',function(e){if(e.target.closest('button'))return;go();});
function sortTag(r){var c=sortCfg(r);return c.bins.length===2?'2 bins':c.timer?c.timer/1000+' seconds':c.neither?'6 bins':c.shuffle?'moving bins':c.strip?'5 bins':'no hints';}
function map(){var t=tierOf(R.round),s='';for(var i=1;i<=6;i++){var r=(t-1)*6+i,x=R.results[r];s+='<div class="'+(r===R.round?'c':x===undefined?'':x?'d':'x')+'"><small>LEVEL '+r+'</small>'+(gameOf(r)||'SORT')+'<em>'+(gameOf(r)?'game':sortTag(r))+'</em></div>';}return'<div class="rr-map">'+s+'</div>';}
function roundCard(res,back){ // back: two more numbers are waiting on the home screen
  var r=R.round,g=gameOf(r),c=g?null:sortCfg(r),lv=Math.min(3,tierOf(r));
  var sub=g?{FLY:'Fly or run through the right number',METEORS:'Protect the castle',CASTLE:'Eat rationals. Burn irrationals.'}[g]:c.sub;
  var news=g?(lv>1?'Harder this time':''):c.news;
  drawTop();
  openCard((res?'<div class="res">'+res+'</div>':'')+'<div class="hs">'+hearts()+'</div>'+map()+'<div class="k">TIER '+tierOf(r)+' · LEVEL '+r+'</div><div class="h">'+(g||'SORT')+'</div><div class="s">'+sub+'</div>'+(news?'<div class="n">'+news+'</div>':'')+(back?'<button type="button" class="rr-back">🐉 Back to the dragons</button>':'')+'<div class="go">Click for next ▶</div>',
    function(){g?playGame(g,lv):lesson(c.lesson,startSort);});
  if(back)card.querySelector('.rr-back').onclick=function(){onCard=null;card.classList.remove('on');home();};
}
function gate(f,a,b){try{return window.HomeGate&&HomeGate[f]?HomeGate[f](a,b):false;}catch(e){return false;}} // js/gallery.js: when it is time to go back and wake more numbers
function endRound(won,line){ // what happens after any round
  R.results[R.round]=won;G=null;gate('roundDone',R.round,won);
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
function startSort(){
  var c=sortCfg(R.round),d=makeDeck(c);
  G={c:c,cards:d.cards,spare:d.spare,right:0,order:c.bins.slice(),cur:null,busy:true,perBin:{},first:true};
  root.classList.toggle('rr-two',c.bins.length===2);
  clock.style.visibility=c.timer?'visible':'hidden';clockBar(1);
  groups.style.display=c.groups?'flex':'none';
  groups.innerHTML='<div style="flex:3;color:'+COL.rational+'">RATIONAL</div><div style="flex:2;color:'+COL.irrational+'">IRRATIONAL</div>';
  bins.innerHTML='';tray.innerHTML='';
  c.bins.forEach(function(id){
    var b=el('div','rr-bin','<div class="rr-t">'+TITLE[id].map(function(l){return'<div>'+l+'</div>';}).join('')+'</div><div class="rr-got"></div>');b.dataset.id=id;b.style.setProperty('--c',COL[id]);
    b.addEventListener('click',function(){drop(id);});bins.appendChild(b);
  });
  fit();drawTop();
  if(c.timer)count321(nextCard);else nextCard();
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
function nextCard(){
  if(!G||G.left)return;var me=G;
  tray.innerHTML='';G.busy=true;
  if(!G.cards.length)G.cards.push(G.spare.pop()||mix(G.c.pool)[0]);
  G.cur=G.cards.shift();
  shuffleBins(function(){
    if(G!==me||G.left)return;
    var t=el('div','rr-tile in',(window.__rd3.rootHTML(G.cur.display)||G.cur.displayHTML||G.cur.display)+(G.c.strip?strip(G.cur):''));
    var tall=window.__rd3.rootHTML(G.cur.display),len=G.cur.display.replace(/\u0305/g,'').length;t.style.fontSize=tall?'min(7.6vh,5vw)':len>9?'min(10.5vh,'+(44/(len*0.6)).toFixed(2)+'vw)':'';if(tall)t.style.lineHeight=1;tray.appendChild(t);G.tile=t;G.busy=false;G.t0=performance.now();G.paused=0;dragOn(t);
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
  var n=G.cur,want=G.c.bins.length===2?ZONE_PARENT[n.answer]:n.answer;
  if(SOFT[want]===id){tell("True! But there's a more exact bin.");return;} // the clock keeps going
  var right=id===want,secs=(performance.now()-G.t0)/1000;
  G.busy=true;stopClock();
  if(right){
    var t=tierOf(R.round),p=5*t,fast=G.missed!==n.display&&secs<5?(secs<3?3:1)*t:0,b=binEl(id);
    R.score+=p+fast;G.right++;G.perBin[id]=(G.perBin[id]||0)+1;
    b.classList.remove('good');void b.offsetWidth;b.classList.add('good');
    if(G.c.labels)b.querySelector('.rr-got').appendChild(el('span','',n.displayHTML||n.display));
    points(b,'+'+p+(fast?' +'+fast+' fast':''));drawTop();
    var wait=feed(ZONE_PARENT[n.answer]);
    after(n,firstTimes(n)?'learn':'fast',function(){G.right>=8?endRound(true,'8 sorted! Score <span style="color:#35e39d">'+R.score+'</span>'):nextCard();},wait);
  }else miss(n,id);
}
// the full picture for the first 3 of each kind in a run, and for every new kind of number once
function firstTimes(n){var k=n.answer+(/∛/.test(n.display)?'∛':/√\(/.test(n.display)?'√(':''),s=R.shown||(R.shown={});s[k]=(s[k]||0)+1;return s[k]<=(/∛|√\(/.test(k)||k==='neither'?2:3);}
function miss(n,id){
  R.hearts--;G.missed=n.display;drawTop();
  if(id){var b=binEl(id);b.classList.remove('bad');void b.offsetWidth;b.classList.add('bad');}
  tell(id?'Not there. ❤️ −1':'Too slow. ❤️ −1');act={kind:'no',t0:performance.now()};
  try{if(window.MissLog)MissLog.add({display:n.display,answer:n.answer,picked:id||null});}catch(e){} // the home screen lights up a lesson after repeated misses
  var me=G;
  setTimeout(function(){after(n,'miss',function(){
    if(R.hearts<=0)return endRound(false,'');
    G.cards.splice(Math.min(2,G.cards.length),0,n); // it comes back two cards later
    var key=id+'>'+n.answer,q=id&&G.c.bins.length>2&&!/∛|−√|√\(/.test(n.display)&&(VOCAB_Q[key]||VOCAB_ALIASES[key]);
    if(q){current=n;vocabNext=nextCard;showVocabPopup(id,n.answer,n.display);}else nextCard();
  });},G===me?900:0);
}
function after(n,kind,cb,wait){var me=G;setTimeout(function(){if(G!==me||me.left)return;tray.innerHTML='';act=null;window.__rd3.open(n,kind,function(){if(G===me&&!me.left)cb();});},wait||0);} // the picture plays the number's song itself

// ── THE DRAGON ON TOP OF THE BINS ── (art: js/pals.js, in the skin the student picked) eats rationals, burns irrationals, will not touch NEITHER
var dc=el('canvas','rr-dragon'),dx=dc.getContext('2d'),act=null,dT=0,bits=[];root.appendChild(dc);
function k01(t,a,d){t=(t-a)/d;return t<0?0:t>1?1:t*t*(3-2*t);}
function dGeo(){var r=tray.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),w=Math.round(innerWidth*0.46),h=Math.round(r.height);if(dc.width!==Math.round(w*dpr)||dc.height!==Math.round(h*dpr)){dc.width=Math.round(w*dpr);dc.height=Math.round(h*dpr);dc.style.width=w+'px';dc.style.height=h+'px';}dc.style.top=r.top+'px';dx.setTransform(dpr,0,0,dpr,0,0);var s=h/172;return{w:w,h:h,s:s,x:Math.max(118*s,innerWidth*0.125),y:h-4,top:r.top};}
function feed(kind){ // the sorted number flies to the dragon. Returns how long to wait before the picture.
  if(!window.DragonPals||!G.tile)return 320;
  var g=dGeo(),t=G.tile,r=t.getBoundingClientRect(),from=G.at||r,m=DragonPals.draw(dx,{x:g.x,y:g.y,s:g.s,face:1,t:0,pose:'sit',lean:kind==='rational'?0.45:0.1,mouth:1});
  var gap=kind==='rational'?10:kind==='irrational'?118*g.s:70*g.s,sc=Math.min(0.5,g.h*0.42/r.height),X=m.mx+gap+r.width*sc/2-(r.left+r.width/2),Y=g.top+m.my-(r.top+r.height/2);
  var A='translate('+(from.left+from.width/2-r.left-r.width/2)+'px,'+(from.top+from.height/2-r.top-r.height/2)+'px) scale('+(G.at?0.8:1)+')',B='translate('+X+'px,'+Y+'px) scale('+sc+')';
  act={kind:kind,t0:performance.now(),x:m.mx+gap+r.width*sc/2,y:m.my,w:r.width*sc,hit:false};t.classList.remove('in');t.style.pointerEvents='none';
  var end=kind==='rational'?[{transform:'translate('+(X-r.width*sc*0.55)+'px,'+Y+'px) scale('+sc*0.15+')',opacity:0.6,offset:0.58},{transform:'translate('+(X-r.width*sc*0.6)+'px,'+Y+'px) scale(0)',opacity:0,offset:1}]
    :kind==='irrational'?[{transform:B,filter:'brightness(1.6) sepia(1) saturate(6) hue-rotate(-20deg)',opacity:1,offset:0.66},{transform:B+' scale(0.5) rotate(9deg)',filter:'brightness(0.15)',opacity:0,offset:0.86},{transform:B+' scale(0.3)',opacity:0,offset:1}]
    :[{transform:B+' rotate(-6deg)',filter:'grayscale(1)',offset:0.6},{transform:'translate('+(X+40)+'px,'+(Y+g.h*0.9)+'px) scale('+sc+') rotate(50deg)',filter:'grayscale(1)',opacity:0,offset:1}];
  t.animate([{transform:A,offset:0},{transform:B,offset:0.4}].concat(end),{duration:800,easing:'linear',fill:'forwards'});
  return 860;
}
function dLoop(now){
  requestAnimationFrame(dLoop);
  var on=root.classList.contains('on')&&G&&!card.classList.contains('on')&&window.DragonPals&&!document.getElementById('rd3x');
  if(!on){if(dc.style.display!=='none')dc.style.display='none';return;}
  dc.style.display='block';
  var dt=Math.min(0.05,(now-dT)/1000);dT=now;var g=dGeo(),o={x:g.x,y:g.y,s:g.s,face:1,t:now/1000,pose:'sit',look:0.8},e=act?now-act.t0:0,i;
  dx.clearRect(0,0,g.w,g.h);
  if(act&&act.kind==='rational'){o.lean=0.45*(k01(e,60,240)-k01(e,560,240));o.mouth=e<430?k01(e,80,200):e<860?Math.abs(Math.sin((e-430)/70))*0.45:0;if(e>420&&!act.hit){act.hit=true;for(i=0;i<9;i++)bits.push({x:act.x-act.w*0.5,y:act.y,vx:-30+Math.random()*190,vy:-150+Math.random()*120,c:'#35e39d',r:3+Math.random()*3,a:1,g:520});}}
  else if(act&&act.kind==='irrational'){o.lean=0.1*k01(e,0,200);o.mouth=k01(e,150,150);o.fire=k01(e,300,120)*(1-k01(e,660,130));if(e>430&&e<700)for(i=0;i<2;i++)bits.push({x:act.x+(Math.random()-0.5)*act.w,y:act.y,vx:(Math.random()-0.3)*120,vy:-60-Math.random()*110,ch:String(Math.floor(Math.random()*10)),r:10+Math.random()*9,a:1,g:-60});}
  else if(act&&act.kind==='neither'){o.lean=0.3*k01(e,100,200)-0.8*k01(e,420,150);o.dizzy=e>420;}
  else if(act&&act.kind==='no'){o.lean=Math.sin(e/75)*0.22*(1-k01(e,300,350));}
  if(act&&e>1100)act=null;
  DragonPals.draw(dx,o);
  bits=bits.filter(function(p){p.a-=dt*1.5;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.a<=0)return false;dx.globalAlpha=p.a;dx.fillStyle=p.ch?DC[+p.ch]:p.c;if(p.ch){dx.font='700 '+p.r*1.3+'px "Space Mono",monospace';dx.fillText(p.ch,p.x,p.y);}else{dx.beginPath();dx.arc(p.x,p.y,p.r,0,7);dx.fill();}return true;});dx.globalAlpha=1;
}
requestAnimationFrame(dLoop);
var vocabNext=null,oDis=window.dismissVocab;
window.dismissVocab=function(){if(!vocabNext)return oDis.apply(this,arguments);var f=vocabNext;vocabNext=null;if(vocabTimer){clearTimeout(vocabTimer);vocabTimer=null;}document.getElementById('vocab-overlay').classList.remove('show');f();};
function tell(s){say.textContent=s;say.classList.remove('show');void say.offsetWidth;say.classList.add('show');}
function points(b,s){var r=b.getBoundingClientRect(),e=el('div','rr-pts',s);e.style.left=r.left+r.width/2+'px';e.style.top=r.top+r.height*0.45+'px';root.appendChild(e);setTimeout(function(){e.remove();},1000);}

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
  if(card.classList.contains('on')&&(e.key===' '||e.key==='Enter')&&!e.repeat&&onCard){e.preventDefault();e.stopImmediatePropagation();go();}
},true);
window.addEventListener('resize',fit);
var vo=document.getElementById('vocab-overlay');if(vo)vo.style.zIndex=95;
window.startGame=function(){
  closeTitleMenu();stopBubbles();
  document.getElementById('splash-screen').classList.add('hidden');
  if(typeof lbRotateTimer!=='undefined'&&lbRotateTimer){clearInterval(lbRotateTimer);lbRotateTimer=null;}
  begin();
};
window.__rounds={get R(){return R;},get G(){return G;},drop:drop,go:go,sortCfg:sortCfg,makeDeck:makeDeck,endRound:endRound,gameOf:gameOf,get left(){return left;}};
})();
