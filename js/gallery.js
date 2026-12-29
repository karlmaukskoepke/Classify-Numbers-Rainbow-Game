/* GALLERY: the hanging numbers on the opening screen. TEST ONLY: on with ?rd5=1&gallery=1.
   Every number starts gray and silent. Tap it, guess, watch its animation, read its fact: then it gets its colors and its sound for good.
   Two numbers wake up, then a round is played, then two more (window.HomeGate, js/home.js). New strings arrive as lessons and tiers are finished.
   Each digit has its own note, so 1/8 stops, 1/7 loops, √7 never settles.
   Test helpers: &fresh=1 forgets everything, &awake=all shows the full collection in color. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('gallery')!=='1'||!window.__rd3||!window.DigitSong||!window.HomeGate)return;
var splash=document.getElementById('splash-screen'),garland=document.getElementById('garland');
if(!splash||!garland)return;

// ── THE COLLECTION ── s = when it arrives: '' from the start, a lesson id, or 'tier1'. Any 12 awake crack the first egg. les = tap replays that lesson.
var ITEMS=[ // no roots before tier 2 (Karl, 12/29). dg = its digits when explain.js can't work them out, np = no picture before the how-to page
  {l:'7',a:'whole'},
  {l:'3/4',a:'frac-term'},
  {l:'1/8',a:'frac-term'},
  {l:'3.14',a:'frac-term'},
  {l:'1/3',a:'frac-rep',long:1},
  {l:'1/7',a:'frac-rep',long:1},
  {l:'5/11',a:'frac-rep',long:1},
  {l:'0.121212…',tag:'0.12…',a:'frac-rep',long:1,num:{display:'0.121212…',frac:'4/33',dec:'0.121212121212',repeat:'12',cat:'frac-rep',answer:'frac-rep'}},
  {l:'0.1010010001…',tag:'0.101…',a:'irr-dec',long:1},
  {l:'0.313113111…',tag:'0.313…',a:'irr-dec',long:1},
  {l:'0.1221221122111…',tag:'0.1221…',a:'irr-dec',long:1},
  {l:'π',a:'irr-dec',long:1},
  {l:'3/8',a:'frac-term',s:'twofive',les:'twofive'},
  {l:'22/7',a:'frac-rep',s:'tier1'},
  {l:'√49',a:'whole',s:'squares',les:'squares'},
  {l:'√5',a:'irr-sqrt',long:1,s:'squares'},
  {l:'√7',a:'irr-sqrt',long:1,s:'squares'},
  {l:'√11',a:'irr-sqrt',long:1,s:'squares'},
  {l:'√(4/9)',a:'frac-rep',s:'rootfrac',les:'rootfrac'},
  {l:'√(1/4)',a:'frac-term',s:'rootfrac'},
  {l:'√(2/3)',a:'irr-sqrt',s:'rootfrac'},
  {l:'√1.69',a:'frac-term',s:'decroot',les:'decroot',dg:{head:'1.3',loop:'',more:false}},
  {l:'√0.09',a:'frac-term',s:'decroot',np:1,dg:{head:'0.3',loop:'',more:false}},
  {l:'√0.9',a:'irr-sqrt',s:'decroot',np:1,dg:{head:'0.948683298050513799599668063329815560115866',loop:'',more:true}},
  {l:'∛27',a:'whole',s:'cuberoot',les:'cuberoot'},
  {l:'∛−8',a:'whole',s:'cuberoot'},
  {l:'∛16',a:'irr-sqrt',s:'cuberoot'},
  {l:'√−4',a:'neither',s:'neither',les:'neither'},
  {l:'−√4',a:'whole',s:'neither'},
  {l:'5/0',a:'neither',s:'neither',les:'neither'},
  {l:'0/5',a:'whole',s:'neither'}
];
// ── HOW TO SEE IT ── the page after each picture: the math, line by line. [a|b] = a fraction, √{…} = a root.
// m = the line, m0 = the line before its question is answered, n = the note beside it (two notes point at the top and the bottom), q = the question, right choice first, w = why the others miss
var LOW={n:'Already in lowest terms'};
var HOW={
  '0.121212…':{r:[{m:'0.12 12 12…',n:'Cut it after every 2.'},{m0:'12, 12, 12…',m:'12, 12, 12…',n:'12 every time',q:'Is it the same block every time?',o:['Yes','No'],w:['','Look at the blocks: 12, 12, 12…']},{m:'0.1212… = [4|33]',n:'Try it: 4 ÷ 33'}],e:'One block repeats forever, so it’s a fraction.'},
  '0.313113111…':{r:[{m:'0.31 311 3111…',n:'Cut it before every 3.'},{m0:'31, 311, 3111…',m:'31, 311, 3111…',n:'One more 1 each time',q:'Is it the same block every time?',o:['No','Yes'],w:['','Count the 1s in each block.']}],e:'It never stops, and no block repeats.'},
  '0.1221221122111…':{r:[{m:'0.1 221 2211 22111…',n:'Cut it before every 22.'},{m0:'221, 2211, 22111…',m:'221, 2211, 22111…',n:'One more 1 each time',q:'It starts like 122 repeats. Does it?',o:['No','Yes'],w:['','Count the 1s in each block.']}],e:'It never stops, and no block repeats.'},
  '√0.09':{r:[{m0:'0.09 = [?|100]',m:'0.09 = [9|100]',n:'9 hundredths',q:'0.09 is how many hundredths?',o:['9','90','0.9'],w:['','90 hundredths is 0.9.','0.09 ends in the hundredths place.']},{m:'√{[9|100]} = [√{9}|√{100}]',n:['9 is a perfect square','100 is a perfect square']},{m:'[3|10] = 0.3',n:'0.3 × 0.3 = 0.09'}],e:'It’s a fraction.'},
  '√0.9':{r:[{m0:'0.9 = [?|100]',m:'0.9 = [90|100]',n:'90 hundredths',q:'0.9 is how many hundredths?',o:['90','9','900'],w:['','9 hundredths is 0.09.','900 hundredths is 9.']},{m:'√{[90|100]} = [√{90}|√{100}]',n:['90 is not a perfect square','100 is a perfect square']}],e:'It never stops, and no block repeats.',tip:'It’s not 0.3, because 0.3 × 0.3 = 0.09.'},
  '7':{r:[{m0:'7 = [7|?]',m:'7 = [7|1]',n:'Any whole number can go over 1.',q:'What goes under the 7?',o:['1','7','0'],w:['','7/7 is just 1.','You can’t divide by 0.']}],e:'It’s a fraction.'},
  '0.1010010001…':{r:[{m:'0.1 01 001 0001…',n:'Cut it after every 1.'},{m0:'1, 01, 001, 0001…',m:'1, 01, 001, 0001…',n:'One more 0 each time',q:'Is it the same block every time?',o:['No','Yes'],w:['','Count the 0s in each block.']}],e:'It never stops, and no block repeats.'},
  'π':{r:[{m:'3.14 = [314|100]',n:'Close to π, but not π'},{m:'[22|7] = 3.1428…',n:'Close to π, but not π'},{m0:'π = 3.1415…',m:'π = 3.1415…',n:'No fraction lands on it.',q:'Does any fraction land on π exactly?',o:['No','Yes'],w:['','Mathematicians proved that none of them do.']}],e:'It never stops, and no block repeats.'},
  '√(4/9)':{r:[Object.assign({m:'[4|9]'},LOW),{m:'√{[4|9]} = [√{4}|√{9}]',n:['4 is a perfect square','9 is a perfect square']},{m:'[√{4}|√{9}] = [2|3]'}],e:'Both are perfect squares, so it’s a fraction.'},
  '√(1/4)':{r:[Object.assign({m:'[1|4]'},LOW),{m:'√{[1|4]} = [√{1}|√{4}]',n:['1 is a perfect square','4 is a perfect square'],q:'Which ones are perfect squares?',o:['Both','Only 1','Only 4'],w:['','2 × 2 = 4, so 4 is one too.','1 × 1 = 1, so 1 is one too.']},{m:'[√{1}|√{4}] = [1|2]'}],e:'Both are perfect squares, so it’s a fraction.'},
  '√(2/3)':{r:[Object.assign({m:'[2|3]'},LOW),{m:'√{[2|3]} = [√{2}|√{3}]',n:['2 is not a perfect square','3 is not a perfect square'],q:'Which ones are perfect squares?',o:['Neither one','Only 2','Only 3'],w:['','1 × 1 = 1 and 2 × 2 = 4. Nothing lands on 2.','1 × 1 = 1 and 2 × 2 = 4. Nothing lands on 3.']}],e:'In lowest terms, the top and the bottom both have to be perfect squares.',tip:'Why simplify first? √{[2|8]} = √{[1|4]} = [1|2]'},
  '3.14':{r:[{m0:'3.14 = [314|?]',m:'3.14 = [314|100]',n:'2 decimal places, so hundredths',q:'What goes on the bottom?',o:['100','10','1000'],w:['','314/10 = 31.4','314/1000 = 0.314']}],e:'It stops, so it’s a fraction.'},
  '∛27':{r:[{m:'3 × 3 × 3 = 27',n:'27 is a perfect cube.'},{m:'∛{27} = 3 = [3|1]'}],e:'It’s a fraction.'},
  '∛−8':{r:[{m0:'−2 × −2 × −2 = ?',m:'−2 × −2 × −2 = −8',n:'Three negatives make a negative.',q:'What does it make?',o:['−8','8','−6'],w:['','−2 × −2 = 4. Then 4 × −2 is negative.','That’s adding. This is multiplying.']},{m:'∛{−8} = −2 = [−2|1]'}],e:'It’s a fraction.'},
  '√−4':{r:[{m:'2 × 2 = 4',n:'Not −4'},{m:'−2 × −2 = 4',n:'Not −4'},{m:'? × ? = −4',n:'Nothing works.'}],e:'Not rational. Not irrational. Not a real number.',k:'not real'},
  '−√4':{r:[{m0:'√{4} = ?',m:'√{4} = 2',n:'Find the root first.',q:'What is √4?',o:['2','−2','16'],w:['','The √ sign asks for the positive root.','4 × 4 = 16. Go the other way: ? × ? = 4.']},{m:'−√{4} = −2 = [−2|1]',n:'Then make it negative.'}],e:'It’s a fraction.'},
  '5/0':{r:[{m:'[10|5] = 2',n:'because 5 × 2 = 10'},{m:'[5|0] = ?',n:'0 × ? = 5. Nothing works.'}],e:'Not rational. Not irrational. Not a real number.',k:'undefined'},
  '0/5':{r:[{m0:'5 × ? = 0',m:'5 × 0 = 0',n:'So 0/5 = 0.',q:'5 times what makes 0?',o:['0','5','1'],w:['','5 × 5 = 25','5 × 1 = 5']},{m:'[0|5] = 0 = [0|1]'}],e:'It’s a fraction.',tip:'Flip it and it breaks: [5|0] is undefined.'}
};
function X(s){ // [a|b] and √{…} into tall fractions and roots
  for(var i=0;i<4;i++)s=s.replace(/([√∛])\{([^{}\[\]]*)\}/g,function(m,r,x){return'<span class="rt"><svg viewBox="0 0 40 100" preserveAspectRatio="none"><path d="M2 60 L12 53 L23 96 L40 3" fill="none" stroke="currentColor" stroke-width="6" vector-effect="non-scaling-stroke"/></svg>'+(r==='∛'?'<sup>3</sup>':'')+'<span>'+x+'</span></span>';}).replace(/\[([^{}\[\]|]*)\|([^{}\[\]|]*)\]/g,'<span class="fr"><b>$1</b><b>$2</b></span>');
  return s;
}
function name(l){return X(l.replace(/√\((\d+)\/(\d+)\)/,'√{[$1|$2]}').replace(/^(\d+)\/(\d+)$/,'[$1|$2]').replace(/([√∛])([−\d.]+)$/,'$1{$2}'));}
var COL={whole:'#4fb4f0','frac-term':'#2ecc8e','frac-rep':'#a596ff','irr-sqrt':'#ff9f43','irr-dec':'#ff7f9d',neither:'#dfe4ff'};
var ORDER=['1/3','π','0.121212…','0.1221221122111…','1/7','0.1010010001…','3.14','0.313113111…','5/11','1/8','3/4','7','√5','√7','√11','√0.09','√0.9']; // look-alikes wake up together
var G=window.HomeGate;

// digits of one number: head (before any loop), loop (the repeating block), more = goes on forever
function digitsOf(it){
  if(it.dg)return it.dg;var d;
  if(it.a==='neither')d={head:'',loop:'',more:false};
  else{
    var p=__rd3.plan(numOf(it));
    if(it.a.slice(0,3)==='irr'){var s='';
      if(it.l==='0.1010010001…'){s='0.';for(var k=0;s.length<90;k++)s+='0'.repeat(k)+'1';}else s=p.digits||numOf(it).dec;
      if(s.indexOf('.')<0)s=s[0]+'.'+s.slice(1);d={head:s.slice(0,90),loop:'',more:true};}
    else d={head:(p.neg?'−':'')+p.ip+(p.pre||p.block?'.'+p.pre:''),loop:p.block,more:!!p.block};
  }
  return it.dg=d;
}
function numOf(it){return it.num||(__rd3.findNum(it.l)&&!/[∛(]|^−√|^0\//.test(it.l)?__rd3.findNum(it.l):{display:it.l,dec:'',cat:it.a,answer:it.a});}
function charAt(d,i){return i<d.head.length?d.head[i]:d.loop?d.loop[(i-d.head.length)%d.loop.length]:'';}

// ── SAVED ── behind load/save, so it can move to a signed-in account later (and skins can read it)
var KEY='gallery-awake';
window.GalleryProgress=window.GalleryProgress||{ // {'1/7':1, ...}
  load:function(){try{return JSON.parse(localStorage.getItem(KEY))||{};}catch(e){return{};}},
  save:function(o){try{localStorage.setItem(KEY,JSON.stringify(o));}catch(e){}}
};
if(P.get('fresh')==='1')window.GalleryProgress.save({});
var ALL=P.get('awake')==='all',awake=window.GalleryProgress.load();
if(awake['0.101001…']){awake['0.1010010001…']=1;delete awake['0.101001…'];window.GalleryProgress.save(awake);} // its old, shorter name
if(awake['√2']){awake['√5']=1;delete awake['√2'];window.GalleryProgress.save(awake);} // √5 took the place of √2 on 12/29
function lessonSeen(id){return!!(window.NumberLesson&&window.NumberLesson.seen(id));}
function tiers(){try{return Object.keys(window.RoundProgress.load()||{}).length;}catch(e){return 0;}}
var LATEST={tier1:6,twofive:6,squares:12,rootfrac:12,decroot:12,cuberoot:12,neither:18}; // a new kind hangs up with its lesson, and at the latest after this many levels
function here(it){return ALL||!it.s||G.levels()>=LATEST[it.s]||(it.s!=='tier1'&&lessonSeen(it.s));}
function lit(it){return ALL||(it.les?lessonSeen(it.les):!!awake[it.l]);}
function awakeCount(){return shown().filter(lit).length;}
function shown(){return ITEMS.filter(here);}
function sleepers(){return shown().filter(function(it){return!lit(it)&&!it.les;});}
function locked(){return G.due();}
function next2(){if(!G.toWake())return[];var z=sleepers(),o=ORDER.map(function(l){return z.filter(function(i){return i.l===l;})[0];}).filter(Boolean);return o.concat(z.filter(function(i){return o.indexOf(i)<0;})).slice(0,G.toWake());}

// ── SOUND ── songs and notes come from js/song.js. On until the button is pressed.
var DS=window.DigitSong,lastRing=0;
function note(d,vol){DS.note(d,vol);}
function setSound(on){DS.setOn(on);if(on)[0,2,4,5].forEach(function(d,i){setTimeout(function(){note(d,0.25);},150+i*110);});}
function showSound(on){sBtn.innerHTML=on?'🔊 Sound is on':'🔇 Turn on sound';sBtn.classList.toggle('on',on);sBtn.classList.remove('ask');}

// ── LOOK ──
var css=document.createElement('style');css.textContent=[
'#garland{display:none!important;}#ng{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;}',
'#splash-screen.ng-hot{cursor:pointer;}',
'.splash-billboard .billboard-arrow{display:none;}.splash-billboard .billboard-text{font-size:min(3vh,1.9vw)!important;letter-spacing:0.01em;text-transform:none;color:#e4e4f4;line-height:1.3;margin:0;background:rgba(13,13,20,0.85);border-radius:10px;padding:0.1em 0.7em;}',
'.title-click-hint{font-size:min(2.8vh,1.7vw)!important;letter-spacing:0.02em!important;text-transform:none!important;color:#ffd700!important;font-weight:700;}',
'.title-click-hint.ng-bump{animation:ngBump 1.6s!important;}@keyframes ngBump{10%,70%{background:#fff3a0;color:#14141f;transform:scale(1.25);}}','.title-click-hint.go{display:inline-block;font-size:min(5.4vh,3.3vw)!important;color:#14141f!important;background:linear-gradient(#fff3a0,#ffd700 45%,#f0a800)!important;border-radius:999px;padding:0.22em 1.3em;margin-top:0.35em;cursor:pointer;box-shadow:0 0.14em 0 #a86f00,0 0 0 0 rgba(255,215,0,0.8);animation:ngGo 1.25s ease-in-out infinite!important;}.title-click-hint.go:hover{filter:brightness(1.1);}@keyframes ngGo{50%{transform:scale(1.1);box-shadow:0 0.14em 0 #a86f00,0 0 0.9em 0.45em rgba(255,215,0,0.55);}}','.ng-no{animation:ngNo 0.4s;}@keyframes ngNo{20%,60%{transform:translateX(-9px);}40%,80%{transform:translateX(9px);}}',
'#ng-sound{position:fixed;right:1.4vw;bottom:1.6vh;z-index:3;font-family:Syne,sans-serif;font-weight:700;font-size:min(3vh,1.9vw);color:#fff;background:#1d1a3c;border:3px solid #7a6cff;border-radius:14px;padding:0.35em 0.8em;cursor:pointer;}',
'#ng-sound.on{border-color:#35e39d;}#ng-sound.ask{animation:ngAsk 0.9s ease-in-out infinite;}@keyframes ngAsk{50%{background:#ffd700;color:#14141f;border-color:#ffd700;}}',
'#ng-count{position:fixed;right:22vw;bottom:1.6vh;z-index:3;pointer-events:none;font-family:"Space Mono",monospace;font-weight:700;font-size:min(3vh,1.8vw);color:#e4e4f4;background:rgba(13,13,20,0.85);border-radius:12px;padding:0.3em 0.7em;}',
'.ngs{position:fixed;inset:0;z-index:410;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4vh;padding:2vh 4vw;text-align:center;background:radial-gradient(ellipse at center,#18143a,#06050f);color:#f4f4fb;font-family:Syne,sans-serif;font-weight:700;user-select:none;-webkit-user-select:none;}',
'.ngs .n{font-family:"Space Mono",monospace;font-weight:700;font-size:min(23vh,14vw);line-height:1.05;}.ngs .q{font-size:min(6.6vh,4.4vw);}',
'.ngs .row{display:flex;gap:2vw;flex-wrap:wrap;justify-content:center;}.ngs button{font:inherit;font-size:min(6.4vh,4vw);color:#fff;background:#2a2360;border:3px solid #7a6cff;border-radius:20px;padding:0.4em 1em;cursor:pointer;}.ngs button:hover,.ngs button:focus-visible{background:#43389a;outline:none;}',
'.ngs .y{background:#ffd700!important;border-color:#ffd700;color:#14141f;}.ngs .x{position:absolute;top:2vh;right:1.6vw;font-size:min(3.4vh,2.3vw);padding:0.3em 0.8em;border-color:#4a4a6c;background:none;color:#c9c9e2;}',
'.ngs code{font-family:"Space Mono",monospace;font-size:0.94em;letter-spacing:-0.06em;white-space:nowrap;}',
'.ngs:has(.hr){gap:2.6vh;}.ngs .hh{display:flex;gap:1.2em;align-items:center;font-size:min(4.4vh,2.9vw);}.ngs .hh>span:first-child{color:#ffd700;border:2px solid currentColor;border-radius:999px;padding:0.1em 0.9em;}',
'.ngs .off{visibility:hidden;animation:none!important;}.ngs .hz{display:grid;align-items:center;justify-items:center;}.ngs .hz>*{grid-area:1/1;}.ngs .hr{display:flex;flex-direction:column;gap:2vh;align-items:center;}.ngs .hl{display:flex;align-items:center;gap:2.2vw;animation:hwIn 0.35s ease-out;}.ngs .hl.hit .t{animation:hwIn 0.35s ease-out;}@keyframes hwIn{from{opacity:0;transform:translateY(14px);}}',
'.ngs .m{font-family:"Space Mono",monospace;font-size:calc(var(--z,1)*min(8.6vh,5vw));letter-spacing:-0.05em;line-height:1.1;white-space:nowrap;display:flex;align-items:center;gap:0.25em;white-space:pre;}.ngs .t{max-width:34vw;font-size:min(4.4vh,2.7vw);color:#ffd700;text-align:left;line-height:1.15;display:flex;flex-direction:column;justify-content:space-around;align-self:stretch;}.ngs .t:empty{display:none;}.ngs .t .ok{color:#35e39d;white-space:nowrap;}.ngs .t .no{color:#ff9f43;white-space:nowrap;}.ngs .he>div{font-size:0.88em;}',
'.ngs .fr{display:inline-flex;flex-direction:column;align-items:stretch;vertical-align:middle;line-height:1.12;margin:0 0.08em;}.ngs .fr b{padding:0.04em 0.16em;color:#6cb2ff;font-weight:700;display:flex;justify-content:center;}.ngs .fr b+b{border-top:0.07em solid #f4f4fb;color:#ff7a7e;}',
'.ngs .rt{display:inline-flex;vertical-align:middle;position:relative;align-items:stretch;}.ngs .rt svg{width:0.5em;height:auto;min-height:100%;flex:none;overflow:visible;}.ngs .rt>span{border-top:0.07em solid currentColor;padding:0.06em 0.08em 0;display:flex;align-items:center;}.ngs .rt sup{position:absolute;left:-0.12em;top:-0.1em;font-size:0.42em;line-height:1;}',
'.ngs .hq{font-size:min(5.6vh,3.6vw);display:flex;flex-direction:column;gap:2vh;align-items:center;}.ngs .hq button{font-size:0.95em;padding:0.25em 0.9em;}.ngs .hq button:disabled{opacity:0.5;border-color:#ff8fae;background:#5a2036;}.ngs .hq .w{min-height:1.2em;font-size:0.8em;color:#ff9fb4;}',
'.ngs .he{font-size:min(5vh,3.1vw);line-height:1.2;max-width:94vw;animation:hwIn 0.35s ease-out;}.ngs .he b{font-family:Orbitron,sans-serif;font-size:1.7em;text-transform:uppercase;letter-spacing:0.03em;}.ngs .he small{display:flex;justify-content:center;align-items:center;gap:0.35em;font-size:0.78em;color:#b9b9d6;margin-top:1.4vh;}.ngs .hb button{font-size:min(5vh,3.2vw);}.ngs .hb .ls{border-color:#4a4a6c;background:none;}'
].join('\n');document.head.appendChild(css);
var stage=splash.querySelector('.splash-stage'),cv=document.createElement('canvas'),cx=cv.getContext('2d');cv.id='ng';stage.insertBefore(cv,stage.firstChild);
var sBtn=document.createElement('button');sBtn.id='ng-sound';sBtn.type='button';sBtn.innerHTML='🔇 Turn on sound';stage.appendChild(sBtn);sBtn.onclick=function(e){e.stopPropagation();setSound(!DS.on);};DS.onChange(showSound);showSound(DS.on);
var cnt=document.createElement('div');cnt.id='ng-count';stage.appendChild(cnt);
var hint=splash.querySelector('.title-click-hint'),bill=splash.querySelector('.billboard-text'),box=document.getElementById('title-box');
var glow=[];
hint.addEventListener('click',function(e){if(!hint.classList.contains('go')||locked())return;e.stopPropagation();window.startGame();}); // the big button skips the menu
function words(){
  var n=G.toWake(),a=awakeCount(),all=shown().length,z=sleepers().length;glow=next2();
  var shutUp=!!(G.fix||n);hint.textContent=G.fix?'🔒 Open the glowing book for a quick fix':n?'🔒 Wake up the '+(n===1?'':n+' ')+'glowing number'+(n===1?'':'s')+' to play':'▶ PLAY';hint.classList.toggle('go',!shutUp);
  bill.style.display=shutUp?'none':'';bill.textContent=shutUp?'':G.canWake()&&z?'You can wake up more numbers':z?'Finish level '+G.nextLevel()+' to wake up 2 more':all<ITEMS.length?'More numbers arrive as you play':'Every number is awake!';
  cnt.textContent=a+' of '+all+' awake';
}

// ── THE STRINGS ── each is a rope: a rail point, a name tag, then beads
var W=0,H=0,B=26,ropes=[],waves=[],mouse={x:-999,y:-999,vx:0,vy:0,t:0},hot=null,T=0;
function layout(){ // short numbers over the title, long ones down the sides, look-alikes next to each other
  var list=shown(),n=list.length,half=W*0.235,side=W/2-half;
  var long=list.filter(function(i){return digitsOf(i).more;}),short=list.filter(function(i){return long.indexOf(i)<0;}),spots=[]; // {it, x, gap, c: over the title}
  function row(items,x0,x1,c){var g=(x1-x0)/items.length;items.forEach(function(it,i){spots.push({it:it,x:x0+g*(i+0.5),gap:g,c:c});});}
  if(side<150)row(short.slice(0,short.length>>1).concat(long,short.slice(short.length>>1)),4,W-4,true); // a phone: everything hangs over the title
  else{
    var mid=short.slice(0,Math.max(3,Math.floor(2*half/Math.max(44,W/28)))),extra=short.slice(mid.length),left=[],right=[];
    for(var i=0;i<long.length;i+=2){var to=left.length<=right.length?left:right;to.push.apply(to,long.slice(i,i+2));}
    extra.forEach(function(x){(left.length<=right.length?left:right).push(x);});
    row(left,8,W/2-half,false);row(mid,W/2-half,W/2+half,true);row(right.reverse(),W/2+half,W-8,false);
  }
  var tight=Math.min.apply(null,spots.map(function(q){return q.gap;}));B=Math.max(12,Math.min(tight*0.62,H/31,34));
  var midTop=H*0.2,gap=B+3,row1=Math.min(34,H*0.05),row2=row1+Math.max(24,Math.min(30,B+4));
  B0=B;ropes=spots.map(function(q,i){
    var it=q.it,tagY=i%2?row2:row1,x=q.x,lay=[1,2,0][(i>>1)%3],far=[1,0.84,0.7][lay],room=q.c?midTop:x>W/2?H*0.42:H*0.6,max=Math.max(3,Math.floor((room-tagY-26*far-B)/(gap*far))),d=digitsOf(it);
    if(d.more)max-=1;var beads=[],len=d.more?Math.min(max,40):d.head.length;
    for(var k=0;k<len;k++)beads.push(charAt(d,k));
    if(it.a==='neither')beads=['x'];
    return{it:it,x0:x,gap:q.gap,tagY:tagY,beads:beads,d:d,light:[0.7,1.35,1,1.5][i%4],lay:lay,k:far,pop:0,nodes:null,tune:null,lit:lit(it)};
  });
  ropes.forEach(function(r){var B=B0*r.k; // node 0 = rail, 1 = tag, then beads, then 3 fading dots
    var N=[{x:r.x0,y:4,l:0}];N.push({x:r.x0,y:r.tagY,l:r.tagY-4});
    r.beads.forEach(function(ch,k){var dot=ch==='.',sz=dot?B*0.42:B,prev=k?N[N.length-1].r*2:0;N.push({x:r.x0+(Math.random()-0.5)*6,y:r.tagY+10+k*2,ch:ch,r:sz/2,l:k?(prev+sz)/2+2:18+sz/2});});
    if(r.d.more)[0.3,0.24,0.18].forEach(function(q){var p=N[N.length-1].r;N.push({x:r.x0,y:N[N.length-1].y+2,ell:q,r:B*q/2,l:p+B*q/2+3});});
    N.forEach(function(p){p.px=p.x;p.py=p.y;p.f=0;});r.nodes=N;
  });
}
function size(){var r=Math.min(window.devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*r;cv.height=H*r;cx.setTransform(r,0,0,r,0,0);sprites={};words();layout();}
function ringBead(r,p,v){if(!r.lit||!/\d/.test(p.ch||''))return;p.f=Math.min(1,0.4+v/300);var now=performance.now();if(now-lastRing<28)return;lastRing=now;note(+p.ch,Math.min(0.3,0.05+v/1100));}
var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches?0.25:1;
function step(dt){
  T+=dt;waves=waves.filter(function(w){w.t+=dt;return w.t<1.3;});
  var ms=Math.min(1,Math.hypot(mouse.vx,mouse.vy)/1500);mouse.vx*=0.93;mouse.vy*=0.93;
  ropes.forEach(function(r,ri){
    for(var i=1;i<r.nodes.length;i++){var p=r.nodes[i],vx=(p.x-p.px)*0.9965,vy=(p.y-p.py)*0.9965;
      // a slow breeze that travels across the screen
      var ax=calm*(Math.sin(T*0.7-r.x0*0.004+p.y*0.002)*34+Math.sin(T*1.7+r.x0*0.011)*14),ay=1500;
      if(ms>0.02){var dx=p.x-mouse.x,dy=p.y-mouse.y,g=Math.exp(-(dx*dx+dy*dy)/(2*110*110));ax+=mouse.vx*g*2.4;ay+=mouse.vy*g*0.65;}
      for(var k=0;k<waves.length;k++){var w=waves[k],ex=p.x-w.x,ey=p.y-w.y,d=Math.hypot(ex,ey)||1,q=(d-w.t*1100)/110;if(q*q<6){var s=2300*(w.s||1)*Math.exp(-q*q-d/650);ax+=ex/d*s;ay+=ey/d*s*0.5;}}
      ax*=r.light;p.px=p.x;p.py=p.y;p.x+=vx+ax*dt*dt;p.y+=vy+ay*dt*dt;
      if(p.f>0)p.f=Math.max(0,p.f-dt*2.6);
    }
  });
  for(var it=0;it<5;it++)ropes.forEach(function(r){var N=r.nodes;for(var i=1;i<N.length;i++){var a=N[i-1],b=N[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||0.01;if(d<=b.l)continue;var e=(d-b.l)/d;if(i===1){b.x-=dx*e;b.y-=dy*e;}else{b.x-=dx*e*0.55;b.y-=dy*e*0.55;a.x+=dx*e*0.45;a.y+=dy*e*0.45;}}});
  // beads of neighbors knock into each other
  for(var ri=0;ri<ropes.length;ri++)for(var o=1;o<6&&ri+o<ropes.length;o++){var A=ropes[ri],Z=ropes[ri+o];if(A.lay!==Z.lay)continue; // only strings that hang equally deep
    for(var i=2;i<A.nodes.length;i++){var a=A.nodes[i];for(var j=2;j<Z.nodes.length;j++){var b=Z.nodes[j],m=a.r+b.r,dx=b.x-a.x;if(dx>m||dx<-m)continue;var dy=b.y-a.y;if(dy>m||dy<-m)continue;var d=Math.hypot(dx,dy);if(d>=m||d<0.01)continue;
      var nx=dx/d,ny=dy/d,v=(((a.x-a.px)-(b.x-b.px))*nx+((a.y-a.py)-(b.y-b.py))*ny)/dt,e=(m-d)/2;
      a.x-=nx*e;a.y-=ny*e;b.x+=nx*e;b.y+=ny*e;
      if(v>45&&T-(a.h||0)>0.16&&T-(b.h||0)>0.16){a.h=b.h=T;ringBead(A,a,v);ringBead(Z,b,v);hits++;}
    }}}
}
var hits=0;

// ── DRAWING ──
var sprites={};
var B0=20;
function bead(ch,on){var B=B0; // a glossy round bead, drawn once and reused
  var k=ch+on;if(sprites[k])return sprites[k];var R=B/2,s=document.createElement('canvas'),z=3;s.width=s.height=Math.ceil((B+4)*z);var c=s.getContext('2d');c.scale(z,z);c.translate(R+2,R+2);
  var dig=/\d/.test(ch),col=on?(dig?DC[+ch]:'#e9e9f6'):'#53536a';
  c.beginPath();c.arc(0,0,R,0,7);c.fillStyle=col;c.fill();
  var g=c.createRadialGradient(-R*0.35,-R*0.45,R*0.1,0,0,R*1.05);g.addColorStop(0,on?'rgba(255,255,255,0.55)':'rgba(255,255,255,0.18)');g.addColorStop(0.45,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,0.42)');c.fillStyle=g;c.fill();
  c.font='700 '+B*0.7+'px "Space Mono",monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle=on?'#101018':'#b9b9cc';c.fillText(ch,0,B*0.04);
  return sprites[k]=s;
}
// depth: three rows. The far ones are smaller, dimmer and shift less when the mouse moves. The one under the mouse comes forward.
function place(r){var x=((mouse.x<0?W/2:mouse.x)/W-0.5)*-[30,15,5][r.lay];r.ox=(r.ox||0)+(x-(r.ox||0))*0.12;var lo=r.nodes[r.nodes.length-1].y+B0,z=1+r.pop*(Math.max(1,Math.min(1.95/r.k,(H*0.84-r.tagY)/(lo-r.tagY)))-1);return{x:r.ox*(1-r.pop),z:z,cx:Math.max(60,Math.min(W-60,r.x0)),cy:r.tagY};}
function draw(){
  cx.clearRect(0,0,W,H);var base=cx.getTransform();
  ropes.forEach(function(r){var on=r===hot||r.tune&&r.pop>0.5?1:0;r.pop+=(on-r.pop)*0.16;if(r.pop<0.004)r.pop=0;});
  ropes.slice().sort(function(a,b){return a.pop-b.pop||b.lay-a.lay;}).forEach(function(r){
    var B=B0*r.k,A=r.pop+(1-r.pop)*[1,0.78,0.56][r.lay],v=place(r);if(!r.lit&&glow.indexOf(r.it)>=0)A=1;
    cx.setTransform(base);cx.translate(v.x+r.x0+(v.cx-r.x0)*r.pop,v.cy);cx.scale(v.z,v.z);cx.translate(-r.x0,-r.tagY);
    if(r.pop>0.02){cx.globalAlpha=0.75*r.pop;cx.fillStyle='#0b0818';var lo=r.nodes[r.nodes.length-1];cx.beginPath();cx.roundRect(r.x0-B*2.1,r.tagY-B,B*4.2,Math.max(B*3,lo.y-r.tagY+B*2.4),B);cx.fill();}
    cx.globalAlpha=A;
    var N=r.nodes,on=r.lit,col=on?COL[r.it.a]:'#8b8ba6',last=N.length-1,wake=!on&&glow.indexOf(r.it)>=0;
    cx.lineWidth=2;cx.lineJoin='round';cx.strokeStyle=on?'#8d86c9':'#44445c';cx.beginPath();cx.moveTo(N[0].x,N[0].y);
    for(var i=1;i<last;i++)cx.quadraticCurveTo(N[i].x,N[i].y,(N[i].x+N[i+1].x)/2,(N[i].y+N[i+1].y)/2);cx.lineTo(N[last].x,N[last].y);cx.stroke();
    if(wake&&r.pop<0.3){var lo2=N[last],pu=0.5+0.5*Math.sin(T*4.2),hy=(r.tagY+lo2.y)/2,hr=Math.max(70,(lo2.y-r.tagY)*0.75)*(1+0.12*pu);cx.save();cx.translate(r.x0,hy);cx.scale(0.62,1);var hg=cx.createRadialGradient(0,0,4,0,0,hr);hg.addColorStop(0,'rgba(255,215,0,'+(0.34+0.3*pu)+')');hg.addColorStop(1,'rgba(255,190,0,0)');cx.fillStyle=hg;cx.beginPath();cx.arc(0,0,hr,0,7);cx.fill();cx.restore();
      cx.save();cx.translate(lo2.x,lo2.y+B0*0.9+10+pu*9);cx.fillStyle='#ffd700';cx.strokeStyle='#14141f';cx.lineWidth=3;cx.beginPath();cx.moveTo(0,0);cx.lineTo(B0*0.75,B0*0.8);cx.lineTo(B0*0.28,B0*0.8);cx.lineTo(B0*0.28,B0*1.7);cx.lineTo(-B0*0.28,B0*1.7);cx.lineTo(-B0*0.28,B0*0.8);cx.lineTo(-B0*0.75,B0*0.8);cx.closePath();cx.stroke();cx.fill();cx.restore();}
    if(hot===r||wake){cx.save();cx.lineCap='round';cx.lineWidth=B+10;cx.strokeStyle=wake?'rgba(255,215,0,'+Math.min(0.85,0.24+0.12*Math.sin(T*4)+0.5*Math.min(1,G.boost))+')':'rgba(255,255,255,0)';cx.beginPath();for(i=2;i<N.length;i++)cx.lineTo(N[i].x,N[i].y);cx.lineTo(N[last].x,N[last].y+0.1);cx.stroke();cx.restore();}
    for(i=2;i<N.length;i++){var p=N[i];
      if(p.f>0){cx.globalAlpha=A*p.f*0.75;cx.beginPath();cx.arc(p.x,p.y,p.r*(1.3+0.5*p.f),0,7);cx.fillStyle='#fff';cx.fill();cx.globalAlpha=A;}
      if(p.ell){cx.globalAlpha=A*(0.35+p.ell*2);cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fillStyle=col;cx.fill();cx.globalAlpha=A;}
      else if(p.ch==='.'){cx.beginPath();cx.arc(p.x,p.y,p.r,0,7);cx.fillStyle=on?'#ffd700':'#77778e';cx.fill();}
      else if(p.ch==='x'){cx.save();cx.setLineDash([4,4]);cx.lineWidth=3;cx.strokeStyle=col;cx.beginPath();cx.arc(p.x,p.y,p.r-2,0,7);cx.fillStyle='#0d0d14';cx.fill();cx.stroke();cx.restore();}
      else{var s=bead(p.ch,on),q=(B+4*r.k)*(1+0.18*p.f);cx.drawImage(s,p.x-q/2,p.y-q/2,q,q);}
    }
    // the name tag
    var t=N[1],px=Math.max(9,Math.min(22,B*0.8,(r.gap*1.7-12)/((r.it.tag||r.it.l).length*0.6)));cx.font='700 '+px+'px "Space Mono",monospace';var w=cx.measureText(r.it.tag||r.it.l).width+12;
    cx.beginPath();cx.roundRect(t.x-w/2,t.y-px*0.72,w,px*1.44,7);cx.fillStyle='#14141f';cx.fill();cx.lineWidth=2;cx.strokeStyle=wake?'#ffd700':col;cx.stroke();cx.fillStyle=on?col:'#d0d0e2';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(r.it.tag||r.it.l,t.x,t.y+1);
  });
  cx.setTransform(base);
  drops.forEach(function(q){cx.globalAlpha=Math.max(0,1-q.t/1.1);cx.drawImage(bead(q.ch,true),q.x-B/2,q.y-B/2,B,B);cx.globalAlpha=1;});
}

// ── SONGS ── each note lights its bead. A repeating song jumps back up to the start of its block; a never-ending one keeps dropping new digits off the end.
var drops=[];
function playTune(r){
  stopTune();if(!r||!r.lit)return;
  if(r.it.a==='neither'){r.nodes[2].f=1;r.tune=DS.play({kind:'neither'},{onEnd:function(){r.tune=null;}});return;}
  var n=r.beads.length,at=[],i;for(i=0;i<n;i++)if(/\d/.test(r.beads[i]))at.push(i); // which bead each note belongs to
  if(r.beads[0]==='0'&&n>1)at.shift();
  var song=DS.songOf(numOf(r.it)),L=song.rep.length,pre=song.pre.length,full=L?Math.max(1,Math.floor((at.length-pre)/L))*L:0;
  r.tune=DS.play(song,{onNote:function(ch,k){
    if(L&&k>=pre)k=pre+(k-pre)%full;
    if(k<at.length)r.nodes[at[k]+2].f=1;else{var e=r.nodes[r.nodes.length-1];drops.push({ch:ch,x:e.x,y:e.y+B*0.6,t:0,v:40});}
  },onEnd:function(){r.tune=null;}});
}
function stopTune(){ropes.forEach(function(r){if(r.tune){r.tune.stop();r.tune=null;}});}

// ── RUNNING ── only while the opening screen shows and nothing covers it
var last=0,acc=0,manual=false;
function running(){return!splash.classList.contains('hidden')&&!document.querySelector('.ngs,.dhx,#number-lesson,#rd3x')&&!document.hidden;}
function loop(t){
  if(!running()){last=t;return setTimeout(function(){requestAnimationFrame(loop);},200);}
  if(!manual){var dt=Math.min(0.04,(t-last)/1000||0);last=t;acc+=dt;while(acc>=1/120){step(1/120);acc-=1/120;}
    drops=drops.filter(function(q){q.t+=dt;q.v+=700*dt;q.y+=q.v*dt;return q.t<1.1;});draw();}
  requestAnimationFrame(loop);
}
function under(x,y){ // the one in front wins, and it keeps the mouse while the mouse is still on it
  var best=null,bd=1e9;ropes.forEach(function(r){var v=place(r),X=(x-v.x-r.x0-(v.cx-r.x0)*r.pop)/v.z+r.x0,Y=(y-v.cy)/v.z+r.tagY,B=B0*r.k;
    r.nodes.forEach(function(p,i){if(!i)return;var tag=i===1,d=tag?Math.max(Math.abs(X-p.x)*0.55,Math.abs(Y-p.y)):Math.hypot(X-p.x,Y-p.y);d=d/(r===hot?2.2:1)+r.lay*2;if(d<Math.max(B*0.75,r===hot?18:13)&&d<bd){bd=d;best=r;}});});return best;}
function free(e){return!e.target.closest('.title-box,.arcade-lb,button,.title-menu');}
splash.addEventListener('pointermove',function(e){
  var t=performance.now(),dt=Math.max(8,t-mouse.t)/1000;
  if(dt<0.12){mouse.vx+=((e.clientX-mouse.x)/dt-mouse.vx)*0.4;mouse.vy+=((e.clientY-mouse.y)/dt-mouse.vy)*0.4;var m=Math.hypot(mouse.vx,mouse.vy);if(m>1900){mouse.vx*=1900/m;mouse.vy*=1900/m;}}
  mouse.x=e.clientX;mouse.y=e.clientY;mouse.t=t;
  var h=free(e)?under(e.clientX,e.clientY):null;
  if(h!==hot){hot=h;splash.classList.toggle('ng-hot',!!h);if(h&&h.lit&&e.pointerType!=='touch'){if(!h.tune)playTune(h);}else if(!h)stopTune();}
});
splash.addEventListener('pointerleave',function(){hot=null;splash.classList.remove('ng-hot');stopTune();});
splash.addEventListener('click',function(e){
  if(!free(e)||titleMenuOpen)return;var r=under(e.clientX,e.clientY);
  if(r)return tell(r.it);
  waves.push({x:e.clientX,y:e.clientY,t:0});
});
window.addEventListener('resize',size);
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',function(){sprites={};});

// ── ONE NUMBER'S STORY ── guess → its animation → its fact. Awake numbers skip the guess.
var card=null;
// numbers in a sentence get the number font
function M(s){return s.replace(/[−√∛(]*\d(?:[\d,.\/)…]*[\d\/)…])?(?:(?: [×÷=] |\/)[−√∛(]*\d(?:[\d,.\/)…]*[\d\/)…])?)*/g,'<code>$&</code>');}
function screen(html){if(card)card.remove();card=document.createElement('div');card.className='ngs';card.innerHTML=html;document.body.appendChild(card);return card;}
function shut(){if(card)card.remove();card=null;}
function tell(it){
  stopTune();hot=null;mouse.vx=mouse.vy=0;
  if(it.les&&!lit(it)&&window.NumberLesson)return window.NumberLesson.open(it.les,function(){},{again:true});
  if(it.les)return fact(it,null);
  if(lit(it))return picture(it,null);
  if(!G.canWake())return window.DragonHome.say('Shh, '+it.l+' is asleep. Finish level '+G.nextLevel()+' to wake it up!',4);
  var three=lessonSeen('neither')||ALL,c=screen('<button type="button" class="x">✕ Back</button><div class="n">'+name(it.l)+'</div><div class="q">What’s your guess?</div><div class="row"><button type="button" data-g="rational">Rational</button><button type="button" data-g="irrational">Irrational</button>'+(three?'<button type="button" data-g="neither">Neither</button>':'')+'</div>');
  c.querySelector('.x').onclick=shut;
  [].forEach.call(c.querySelectorAll('[data-g]'),function(b){b.onclick=function(){picture(it,b.dataset.g);};});
}
function picture(it,guess){shut();if(it.np)return fact(it,guess);window.__rd3.open(numOf(it),'learn',function(){fact(it,guess);});}
function shuffled(a){return a.map(function(x){return[Math.random(),x];}).sort(function(p,q){return p[0]-q[0];}).map(function(x){return x[1];});}
function fact(it,guess){ // how to see it: one line at a time. The first time, one line waits for an answer.
  var irr=it.a.slice(0,3)==='irr',kind=irr?'irrational':'rational',fresh=!lit(it),h=HOW[it.l];DS.stop();
  if(fresh){awake[it.l]=1;window.GalleryProgress.save(awake);G.woke();hatch();}
  var g=guess?(guess===kind?'<span style="color:#35e39d">You called it!</span>':'<span style="color:#ff9fb4">You said '+guess+'.</span>'):'';
  function finish(){
    var was=ropes.filter(function(r){return r.it===it;})[0];shut();
    if(was&&fresh){was.lit=true;words();if(!DS.on)sBtn.classList.add('ask');last=performance.now();setTimeout(function(){waves.push({x:was.x0,y:was.tagY+60,t:0,s:0.35});playTune(was);},80);
      window.DragonHome.cheer();setTimeout(window.DragonHome.hatchNext,1200);}
  }
  shut();if(window.NumberLesson&&window.NumberLesson.how(it.l,{quiz:fresh,note:g,label:fresh?'Hang it up ▶':'Back ▶',lesson:it.les},finish))return; // the moving pages live in js/lessons.js
  var c=screen('<div class="hh"><span>How to see it</span>'+g+'</div><div class="hr"></div><div class="hz"><div class="he"></div><div class="hq"></div></div><div class="row hb">'+(it.les?'<button type="button" class="ls">📖 Watch the lesson</button>':'')+'<button type="button" class="y">'+(fresh?'Hang it up ▶':'Back ▶')+'</button></div>');
  var box=c.querySelector('.hr'),ask=c.querySelector('.hq'),n=0,wait=fresh?1100:650,y=c.querySelector('.y');y.style.visibility=fresh?'hidden':'';
  function note(r){return!r.n?'':typeof r.n==='string'?'<span>'+M(r.n)+'</span>':r.n.map(function(x){return'<span class="'+(/ not /.test(x)?'no':'ok')+'">◀ '+M(x)+'</span>';}).join('');}
  function more(){
    if(card!==c)return;if(n===h.r.length)return end();
    var r=h.r[n],d=box.children[n++],q=fresh&&r.q,t=d.querySelector('.t');if(q){d.querySelector('.m').innerHTML=X(r.m0||r.m);t.style.visibility='hidden';}d.className='hl';
    if(!q)return setTimeout(more,wait);
    ask.innerHTML='<div>'+M(r.q)+'</div><div class="row"></div><div class="w"></div>';
    shuffled(r.o.map(function(x,i){return i;})).forEach(function(i){var b=document.createElement('button');b.type='button';b.innerHTML=M(r.o[i]);b.dataset.i=i;ask.querySelector('.row').appendChild(b);b.onclick=function(){
      if(i){b.disabled=true;ask.querySelector('.w').innerHTML=M(r.w[i]);return;}
      ask.innerHTML='';d.querySelector('.m').innerHTML=X(r.m);t.style.visibility='';d.classList.add('hit');setTimeout(more,wait);};});
  }
  function end(){c.querySelector('.he').className='he';y.style.visibility='';}
  // everything has its place from the start, so nothing jumps when the next line shows
  var tall=h.r.filter(function(r){return/\[/.test(r.m);}).length+(h.tip?0.8:0);c.style.setProperty('--z',tall>2?0.7:h.r.length>2&&tall?0.9:1);
  h.r.forEach(function(r){var d=document.createElement('div');d.className='hl off';d.innerHTML='<div class="m">'+X(r.m)+'</div><div class="t">'+note(r)+'</div>';box.appendChild(d);});
  var he=c.querySelector('.he');he.className='he off';he.innerHTML='<b style="color:'+(h.k?'#dfe4ff':irr?'#ff9f43':'#35e39d')+'">'+(h.k||kind)+'</b><div>'+M(h.e)+'</div>'+(h.tip?'<small>'+X(h.tip)+'</small>':'');
  setTimeout(more,250);
  if(it.les)c.querySelector('.ls').onclick=function(){shut();window.NumberLesson.open(it.les,function(){},{again:true});};
  y.onclick=finish;
}
window.addEventListener('keydown',function(e){
  if(!card||document.getElementById('rd3x'))return;
  if(e.key==='Escape'){var x=card.querySelector('.x');if(x)x.click();}
  if((e.key===' '||e.key==='Enter')&&!e.repeat&&!card.contains(document.activeElement)){var y=card.querySelector('.y');if(y&&y.style.visibility!=='hidden'){e.preventDefault();y.click();}}
});

// ── EGGS ── what the home screen can see for itself. The castle gem calls DragonPals.hatch('gold').
function first(){return ALL?1:Math.min(1,Object.keys(awake).length/12);}
function hatch(){
  if(ALL)return;var D=window.DragonPals;if(first()===1)D.hatch('crystal');if(G.levels()>=12)D.hatch('midnight');
  if(window.NumberLesson&&window.NumberLesson.list().every(function(l){return l.top||lessonSeen(l.id);}))D.hatch('ember');
  if(ITEMS.every(function(i){return here(i)&&lit(i);}))D.hatch('rainbow');
}

// ── TWO NUMBERS, OR A QUICK FIX, BEFORE THE NEXT GAME ──
var oMenu=window.toggleTitleMenu;
window.toggleTitleMenu=function(e){
  if(!locked())return oMenu.apply(this,arguments);
  if(e)e.stopPropagation();G.nudge();box.classList.remove('ng-no');hint.classList.remove('ng-bump');void hint.offsetWidth;hint.classList.add('ng-bump');void box.offsetWidth;box.classList.add('ng-no');
  ropes.forEach(function(r){if(glow.indexOf(r.it)>=0)waves.push({x:r.x0-60,y:r.tagY+160,t:0,s:0.3});});
};
var oHome=window.goToSplash;window.goToSplash=function(){var v=oHome.apply(this,arguments);refresh();return v;};
function refresh(){awake=window.GalleryProgress.load();hatch();size();}
window.NumberGallery={refresh:refresh,first:first,asleep:function(){return sleepers().length;},woken:function(){return Object.keys(awake).length;},all:function(){return ITEMS.filter(function(i){return here(i)&&lit(i);}).length/ITEMS.length;}};
window.__gallery={items:ITEMS,digitsOf:digitsOf,numOf:numOf,tell:tell,fact:fact,gust:function(x,y){waves.push({x:x,y:y,t:0});},get ropes(){return ropes;},get hits(){return hits;},locked:locked,note:note,setSound:setSound,
  advance:function(s){manual=true;for(var i=0;i<s*120;i++)step(1/120);draw();},auto:function(){manual=false;},playTune:playTune,get B(){return B;}};
hatch();size();requestAnimationFrame(loop);
})();
