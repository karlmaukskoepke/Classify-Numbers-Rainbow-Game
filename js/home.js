/* HOME: the castle hall behind the hanging numbers: the dragon family, the nest, the score wall, the book of lessons. TEST ONLY: on with ?rd5=1&gallery=1.
   Three parts: 1. the gate  2. quick fixes for kinds a student keeps missing  3. the hall and the dragons.

   For the games:
   HomeGate.roundDone(round, won)  after every finished level. Two numbers may be awake per level finished: 6 after level 3, 12 after tier 1, 24 after tier 2.
                                   After a game over, something has to be done at home first: two numbers, or a quick fix.
   HomeGate.due()                  true when the student has something to do at home before playing on.
   MissLog.add({display, answer, picked})  after every wrong sort. Three misses of one kind light up a quick fix.
   Test helpers: &fresh=1 forgets everything, &fix=perfect opens a quick fix (names: the keys of FIX below). */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('gallery')!=='1'||!window.DragonPals||!window.DigitSong)return;
var splash=document.getElementById('splash-screen');if(!splash)return;
var stage=splash.querySelector('.splash-stage'),DP=window.DragonPals;

// ── 1. THE GATE ── saved behind load/save, so it can move to a signed-in account later
var KEY='home-gate';
window.HomeProgress=window.HomeProgress||{ // {done:{level:1}, owe: numbers to wake before playing, miss:{kind:count}, fix: a kind waiting for its quick fix}
  load:function(){try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(e){return{};}},
  save:function(o){try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}}
};
if(P.get('fresh')==='1')window.HomeProgress.save({});
var PAIR=2,MISSES=3,st=window.HomeProgress.load();
if(st.owe==null)st.owe=PAIR;st.miss=st.miss||{};st.done=st.done||{}; // done: the levels this student has finished
try{Object.keys(window.RoundProgress.load()||{}).forEach(function(t){for(var i=1;i<=6*t;i++)st.done[i]=1;});}catch(e){}
var free=P.get('awake')==='all'||['round','fly','sky','castle','lesson','explain','training'].some(function(k){return P.get(k);});
function save(){window.HomeProgress.save(st);}
function levels(){return Object.keys(st.done).length;}
function cap(){return free?999:Math.min(24,PAIR*Math.max(1,levels()));} // the two before level 1 belong to level 1
function room(){var G=window.NumberGallery;return G?Math.max(0,Math.min(G.asleep(),cap()-G.woken())):0;}
function toWake(){return free?0:Math.min(st.owe,room());}
window.HomeGate={
  roundDone:function(n,won){
    var over=false;try{over=window.__rounds.R.hearts<=0;}catch(e){}
    st.owe=PAIR;if(!over||won)st.done[n]=1;
    if(over&&!st.fix){var k=Object.keys(st.miss).filter(function(k){return st.miss[k]>0;}).sort(function(a,b){return st.miss[b]-st.miss[a];})[0]||(function(a){return a[Math.floor(Math.random()*a.length)];})(['loop','grow'].concat(levels()>2?['stops']:[],levels()>6?['perfect']:[]));if(!room())st.fix=k;}
    if(levels()%3===0)Object.keys(st.miss).forEach(function(k){if(st.miss[k]>0)st.miss[k]--;});save(); // old misses fade
  },
  due:function(){return!free&&(!!st.fix||toWake()>0);},
  toWake:toWake,canWake:function(){return free||room()>0;},levels:levels,
  nextLevel:function(){return Math.max(2,levels()+1);}, // the level that makes room for two more
  woke:function(){if(st.owe>0)st.owe--;save();},
  nudge:function(){boost=1.6;},get boost(){return boost;},
  get fix(){return free?null:st.fix||null;}
};
var boost=0; // the things to do first glow brighter for a moment when someone tries to skip them

