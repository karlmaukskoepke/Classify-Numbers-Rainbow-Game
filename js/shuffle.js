/* RD4 sorting game: one big title per bin, soft "true but not exact" drops, shuffling bins, hidden strings, longer timers.
   LIVE since 12/28; ?rd4=0 turns it off. Works by wrapping the page's own functions; index.html has four small hooks (window.RD4S).
   Bins never move in the DOM: their places are CSS `order`, so what hangs in them, the drop targets and the click targets always travel together.
   Test helpers: &mode=mega|crazy|ultra|insane starts Play there at its starting streak; &streak=N also works with it. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(!((P.get('rd4')||(P.get('rd2')==='0'?'0':'1'))!=='0'||P.get('rd5')==='1')||typeof classify!=='function')return;
var SLIDE_MS=500,IDS=ZONES.map(function(z){return z.id;}); // standard order
var LEVELS=['normal','mega','crazy','ultra','insane'];

// ── TIMERS AND WORDS ──
MODES.crazy.timer=7000;MODES.ultra.timer=5000;MODES.insane.timer=4000;
var HINTS={mega:'The bins move. Read the titles! ↓',crazy:'7 seconds! Read the titles! ↓',ultra:'5 seconds! GO! ↓',insane:'4 seconds! FAST! ↓'};
var SUBS={mega:'Five bins that move. No colors, no digits.',crazy:'7 seconds per number. The bins hide their numbers!',ultra:'Only 5 seconds. Stay sharp!',insane:'4 seconds. GO!'};

// ── TITLES: lines, and the width of the longest line in em (Syne 700) ──
var TITLES={'whole':['INTEGER'],'frac-term':['TERMINATES','(stops)'],'frac-rep':['REPEATS'],'irr-sqrt':['√ of a','NON-PERFECT','SQUARE'],'irr-dec':['NEVER','STOPS or','REPEATS']};
var FULL={};IDS.forEach(function(id){FULL[id]=TITLES[id].join(' ');});
Object.keys(FULL).forEach(function(id){ZONE_NAMES[id]=FULL[id];}); // popups use the same words as the bins

var css=document.createElement('style');css.id='rd4-shuffle-css';
css.textContent=[
'body.rd4 .zone-col{position:relative;}',
'body.rd4 .zone-header{display:flex;flex-direction:column;align-items:center;justify-content:space-between;min-height:clamp(118px,20.8vh,235px);padding:8px 2px 6px;background:rgba(0,0,0,0.62);}',
'body.rd4 .r4title{flex:1;display:flex;flex-direction:column;justify-content:center;font-family:Syne,sans-serif;font-weight:700;line-height:1.1;white-space:nowrap;text-align:center;filter:brightness(1.25);text-shadow:0 2px 4px #000;}',
'body.rd4 .parent-label{justify-content:flex-end;padding-bottom:26px;}body.rd4 .tile-hint{font-size:0.85rem;color:#c9c9e2;letter-spacing:0.04em;}',
'body.rd4 .mastery-pips{margin-top:2px;}',
'body.rd4 .parent-zone:not(.expanded):not(.collapsed) .sub-row{opacity:1;}',
'body.rd4 .rational .zone-col.r4slide{background:#0b2a20;}body.rd4 .irrational .zone-col.r4slide{background:#2b0d1c;}',
// five mixed columns
'body.r4mixed .parent-zone,body.r4mixed .sub-row{display:contents;}',
'body.r4mixed .parent-label,body.r4mixed .rd3-pword,body.r4mixed .gallery-dead-zone{display:none;}',
'body.r4mixed .gallery .zone-col,body.r4mixed .gallery .zone-col:last-child{border-right:2px solid #3b3b58;background:#17172a;}',
'body.r4mixed .gallery .zone-col.r4slide{background:#1d1d34;}',
'body.r4mixed .gallery .zone-col.drag-over{background:#2c2c4c;}',
'body.r4mixed .zone-header{border-color:#4a4a6c;}',
'body.r4mixed .r4title{color:#fff!important;filter:none;}',
'body.r4mixed .pip.filled{background:#d6d6ee!important;border-color:#d6d6ee!important;box-shadow:none!important;}',
'body.r4mixed .sidebar .r4clean{visibility:hidden;}',
// what hangs in the bins: MEGA number labels only; CRAZY and up a count only
'.r4count{display:none;flex:1;align-items:flex-start;justify-content:center;padding-top:5vh;font-weight:800;font-size:min(1.9rem,13cqw);color:#c9c9e2;white-space:nowrap;}',
'body.r4labels .hang-strip,body.r4labels .hconn{display:none;}',
'body.r4labels .chain-area{flex-wrap:wrap;align-content:flex-start;justify-content:center;gap:8px;padding:12px 6px;overflow-x:hidden;overflow-y:auto;}',
'body.r4labels .hang-label{font-size:1.15rem;font-weight:700;color:#eeeef8;max-width:none;overflow:visible;padding:4px 9px;border:1px solid #4a4a6c;border-radius:9px;background:#23233c;}',
'body.r4counts .chain-area{display:none;}body.r4counts .r4count{display:flex;}',
'body.rd4 .chain-empty{font-size:0.95rem;color:#9a9abf;}',
// level-up words and the timer card: bigger, on a dark ground (the bin titles are bright now)
'body.rd4 .levelup-overlay.firing{box-shadow:inset 0 0 0 100vmax rgba(5,4,14,0.86);}body.rd4 .levelup-sub{font-size:min(1.7rem,2.6vw);color:#eeeef8;}',
'body.rd4 .timer-warn-body{font-size:1.25rem;color:#eeeef8;}',
// badge and message
'.r4badge{display:none;padding:4px 14px;border-radius:20px;background:#ffd700;color:#14141f;font-family:Orbitron,sans-serif;font-weight:900;font-size:0.82rem;letter-spacing:0.06em;white-space:nowrap;}',
'.r4badge.on{display:block;animation:popIn 0.35s cubic-bezier(0.34,1.3,0.64,1);}',
'.r4soft{position:fixed;left:50%;bottom:9vh;transform:translateX(-50%);z-index:58;pointer-events:none;padding:0.5em 1.1em;border-radius:16px;background:#ffd700;color:#14141f;font-weight:800;font-size:min(2.3rem,3.6vw);white-space:nowrap;box-shadow:0 10px 50px rgba(0,0,0,0.7);opacity:0;}',
'.r4soft.show{animation:r4Soft 2.6s ease both;}',
'@keyframes r4Soft{0%{opacity:0;transform:translateX(-50%) scale(1.3);}7%{opacity:1;transform:translateX(-50%) scale(1);}85%{opacity:1;}100%{opacity:0;}}'
].join('\n');
document.head.appendChild(css);
document.body.classList.add('rd4');

function q(id){return document.getElementById(id);}
var badge=document.createElement('div');badge.className='r4badge';badge.id='r4badge';badge.textContent='SHUFFLE +1';
q('mode-badge').insertAdjacentElement('afterend',badge);
var soft=document.createElement('div');soft.className='r4soft';soft.id='r4soft';soft.textContent="True! But there's a more exact bin.";document.body.appendChild(soft);
q('s-clean').closest('.sb-section').classList.add('r4clean');

// ── TITLES IN THE BINS ──
var fitEm={};
function measure(){ // longest line of each title in em
  var c=document.createElement('canvas').getContext('2d');c.font='700 100px Syne, sans-serif';
  IDS.forEach(function(id){fitEm[id]=Math.max.apply(null,TITLES[id].map(function(l){return c.measureText(l).width;}))/100;});
}
function sizeTitles(){
  measure();
  document.querySelectorAll('.r4title').forEach(function(t){var id=t.closest('.zone-col').dataset.zoneId;t.style.fontSize='min('+(93/fitEm[id]).toFixed(2)+'cqw,2.75vw,5.2vh)';});
}
function colOf(id){return document.querySelector('.zone-col[data-zone-id="'+id+'"]');}
function decorate(){
  ZONES.forEach(function(z){
    var col=colOf(z.id);if(!col||col.querySelector('.r4title'))return;
    var hdr=col.querySelector('.zone-header'),t=document.createElement('div');t.className='r4title';t.style.color=z.color;
    TITLES[z.id].forEach(function(l){var d=document.createElement('div');d.textContent=l;t.appendChild(d);});
    hdr.replaceChild(t,hdr.firstChild);
    var c=document.createElement('div');c.className='r4count';c.textContent='0 sorted';col.insertBefore(c,hdr.nextSibling);
  });
  sizeTitles();
}
if(document.fonts&&document.fonts.ready){document.fonts.ready.then(sizeTitles);document.fonts.addEventListener&&document.fonts.addEventListener('loadingdone',sizeTitles);}

// ── WHAT HANGS IN THE BINS ──
function updateCounts(){
  IDS.forEach(function(id){var col=colOf(id);if(!col)return;
    var n=[].filter.call(col.querySelectorAll('.hang-item'),function(h){return!h.style.opacity;}).length; // a wrong drop's ghost does not count
    col.querySelector('.r4count').textContent=n+' sorted';});
}
function applyLevel(){ // strings, labels or counts, right when the level starts
  var lv=trainingMode?0:LEVELS.indexOf(mode);
  document.body.classList.toggle('r4labels',lv===1);
  document.body.classList.toggle('r4counts',lv>=2);
  badge.classList.toggle('on',shuffling());
  updateCounts();
}

// ── PLACES ──
var order=IDS.slice(),mixed=false,slide=null;
function wantMixed(){return!trainingMode&&mode!=='normal';}
function shuffling(){return!trainingMode&&(mode!=='normal'||streak>=3);}
function sideOf(id){return ZONE_PARENT[id];}
function mixUp(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function newOrder(){
  if(!shuffling())return IDS.slice();
  var o,n,g=0;
  do{
    o=wantMixed()?mixUp(IDS):mixUp(order.filter(function(id){return sideOf(id)==='rational';})).concat(mixUp(order.filter(function(id){return sideOf(id)==='irrational';})));
    n=o.filter(function(id,i){return id!==order[i];}).length;
  }while(n<(wantMixed()?4:2)&&++g<200); // always a real move
  return o;
}
function place(o,mix){order=o.slice();mixed=mix;document.body.classList.toggle('r4mixed',mix);IDS.forEach(function(id){var c=colOf(id);if(c)c.style.order=order.indexOf(id);});}
function settle(){ // stop a slide right where it was going
  if(!slide)return;clearTimeout(slide.timer);slide.anims.forEach(function(a){a.cancel();});
  document.querySelectorAll('.r4slide').forEach(function(c){c.classList.remove('r4slide');});slide=null;
}
function moveTo(o,mix,done){
  settle();
  var old=order.slice(),same=mix===mixed,rects={};
  if(!same)IDS.forEach(function(id){rects[id]=colOf(id).getBoundingClientRect();});
  place(o,mix);
  var anims=[];
  IDS.forEach(function(id){
    var c=colOf(id),from;
    if(same){var d=old.indexOf(id)-o.indexOf(id);if(!d)return;from='translateX('+d*100+'%)';} // equal widths inside a side: percent stays right while the halves resize
    else{var r=c.getBoundingClientRect();from='translateX('+(rects[id].left-r.left)+'px)';}
    c.classList.add('r4slide');
    anims.push(c.animate([{transform:from},{transform:'none'}],{duration:SLIDE_MS,easing:'cubic-bezier(0.45,0,0.2,1)'}));
  });
  slide={anims:anims,timer:setTimeout(function(){settle();done();},SLIDE_MS+20)};
}
function hidden(){return q('game-screen').classList.contains('hidden');}
function busy(){return!!(window.__dragon&&window.__dragon.open);}

// ── WRAPPED PAGE FUNCTIONS ──
var oBuild=window.buildGallery;
window.buildGallery=function(){settle();var r=oBuild.apply(this,arguments);decorate();place(IDS,false);applyLevel();return r;};

var oMode=window.updateModeUI;
window.updateModeUI=function(){
  var r=oMode.apply(this,arguments);
  if(HINTS[mode])q('tile-hint').textContent=HINTS[mode];
  applyLevel();return r;
};
var oWarn=window.showTimerWarn;
window.showTimerWarn=function(md){var r=oWarn.apply(this,arguments);
  q('timer-warn-body').textContent='You get '+md.timer/1000+' seconds for each number. Too slow costs a heart!';return r;};

var oNext=window.nextNumber,owed=false;
window.nextNumber=function(){
  if(!gameActive)return;
  applyLevel();
  if(hidden()){settle();place(IDS,wantMixed());owed=true;return;} // Home was pressed: do it when Play is pressed again
  owed=false;
  var o=newOrder(),mix=wantMixed();
  if(trainingMode||(mix===mixed&&o.join()===order.join())){settle();place(o,mix);return oNext();}
  answered=true;stopTimer();stopHintGlow();q('drag-tile').classList.add('gone');collapseAll();
  document.querySelectorAll('.zone-col').forEach(function(z){z.classList.remove('correct-flash','wrong-flash','drag-over');});
  moveTo(o,mix,function(){if(gameActive&&!busy())oNext();});
};

// true, but there is a more exact bin: √13 in "never stops or repeats", 7 or √49 in "terminates"
var SOFT={'whole':'frac-term','irr-sqrt':'irr-dec'},softCount=0;
var oClassify=window.classify;
window.classify=function(zoneId){
  if(answered||!gameActive||!current)return;
  if(SOFT[current.answer]===zoneId){
    softCount++;isDragging=false;collapseAll();
    soft.classList.remove('show');void soft.offsetWidth;soft.classList.add('show');
    var tile=q('drag-tile');tile.classList.remove('dragging');tile.animate([{transform:'scale(0.6)',opacity:0.2},{transform:'scale(1.08)',opacity:1},{transform:'none'}],{duration:380,easing:'ease-out'});
    if(MODES[mode].timer&&!trainingMode)startTimer();
    return;
  }
  soft.classList.remove('show');
  var right=zoneId===current.answer,shown=q('chain-'+current.answer);
  if(!trainingMode){
    if(right&&shuffling())score+=1;      // the shuffle bonus
    if(mode!=='normal'){hoveredParents.add('rational');hoveredParents.add('irrational');} // no halves: no "perfect placement" bonus
  }
  var r=oClassify.apply(this,arguments);
  if(!right&&!trainingMode){var h=shown.querySelectorAll('.hang-item');if(h.length>1&&h[h.length-1].title===h[h.length-2].title)h[h.length-1].remove();} // the page hangs a missed number twice
  updateCounts();
  if(!right)badge.classList.toggle('on',shuffling());
  return r;
};
var oHang=window.buildHangItem;
window.buildHangItem=function(num){var it=oHang(num);if(num.displayHTML)it.querySelector('.hang-label').innerHTML=num.displayHTML;return it;}; // the bar over the whole block

// ── HOME, PLAY, TRAINING ──
var kept=null; // the level to come back to after Training
var oHome=window.goToSplash;
window.goToSplash=function(){
  if(slide)owed=true;
  settle();stopTimer();soft.classList.remove('show');
  var r=oHome.apply(this,arguments);
  if(kept){mode=kept;kept=null;updateModeUI();}
  place(IDS,wantMixed());applyLevel();
  return r;
};
var oRestart=window.restartGame;
window.restartGame=function(){settle();owed=false;kept=null;var r=oRestart.apply(this,arguments);owed=false;return r;};
var oTrain=window.startTraining;
window.startTraining=function(){
  settle();owed=false;stopTimer();
  if(!kept&&mode!=='normal')kept=mode;
  mode='normal';trainingMode=true;if(gameInitialized)updateModeUI();
  return oTrain.apply(this,arguments);
};
var oSwitch=window.switchToPlay;
window.switchToPlay=function(){kept=null;mode='normal';return oSwitch.apply(this,arguments);};
var oStart=window.startGame,helperUsed=false;
window.startGame=function(){
  var again=gameInitialized,r=oStart.apply(this,arguments),m=P.get('mode');
  if(!helperUsed){
    helperUsed=true;
    var i=LEVELS.indexOf(m);
    if(i>0){
      var s0=MODES[LEVELS[i-1]].threshold,s=parseInt(P.get('streak')||'',10);
      mode=m;streak=s>s0?Math.min(s,MODES[m].threshold-1):s0;q('s-streak').textContent=streak;updateModeUI();nextNumber();
      return r;
    }
    applyLevel();
  }
  if(again){
    if(wantMixed()!==mixed)place(IDS,wantMixed());
    applyLevel();
    if(owed)nextNumber();
    else if(!answered&&gameActive&&MODES[mode].timer&&!timerInterval)startTimer();
  }
  return r;
};

window.RD4S={
  subs:SUBS,
  waitMs:350,                      // from a sort to its animation
  levelReady:function(){nextNumber();},   // a new level opens on a new number, after the bins have moved
  get order(){return order.slice();},get mixed(){return mixed;},get sliding(){return!!slide;},get softCount(){return softCount;},shuffling:shuffling
};
})();