// ── 2. QUICK FIXES ── q: question, o: [choice, reason], the right choice first
var FIX={
  perfect:{t:'Square roots',les:'squares',qs:[
    {q:'Which root is rational?',o:[['√36','6 × 6 = 36.'],['√35','5 × 5 = 25 and 6 × 6 = 36. Nothing lands on 35.'],['√18','18 is 2 × 9, but no fraction times itself makes 18.']]},
    {q:'√20 is…',o:[['between 4 and 5','4 × 4 = 16 and 5 × 5 = 25.'],['10','10 is half of 20. But 10 × 10 = 100.'],['4.5','4.5 × 4.5 = 20.25. Close, but no.']]},
    {q:'Why is √81 rational?',o:[['9 × 9 = 81','A whole number times itself makes 81.'],['81 is odd','15 is odd too, and √15 is irrational.'],['All roots are rational','√2 is a root, and it’s irrational.']]},
    {q:'√50 is between…',o:[['7 and 8','7 × 7 = 49 and 8 × 8 = 64.'],['5 and 10','Closer! 7 × 7 = 49 is just under 50.'],['24 and 26','25 is half of 50. A root is not a half.']]},
    {q:'Which root is irrational?',o:[['√40','6 × 6 = 36 and 7 × 7 = 49. Nothing lands on 40.'],['√64','8 × 8 = 64.'],['√100','10 × 10 = 100.']]}]},
  stops:{t:'Will the decimal stop or repeat?',les:'twofive',qs:[
    {q:'Whose decimal stops?',o:[['3/8','8 = 2 × 2 × 2. Only 2s!'],['5/6','6 = 2 × 3. The 3 makes it repeat.'],['2/7','7 has no 2s or 5s in it.']]},
    {q:'Whose decimal repeats?',o:[['4/9','9 = 3 × 3. No 2s or 5s, so 0.444…'],['7/20','20 = 2 × 2 × 5, so it stops: 0.35.'],['9/10','10 = 2 × 5, so it stops: 0.9.']]},
    {q:'Why does the decimal for 6/15 stop?',o:[['It equals 2/5','Simplify first! 2/5 = 0.4.'],['15 ends in 5','1/15 ends in 5 too, and it repeats.'],['It doesn’t stop','6/15 = 2/5 = 0.4.']]},
    {q:'Which bottom number makes the decimal for 1/? repeat?',o:[['12','12 = 2 × 2 × 3. The 3 makes it repeat.'],['16','16 = 2 × 2 × 2 × 2. Only 2s, so it stops.'],['25','25 = 5 × 5. Only 5s, so it stops.']]},
    {q:'What does the decimal for 3/12 do?',o:[['Stops','Simplify first! 3/12 = 1/4 = 0.25.'],['Repeats','12 has a 3 in it, but it cancels: 3/12 = 1/4.'],['Never settles','A fraction always stops or repeats.']]}]},
  loop:{t:'Repeating decimals',qs:[
    {q:'0.272727… is…',o:[['rational','It loops, so it’s a fraction: 3/11.'],['irrational','Never ending is fine. It loops, so it’s a fraction: 3/11.'],['a whole number','It’s between 0 and 1.']]},
    {q:'Which one is irrational?',o:[['π','3.14159265… Its digits never loop.'],['0.555…','It loops: 5/9.'],['5/9','It’s already a fraction.']]},
    {q:'Is 5/7 = 0.714285714285… rational?',o:[['Yes, it’s a fraction','5/7 is a ratio of whole numbers.'],['No, it’s too long','Long is fine. Look: 714285 loops.'],['No, it never ends','1/3 never ends either, and it’s a fraction.']]},
    {q:'Which one is 1/3?',o:[['0.333…','The 3s go on forever.'],['0.3','0.3 = 3/10, a little less than 1/3.'],['0.33','0.33 = 33/100. Still a little less.']]},
    {q:'Every repeating decimal is…',o:[['a fraction','So every one is rational.'],['irrational','Repeating means there’s a fraction behind it.'],['a whole number','1/3 = 0.333… is not whole.']]}]},
  grow:{t:'Loop or just a pattern?',qs:[
    {q:'Which one repeats the same block?',o:[['0.232323…','23, 23, 23, forever.'],['0.232233222…','The runs get longer, so no block repeats.'],['0.23223222…','There’s one more 2 each time.']]},
    {q:'Why is 0.101001000… irrational?',o:[['The 0s keep growing','So the same block never comes back.'],['It has 0s','0.505050… has 0s, and it’s rational.'],['It never ends','0.333… never ends, and it’s rational.']]},
    {q:'Which one is rational?',o:[['3.14','It stops: 314/100.'],['π','3.14 is only a rounded π.'],['0.12112111…','One more 1 each time. It never loops.']]},
    {q:'What makes a decimal irrational?',o:[['No end and no loop','It needs both.'],['No end','0.333… has no end, and it’s 1/3.'],['A lot of digits','0.123456789 has a lot, but it stops.']]},
    {q:'Which one is irrational?',o:[['0.1211211121111…','One more 1 each time, so no block repeats.'],['0.121212…','12 repeats.'],['0.1212','It stops.']]}]},
  rootfrac:{t:'Roots of fractions',les:'rootfrac',qs:[
    {q:'√(9/16) = ?',o:[['3/4','3 × 3 = 9 and 4 × 4 = 16.'],['4.5/8','That’s half of 9 and half of 16. A root is not a half.'],['irrational','9 and 16 are both perfect squares.']]},
    {q:'√(5/9) is…',o:[['irrational','9 is a perfect square, but 5 is not.'],['5/3','5/3 × 5/3 = 25/9, not 5/9.'],['5/18','That’s half. 5/18 × 5/18 is not 5/9.']]},
    {q:'√(2/18) = ?',o:[['1/3','Simplify first! 2/18 = 1/9, and 1/3 × 1/3 = 1/9.'],['irrational','Simplify first! 2/18 = 1/9.'],['1/9','2/18 = 1/9. Now take its root.']]}]},
  decroot:{t:'Roots of decimals',les:'decroot',qs:[
    {q:'√0.16 = ?',o:[['0.4','0.4 × 0.4 = 0.16.'],['0.04','0.04 × 0.04 = 0.0016.'],['0.08','That’s half. A root is not a half.']]},
    {q:'√0.9 is…',o:[['irrational','0.9 = 90/100, and 90 is not a perfect square.'],['0.3','0.3 × 0.3 = 0.09, not 0.9.'],['0.45','That’s half. A root is not a half.']]},
    {q:'√1.21 = ?',o:[['1.1','1.1 × 1.1 = 1.21.'],['0.11','0.11 × 0.11 = 0.0121.'],['irrational','1.21 = 121/100. Both are perfect squares.']]},
    {q:'Which one is rational?',o:[['√0.25','0.5 × 0.5 = 0.25.'],['√2.5','2.5 = 250/100, and 250 is not a perfect square.'],['√0.025','0.025 = 250/10000, and 250 is not a perfect square.']]}]},
  cuberoot:{t:'Cube roots',les:'cuberoot',qs:[
    {q:'∛64 = ?',o:[['4','4 × 4 × 4 = 64.'],['8','8 × 8 = 64, but 8 × 8 × 8 = 512.'],['32','32 is half of 64.']]},
    {q:'Which one is irrational?',o:[['∛25','2 × 2 × 2 = 8 and 3 × 3 × 3 = 27. Nothing lands on 25.'],['∛125','5 × 5 × 5 = 125.'],['∛8','2 × 2 × 2 = 8.']]},
    {q:'∛−27 = ?',o:[['−3','−3 × −3 × −3 = −27.'],['3','3 × 3 × 3 = 27, not −27.'],['no answer','Three negatives multiply to a negative: −3 × −3 × −3 = −27.']]},
    {q:'√64 = 8. What is ∛64?',o:[['4','4 × 4 × 4 = 64.'],['8','8 × 8 × 8 = 512.'],['irrational','4 × 4 × 4 = 64, so it’s a whole number.']]}]},
  neither:{t:'Neither one',les:'neither',qs:[
    {q:'Which one has no answer?',o:[['8/0','Nothing times 0 makes 8.'],['0/8','8 × 0 = 0, so 0/8 = 0.'],['−√9','The minus is outside: −√9 = −3.']]},
    {q:'Which one has no answer?',o:[['√−9','3 × 3 = 9 and −3 × −3 = 9. Never −9.'],['∛−8','−2 × −2 × −2 = −8.'],['−√9','Find √9 = 3 first, then make it negative.']]},
    {q:'0/6 = ?',o:[['0','6 × 0 = 0.'],['6','6 × 6 = 36, not 0.'],['no answer','6 × 0 = 0, so 0/6 = 0. It’s 6/0 that has no answer.']]},
    {q:'How many 0s make 5?',o:[['No number of them','0 + 0 + 0 + 0… is always 0.'],['5','0 + 0 + 0 + 0 + 0 = 0.'],['0','No 0s at all is still 0, not 5.']]}]},
  whole:{t:'Whole numbers',qs:[
    {q:'Which one equals 6?',o:[['6/1','6 ÷ 1 = 6.'],['1/6','That’s one sixth.'],['6/6','That’s 1.']]},
    {q:'Which one is a whole number in disguise?',o:[['12/4','12 ÷ 4 = 3.'],['4/12','That’s 1/3.'],['5/4','That’s 1.25.']]},
    {q:'−3 is…',o:[['rational','−3 = −3/1.'],['irrational','−3 = −3/1, so it is a fraction.'],['neither','−3 is a real number: 3 below 0.']]}]}
};
function gcd(a,b){return b?gcd(b,a%b):a;}
function kindOf(m){ // which quick fix fits this miss
  var d=String(m.display||'').replace(/\s/g,'').replace(/−/g,'-'),a=m.answer,k;
  if(a==='neither'||m.picked==='neither')return'neither';
  if(/∛/.test(d))return'cuberoot';
  if(/√\(?-?[\d.]+\//.test(d))return'rootfrac';
  if(/√\d*\.\d/.test(d))return'decroot';
  if(/√/.test(d))return'perfect';
  k=d.match(/^-?(\d+)\/(\d+)$/);
  if(k){var q=k[2]/gcd(+k[1],+k[2]);if(q===1)return'whole';while(q%2===0)q/=2;while(q%5===0)q/=5;return m.picked&&m.picked.slice(0,3)==='irr'&&q!==1?'loop':'stops';}
  if(/^-?\d+$/.test(d))return'whole';
  if(a==='irr-dec'||a==='irrational'||m.picked==='irr-dec')return'grow';
  if(a==='frac-rep'||/…|\.\.\./.test(d))return'loop';
  if(a==='frac-term'||/\./.test(d))return m.picked&&m.picked.slice(0,3)==='irr'?'grow':'stops';
  return'whole';
}
window.MissLog={kindOf:kindOf,add:function(m){
  if(!m||m.picked==null)return; // the clock ran out: not a mix-up
  var k=kindOf(m);st.miss[k]=(st.miss[k]||0)+1;
  if(st.miss[k]>=MISSES&&!st.fix){st.fix=k;st.miss[k]=0;}save();
}};

var css=document.createElement('style');css.textContent=[
'#splash-screen{background:#0d0d14;}#dh-bg,#dh-fg{position:absolute;left:0;pointer-events:none;}#dh-bg{top:0;z-index:0;}#dh-fg{z-index:1;}',
'#splash-screen.dh-hot{cursor:pointer;}',
'.dh-say{position:absolute;z-index:4;pointer-events:none;transform:translate(-50%,-100%);background:#fffbe8;color:#1b1330;border-radius:16px;padding:0.4em 0.8em;font-family:Syne,sans-serif;font-weight:700;font-size:min(3.2vh,2vw);line-height:1.2;text-align:center;max-width:44vw;width:max-content;box-shadow:0 4px 18px rgba(0,0,0,0.5);}',
'.dh-say:after{content:"";position:absolute;left:50%;bottom:-11px;margin-left:-10px;border:10px solid transparent;border-bottom:0;border-top:12px solid #fffbe8;}',
'.dh-say.low:after{display:none;}',
'#dh-les{position:fixed;z-index:3;background:none;border:0;padding:0;cursor:pointer;display:flex;align-items:flex-end;justify-content:center;font-family:Syne,sans-serif;font-weight:700;font-size:min(2.7vh,1.7vw);color:#ffe9b0;}#dh-les span{background:rgba(26,16,30,0.9);border:2px solid #b98a3e;border-radius:9px;padding:0.1em 0.6em;white-space:nowrap;}#dh-les:hover span,#dh-les.lit span{background:#ffd700;color:#14141f;}',
'#arcade-lb.arcade-lb{position:fixed;z-index:3;right:1.2vw;top:43vh;width:min(21vw,42vh);max-width:none;box-sizing:border-box;padding:1.4vh 0.9vw;background:linear-gradient(90deg,rgba(0,0,0,0.5),rgba(0,0,0,0.12)),repeating-linear-gradient(0deg,transparent 0 3.4vh,#191528 3.4vh 3.8vh),repeating-linear-gradient(90deg,#464068 0 5vw,#191528 5vw 5.3vw);border:0.7vh solid #57507f;border-radius:4px;box-shadow:0 0 3vh rgba(0,0,0,0.7);transform-origin:100% 50%;transform:perspective(60vw) rotateY(-32deg);transition:transform 0.35s,box-shadow 0.35s;}',
'#arcade-lb.arcade-lb:hover,#arcade-lb.arcade-lb.out{transform:perspective(60vw) translate(-1vw,-6vh) rotateY(0) scale(1.45);z-index:6;box-shadow:0 0 0 200vmax rgba(5,4,12,0.45),0 0 5vh rgba(255,180,80,0.5);}',
'#arcade-lb .arcade-lb-header{margin-bottom:1vh;}#arcade-lb .arcade-lb-title{font-size:min(1.7vh,0.86vw);white-space:nowrap;margin-bottom:1vh;color:#ffd98a;}#arcade-lb .lb-tabs{gap:0.35vw;}#arcade-lb .lb-tab{font-size:min(1.4vh,0.75vw);padding:0.4vh 0.45vw;color:#cfc9ea;border-color:#77709f;background:rgba(13,10,26,0.7);}#arcade-lb .lb-tab.active{background:#ffd700;color:#14141f;border-color:#ffd700;}',
'#arcade-lb #lb-cols{grid-template-columns:1fr;gap:0;background:rgba(10,8,20,0.78);border-radius:4px;padding:0.8vh 0.4vw;min-height:27vh;align-content:start;}#arcade-lb .arcade-row.rd2{grid-template-columns:2.6em 1fr 3em 2.2em 2.6em;font-size:min(1.55vh,0.8vw);padding:0.45vh 0.2vw;gap:0 0.3em;}#arcade-lb .arcade-empty{font-size:min(1.6vh,0.85vw);color:#b9b2d8;}',
'.dhx{position:fixed;inset:0;z-index:415;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3.6vh;padding:2vh 4vw;text-align:center;background:radial-gradient(ellipse at center,#2a1c3e,#0b0714);color:#f4f4fb;font-family:Syne,sans-serif;font-weight:700;user-select:none;-webkit-user-select:none;}',
'.dhx code{font-family:"Space Mono",monospace;font-size:0.95em;letter-spacing:-0.06em;white-space:nowrap;}.dhx .k{font-size:min(4vh,2.8vw);color:#ffb347;border:2px solid currentColor;border-radius:999px;padding:0.15em 1em;}',
'.dhx .q{font-size:min(9vh,5.6vw);line-height:1.15;max-width:90vw;}.dhx .r{font-size:min(6vh,3.9vw);line-height:1.2;max-width:86vw;min-height:2.4em;}.dhx .row{display:flex;gap:2vw;flex-wrap:wrap;justify-content:center;}',
'.dhx button{font:inherit;font-size:min(6.6vh,4.1vw);line-height:1.15;color:#fff;background:#2a2360;border:3px solid #7a6cff;border-radius:20px;padding:0.4em 0.9em;cursor:pointer;}.dhx button:hover,.dhx button:focus-visible{background:#43389a;outline:none;}.dhx button:disabled{cursor:default;opacity:0.45;}',
'.dhx button.yes{background:#167a52;border-color:#35e39d;opacity:1;}.dhx button.no{background:#7a2440;border-color:#ff8fae;opacity:1;}.dhx .go{background:#ffd700!important;border-color:#ffd700;color:#14141f;opacity:1;}',
'.dhx .sm{font-size:min(4vh,2.6vw);}.dhx .x{position:absolute;top:2vh;right:1.6vw;font-size:min(3.4vh,2.3vw);padding:0.3em 0.8em;border-color:#4a4a6c;background:none;color:#c9c9e2;}',
'.dhx .book{display:flex;background:#5b3318;border-radius:18px;padding:1.4vh 1vw;box-shadow:0 2vh 6vh rgba(0,0,0,0.7);animation:dhBook 0.45s ease-out;}@keyframes dhBook{from{transform:perspective(120vw) rotateX(50deg) scale(0.4);opacity:0;}}',
'.dhx .pg{width:min(40vw,84vh);min-height:58vh;background:linear-gradient(90deg,#f7ebc8,#fff8e2 60%,#e7d5a4);border-radius:10px 4px 4px 10px;padding:3vh 2vw;display:flex;flex-direction:column;justify-content:space-evenly;gap:2vh;}.dhx .pg+.pg{background:linear-gradient(270deg,#f7ebc8,#fff8e2 60%,#e7d5a4);border-radius:4px 10px 10px 4px;border-left:3px solid #b99a5e;}',
'.dhx .many .pg{padding:1.6vh 2vw;gap:0.6vh;min-height:66vh;}.dhx .many .pg button{font-size:min(4.4vh,2.7vw)!important;}',
'.dhx .pg button{background:none;border:0;border-bottom:3px solid #c9ab6d;border-radius:0;color:#3a2140;font-size:min(5.4vh,3.2vw);padding:0.3em 0.2em;}.dhx .pg button:not(:disabled):hover,.dhx .pg button:focus-visible{background:rgba(255,196,60,0.35);}.dhx .pg button:disabled{opacity:1;color:#8c7c86;}.dhx .pg small{display:block;font-size:0.6em;color:#8a5a2b;margin:0.15em 0;}'
].join('\n');document.head.appendChild(css);
// numbers in a sentence get the number font
function M(s){return s.replace(/[−√∛(]*\d(?:[\d,.\/)…]*[\d\/)…])?(?:(?: [×÷=] |\/)[−√∛(]*\d(?:[\d,.\/)…]*[\d\/)…])?)*/g,'<code>$&</code>');}
function shuffled(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
var over=null;
function screen(h){if(over)over.remove();over=document.createElement('div');over.className='dhx';over.innerHTML=h;document.body.appendChild(over);return over;}
function shut(){if(over)over.remove();over=null;}
function openFix(k,done){
  var F=FIX[k],pool=shuffled(F.qs),n=0,got=0;if(!F)return;
  function lesson(){return F.les&&window.NumberLesson&&window.NumberLesson.has&&window.NumberLesson.has(F.les);}
  function ask(){
    if(n===pool.length){pool=shuffled(F.qs);n=0;}
    var q=pool[n++],os=shuffled(q.o),c=screen('<button type="button" class="x">✕ Back</button><div class="k">Quick fix: '+F.t+' · '+got+' of 2</div><div class="q">'+M(q.q)+'</div><div class="row o">'+os.map(function(o,i){return'<button type="button" data-i="'+i+'">'+M(o[0])+'</button>';}).join('')+'</div><div class="r" style="color:#b9b9d6">Get 2 right and you’re ready to play.</div><div class="row b">'+(lesson()?'<button type="button" class="sm w">📖 Watch the lesson</button>':'')+'</div>');
    c.querySelector('.x').onclick=function(){shut();};
    if(lesson())c.querySelector('.w').onclick=function(){shut();window.NumberLesson.open(F.les,function(){n--;ask();},{again:true});};
    [].forEach.call(c.querySelectorAll('.o button'),function(b){b.onclick=function(){
      var o=os[+b.dataset.i],ok=o===q.o[0];if(ok)got++;
      [].forEach.call(c.querySelectorAll('.o button'),function(x){x.disabled=true;});b.classList.add(ok?'yes':'no');
      var r=c.querySelector('.r');r.style.color=ok?'#35e39d':'#ff9fb4';r.innerHTML=(ok?'Yes! ':'Not quite. ')+M(o[1]);
      c.querySelector('.k').textContent='Quick fix: '+F.t+' · '+got+' of 2';
      var g=document.createElement('button');g.type='button';g.className='go';g.textContent=got>=2?'All fixed! ▶':ok?'One more ▶':'Try another ▶';c.querySelector('.b').appendChild(g);
      g.onclick=function(){if(got<2)return ask();shut();if(done)done();};
    };});
  }
  ask();
}
function goFix(){var k=st.fix;if(!k)return;openFix(k,function(){st.fix=null;st.miss[k]=0;save();st.owe=Math.max(0,st.owe);if(window.NumberGallery)window.NumberGallery.refresh();cheer();});}
window.HomeGate.openFix=goFix;
var WHEN={twofive:2,squares:6,rootfrac:8,decroot:8,cuberoot:10,neither:14,negpow:18,rootmult:20,rootadd:22}; // the level to finish first
function shelf(){ // the open book: every lesson is a chapter
  if(window.HomeGate.fix)return goFix();
  var NL=window.NumberLesson,ls=NL.list(),half=Math.ceil(ls.length/2),many=ls.length>4;
  function page(a,n0){return'<div class="pg">'+a.map(function(l,i){var s=free||NL.seen(l.id);return'<button type="button" data-l="'+l.id+'"'+(s?'':' disabled')+'><small>Chapter '+(n0+i)+'</small>'+l.title+'<small>'+(s?'▶ Watch it again':'🔒 Complete level '+WHEN[l.id]+' to unlock')+'</small></button>';}).join('')+'</div>';}
  var c=screen('<button type="button" class="x">✕ Back</button><div class="q" style="font-size:min(7vh,4.6vw)">Book of lessons</div><div class="book'+(many?' many':'')+'">'+page(ls.slice(0,half),1)+page(ls.slice(half),half+1)+'</div>');
  c.querySelector('.x').onclick=shut;
  [].forEach.call(c.querySelectorAll('[data-l]'),function(b){b.onclick=function(){shut();NL.open(b.dataset.l,shelf,{again:true});};});
}
window.addEventListener('keydown',function(e){
  if(!over)return;e.stopImmediatePropagation(); // nothing behind this screen should hear the keys
  if(e.key==='Escape'){var x=over.querySelector('.x');if(x)x.click();}
  if((e.key===' '||e.key==='Enter')&&!(document.activeElement&&over.contains(document.activeElement))){e.preventDefault();var g=over.querySelector('.go');if(g&&!e.repeat)g.click();}
},true);

// ── 3. THE HALL ──
var bg=document.createElement('canvas'),fg=document.createElement('canvas'),bx=bg.getContext('2d'),fx=fg.getContext('2d'),wall=document.createElement('canvas');
bg.id='dh-bg';fg.id='dh-fg';stage.insertBefore(bg,stage.firstChild);stage.appendChild(fg);
var lb=document.createElement('button');lb.id='dh-les';lb.type='button';lb.innerHTML='<span>My lessons</span>';lb.onclick=function(e){e.stopPropagation();shelf();};stage.appendChild(lb);
var BOOK={x:0.2,y:0.8}; // where the pedestal stands
var W=0,H=0,R=1,FH=0,floorY=0,torches=[],Z=1; // FH = height of the dragon strip, Z = size of mama
function rnd(i){var v=Math.sin(i*127.1)*43758.5453;return v-Math.floor(v);}
function paintWall(){ // drawn once per size: bricks that fade into the dark, pillars, arches, a floor that runs away from you
  wall.width=bg.width;wall.height=bg.height;var c=wall.getContext('2d');c.setTransform(R,0,0,R,0,0);
  c.fillStyle='#0d0d14';c.fillRect(0,0,W,H);
  var bh=H/17,bw=bh*2.1,n=0;for(var y=0;y<floorY;y+=bh)for(var x=-(Math.round(y/bh)%2)*bw/2;x<W;x+=bw){n++;var near=Math.min(1,Math.abs(x+bw/2-W/2)/(W*0.5));c.fillStyle='rgba(120,108,190,'+(0.06+0.07*rnd(n)+0.08*near)+')';c.beginPath();c.roundRect(x+2,y+2,bw-4,bh-4,4);c.fill();c.fillStyle='rgba(190,180,255,'+(0.05+0.05*rnd(n+5))+')';c.fillRect(x+4,y+2,bw-8,2);c.fillRect(x+2,y+4,2,bh-8);c.fillStyle='rgba(0,0,0,0.34)';c.fillRect(x+4,y+bh-5,bw-8,3);c.fillRect(x+bw-5,y+4,3,bh-8);}
  // three deep archways
  [0.5,0.15,0.85].forEach(function(f,i){var aw=i?W*0.12:W*0.19,ax=W*f,at=H*(i?0.3:0.1);
    c.beginPath();c.moveTo(ax-aw,floorY);c.lineTo(ax-aw,at+aw);c.arc(ax,at+aw,aw,Math.PI,0);c.lineTo(ax+aw,floorY);c.closePath();var g=c.createLinearGradient(0,at,0,floorY);g.addColorStop(0,'#0a0913');g.addColorStop(1,'#1a1633');c.fillStyle=g;c.fill();
    c.lineWidth=Math.max(6,W*0.009);c.strokeStyle='rgba(120,106,190,0.28)';c.stroke();
    c.save();c.clip();c.lineWidth=Math.max(5,W*0.007);c.strokeStyle='rgba(0,0,0,0.5)';c.translate(W*0.006*(f<0.5?1:-1),W*0.006);c.stroke();
    if(i){c.fillStyle='rgba(190,200,255,0.5)';for(var s=0;s<14;s++){c.globalAlpha=0.25+rnd(s+i*20)*0.5;c.beginPath();c.arc(ax-aw+rnd(s*3+i)*aw*2,at+rnd(s*7+i)*(floorY-at)*0.62,0.7+rnd(s)*1.3,0,7);c.fill();}c.globalAlpha=1;
      c.fillStyle='#120f24';c.beginPath();c.moveTo(ax-aw,floorY);for(s=0;s<=6;s++)c.lineTo(ax-aw+s*aw/3,floorY-H*(0.05+0.09*rnd(s+i*9)));c.lineTo(ax+aw,floorY);c.fill();}
    c.restore();});
  // pillars with a lit side
  [0.012,0.3,0.7,0.988].forEach(function(f){var pw=W*0.028,px=W*f,g=c.createLinearGradient(px-pw,0,px+pw,0);g.addColorStop(0,'#1b1830');g.addColorStop(0.45,'#3d3764');g.addColorStop(1,'#14111f');c.fillStyle=g;c.fillRect(px-pw,0,pw*2,floorY);c.fillStyle='#2c2749';c.fillRect(px-pw*1.35,floorY-H*0.03,pw*2.7,H*0.03);c.fillRect(px-pw*1.35,0,pw*2.7,H*0.03);});
  // floor
  var g=c.createLinearGradient(0,floorY,0,H);g.addColorStop(0,'#17132b');g.addColorStop(1,'#332b57');c.fillStyle=g;c.fillRect(0,floorY,W,H-floorY);
  c.strokeStyle='rgba(12,9,24,0.65)';c.lineWidth=2;for(var i=-14;i<=14;i++){c.beginPath();c.moveTo(W/2+i*W*0.055,floorY);c.lineTo(W/2+i*W*0.14,H);c.stroke();}
  for(i=0;i<5;i++){var fy=floorY+(H-floorY)*Math.pow(i/5,1.6);c.beginPath();c.moveTo(0,fy);c.lineTo(W,fy);c.stroke();}
  // a rug
  c.beginPath();c.moveTo(W*0.3,floorY+(H-floorY)*0.16);c.lineTo(W*0.73,floorY+(H-floorY)*0.16);c.lineTo(W*0.8,floorY+(H-floorY)*0.66);c.lineTo(W*0.2,floorY+(H-floorY)*0.66);c.closePath();c.fillStyle='rgba(128,38,74,0.55)';c.fill();c.strokeStyle='rgba(255,205,90,0.5)';c.lineWidth=3;c.stroke();
  // torchlight that lies on the stones and on the floor
  c.save();c.globalCompositeOperation='lighter';[[0.3,0.5,0.2],[0.7,0.5,0.2],[0.012,0.58,0.24],[0.988,0.58,0.24]].forEach(function(q){var R0=W*q[2],g=c.createRadialGradient(W*q[0],H*q[1],5,W*q[0],H*q[1],R0);g.addColorStop(0,'rgba(255,140,50,0.34)');g.addColorStop(0.4,'rgba(220,90,40,0.13)');g.addColorStop(1,'rgba(200,80,40,0)');c.fillStyle=g;c.fillRect(W*q[0]-R0,H*q[1]-R0,2*R0,2*R0);
    c.save();c.translate(W*(0.5+(q[0]-0.5)*1.05),floorY+(H-floorY)*0.42);c.scale(1,0.26);g=c.createRadialGradient(0,0,5,0,0,W*0.17);g.addColorStop(0,'rgba(255,150,60,0.42)');g.addColorStop(1,'rgba(255,120,40,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,W*0.17,0,7);c.fill();c.restore();});c.restore();
  // the hall fades into the dark behind the words
  g=c.createRadialGradient(W/2,H*0.42,H*0.1,W/2,H*0.42,W*0.42);g.addColorStop(0,'rgba(13,13,20,0.8)');g.addColorStop(1,'rgba(13,13,20,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
  // the wall with the scores, running toward you on the right
  var A=[W*0.775,H*0.4],Bp=[W+4,H*0.27],C=[W+4,H*1.0],D=[W*0.775,H*0.835];c.beginPath();[A,Bp,C,D].forEach(function(p,i){i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]);});c.closePath();g=c.createLinearGradient(A[0],0,W,0);g.addColorStop(0,'#211c38');g.addColorStop(1,'#3a3359');c.fillStyle=g;c.fill();c.strokeStyle='rgba(10,8,20,0.8)';c.lineWidth=2.5;
  for(i=0;i<=11;i++){var k0=i/11,yl=A[1]+(D[1]-A[1])*k0,yr=Bp[1]+(C[1]-Bp[1])*k0;c.beginPath();c.moveTo(A[0],yl);c.lineTo(Bp[0],yr);c.stroke();if(i<11)for(var j=0;j<5;j++){var u=(j+(i%2)*0.5)/5;u=u*u*0.45+u*0.55;var x1=A[0]+(Bp[0]-A[0])*u,ya=yl+(yr-yl)*u,yb=A[1]+(D[1]-A[1])*(i+1)/11;yb+=(Bp[1]+(C[1]-Bp[1])*(i+1)/11-yb)*u;c.beginPath();c.moveTo(x1,ya);c.lineTo(x1,yb);c.stroke();}}
  for(j=0;j<4;j++){var u0=j/4,u1=u0+0.14,yt=function(u){return A[1]+(Bp[1]-A[1])*u;},xt=function(u){return A[0]+(Bp[0]-A[0])*u;},h0=H*(0.03+0.02*u0);c.beginPath();c.moveTo(xt(u0),yt(u0)+1);c.lineTo(xt(u0),yt(u0)-h0);c.lineTo(xt(u1),yt(u1)-h0);c.lineTo(xt(u1),yt(u1)+1);c.fillStyle='#332c50';c.fill();c.stroke();} // battlements
  // the pedestal
  var px=BOOK.x*W,py=BOOK.y*H,ps=H/768;c.fillStyle='rgba(0,0,0,0.35)';c.beginPath();c.ellipse(px,py,52*ps,10*ps,0,0,7);c.fill();[[46,0,12],[34,12,8],[22,20,64],[34,84,8],[44,92,10]].forEach(function(q){g=c.createLinearGradient(px-q[0]*ps,0,px+q[0]*ps,0);g.addColorStop(0,'#2c2746');g.addColorStop(0.4,'#847ab8');g.addColorStop(1,'#211c36');c.fillStyle=g;c.fillRect(px-q[0]*ps,py-(q[1]+q[2])*ps,2*q[0]*ps,q[2]*ps+0.5);});
  // the beam that holds the chimes
  g=c.createLinearGradient(0,0,0,16);g.addColorStop(0,'#8a6440');g.addColorStop(1,'#3b2816');c.fillStyle=g;c.fillRect(0,0,W,14);c.fillStyle='rgba(0,0,0,0.35)';c.fillRect(0,14,W,5);
  torches=[0.3,0.7].concat(W>700?[0.012,0.988]:[]).map(function(f,i){return{x:Math.max(W*0.02,Math.min(W*0.98,W*f)),y:i<2?H*0.52:H*0.6,s:Math.max(0.6,H/768),n:i*2.3};});
}
function size(){R=Math.min(window.devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;floorY=H*0.76;Z=Math.min(H/768*0.92,W/900);FH=Math.min(H,260*Z+H*0.24);
  bg.width=W*R;bg.height=H*R;bg.style.cssText='width:'+W+'px;height:'+H+'px';fg.width=W*R;fg.height=FH*R;fg.style.cssText='width:'+W+'px;height:'+FH+'px;top:'+(H-FH)+'px';
  var bs=H/768;lb.style.cssText='left:'+(BOOK.x*W-70*bs)+'px;top:'+(BOOK.y*H-172*bs)+'px;width:'+140*bs+'px;height:'+176*bs+'px';
  paintWall();bx.setTransform(1,0,0,1,0,0);bx.drawImage(wall,0,0);place();}
function drawTorches(t){
  torches.forEach(function(q){var r=210*q.s,fl=1+Math.sin(t*9+q.n)*0.06+Math.sin(t*23+q.n*3)*0.04,x0=Math.floor((q.x-r)*R),y0=Math.floor((q.y-r)*R),w=Math.ceil(2*r*R);
    bx.setTransform(1,0,0,1,0,0);bx.save();bx.beginPath();bx.rect(x0,y0,w,w);bx.clip();bx.drawImage(wall,0,0);bx.setTransform(R,0,0,R,0,0);
    var g=bx.createRadialGradient(q.x,q.y-22*q.s,4,q.x,q.y-22*q.s,r*0.86*fl);g.addColorStop(0,'rgba(255,190,90,0.5)');g.addColorStop(0.3,'rgba(255,150,50,0.2)');g.addColorStop(1,'rgba(255,140,40,0)');bx.fillStyle=g;bx.fillRect(q.x-r,q.y-r,2*r,2*r);
    bx.translate(q.x,q.y);bx.scale(q.s,q.s);bx.fillStyle='#5b3a1d';bx.beginPath();bx.moveTo(-6,-8);bx.lineTo(6,-8);bx.lineTo(3,34);bx.lineTo(-3,34);bx.fill();bx.fillStyle='#8d8aa5';bx.fillRect(-9,-12,18,6);bx.fillRect(-7,14,14,5);
    [['#ff7a1a',11,34],['#ffb52e',7.5,25],['#fff2a8',4,14]].forEach(function(f,i){var h=f[2]*fl*(1+Math.sin(t*(13+i*4)+q.n)*0.1),s=Math.sin(t*7+q.n+i)*3;bx.fillStyle=f[0];bx.beginPath();bx.moveTo(-f[1],-12);bx.quadraticCurveTo(-f[1]*1.1,-12-h*0.5,s,-12-h);bx.quadraticCurveTo(f[1]*1.1,-12-h*0.5,f[1],-12);bx.closePath();bx.fill();});
    bx.restore();});
}

// ── THE FAMILY ── everyone has a mood that lasts a moment, then picks another
var crew=[],eggs=[],bits=[],T=0,show=null,hotPal=null;
var NEST={x:0.105,y:0.945},SEAT={crystal:[-62,-4],midnight:[-24,-22],ember:[22,-22],gold:[60,-4],rainbow:[0,2]};
var LEFT=0.27,RIGHT=0.9; // where they walk
function foot(d){return H-H*0.07-d*H*0.08;} // d = 0 front .. 1 back
function place(){
  var old={};crew.forEach(function(a){old[a.id]=a;});
  crew=DP.list.filter(function(d){return d.id==='mama'||(DP.has(d.id)&&(free||DP.state.met[d.id]));}).map(function(d,i){
    var a=old[d.id]||{id:d.id,baby:d.baby,x:LEFT+(RIGHT-LEFT)*rnd(i+3),dir:i%2?1:-1,depth:d.baby?0.1+0.7*rnd(i+11):0.4,mood:'stand',left:0.5+i*0.4,step:0,lean:0,fire:0,hop:0};
    a.s=(d.baby?0.62:1)*Z;return a;});
  eggs=DP.list.filter(function(d){return d.baby&&!crew.some(function(a){return a.id===d.id;});}).map(function(d){var q=SEAT[d.id];return{id:d.id,x:NEST.x+q[0]*Z/W,y:NEST.y*H+q[1]*Z-14*Z,s:1.02*Z,crack:0,shake:0};});
}
function puff(x,y,kind,vx,vy,n){for(var i=0;i<(n||1);i++)bits.push({x:x,y:y,k:kind,vx:(vx||0)+(Math.random()-0.5)*(kind==='shell'?260:14),vy:(vy||0)-Math.random()*(kind==='shell'?260:16),t:0,r:Math.random()*6,z:Z});}
function choose(a){
  var o=Math.random(),mama=crew[0];a.goal=null;a.mate=null;a.then=null;
  if(a.x<LEFT-0.02||a.x>RIGHT+0.02){a.mood='walk';a.left=6;a.goal=0.4+Math.random()*0.4;return;}
  if(!a.baby&&eggs.length&&o<0.3){var e=eggs[Math.floor(Math.random()*eggs.length)],side=1;a.mood='walk';a.depth=0.15;a.goal=NEST.x+190*Z/W;a.left=16;a.then=function(){a.dir=-side;a.egg=e;a.mood='sniff';a.left=2.8;};return;}
  if(!a.baby&&crew.length>1&&o<0.55){var b=crew[1+Math.floor(Math.random()*(crew.length-1))];if(b.mood!=='hop'){var sd=a.x<b.x?-1:1;b.mood='sit';b.left=14;b.mate=a;a.mood='walk';a.left=12;a.depth=Math.max(b.depth,0.3);a.goal=Math.max(LEFT-0.02,Math.min(RIGHT,b.x+sd*92*Z/W));a.then=function(){a.dir=-sd;b.dir=sd;a.mood='cuddle';b.left=3.2;a.left=3;};return;}}
  if(o<0.66){a.mood='walk';a.goal=LEFT+Math.random()*(RIGHT-LEFT);a.left=9;}
  else if(o<0.77){a.mood='sit';a.left=2.5+Math.random()*3;}
  else if(o<0.86){a.mood='fire';a.left=1.7;}
  else if(o<0.94){a.mood='smoke';a.left=2.2;}
  else{a.mood='stand';a.left=1.2+Math.random()*1.5;}
}
function up(k,a,b){k=(k-a)/(b-a);return k<=0||k>=1?0:Math.sin(k*Math.PI);} // rises and falls between a and b
function go(k,a,b){k=Math.max(0,Math.min(1,(k-a)/(b-a)));return k*k*(3-2*k);}
var TRICK={ // k runs 0 to 1. Each dragon shows off in its own way.
  mama:function(k){return{lean:-1,fire:up(k,0.2,0.95)*1.25,y:-10*up(k,0.1,0.95)};},                                            // a huge flame at the ceiling
  crystal:function(k){return{y:-105*up(k,0.08,0.52),spin:-2*Math.PI*go(k,0.1,0.5),fire:up(k,0.6,1)};},                         // a backflip, then ice
  midnight:function(k){return{pose:'fly',y:-80*up(k,0,1),whip:k>0.15,fire:up(k,0.35,0.9),lean:0.3};},                          // flies up, cracks its tail, lightning
  ember:function(k){var a=go(k,0,0.72)*4*Math.PI;return{x:Math.sin(a)*46,y:(Math.cos(a)-1)*9-Math.abs(Math.sin(a*2))*14,face:Math.cos(a)>=0?1:-1,pose:'walk',step:k*420,lean:k>0.72?-1:0,fire:up(k,0.74,1)};}, // dances in circles
  gold:function(k){return{y:-34*Math.abs(Math.sin(go(k,0,0.6)*3*Math.PI)),face:k<0.6&&Math.floor(k*10)%2?-1:1,pose:k>0.6?'sit':'stand',fire:up(k,0.62,1)};},  // hops for joy, then coins
  rainbow:function(k){var a=go(k,0.05,0.62)*2*Math.PI;return{pose:'fly',x:Math.sin(a)*58,y:-(1-Math.cos(a))*48,spin:-a,fire:up(k,0.6,1)};}                     // a loop in the air, then a rainbow
};
function trick(a,k){return TRICK[a.id](k);}
function live(a,dt){
  a.left-=dt;a.fx=null;a.hop=Math.max(0,a.hop-dt*1.8);var lean=0,fire=0;
  if(a.mood==='walk'){
    var gap=(a.goal-a.x)*W,v=(a.baby?78:62)*Z;a.dir=gap>0?1:-1;
    if(Math.abs(gap)<4||a.left<=0){var f=Math.abs(gap)<4&&a.then;a.then=null;if(f)f();else choose(a);}
    else{var d=Math.min(Math.abs(gap),v*dt);a.x+=a.dir*d/W;a.step+=d/a.s;}
  }else{
    if(a.mood==='trick'){a.fx=trick(a,1-Math.max(0,a.left)/a.dur);lean=a.fx.lean||0;fire=a.fx.fire||0;}
    if(a.mood==='fire'){var p=1.7-a.left;lean=-1;fire=p>0.45&&p<1.35?Math.sin((p-0.45)/0.9*Math.PI):0;}
    if(a.mood==='sniff')lean=0.55+Math.sin(T*5)*0.05;
    if(a.mood==='cuddle'){lean=0.35+Math.sin(T*3)*0.08;if(Math.random()<dt*2.2&&a.m)puff(a.m.mx,a.m.my-20*Z,'heart',0,-30);}
    if(a.mood==='smoke'&&Math.random()<dt*9&&a.m)puff(a.m.mx,a.m.my-6*Z,'smoke',a.dir*26,-26);
    if(a.mood==='sniff'&&a.egg&&a.left<1.4&&a.left+dt>=1.4){a.egg.wob=0.8;puff(W*a.egg.x,a.egg.y-66*Z,'heart',0,-34);}
    if(a.left<=0)choose(a);
  }
  a.lean+=(lean-a.lean)*Math.min(1,dt*6);a.fire=fire;
}
function hatchNext(){ // an egg that is ready opens in front of the student
  if(show||free)return;var id=DP.list.map(function(d){return d.id;}).filter(function(k){return k!=='mama'&&DP.has(k)&&!DP.state.met[k];})[0];if(!id)return;
  var e=eggs.filter(function(q){return q.id===id;})[0];if(!e)return;show={e:e,t:0};
  var m=crew[0],away=0.5;m.mood='walk';m.goal=away;m.left=12;m.then=function(){m.dir=away>e.x?-1:1;m.mood='stand';m.left=3;}; // mama makes room and turns to watch
}
function runShow(dt){
  if(!show)return;var e=show.e;show.t+=dt;e.shake=show.t<2.4?0.4+0.6*Math.abs(Math.sin(show.t*3)):0;e.crack=Math.min(1,Math.max(0,(show.t-0.6)/1.6));
  if(show.t>2.5){
    DP.state.met[e.id]=1;DP.save();puff(W*e.x,e.y-34*Z,'shell',0,-120,14);puff(W*e.x,e.y-50*Z,'star',0,-60,8);place();
    var a=crew.filter(function(q){return q.id===e.id;})[0];show=null;if(!a)return;a.x=e.x;a.depth=0.05;a.mood='walk';a.goal=0.3;a.left=9;a.hop=1;a.then=function(){a.mood='trick';a.left=a.dur=2.4;};
    [0,2,4,7].forEach(function(d,i){setTimeout(function(){window.DigitSong.note(d,0.3);},i*110);});
    say(a,name(e.id)+' hatched!',4);setTimeout(hatchNext,5200);
  }
}
function name(id){return DP.list.filter(function(d){return d.id===id;})[0].name;}
function cheer(){crew.forEach(function(a,i){setTimeout(function(){a.hop=1;puff(W*a.x,foot(a.depth)-120*a.s,'heart',0,-30,2);},i*120);});}
var bubble=null;
function say(a,text,sec){
  if(bubble)bubble.el.remove();var el=document.createElement('div');el.className='dh-say';el.innerHTML=M(text);stage.appendChild(el);bubble={el:el,a:a,left:sec||3.5};putBubble();
}
function putBubble(){var a=bubble.a,egg=!a.mood,x=W*a.x,y=egg?a.y-76*a.s-8:foot(a.depth)-160*a.s,w=bubble.el.offsetWidth/2+8;bubble.el.style.left=Math.max(w,Math.min(W-w,x))+'px';bubble.el.style.top=y+'px';}
function drawFamily(){
  fx.setTransform(1,0,0,1,0,0);fx.clearRect(0,0,fg.width,fg.height);fx.setTransform(R,0,0,R,0,-(H-FH)*R);
  drawBook();
  var cur=DP.current().id,all=crew.map(function(a){return{y:foot(a.depth),a:a};}).sort(function(p,q){return p.y-q.y;});
  all.forEach(function(o){
    var a=o.a,f=a.fx||{},y=o.y-Math.sin(a.hop*Math.PI)*46*Z+(f.y||0)*a.s,x=W*a.x+(f.x||0)*a.s;
    if(a.id===cur||a===hotPal){fx.strokeStyle=a.id===cur?'rgba(255,215,0,0.85)':'rgba(255,255,255,0.8)';fx.lineWidth=3;fx.beginPath();fx.ellipse(W*a.x,o.y,74*a.s,13*a.s,0,0,7);fx.stroke();}
    a.m=DP.draw(fx,{x:x,y:y,s:a.s,face:a.dir*(f.face||1),t:T+a.depth*7,skin:a.id,pose:f.pose||(a.mood==='walk'?'walk':a.mood==='sit'||a.mood==='cuddle'?'sit':'stand'),step:f.step==null?a.step:f.step,lean:a.lean,fire:a.fire,spin:f.spin||0,whip:f.whip,air:!!f.y,mouth:a.hop>0?0.7:a.mood==='smoke'?0.12:0});
    if(a===hotPal){var px=Math.max(14,H*0.024);fx.font='700 '+px+'px Syne,sans-serif';fx.textAlign='center';fx.textBaseline='bottom';var t=a.id===cur?name(a.id):'Choose this dragon';fx.lineWidth=5;fx.lineJoin='round';fx.strokeStyle='rgba(13,10,26,0.9)';fx.strokeText(t,W*a.x,y-148*a.s);fx.fillStyle=a.id===cur?'#ffd700':'#fff';fx.fillText(t,W*a.x,y-148*a.s);}
  });
  drawNest();
  bits.forEach(function(b){var k=b.t/(b.k==='shell'?1:1.7);fx.save();fx.globalAlpha=Math.max(0,1-k)*(b.k==='smoke'?0.5:1);fx.translate(b.x,b.y);fx.scale(b.z,b.z);
    if(b.k==='smoke'){fx.fillStyle='#cfcbe6';fx.beginPath();fx.arc(0,0,4+k*13,0,7);fx.fill();}
    else if(b.k==='heart'){fx.fillStyle='#ff6f9c';fx.scale(1.3,1.3);fx.beginPath();fx.moveTo(0,7);fx.bezierCurveTo(-14,-3,-6,-13,0,-5);fx.bezierCurveTo(6,-13,14,-3,0,7);fx.fill();}
    else if(b.k==='star'){fx.fillStyle='#ffe98a';fx.beginPath();for(var i=0;i<8;i++){var r=i%2?3:9;fx.lineTo(Math.cos(i*0.785)*r,Math.sin(i*0.785)*r);}fx.fill();}
    else{fx.rotate(b.r+b.t*5);fx.fillStyle='#e9f6ff';fx.beginPath();fx.moveTo(-7,4);fx.lineTo(0,-8);fx.lineTo(8,5);fx.fill();}
    fx.restore();});
}
function twigs(x,y,w,h,from,to,n,seed){for(var i=0;i<n;i++){var a=from+(to-from)*(i+rnd(seed+i)*0.7)/n,r=0.9+0.16*rnd(seed+i*3),px=x+Math.cos(a)*w*r,py=y+Math.sin(a)*h*r,b=a+Math.PI/2+(rnd(seed+i*7)-0.5)*0.9,l=(20+18*rnd(seed+i*5))*Z;fx.strokeStyle=['#6b4a26','#8a6436','#a67c48','#573a1c'][i%4];fx.lineWidth=(4+3*rnd(i+seed))*Z;fx.lineCap='round';fx.beginPath();fx.moveTo(px-Math.cos(b)*l,py-Math.sin(b)*l*0.45);fx.lineTo(px+Math.cos(b)*l,py+Math.sin(b)*l*0.45);var lw=fx.lineWidth,co=fx.strokeStyle;fx.strokeStyle='rgba(20,10,4,0.75)';fx.lineWidth=lw+3*Z;fx.save();fx.translate(1.5*Z,2.5*Z);fx.stroke();fx.restore();fx.strokeStyle=co;fx.lineWidth=lw;fx.stroke();fx.save();fx.translate(-0.8*Z,-1.3*Z);fx.strokeStyle='rgba(255,214,150,0.5)';fx.lineWidth=lw*0.3;fx.stroke();fx.restore();}}
function drawNest(){
  var x=W*NEST.x,y=H*NEST.y,w=112*Z,h=26*Z;fx.fillStyle='rgba(0,0,0,0.4)';fx.beginPath();fx.ellipse(x,y+10*Z,w*1.2,h*1.05,0,0,7);fx.fill();
  twigs(x,y-12*Z,w,h,Math.PI,2*Math.PI,20,5);var ng=fx.createRadialGradient(x,y-4*Z,w*0.1,x,y-8*Z,w);ng.addColorStop(0,'#120a04');ng.addColorStop(0.7,'#3a2410');ng.addColorStop(1,'#6b4820');fx.fillStyle=ng;fx.beginPath();fx.ellipse(x,y-8*Z,w*0.98,h*0.92,0,0,7);fx.fill();
  eggs.slice().sort(function(a,b){return a.y-b.y;}).forEach(function(e){if(e.wob>0)e.wob-=0.016;var p=eggPart(e.id);DP.egg(fx,e.id,W*e.x,e.y+(e===hotEgg?-6*Z:0),e.s,T,show&&show.e===e?e.crack:p<1?p*0.85:0,Math.max(e.shake,e.wob||0),true);});
  twigs(x,y-4*Z,w,h,0.05,Math.PI-0.05,26,40);twigs(x,y+5*Z,w*0.94,h*0.9,0.2,Math.PI-0.2,18,90);
}
function eggPart(id){ // how close an egg is, 0 to 1
  var G=window.NumberGallery;if(!G)return 0;if(id==='crystal')return G.first();if(id==='gold')return Object.keys(DP.state.gems||{}).length/3;if(id==='rainbow')return G.all();
  if(id==='midnight')return Math.min(1,levels()/12);var l=window.NumberLesson?window.NumberLesson.list().filter(function(q){return!q.top;}):[];return l.filter(function(q){return window.NumberLesson.seen(q.id);}).length/(l.length||1);
}
function eggSays(id){var d=DP.list.filter(function(q){return q.id===id;})[0],p=eggPart(id),n={crystal:12,gold:3,midnight:12}[id]||(id==='ember'&&window.NumberLesson?window.NumberLesson.list().filter(function(q){return!q.top;}).length:0);return d.how+(n?' ('+Math.round(p*n)+' of '+n+(id==='midnight'?' levels':'')+')':'')+' to hatch this egg.';}
function drawBook(){ // an open book over the pedestal. It glows when there is a quick fix inside.
  var x=BOOK.x*W,s=H/768,y=BOOK.y*H-116*s,lit=!!window.HomeGate.fix,g,bl=Math.min(1,boost),r=(lit?95+14*Math.sin(T*4)+60*bl:46)*s;
  g=fx.createRadialGradient(x,y-8*s,4,x,y-8*s,r);g.addColorStop(0,lit?'rgba(255,215,60,'+(0.75+0.25*bl)+')':'rgba(255,220,140,0.28)');g.addColorStop(1,'rgba(255,190,60,0)');fx.fillStyle=g;fx.beginPath();fx.arc(x,y-8*s,r,0,7);fx.fill();
  fx.save();fx.translate(x,y+Math.sin(T*1.6)*3*s);fx.scale(s*(1.12+(lit?0.06*Math.sin(T*4)+0.14*bl:0)),s*(1.12+(lit?0.06*Math.sin(T*4)+0.14*bl:0)));fx.lineJoin='round';
  // the leather cover, a stack of pages with thickness, then two curved pages lit from above
  var q=fx.createLinearGradient(0,-24,0,34);q.addColorStop(0,'#a8442f');q.addColorStop(1,'#4a160e');fx.fillStyle=q;fx.beginPath();fx.moveTo(-60,-20);fx.lineTo(0,-8);fx.lineTo(60,-20);fx.lineTo(67,15);fx.quadraticCurveTo(66,20,60,20);fx.lineTo(8,33);fx.quadraticCurveTo(0,37,-8,33);fx.lineTo(-60,20);fx.quadraticCurveTo(-66,20,-67,15);fx.closePath();fx.fill();fx.strokeStyle='rgba(255,190,130,0.55)';fx.lineWidth=1.4;fx.stroke();
  for(var i=5;i>=1;i--)[-1,1].forEach(function(z){fx.fillStyle=i%2?'#d8c08a':'#b89a60';fx.beginPath();fx.moveTo(0,-13+i*2.2);fx.quadraticCurveTo(z*24,-32+i*2.2,z*50,-23+i*2);fx.lineTo(z*(55+i*0.7),5+i*2.2);fx.quadraticCurveTo(z*26,-4+i*2.4,0,16+i*2.6);fx.closePath();fx.fill();});
  [-1,1].forEach(function(z){q=fx.createLinearGradient(0,0,z*56,0);q.addColorStop(0,'#a98a58');q.addColorStop(0.16,'#ecd9a6');q.addColorStop(0.45,'#fffbe9');q.addColorStop(1,z<0?'#f6e6b8':'#d9c08a');fx.fillStyle=q;fx.beginPath();fx.moveTo(0,-13);fx.quadraticCurveTo(z*24,-32,z*50,-23);fx.lineTo(z*55,5);fx.quadraticCurveTo(z*26,-4,0,16);fx.closePath();fx.fill();fx.strokeStyle='rgba(120,84,40,0.7)';fx.lineWidth=1.3;for(var i=0;i<3;i++){fx.beginPath();fx.moveTo(z*12,-9+i*7);fx.quadraticCurveTo(z*26,-19+i*7.5,z*45,-14+i*7);fx.stroke();}});
  fx.fillStyle='#d8283f';fx.beginPath();fx.moveTo(-3,14);fx.lineTo(4,14);fx.lineTo(5,46);fx.lineTo(1,40);fx.lineTo(-4,46);fx.closePath();fx.fill();
  fx.restore();
  if(lit){fx.save();fx.translate(x,y-(64+10*Math.abs(Math.sin(T*3.4)))*s);fx.scale(s*1.25,s*1.25);fx.fillStyle='#ffd700';fx.strokeStyle='#14141f';fx.lineWidth=3;fx.beginPath();fx.moveTo(0,20);fx.lineTo(18,0);fx.lineTo(7,0);fx.lineTo(7,-22);fx.lineTo(-7,-22);fx.lineTo(-7,0);fx.lineTo(-18,0);fx.closePath();fx.stroke();fx.fill();fx.restore();}
  if(lb.classList.contains('lit')!==lit){lb.classList.toggle('lit',lit);lb.firstChild.textContent=lit?'Quick fix':'My lessons';}
}
function progress(){return window.NumberGallery?window.NumberGallery.first():0;} // 0-1, how many of the first 12 are awake
function tick(dt){
  T+=dt;boost=Math.max(0,boost-dt);crew.forEach(function(a){live(a,dt);});runShow(dt);
  bits=bits.filter(function(b){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.k==='shell')b.vy+=520*dt;return b.t<(b.k==='shell'?1:1.7);});
  if(bubble){bubble.left-=dt;if(bubble.left<=0){bubble.el.remove();bubble=null;}else putBubble();}
}
function visible(){return!splash.classList.contains('hidden')&&!document.hidden&&!document.querySelector('.ngs,.dhx,#number-lesson,#rd3x');}
var last=0,odd=0,manual=false,wasShown=false;
function loop(t){
  if(!visible()){last=t;if(splash.classList.contains('hidden'))wasShown=false;return setTimeout(function(){requestAnimationFrame(loop);},200);}
  if(!wasShown){wasShown=true;setTimeout(hatchNext,900);}
  if(!manual&&(++odd%2===0||t-last>30)){tick(Math.min(0.05,(t-last)/1000||0));last=t;drawTorches(T);drawFamily();} // 30 pictures a second is plenty here
  requestAnimationFrame(loop);
}
function palAt(x,y){var best=null;crew.forEach(function(a){var px=W*a.x,py=foot(a.depth);if(Math.abs(x-px)<62*a.s+6&&y>py-128*a.s&&y<py+8)if(!best||(a.baby&&!best.baby)||(a.baby===best.baby&&a.depth<best.depth))best=a;});return best;}
function eggAt(x,y){return eggs.filter(function(e){return Math.abs(x-W*e.x)<30*e.s&&y>e.y-70*e.s&&y<e.y+16*Z;}).sort(function(a,b){return b.y-a.y;})[0];}
var hotEgg=null;
function blocked(e){return!!e.target.closest('.title-box,.arcade-lb,button,.title-menu,#title-menu');}
splash.addEventListener('pointermove',function(e){var no=blocked(e);hotPal=no?null:palAt(e.clientX,e.clientY);hotEgg=no||hotPal?null:eggAt(e.clientX,e.clientY);splash.classList.toggle('dh-hot',!!hotPal||!!hotEgg);});
splash.addEventListener('click',function(e){
  if(blocked(e))return;var a=palAt(e.clientX,e.clientY),g=a?null:eggAt(e.clientX,e.clientY);if(!a&&!g)return;e.stopPropagation();
  if(g){g.wob=0.7;return say(g,eggSays(g.id),4);}
  DP.pick(a.id);a.then=null;a.mood='trick';a.left=a.dur=2.4;[0,2,4].forEach(function(d,i){setTimeout(function(){window.DigitSong.note(d+DP.list.map(function(q){return q.id;}).indexOf(a.id),0.22);},i*90);});
},true);
window.addEventListener('resize',size);
var wallEl=document.getElementById('arcade-lb');wallEl.addEventListener('click',function(e){e.stopPropagation();if(!e.target.closest('.lb-tab'))wallEl.classList.toggle('out');});wallEl.addEventListener('pointerleave',function(){wallEl.classList.remove('out');}); // a tap brings the scores out too
DP.onHatch(function(){if(visible())setTimeout(hatchNext,300);});
window.DragonHome={visible:visible,hatchNext:hatchNext,cheer:cheer,say:function(t,s){say(crew[0],t,s);}};
window.__home={get crew(){return crew;},get eggs(){return eggs;},FIX:FIX,state:st,openFix:openFix,shelf:shelf,tick:function(s){manual=true;for(var i=0;i<s*60;i++)tick(1/60);drawTorches(T);drawFamily();},auto:function(){manual=false;},mood:function(i,m,l){crew[i].mood=m;crew[i].left=l;}};
size();requestAnimationFrame(loop);
var f=P.get('fix');if(FIX[f])setTimeout(function(){openFix(f);},400);
})();
