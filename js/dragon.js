/* RD1 Dragon Round: a Flappy round between streak levels.
   On by default (live 12/20/26). ?flappy=0 turns it off (the old game, no round).
   Test helpers (flag on only): &streak=9 (start Normal at streak 9), &dragon=now (open a round when Play is pressed).
   RD2 (on by default since 12/26/26; ?rd2=0 off): harder rounds by the level being earned (CRAZY look-alikes, ULTRA x²/√x zones,
   INSANE zones + drifting portals), a small speed step per level; &dragon=crazy|ultra|insane opens that round. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('flappy')==='0')return;
if(typeof triggerLevelUp!=='function'||typeof BANK==='undefined'||typeof MODES==='undefined')return;
var RD2=P.get('rd2')!=='0';

// ── CONSTANTS (old Number Dragon values, per 60 Hz frame, at 768 px screen height) ──
var GATES_TOTAL=8,HEARTS=2;
var DR_R0=26,GRAVITY0=0.17,FLAP0=-3.8,MAX_UP0=-9,MAX_DOWN0=12;
var SPEED0=2.5;            // constant gate speed, no ramps
var GATE_THICK0=55,EDGE_BUFFER0=60,ZONE_N=6,SPACING0=600;
var CELL0=13,TAIL_GRAVITY=0.04,TAIL_DIGITS=27;  // 27 = digits BANK gives for irrationals
var SEG_GAP0=16;
var EXPLODE_MS=1170,INVINC_MS=500,MSG_MS=1500,FINISH_MS=900,END_CARD_MS=2600;
var PORTAL_COLOR='#ffd700';
var RAINBOW=DC.slice(1);   // digit colors 1-9 for the rainbow theme

// ── STATE ──
var S=1,W=0,H=0,R=DR_R0,GATE_THICK=GATE_THICK0,EDGE=EDGE_BUFFER0,CELL=CELL0;
var root,cv,cx,elWord,elNowFind,elMsg,elGate,elHearts,elIntro,elCount,elEnd,elEndTitle,elEndSub,elTop,elCarry=null,elNew=null;
var D={open:false,state:'off',next:null,tier:1,used:null,gates:[],particles:[],stars:[],tailSegs:[],tailCells:[],
  cur:null,dr:{x:0,y:0,vy:0},hearts:HEARTS,passed:0,spawned:0,target:'rational',switchIn:2,
  theme:0,themeGoal:0,invinc:0,explodeT:0,finishT:0,msgT:0,lastT:0,tf:0,
  autopilot:'off',timeScale:1,freeze:false,log:[],
  cfg:null,plan:null,carry:null,reveal:null,neutral:0};

// ── RD2: round content by the level being earned ──
var PLAIN={kind:'plain',speed:1,drift:false,news:''};
var ROUNDS={
  mega:  {kind:'plain', speed:1.0,drift:false,news:''},
  crazy: {kind:'look',  speed:1.1,drift:false,news:'New: look-alikes. 3.14 is not π!'},
  ultra: {kind:'zones', speed:1.2,drift:false,news:'New: zones change your number. Decide what you carry.'},
  insane:{kind:'zones', speed:1.3,drift:true, news:'New: moving portals.'}
};
var ZONE_LEAD_S=1.5,DRIFT_FRAC=0.10,DRIFT_PERIOD_F=180; // zone ~1.5 s before its gate; drift ±10% H, 3 s period
function B(disp){for(var i=0;i<BANK.length;i++)if(BANK[i].display===disp)return BANK[i];return null;}
function N(display,dec,answer,repeat){var o={display:display,dec:dec,answer:answer,tier:1,dragonOnly:true};if(repeat)o.repeat=repeat;return o;}
// Look-alike stand-ins: RATIONAL (they end, or are a fraction). Dragon-only, not in the main BANK.
var LOOK=[
  {irr:'π', rat:N('3.14','3.14','frac-term'),why:'stops'},
  {irr:'π', rat:N('22/7','3.142857','frac-rep','142857'),why:'repeats'},
  {irr:'√2',rat:N('1.414','1.414','frac-term'),why:'stops'},
  {irr:'√3',rat:N('1.732','1.732','frac-term'),why:'stops'},
  {irr:'√5',rat:N('2.236','2.236','frac-term'),why:'stops'},
  {irr:'π', rat:N('3.1416','3.1416','frac-term'),why:'stops'}
];
// Zone inputs. op 'sq' = x², 'rt' = √x; res = the simplified value. Grouped by the result we want (R/I) and the input's type.
function zi(inp,op,res){return{inp:inp,op:op,res:res,expr:op==='sq'?'('+inp.display+')²':(/^[0-9]+$/.test(inp.display)?'√'+inp.display:'√('+inp.display+')')};}
var SQRT_DEC={'10':'3.16227766016837933199889354'};
function sqrtNum(n){var b=B('√'+n);return b||N('√'+n,SQRT_DEC[n],'irr-sqrt');}
function whole(n){return N(String(n),String(n),'whole');}
var ZIN={
  R_rat:[zi(whole(4),'rt',whole(2)),zi(whole(9),'rt',whole(3)),zi(whole(16),'rt',whole(4)),zi(whole(25),'rt',whole(5)),
         zi(whole(36),'rt',whole(6)),zi(whole(49),'rt',whole(7)),
         zi(N('1/4','0.25','frac-term'),'rt',N('0.5','0.5','frac-term')),
         zi(N('4/9','0.4444444444','frac-rep','4'),'rt',N('2/3','0.6666666666','frac-rep','6')),
         zi(N('3/4','0.75','frac-term'),'sq',N('9/16','0.5625','frac-term')),
         zi(N('1/2','0.5','frac-term'),'sq',N('1/4','0.25','frac-term')),
         zi(N('0.5','0.5','frac-term'),'sq',N('0.25','0.25','frac-term')),
         zi(N('1.5','1.5','frac-term'),'sq',N('2.25','2.25','frac-term')),
         zi(N('2/3','0.6666666666','frac-rep','6'),'sq',N('4/9','0.4444444444','frac-rep','4')),
         zi(N('1/3','0.3333333333','frac-rep','3'),'sq',N('1/9','0.1111111111','frac-rep','1'))],
  R_irr:[2,3,5,6,7,11].map(function(n){return zi(sqrtNum(n),'sq',whole(n));}),
  I_rat:[2,3,5,6,7,10,11].map(function(n){return zi(whole(n),'rt',sqrtNum(n));}),
  I_irr:[zi(B('π')||N('π','3.14159265358979323846264338','irr-dec'),'sq',N('π²','9.869604401089358618834490999','irr-dec')),
         zi(B('2π')||N('2π','6.28318530717958647692528676','irr-dec'),'sq',N('4π²','39.47841760435743447533796399','irr-dec')),
         zi(B('π/2')||N('π/2','1.57079632679489661923132169','irr-dec'),'sq',N('π²/4','2.467401100272339654708622749','irr-dec'))]
};
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
function makePlan(cfg){
  var plan={look:{},zoneAt:{}};
  if(cfg.kind==='look'){shuffle([1,2,3,4,5,6,7,8]).slice(0,4).forEach(function(i){plan.look[i]=true;});}
  if(cfg.kind==='zones'){
    // 3 of the 8 gates, never the first, never two in a row (the gate before a zone is a normal gate)
    var picks;do{picks=shuffle([2,3,4,5,6,7,8]).slice(0,3).sort(function(a,b){return a-b;});}
    while(picks[1]-picks[0]<2||picks[2]-picks[1]<2);
    var want=shuffle(['R','I',Math.random()<0.5?'R':'I']);
    picks.forEach(function(g,i){plan.zoneAt[g]=want[i];});
  }
  return plan;
}
function portalParent(p){return p.word||parentOf(p.num);}
function pickZin(list){
  var avail=list.filter(function(z){return !D.used.has(z.inp.display);});if(!avail.length)avail=list;
  var z=avail[Math.floor(Math.random()*avail.length)];D.used.add(z.inp.display);return z;
}

// ── HELPERS ──
function parentOf(num){return ZONE_PARENT[num.answer];}
function rnd(a,b){return a+Math.random()*(b-a);}
function parseDisp(num){ // {pre, bar, post}: overbar part drawn as a line over the digits
  if(num.displayHTML){var m=num.displayHTML.match(/^(.*)<span class="overbar">(.*)<\/span>(.*)$/);if(m)return{pre:m[1],bar:m[2],post:m[3]};}
  return{pre:num.display,bar:'',post:''};
}
function numText(num){var p=parseDisp(num);return p.pre+p.bar+p.post;}
function drawNum(num,x,y,fs,family,weight,maxW){
  var p=parseDisp(num);
  cx.font=weight+' '+fs+'px '+family;
  var full=p.pre+p.bar+p.post,w=cx.measureText(full).width;
  if(maxW&&w>maxW){fs=Math.max(6,fs*maxW/w);cx.font=weight+' '+fs+'px '+family;w=cx.measureText(full).width;}
  cx.textAlign='left';cx.textBaseline='middle';
  var x0=x-w/2;
  cx.fillText(full,x0,y);
  if(p.bar){
    var bx=x0+cx.measureText(p.pre).width,bw=cx.measureText(p.bar).width;
    var saveSh=cx.shadowBlur;cx.shadowBlur=0;
    cx.fillRect(bx+1,y-fs*0.62,bw-2,Math.max(2,fs*0.08));cx.shadowBlur=saveSh;
  }
  return{w:w,fs:fs};
}

// ── TAIL: the number's decimal expansion as colored beads ──
function buildTail(num){
  var abs=String(num.dec).replace('-','');
  var dotIdx=abs.indexOf('.'),chars=[];
  if(num.repeat){
    var before=dotIdx>=0?abs.slice(0,dotIdx):abs,after=dotIdx>=0?abs.slice(dotIdx+1):'';
    for(var i=0;i<before.length;i++)chars.push(before[i]);
    chars.push('.');
    var s=after;while(s.length<TAIL_DIGITS+2)s+=num.repeat;
    for(var j=0;j<s.length;j++)chars.push(s[j]);
  } else {
    for(var k=0;k<abs.length;k++)chars.push(abs[k]);
  }
  var cells=[],dc=0;
  for(var c=0;c<chars.length;c++){
    var ch=chars[c];
    if(ch==='.'){cells.push({dot:true,ch:'.'});continue;}
    if(dc>=TAIL_DIGITS)break;
    cells.push({ch:ch,color:DC[parseInt(ch,10)]});dc++;
  }
  if(cells.length&&cells[cells.length-1].dot)cells.pop();
  if(num.repeat||num.pattern||parentOf(num)==='irrational')cells.push({ellipsis:true,ch:'…'});
  return cells;
}
function tailDigitCount(cells){return cells.filter(function(c){return !c.dot&&!c.ellipsis;}).length;}
function setNumber(num){D.cur=num;D.tailCells=buildTail(num);}
function initTailSegs(){
  D.hist=[{t:D.tf-1e6,y:D.dr.y},{t:D.tf,y:D.dr.y}];
  D.tailSegs=[];for(var i=0;i<TAIL_DIGITS+6;i++)D.tailSegs.push({x:D.dr.x-i*SEG_GAP0*S,y:D.dr.y,vx:0,vy:0});
}

// ── NUMBER PICKING (from the main BANK, tier <= tier at round start, no repeats in a round) ──
function pickFrom(list){
  var avail=list.filter(function(n){return !D.used.has(n.display);});
  if(!avail.length){list.forEach(function(n){D.used.delete(n.display);});avail=list.slice();}
  var n=avail[Math.floor(Math.random()*avail.length)];D.used.add(n.display);return n;
}
function pickPair(){
  var pool=BANK.filter(function(n){return n.tier<=D.tier;});
  return{rat:pickFrom(pool.filter(function(n){return parentOf(n)==='rational';})),
         irr:pickFrom(pool.filter(function(n){return parentOf(n)==='irrational';}))};
}

// ── LAYOUT ──
function resize(){
  W=cv.width=window.innerWidth;H=cv.height=window.innerHeight;
  S=Math.max(0.75,Math.min(1.6,H/768));
  R=DR_R0*S;GATE_THICK=GATE_THICK0*S;EDGE=EDGE_BUFFER0*S;CELL=CELL0*S;
  D.dr.x=W*0.3;
  D.stars=[];for(var i=0;i<200;i++)D.stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.6+0.2,a:Math.random()*0.5+0.1,tw:Math.random()*Math.PI*2});
}
function spdMult(){return D.cfg?D.cfg.speed:1;}
function spacing(){return Math.max(SPACING0,SPACING0*S)*spdMult();} // same seconds between gates at every speed
function speed(){return SPEED0*S*spdMult();}

// ── GATES: two portals in non-adjacent zones, energy walls elsewhere ──
function spawnGate(x){
  var avail=[1,2,3,4],p1,p2;
  do{p1=avail[Math.floor(Math.random()*4)];p2=avail[Math.floor(Math.random()*4)];}while(p1===p2||Math.abs(p1-p2)===1);
  var ratTop=Math.random()<0.5;
  var zoneH=(H-EDGE*2)/ZONE_N;
  var portalH=Math.max(100*S*0.8,Math.min(200,zoneH*1.1));
  var zs=[p1,p2].sort(function(a,b){return a-b;});
  D.spawned++;
  var idx=D.spawned,plan=D.plan||{look:{},zoneAt:{}},g={x:x,scored:false,flash:0,fc:'',alpha:1,dying:false,idx:idx,kind:'num'};
  var items; // [{num}|{word}] for [rational side, irrational side]
  if(plan.zoneAt[idx]){
    g.kind='words';items=[{word:'rational'},{word:'irrational'}];
    g.zone={dx:-ZONE_LEAD_S*60*speed(),w:70*S,op:null,zin:null,state:'hidden',alpha:0};
  } else if(plan.zoneAt[idx+1]){
    g.kind='prezone';var want=plan.zoneAt[idx+1];
    var zr=pickZin(ZIN[want+'_rat']),zir=pickZin(ZIN[want+'_irr']);
    items=[{num:zr.inp,zin:zr},{num:zir.inp,zin:zir}];
  } else if(plan.look[idx]){
    var la=LOOK.filter(function(l){return !D.used.has(l.rat.display);});if(!la.length)la=LOOK;
    var lk=la[Math.floor(Math.random()*la.length)];D.used.add(lk.rat.display);
    var irrN=B(lk.irr);g.kind='look';items=[{num:lk.rat,look:lk},{num:irrN,look:lk}];
  } else {
    var pair=pickPair();items=[{num:pair.rat},{num:pair.irr}];
  }
  var ordered=ratTop?items:[items[1],items[0]];
  g.portals=zs.map(function(z,i){var cy=EDGE+z*zoneH+zoneH/2,o={cy:cy,y1:cy-portalH/2,y2:cy+portalH/2,cy0:cy};for(var k in ordered[i])o[k]=ordered[i][k];return o;});
  if(D.cfg&&D.cfg.drift){ // move both portals together, ±10% H, never into the top/floor buffer
    var top=Math.min(g.portals[0].y1,g.portals[1].y1),bot=Math.max(g.portals[0].y2,g.portals[1].y2);
    var minOff=EDGE-top,maxOff=(H-EDGE)-bot,amp=Math.max(0,Math.min(DRIFT_FRAC*H,(maxOff-minOff)/2));
    g.drift={amp:amp,c:Math.min(Math.max(0,minOff+amp),maxOff-amp),ph:Math.random()*Math.PI*2,half:portalH/2,off:0};
    applyDrift(g);
  }
  D.gates.push(g);
}
function driftOff(g,tf){return g.drift.c+g.drift.amp*Math.sin(2*Math.PI*tf/DRIFT_PERIOD_F+g.drift.ph);}
function applyDrift(g){
  var off=driftOff(g,D.tf);g.drift.off=off;
  g.portals.forEach(function(p){p.cy=p.cy0+off;p.y1=p.cy-g.drift.half;p.y2=p.cy+g.drift.half;});
}

// ── PARTICLES ──
function explode(x,y){
  D.state='exploding';D.explodeT=EXPLODE_MS;
  D.tailCells.forEach(function(c,i){
    if(c.dot||c.ellipsis)return;
    var a=(i/D.tailCells.length)*Math.PI*2+Math.random()*0.6,sp=4+Math.random()*9;
    D.particles.push({x:x+rnd(-20,20),y:y+rnd(-20,20),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-2,life:1,decay:0.013+Math.random()*0.009,
      color:c.color,sz:CELL*(0.5+Math.random()*0.8),ch:c.ch,rot:Math.random()*Math.PI*2,rv:(Math.random()-0.5)*0.18});
  });
  for(var i=0;i<30;i++){var a=Math.random()*Math.PI*2,sp=3+Math.random()*12;
    D.particles.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,decay:0.02+Math.random()*0.018,color:Math.random()<0.5?'#fff':'#ffd700',sz:2+Math.random()*4,spark:true});}
}
function sparkle(x,y){
  for(var i=0;i<22;i++){var a=Math.random()*Math.PI*2,sp=3+Math.random()*8;
    D.particles.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,decay:0.022,color:i%3?'#2ecc8e':'#b6ffd9',sz:3+Math.random()*5,spark:true});}
}

// ── HUD / TEXT ──
function renderWord(){
  elWord.innerHTML='';
  var cw=D.carry||D.hold;
  if(cw){ // RD2 zones: classify what you carry (held on screen while the reveal line shows)
    elWord.className='dr-word carry';elWord.textContent='WHAT ARE YOU CARRYING?';
    if(elCarry){elCarry.textContent=cw.zin.expr;elCarry.classList.add('show');}
    return;
  }
  if(elCarry)elCarry.classList.remove('show');
  var word=D.target==='rational'?'RATIONAL':'IRRATIONAL';
  elWord.className='dr-word '+D.target;
  for(var i=0;i<word.length;i++){
    var sp=document.createElement('span');sp.textContent=word[i];
    if(D.target==='irrational'){var col=RAINBOW[i%RAINBOW.length];sp.style.color=col;sp.style.textShadow='0 0 14px '+col+'99, 0 2px 0 rgba(0,0,0,0.6)';}
    elWord.appendChild(sp);
  }
}
function setTarget(t,pulse){
  D.target=t;D.themeGoal=t==='irrational'?1:0;renderWord();
  if(pulse){
    elNowFind.classList.remove('show');elWord.classList.remove('pulse');void elWord.offsetWidth;
    elNowFind.classList.add('show');elWord.classList.add('pulse');
    clearTimeout(setTarget._t);setTarget._t=setTimeout(function(){elNowFind.classList.remove('show');},1600);
  }
  D.log.push({ev:'target',t:t,passed:D.passed,nextGateDist:nextGateDist()});
}
function nextGateDist(){
  var g=D.gates.filter(function(g){return !g.scored;})[0];
  return g?g.x-(D.dr.x+R):null;
}
function updateHud(){
  elGate.textContent='Gate '+Math.min(GATES_TOTAL,D.passed+1)+' / '+GATES_TOTAL;
  elHearts.textContent='❤️'.repeat(Math.max(0,D.hearts))+'🖤'.repeat(Math.max(0,HEARTS-D.hearts));
}
function showMsg(text,good){
  elMsg.textContent=text;elMsg.classList.toggle('good',!!good);elMsg.classList.remove('show');void elMsg.offsetWidth;elMsg.classList.add('show');
  clearTimeout(showMsg._t);showMsg._t=setTimeout(function(){elMsg.classList.remove('show');},MSG_MS);
}

// ── OPEN / FLOW ──
function openRound(next){
  if(D.open)return;
  D.open=true;D.next=next;
  D.tier=streak<6?1:streak<16?2:3;
  D.used=new Set();
  if(typeof stopTimer==='function')stopTimer();
  if(typeof stopHintGlow==='function')stopHintGlow();
  answered=true;
  var tile=document.getElementById('drag-tile');if(tile)tile.classList.add('gone');
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  resize();
  D.gates=[];D.particles=[];D.hearts=HEARTS;D.passed=0;D.spawned=0;D.invinc=0;D.switchWait=0;D.log=[];
  D.cfg=RD2?(ROUNDS[next]||PLAIN):PLAIN;D.plan=makePlan(D.cfg);D.carry=null;D.hold=null;D.reveal=null;D.neutral=0;
  if(elNew)elNew.textContent=D.cfg.news;
  D.dr.y=H*0.5;D.dr.vy=0;
  var start=current||BANK[0];D.used.add(start.display);setNumber(start);initTailSegs();
  setTarget(Math.random()<0.5?'rational':'irrational',false);D.theme=D.themeGoal;
  D.switchIn=Math.random()<0.5?2:3;
  updateHud();
  elTop.classList.remove('show');elIntro.classList.add('show');elEnd.classList.remove('show');elCount.classList.remove('show');
  root.classList.add('open');
  D.state='intro';D.lastT=performance.now();
  requestAnimationFrame(loop);
}
function beginCountdown(){
  if(D.state!=='intro')return;
  elIntro.classList.remove('show');elTop.classList.add('show');
  D.state='countdown';var n=3;
  var show=function(){elCount.textContent=n;elCount.classList.remove('show');void elCount.offsetWidth;elCount.classList.add('show');};
  show();
  var tick=function(){n--;if(!D.open)return;if(n<=0){elCount.classList.remove('show');startPlay();return;}show();setTimeout(tick,1000);};
  setTimeout(tick,1000);
}
function startPlay(){
  D.state='playing';D.dr.y=H*0.45;D.dr.vy=0;
  spawnGate(W+40);
}
function flap(){
  if(D.state==='playing'||D.state==='finishing')D.dr.vy=Math.max(MAX_UP0*S,D.dr.vy+FLAP0*S);
}
function endRound(success){
  D.state='end';
  var md=MODES[mode];
  if(success){
    var bonus=5*MODES[D.next].mult;
    score+=bonus;
    document.getElementById('s-score').textContent=score;if(typeof popVal==='function')popVal('s-score','flash-green');
    if(score>topScore){topScore=score;localStorage.setItem('nc-topscore',topScore);document.getElementById('s-top').textContent=topScore;if(typeof popVal==='function')popVal('s-top','flash-green');}
    elEndTitle.textContent='Round complete!';elEndSub.textContent='+'+bonus+' bonus';elEnd.className='dr-card dr-end show win';
  } else {
    elEndTitle.textContent='Dragon down!';elEndSub.textContent='Back to '+md.name+'. Streak restarts.';elEnd.className='dr-card dr-end show lose';
  }
  D.log.push({ev:'end',success:success});
  setTimeout(function(){closeRound(success);},END_CARD_MS);
}
function closeRound(success){
  root.classList.remove('open');elTop.classList.remove('show');elEnd.classList.remove('show');
  D.open=false;D.state='off';
  if(success){origLevelUp(D.next);}
  else{
    streak=0;cleanStreak=0;
    document.getElementById('s-clean').textContent=0;
    if(typeof updateStreak==='function')updateStreak(0);
    nextNumber();
  }
}

// ── PASS / CRASH ──
function passGate(g,portal){
  if(g.kind==='words')return passWordGate(g,portal);
  g.scored=true;g.dying=true;D.passed++;
  var correct=false;
  if(g.kind==='prezone')armZone(g,portal);
  if(portal){
    setNumber(portal.num); // the dragon eats the number: egg + tail rebuild
    correct=parentOf(portal.num)===D.target;
  }
  D.log.push({ev:'gate',idx:g.idx,num:portal?portal.num.display:null,correct:correct,target:D.target});
  if(correct){
    g.flash=20;g.fc='rgba(46,204,142,0.2)';sparkle(D.dr.x,D.dr.y);
  } else {
    g.flash=35;g.fc='rgba(247,37,133,0.28)';
    D.hearts--;
    showMsg(portal?(portal.look?lookMsg(portal):numText(portal.num)+' is '+parentOf(portal.num)):'Crashed into the wall!');
    explode(D.dr.x,D.dr.y);
  }
  updateHud();
  // target switch: right after a gate is cleared (next gate is far away).
  // After a wrong gate, wait until the "x is ..." line has gone so it is not read under the new word.
  if(D.passed<GATES_TOTAL){
    D.switchIn--;
    if(D.switchIn<=0){if(correct)trySwitch();else D.switchWait=MSG_MS;}
  }
}
function lookMsg(p){
  var l=p.look;
  if(p.num===l.rat)return l.rat.display+' is rational: it '+l.why+'. '+l.irr+' never does.';
  return l.irr+' is irrational: it never ends or repeats. '+l.rat.display+' '+l.why+'.';
}
// RD2 zones: the gate before a zone decides the zone type from what the dragon ate there
function armZone(g,portal){
  var ng=D.gates.filter(function(x){return x.idx===g.idx+1;})[0];
  if(!ng||!ng.zone)return;
  if(portal&&portal.zin){ng.zone.op=portal.zin.op;ng.zone.zin=portal.zin;ng.zone.state='shown';D.log.push({ev:'zoneArmed',idx:ng.idx,op:portal.zin.op,input:portal.zin.inp.display});return;}
  // crashed into the wall before a zone: nothing suitable is carried, so the zone fizzles and the next gate is a normal one
  ng.zone=null;ng.kind='num';var pair=pickPair(),rt=Math.random()<0.5;
  ng.portals.forEach(function(p){delete p.word;});
  ng.portals[0].num=rt?pair.rat:pair.irr;ng.portals[1].num=rt?pair.irr:pair.rat;
  D.log.push({ev:'zoneFizzle',idx:ng.idx});
}
function enterZone(g){
  var z=g.zone;z.state='passed';
  D.carry={zin:z.zin,gate:g.idx};
  D.cur={display:z.zin.expr,dec:'',answer:z.zin.inp.answer}; // egg shows the expression; the tail does NOT change yet
  renderWord();
  D.log.push({ev:'zone',idx:g.idx,op:z.op,expr:z.zin.expr,tf:D.tf,tailLen:D.tailCells.length});
}
function passWordGate(g,portal){
  g.scored=true;g.dying=true;D.passed++;
  var c=D.carry||{zin:{expr:numText(D.cur),res:D.cur}},res=c.zin.res,par=parentOf(res);
  var correct=!!portal&&portal.word===par;
  var line=(c.zin.expr===res.display?res.display+' is ':c.zin.expr+' = '+res.display+', ')+par;
  D.carry=null;D.hold=c;clearTimeout(passWordGate._t);
  passWordGate._t=setTimeout(function(){D.hold=null;if(D.open)renderWord();},MSG_MS); // keep the carry screen until the reveal line fades
  renderWord();
  D.log.push({ev:'gate',idx:g.idx,kind:'words',word:portal?portal.word:null,expr:c.zin.expr,res:res.display,correct:correct,target:'carry',tf:D.tf});
  if(correct){g.flash=20;g.fc='rgba(46,204,142,0.2)';sparkle(D.dr.x,D.dr.y);showMsg(line,true);startReveal(res);}
  else{
    g.flash=35;g.fc='rgba(247,37,133,0.28)';D.hearts--;showMsg(line);
    if(!portal||D.hearts<=0){explode(D.dr.x,D.dr.y);setNumber(res);D.log.push({ev:'reveal',idx:g.idx,res:res.display,tf:D.tf,instant:true});}
    else startReveal(res);  // wrong word but still flying: let them watch the tail become the true value
  }
  updateHud();
}
function startReveal(res){
  var from=D.tailCells;setNumber(res);
  D.reveal={t:0,dur:1100,from:from,to:D.tailCells};
  D.log.push({ev:'reveal',idx:D.passed,res:res.display,tf:D.tf,from:tailDigitCount(from),to:tailDigitCount(D.tailCells)});
}
function trySwitch(){
  var d=nextGateDist();
  var ng=D.gates.filter(function(g){return !g.scored;})[0];
  if(D.carry||D.hold||(ng&&ng.kind==='words')||D.plan&&D.plan.zoneAt[D.passed+1]){D.switchIn=1;return;} // not into a zone gate
  if(d===null||d>=speed()*60*1.5){
    setTarget(D.target==='rational'?'irrational':'rational',true);
    D.switchIn=Math.random()<0.5?2:3;
  } else D.switchIn=1;
}
function crashFloor(){
  D.hearts--;updateHud();showMsg('Too low! Keep flapping.');
  D.log.push({ev:'floor'});
  explode(D.dr.x,D.dr.y);
}
function respawn(){
  if(D.hearts<=0){endRound(false);return;}
  D.dr.y=EDGE+R+20*S;D.dr.vy=1*S;D.invinc=INVINC_MS;
  initTailSegs();
  D.state=D.passed>=GATES_TOTAL?'finishing':'playing';
  if(D.state==='finishing')D.finishT=FINISH_MS;
}

// ── UPDATE (time-based; dt = elapsed / 16.67 ms, sub-stepped) ──
function step(dt,ms){
  D.tf+=dt;
  D.theme+=(D.themeGoal-D.theme)*Math.min(1,0.05*dt);
  D.neutral+=((D.carry||D.hold?1:0)-D.neutral)*Math.min(1,0.08*dt);
  if(D.reveal){D.reveal.t+=ms;if(D.reveal.t>=D.reveal.dur)D.reveal=null;}
  D.gates.forEach(function(g){if(g.zone){var za=g.zone.state==='hidden'?0:g.zone.state==='shown'?1:0.25;g.zone.alpha+=(za-g.zone.alpha)*Math.min(1,0.08*dt);}});
  D.gates.forEach(function(g){if(g.flash>0)g.flash-=dt;if(g.dying)g.alpha=Math.max(0,g.alpha-0.045*dt);});
  D.particles.forEach(function(p){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=0.1*dt;if(!p.spark)p.rot=(p.rot||0)+(p.rv||0)*dt;p.life-=p.decay*dt;});
  D.particles=D.particles.filter(function(p){return p.life>0;});
  if(D.switchWait>0){D.switchWait-=ms;if(D.switchWait<=0&&D.passed<GATES_TOTAL&&D.hearts>0)trySwitch();}
  var st=D.state;
  if(st==='intro'||st==='countdown'||st==='end'){idleTail(dt);return;}
  if(st==='exploding'){D.explodeT-=ms;if(D.explodeT<=0)respawn();return;}
  var dr=D.dr;
  // autopilot (test hook only)
  if(D.autopilot!=='off'&&st==='playing')autopilot();
  if(D.invinc>0){
    D.invinc-=ms;dr.y+=dr.vy*0.25*dt;if(dr.y<EDGE+R)dr.y=EDGE+R;
  } else {
    dr.vy=Math.min(dr.vy+GRAVITY0*S*dt,MAX_DOWN0*S);dr.y+=dr.vy*dt;
    if(dr.y<EDGE+R){dr.y=EDGE+R;dr.vy=1*S;}
    if(dr.y>H-EDGE-R){
      dr.y=H-EDGE-R;
      if(st==='finishing'){dr.vy=-2*S;}
      else{crashFloor();return;}
    }
  }
  moveTail(dt);
  if(st==='finishing'){D.finishT-=ms;if(D.finishT<=0)endRound(D.hearts>0);return;}
  var sp=speed();
  for(var i=0;i<D.gates.length;i++){
    var g=D.gates[i];g.x-=sp*dt;if(g.drift)applyDrift(g);
    if(g.zone&&g.zone.state==='shown'&&dr.x>=g.x+g.zone.dx+g.zone.w/2)enterZone(g); // no collision: flying through transforms the number
    if(g.scored)continue;
    if(dr.x-R>g.x+GATE_THICK){
      var chosen=null;
      for(var j=0;j<g.portals.length;j++){var p=g.portals[j];if(dr.y>=p.y1-R&&dr.y<=p.y2+R){chosen=p;break;}}
      passGate(g,chosen);
      if(D.state==='exploding')return;
      continue;
    }
    if(dr.x+R>g.x&&dr.x-R<g.x+GATE_THICK&&D.invinc<=0){
      var inPortal=g.portals.some(function(p){return dr.y+R>p.y1&&dr.y-R<p.y2;});
      if(!inPortal){passGate(g,null);return;}
    }
  }
  var last=D.gates[D.gates.length-1];
  if(D.spawned<GATES_TOTAL&&(!last||last.x<W-spacing()))spawnGate(Math.max(W+40,last?last.x+spacing():0));
  D.gates=D.gates.filter(function(g){return g.x>-GATE_THICK-20&&g.alpha>0;});
  if(D.passed>=GATES_TOTAL&&D.state==='playing'){D.state='finishing';D.finishT=FINISH_MS;}
}
function autopilot(){
  var g=D.gates.filter(function(g){return !g.scored;})[0];if(!g)return;
  var zk=g.kind==='words'?(D.carry?D.carry.zin:(g.zone&&g.zone.zin)):null; // test autopilot reads the zone as soon as it is armed
  var goal=g.kind==='words'?parentOf(zk?zk.res:D.cur):D.target;
  var right=D.autopilot==='correct'||(D.autopilot==='wrongzone'&&g.kind!=='words'); // 'wrongzone': right everywhere except the zone gates
  var want=right?goal:(goal==='rational'?'irrational':'rational');
  var p=g.portals.filter(function(p){return portalParent(p)===want;})[0];
  var cy=p.cy;
  if(g.drift){var fr=Math.max(0,(g.x-D.dr.x)/speed());cy=p.cy0+driftOff(g,D.tf+Math.min(fr,40));} // aim where the portal will be
  var ty=D.autopilot==='wall'?(g.portals[0].y2+g.portals[1].y1)/2:(D.autopilot==='floor'?H:cy);
  if(D.autopilot==='floor')return;
  if(D.dr.y>ty+6*S&&D.dr.vy>-1.5*S)flap();
}
function moveTail(dt){
  // Path-following tail: bead i sits where the dragon's flight path was i*gap px ago (the world scrolls left),
  // plus a bounded sinusoidal ripple. No spring chain, so a long tail can never whip or blow up.
  var segs=D.tailSegs;if(!segs.length)return;
  var hist=D.hist;hist.push({t:D.tf,y:D.dr.y});
  var gap=SEG_GAP0*S,fpb=gap/speed(),horizon=segs.length*fpb+10;
  while(hist.length>2&&hist[1].t<D.tf-horizon)hist.shift();
  var j=hist.length-1;
  for(var i=0;i<segs.length;i++){
    var tt=D.tf-i*fpb;
    while(j>0&&hist[j].t>tt)j--;
    var h0=hist[j],h1=hist[Math.min(j+1,hist.length-1)],y;
    if(tt<=h0.t||h1===h0)y=h0.y;else y=h0.y+(h1.y-h0.y)*(tt-h0.t)/(h1.t-h0.t||1);
    segs[i].x=D.dr.x-R*0.7-i*gap;
    segs[i].y=y+waveOff(i)+TAIL_GRAVITY*i*i*0.05*S;
  }
}
function waveOff(i){return i===0?0:Math.sin(D.tf*0.08-i*0.7)*(2+i*0.5)*S;}
function idleTail(dt){
  D.dr.y=H*0.5+Math.sin(D.tf*0.03)*24*S;
  moveTail(dt);
}

// ── DRAW ──
function drawBg(){
  // RATIONAL: calm deep purple
  var g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1d0f45');g.addColorStop(1,'#0a0620');
  cx.fillStyle=g;cx.fillRect(0,0,W,H);
  // IRRATIONAL: soft drifting rainbow bands in digit colors, dimmed
  if(D.theme>0.01){
    cx.save();cx.globalAlpha=D.theme;
    var period=W*1.4,off=(D.tf*0.6*S)%period;
    var rg=cx.createLinearGradient(-off,0,-off+period*2,H*0.35);
    var n=RAINBOW.length;
    for(var k=0;k<=2*n;k++)rg.addColorStop(k/(2*n),RAINBOW[k%n]);
    cx.fillStyle=rg;cx.fillRect(0,0,W,H);
    cx.fillStyle='rgba(8,6,22,0.68)';cx.fillRect(0,0,W,H);
    cx.restore();
  }
  if(D.neutral>0.01){cx.fillStyle='rgba(9,9,14,'+(0.93*D.neutral)+')';cx.fillRect(0,0,W,H);} // neutral dark sky: classify what you carry
  var t=D.tf*0.007;
  for(var i=0;i<D.stars.length;i++){var s=D.stars[i];
    cx.globalAlpha=s.a*(0.6+0.4*Math.sin(t+s.tw));cx.fillStyle='#fff';cx.beginPath();cx.arc(s.x,s.y,s.r,0,Math.PI*2);cx.fill();}
  cx.globalAlpha=1;
  // floor glow so students can see the danger line
  var fy=H-EDGE;
  var fg=cx.createLinearGradient(0,fy-6,0,H);fg.addColorStop(0,'rgba(247,37,133,0)');fg.addColorStop(0.15,'rgba(247,37,133,0.35)');fg.addColorStop(1,'rgba(40,6,30,0.6)');
  cx.fillStyle=fg;cx.fillRect(0,fy-6,W,H-fy+6);
}
function drawEnergyWall(x,y1,y2,t){
  if(y2<=y1)return;var h=y2-y1;
  var grad=cx.createLinearGradient(x,0,x+GATE_THICK,0);
  grad.addColorStop(0,'#0a0a24');grad.addColorStop(0.3,'#12122e');grad.addColorStop(0.7,'#12122e');grad.addColorStop(1,'#0a0a24');
  cx.fillStyle=grad;cx.fillRect(x,y1,GATE_THICK,h);
  var edge=function(ex){
    cx.save();cx.strokeStyle='#00d4ff';cx.lineWidth=1.5;cx.shadowColor='#00d4ff';cx.shadowBlur=8;
    cx.beginPath();cx.moveTo(ex,y1);var yy=y1;
    while(yy<y2){var stp=8+Math.random()*12;cx.lineTo(ex+(Math.random()-0.5)*6*Math.sin(t*3+yy*0.05),yy+stp);yy+=stp;}
    cx.lineTo(ex,y2);cx.stroke();cx.restore();
  };
  edge(x+2);edge(x+GATE_THICK-2);
  cx.save();
  for(var i=0;i<3;i++){cx.fillStyle='#00d4ff';cx.shadowColor='#00d4ff';cx.shadowBlur=10;cx.globalAlpha=0.6+Math.random()*0.4;
    cx.beginPath();cx.arc(x+Math.random()*GATE_THICK,y1+Math.random()*h,1.5,0,Math.PI*2);cx.fill();}
  cx.restore();
}
function drawPortalBack(x,p,a,t){
  var ph=p.y2-p.y1,pw=GATE_THICK,pcx=x+pw/2,col=PORTAL_COLOR;
  cx.save();cx.globalAlpha=a;cx.beginPath();cx.rect(pcx-pw,p.cy-ph,pw,ph*2);cx.clip();
  cx.fillStyle=col+'28';cx.beginPath();cx.ellipse(pcx,p.cy,pw*0.52,ph*0.5,0,0,Math.PI*2);cx.fill();
  cx.strokeStyle=col;cx.lineWidth=3;cx.shadowColor=col;cx.shadowBlur=22+Math.sin(t*4+p.cy)*8;
  cx.beginPath();cx.ellipse(pcx,p.cy,pw*0.52,ph*0.5,0,0,Math.PI*2);cx.stroke();cx.shadowBlur=0;
  cx.strokeStyle=col+'55';cx.lineWidth=1.2;cx.beginPath();cx.ellipse(pcx,p.cy,pw*0.36,ph*0.34,t*0.5,0,Math.PI*2);cx.stroke();
  cx.restore();
}
function drawPortalFront(x,p,a,t){
  var ph=p.y2-p.y1,pw=GATE_THICK,pcx=x+pw/2,col=PORTAL_COLOR;
  cx.save();cx.globalAlpha=a;cx.beginPath();cx.rect(pcx,p.cy-ph,pw,ph*2);cx.clip();
  cx.strokeStyle=col;cx.lineWidth=4;cx.shadowColor=col;cx.shadowBlur=30+Math.sin(t*4+p.cy)*10;
  cx.beginPath();cx.ellipse(pcx,p.cy,pw*0.52,ph*0.5,0,0,Math.PI*2);cx.stroke();cx.shadowBlur=0;
  cx.strokeStyle='rgba(255,255,255,0.5)';cx.lineWidth=1.2;cx.beginPath();cx.ellipse(pcx,p.cy,pw*0.52,ph*0.5,0,0,Math.PI*2);cx.stroke();
  cx.restore();
  // the number: big, white, on a dark pill
  cx.save();cx.globalAlpha=a;
  var fs=Math.round(30*S),family="'Space Mono',monospace";
  if(p.word){fs=Math.round(21*S);family='Orbitron,monospace';}
  cx.font='700 '+fs+'px '+family;
  var label=p.word?p.word.toUpperCase():numText(p.num);
  var tw=cx.measureText(label).width,padX=12*S,padY=8*S;
  cx.fillStyle='rgba(6,4,18,0.88)';cx.strokeStyle=col+'aa';cx.lineWidth=2;
  cx.beginPath();cx.roundRect(pcx-tw/2-padX,p.cy-fs/2-padY,tw+padX*2,fs+padY*2,[10*S]);cx.fill();cx.stroke();
  cx.fillStyle='#fff';
  if(p.word){cx.textAlign='center';cx.textBaseline='middle';cx.fillText(label,pcx,p.cy+fs*0.06);}
  else drawNum(p.num,pcx,p.cy+fs*0.04,fs,family,700);
  cx.restore();
}
var ZONE_COL={sq:'#00e5ff',rt:'#ffb020'};
function drawZone(g){
  var z=g.zone;if(!z||z.alpha<0.02||!z.op)return;
  var x=g.x+z.dx,w=z.w,col=ZONE_COL[z.op],t=D.tf;
  cx.save();cx.globalAlpha=z.alpha;
  var gr=cx.createLinearGradient(x,0,x+w,0);gr.addColorStop(0,col+'00');gr.addColorStop(0.5,col+'55');gr.addColorStop(1,col+'00');
  cx.fillStyle=gr;cx.fillRect(x-w*0.5,0,w*2,H);
  cx.strokeStyle=col;cx.lineWidth=2;cx.shadowColor=col;cx.shadowBlur=18+Math.sin(t*0.1)*6;
  cx.setLineDash([10*S,8*S]);cx.lineDashOffset=-t*1.5;
  cx.beginPath();cx.moveTo(x,0);cx.lineTo(x,H);cx.moveTo(x+w,0);cx.lineTo(x+w,H);cx.stroke();cx.setLineDash([]);
  var label=z.op==='sq'?'x²':'√x',fs=Math.round(46*S);
  cx.font='900 '+fs+'px Orbitron,monospace';cx.textAlign='center';cx.textBaseline='middle';
  [0.3,0.62].forEach(function(f){
    var y=EDGE+(H-2*EDGE)*f;
    cx.shadowBlur=0;cx.fillStyle='rgba(6,4,18,0.8)';cx.beginPath();cx.roundRect(x+w/2-fs*1.05,y-fs*0.68,fs*2.1,fs*1.36,[12*S]);cx.fill();
    cx.strokeStyle=col;cx.lineWidth=2;cx.stroke();
    cx.fillStyle='#fff';cx.shadowColor=col;cx.shadowBlur=16;cx.fillText(label,x+w/2,y+2*S);
  });
  cx.restore();
}
function drawGateBack(g){
  if(g.alpha<=0)return;var t=D.tf*0.0167;
  var gaps=g.portals.map(function(p){return{y1:p.y1,y2:p.y2};}).sort(function(a,b){return a.y1-b.y1;});
  var wy=0;gaps.forEach(function(gp){drawEnergyWall(g.x,wy,gp.y1,t);wy=gp.y2;});drawEnergyWall(g.x,wy,H,t);
  g.portals.forEach(function(p){drawPortalBack(g.x,p,g.alpha,t);});
  if(g.flash>0){cx.globalAlpha=Math.min(1,g.flash/35)*0.45;cx.fillStyle=g.fc;cx.fillRect(0,0,W,H);cx.globalAlpha=1;}
}
function drawGateFront(g){
  if(g.alpha<=0)return;var t=D.tf*0.0167;g.portals.forEach(function(p){drawPortalFront(g.x,p,g.alpha,t);});
  if(g.drift&&g.drift.amp>0){ // INSANE: chevrons show which way the portals are drifting
    var up=Math.cos(2*Math.PI*D.tf/DRIFT_PERIOD_F+g.drift.ph)<0,cxp=g.x+GATE_THICK/2,fs=Math.round(18*S);
    cx.save();cx.globalAlpha=g.alpha*0.85;cx.fillStyle=PORTAL_COLOR;cx.shadowColor=PORTAL_COLOR;cx.shadowBlur=10;
    cx.font='700 '+fs+'px Space Mono,monospace';cx.textAlign='center';cx.textBaseline='middle';
    g.portals.forEach(function(p){var ch=up?'▲':'▼';cx.fillText(ch,cxp,up?p.y1-fs*0.7:p.y2+fs*0.7);});
    cx.restore();
  }
}
function drawTail(){
  var segs=D.tailSegs,cells=D.tailCells;if(!segs.length||!cells.length)return;
  var n=cells.length,i;
  cx.save();cx.strokeStyle='rgba(120,100,200,0.25)';cx.lineWidth=3;cx.lineCap='round';cx.beginPath();
  for(i=0;i<n;i++){var sg=segs[Math.min(i+1,segs.length-1)];i===0?cx.moveTo(sg.x,sg.y):cx.lineTo(sg.x,sg.y);}
  cx.stroke();cx.restore();
  if(D.reveal){drawReveal();return;}
  for(i=n-1;i>=0;i--)drawBead(cells[i],segs[Math.min(i+1,segs.length-1)],i,n,1,1);
}
// RD2 reveal: the old tail is pulled into the head while the true value's tail grows out bead by bead
function drawReveal(){
  var rv=D.reveal,segs=D.tailSegs,p=Math.min(1,rv.t/rv.dur),i;
  var pOld=Math.min(1,p/0.55),eo=pOld*pOld*pOld,s1=segs[1];
  var from=rv.from,nf=from.length;
  for(i=nf-1;i>=0;i--){
    var sg=segs[Math.min(i+1,segs.length-1)];
    drawBead(from[i],{x:sg.x+(s1.x-sg.x)*eo,y:sg.y+(s1.y-sg.y)*eo},i,nf,Math.max(0.05,1-eo*0.7),1-pOld);
  }
  var to=rv.to,nt=to.length,pNew=Math.max(0,(p-0.35)/0.65);
  for(i=nt-1;i>=0;i--){
    var k=Math.max(0,Math.min(1,pNew*(nt+2)-i));if(k<=0)continue;
    var pop=k<1?0.4+k*0.9:1;
    drawBead(to[i],segs[Math.min(i+1,segs.length-1)],i,nt,pop,Math.min(1,k));
  }
}
function drawBead(c,seg,i,n,scaleMul,alphaMul){
  if(alphaMul<=0.01)return;
  var sc=Math.max(0.40,1-(i/n)*0.58)*scaleMul,r=CELL*sc,al=Math.max(0.15,1-(i/n)*0.72)*alphaMul;
  if(c.dot){cx.globalAlpha=al*0.6;cx.fillStyle='rgba(200,190,240,0.9)';cx.beginPath();cx.arc(seg.x,seg.y,r*0.35,0,Math.PI*2);cx.fill();cx.globalAlpha=1;return;}
  if(c.ellipsis){cx.globalAlpha=Math.max(0.5*alphaMul,al);cx.fillStyle='rgba(220,210,255,0.95)';cx.font='bold '+Math.round(Math.max(14*S,r*1.3))+'px Space Mono,monospace';
    cx.textAlign='center';cx.textBaseline='middle';cx.fillText('…',seg.x,seg.y);cx.globalAlpha=1;return;}
  cx.globalAlpha=al;cx.shadowColor=c.color;cx.shadowBlur=r*0.8*al;
  cx.fillStyle='#0a0a1a';cx.beginPath();cx.arc(seg.x,seg.y,r,0,Math.PI*2);cx.fill();
  cx.strokeStyle=c.color;cx.lineWidth=r*0.28;cx.beginPath();cx.arc(seg.x,seg.y,r*0.78,0,Math.PI*2);cx.stroke();cx.shadowBlur=0;
  if(r>6){cx.fillStyle='#fff';cx.font='700 '+Math.round(r*0.88)+'px Space Mono,monospace';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(c.ch,seg.x,seg.y+1);}
  cx.globalAlpha=1;
}
function drawHead(x,y,vy){
  if(D.state==='exploding')return;
  if(D.invinc>0&&Math.floor(D.invinc/50)%2===0)return;
  var ang=Math.min(Math.max(vy/S*0.04,-0.45),0.65),f=D.tf;
  cx.save();cx.translate(x,y);cx.rotate(ang);
  // neck
  cx.fillStyle='#181830';cx.beginPath();cx.arc(-R*0.8,0,R*0.55,0,Math.PI*2);cx.fill();
  cx.strokeStyle='rgba(120,100,255,0.4)';cx.lineWidth=1;cx.beginPath();cx.arc(-R*0.8,0,R*0.55,0,Math.PI*2);cx.stroke();
  // wings
  var wb=Math.sin(f*0.12)*10*S;
  cx.fillStyle='rgba(108,99,255,0.5)';cx.beginPath();cx.moveTo(-R*0.2,-R*0.4);
  cx.quadraticCurveTo(-R*1.6,-R*1.3+wb,0,-R*0.95+wb*0.3);cx.quadraticCurveTo(R*0.1,-R*0.6,-R*0.2,-R*0.4);cx.fill();
  cx.fillStyle='rgba(108,99,255,0.28)';cx.beginPath();cx.moveTo(-R*0.2,R*0.3);
  cx.quadraticCurveTo(-R*1.5,R*1.2-wb,0,R*0.85-wb*0.3);cx.quadraticCurveTo(R*0.1,R*0.55,-R*0.2,R*0.3);cx.fill();
  // skull
  var sg=cx.createRadialGradient(-R*0.15,-R*0.25,R*0.1,0,0,R);sg.addColorStop(0,'#3a3a70');sg.addColorStop(0.6,'#20204a');sg.addColorStop(1,'#0c0c22');
  cx.fillStyle=sg;cx.beginPath();cx.arc(0,0,R,0,Math.PI*2);cx.fill();
  cx.strokeStyle='rgba(140,120,255,0.5)';cx.lineWidth=1.5;cx.beginPath();cx.arc(0,0,R,0,Math.PI*2);cx.stroke();
  // horns
  cx.fillStyle='#8070e0';cx.shadowColor='#6c63ff';cx.shadowBlur=8;
  cx.beginPath();cx.moveTo(-R*0.2,-R*0.85);cx.lineTo(-R*0.38,-R*1.55);cx.lineTo(0,-R*0.9);cx.closePath();cx.fill();
  cx.beginPath();cx.moveTo(R*0.15,-R*0.88);cx.lineTo(R*0.05,-R*1.5);cx.lineTo(R*0.38,-R*0.88);cx.closePath();cx.fill();cx.shadowBlur=0;
  // eye
  var ex=-R*0.1,ey=-R*0.28;
  cx.strokeStyle='rgba(200,180,255,0.7)';cx.lineWidth=1.5;cx.lineCap='round';
  cx.beginPath();cx.moveTo(ex-R*0.18,ey-R*0.16);cx.quadraticCurveTo(ex,ey-R*0.26,ex+R*0.18,ey-R*0.12);cx.stroke();
  cx.fillStyle='#ddd8ff';cx.beginPath();cx.ellipse(ex,ey,R*0.2,R*0.16,0.1,0,Math.PI*2);cx.fill();
  cx.fillStyle='#1a0838';cx.beginPath();cx.arc(ex+R*0.03,ey,R*0.11,0,Math.PI*2);cx.fill();
  cx.fillStyle='#040010';cx.beginPath();cx.ellipse(ex+R*0.03,ey,R*0.035,R*0.10,0,0,Math.PI*2);cx.fill();
  cx.fillStyle='rgba(255,255,255,0.9)';cx.beginPath();cx.arc(ex-R*0.04,ey-R*0.05,R*0.04,0,Math.PI*2);cx.fill();
  // snout
  var sl=R*2.8,tip=R*0.10;
  cx.fillStyle='#1c1c40';cx.beginPath();cx.moveTo(R*0.7,-R*0.15);cx.quadraticCurveTo(R*1.4,-R*0.22,R*0.7+sl,-tip*0.5);
  cx.lineTo(R*0.7+sl,tip*0.5);cx.quadraticCurveTo(R*1.4,R*0.05,R*0.7,R*0.08);cx.closePath();cx.fill();
  cx.strokeStyle='rgba(140,120,255,0.45)';cx.lineWidth=1;cx.stroke();
  cx.fillStyle='#161630';cx.beginPath();cx.moveTo(R*0.7,R*0.18);cx.quadraticCurveTo(R*1.4,R*0.30,R*0.7+sl,tip*0.5+2);
  cx.lineTo(R*0.7+sl,-tip*0.5);cx.quadraticCurveTo(R*1.4,R*0.08,R*0.7,R*0.08);cx.closePath();cx.fill();
  cx.strokeStyle='rgba(130,110,255,0.38)';cx.lineWidth=1;cx.stroke();
  cx.fillStyle='rgba(235,230,255,0.9)';
  for(var t1=0;t1<5;t1++){var tx=R*0.85+t1*(sl-R*0.3)/5,ty=R*0.08-(t1/5)*R*0.08;cx.beginPath();cx.moveTo(tx-3*S,ty);cx.lineTo(tx,ty+7*S);cx.lineTo(tx+3*S,ty);cx.fill();}
  for(var t2=0;t2<5;t2++){var tx2=R*0.85+t2*(sl-R*0.3)/5+R*0.05,ty2=R*0.18-(t2/5)*R*0.06;cx.beginPath();cx.moveTo(tx2-3*S,ty2-1);cx.lineTo(tx2,ty2-7*S);cx.lineTo(tx2+3*S,ty2-1);cx.fill();}
  cx.fillStyle='rgba(100,80,200,0.55)';
  cx.beginPath();cx.ellipse(R*0.7+sl-R*0.35,-R*0.08,3*S,2*S,0.2,0,Math.PI*2);cx.fill();
  cx.beginPath();cx.ellipse(R*0.7+sl-R*0.22,-R*0.04,2.5*S,1.5*S,0.2,0,Math.PI*2);cx.fill();
  // number egg
  var ex2=R*1.4,ey2=R*0.13,er=R*0.86;
  cx.save();cx.translate(ex2,ey2);
  for(var i=0;i<10;i++){var ra=(i/10)*Math.PI*2+f*0.01,r1=er*1.1,r2=er*1.6+Math.sin(f*0.05+i)*er*0.15;
    cx.strokeStyle='rgba(160,140,255,'+(0.12+0.06*Math.sin(f*0.04+i))+')';cx.lineWidth=2;
    cx.beginPath();cx.moveTo(Math.cos(ra)*r1,Math.sin(ra)*r1);cx.lineTo(Math.cos(ra)*r2,Math.sin(ra)*r2);cx.stroke();}
  cx.restore();
  cx.shadowColor='rgba(180,160,255,0.9)';cx.shadowBlur=er*1.2;cx.strokeStyle='rgba(200,180,255,0.85)';cx.lineWidth=2.5;
  cx.beginPath();cx.arc(ex2,ey2,er,0,Math.PI*2);cx.stroke();cx.shadowBlur=0;
  cx.fillStyle='#04040e';cx.beginPath();cx.arc(ex2,ey2,er,0,Math.PI*2);cx.fill();
  cx.strokeStyle='rgba(130,110,220,0.4)';cx.lineWidth=1;cx.beginPath();cx.arc(ex2,ey2,er*0.82,0,Math.PI*2);cx.stroke();
  cx.fillStyle='rgba(255,255,255,0.3)';cx.beginPath();cx.ellipse(ex2-er*0.28,ey2-er*0.3,er*0.16,er*0.09,-0.4,0,Math.PI*2);cx.fill();
  if(D.cur){
    cx.fillStyle='#fff';cx.shadowColor='rgba(220,210,255,0.95)';cx.shadowBlur=6;
    drawNum(D.cur,ex2,ey2+1,Math.round(er*0.95),"'Space Mono',monospace",700,er*1.7);cx.shadowBlur=0;
  }
  cx.restore();
}
function drawParticles(){
  D.particles.forEach(function(p){
    cx.globalAlpha=Math.max(0,p.life);
    if(p.spark){cx.fillStyle=p.color;cx.beginPath();cx.arc(p.x,p.y,Math.max(0,p.sz*p.life),0,Math.PI*2);cx.fill();}
    else{cx.save();cx.translate(p.x,p.y);cx.rotate(p.rot||0);cx.fillStyle=p.color;cx.shadowColor=p.color;cx.shadowBlur=p.sz;
      var s=Math.max(0,p.sz*p.life);cx.beginPath();cx.roundRect(-s/2,-s/2,s,s,[s*0.2]);cx.fill();cx.shadowBlur=0;
      if(s>7&&p.ch){cx.fillStyle='rgba(0,0,0,0.7)';cx.font='700 '+Math.round(s*0.54)+'px Space Mono,monospace';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(p.ch,0,0);}
      cx.restore();}
    cx.globalAlpha=1;
  });
}
function draw(){
  drawBg();
  D.gates.forEach(drawZone);
  D.gates.forEach(drawGateBack);
  if(D.state!=='exploding')drawTail();
  drawHead(D.dr.x,D.dr.y,D.dr.vy);
  D.gates.forEach(drawGateFront);
  drawParticles();
}

// ── LOOP ──
function loop(now){
  if(!D.open)return;
  requestAnimationFrame(loop);
  var ms=Math.min(50,Math.max(0,now-D.lastT));D.lastT=now;
  if(!D.freeze){
    ms*=D.timeScale;
    var dtTotal=ms/16.67,n=Math.max(1,Math.ceil(dtTotal)),sub=dtTotal/n;
    for(var i=0;i<n;i++){step(sub,ms/n);if(!D.open)return;}
  }
  draw();
}

// ── DOM ──
function buildDom(){
  var css=document.createElement('style');
  css.textContent=[
    '.dr-root{position:fixed;inset:0;z-index:1000;display:none;background:#0a0620;user-select:none;-webkit-user-select:none;}',
    '.dr-root.open{display:block;}',
    '.dr-root canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:pointer;}',
    '.dr-hud{position:absolute;top:14px;font-family:Orbitron,monospace;font-weight:700;color:#e8e8f0;font-size:1rem;letter-spacing:0.08em;pointer-events:none;background:rgba(6,4,18,0.6);border:1px solid rgba(255,255,255,0.15);border-radius:12px;padding:8px 14px;}',
    '.dr-hud.l{left:16px;} .dr-hud.r{right:16px;font-size:1.3rem;letter-spacing:4px;padding:5px 12px;}',
    '.dr-top{position:absolute;top:6px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;opacity:0;transition:opacity 0.3s;}',
    '.dr-top.show{opacity:1;}',
    '.dr-nowfind{font-family:Syne,sans-serif;font-weight:800;font-size:0.95rem;letter-spacing:0.2em;text-transform:uppercase;color:#fff;height:1.2rem;opacity:0;transition:opacity 0.25s;text-shadow:0 2px 6px #000;}',
    '.dr-nowfind.show{opacity:1;}',
    '.dr-word{font-family:Orbitron,monospace;font-weight:900;font-size:3.4rem;line-height:1.05;letter-spacing:0.06em;white-space:nowrap;}',
    '.dr-word.rational span{color:#efe6ff;text-shadow:0 0 18px rgba(190,160,255,0.8),0 2px 0 rgba(0,0,0,0.6);}',
    '.dr-word.pulse{animation:drPulse 0.9s ease-out;}',
    '@keyframes drPulse{0%{transform:scale(1.45);}40%{transform:scale(0.95);}100%{transform:scale(1);}}',
    '.dr-msg{margin-top:6px;font-family:"Space Mono",monospace;font-weight:700;font-size:1.25rem;color:#fff;background:rgba(6,4,18,0.85);border:1px solid rgba(247,37,133,0.7);border-radius:10px;padding:4px 14px;opacity:0;transition:opacity 0.2s;white-space:nowrap;}',
    '.dr-msg.show{opacity:1;}',
    '.dr-card{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(14,10,34,0.94);border:2px solid #6c63ff;border-radius:20px;padding:34px 46px;text-align:center;color:#e8e8f0;box-shadow:0 0 60px rgba(108,99,255,0.45);display:none;max-width:92vw;}',
    '.dr-card.show{display:block;}',
    '.dr-title{font-family:Orbitron,monospace;font-weight:900;font-size:2.8rem;background:linear-gradient(135deg,#ffd700,#ff9f43);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:14px;}',
    '.dr-line{font-family:Syne,sans-serif;font-weight:700;font-size:1.2rem;margin-bottom:10px;}',
    '.dr-hint{font-family:Syne,sans-serif;font-size:0.85rem;letter-spacing:0.12em;text-transform:uppercase;color:#9ca3af;margin-bottom:24px;}',
    '.dr-btn{font-family:Orbitron,monospace;font-weight:700;font-size:1rem;letter-spacing:0.1em;text-transform:uppercase;padding:16px 52px;border-radius:14px;border:none;background:linear-gradient(135deg,#6c63ff,#9580ff);color:#fff;cursor:pointer;box-shadow:0 0 40px rgba(108,99,255,0.5);}',
    '.dr-btn:hover{transform:translateY(-2px);}',
    '.dr-count{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-family:Orbitron,monospace;font-weight:900;font-size:9rem;color:#ffd700;filter:drop-shadow(0 0 40px rgba(255,215,0,0.8));pointer-events:none;display:none;}',
    '.dr-count.show{display:block;animation:drPop 0.35s cubic-bezier(0.34,1.56,0.64,1);}',
    '@keyframes drPop{from{transform:translate(-50%,-50%) scale(0.2);opacity:0;}to{transform:translate(-50%,-50%) scale(1);opacity:1;}}',
    '.dr-end.win{border-color:#2ecc8e;box-shadow:0 0 60px rgba(46,204,142,0.5);}',
    '.dr-end.lose{border-color:#f72585;box-shadow:0 0 60px rgba(247,37,133,0.5);}',
    '.dr-end.win .dr-title{background:linear-gradient(135deg,#2ecc8e,#b6ffd9);-webkit-background-clip:text;background-clip:text;}',
    '.dr-end.lose .dr-title{background:linear-gradient(135deg,#f72585,#ff9fc8);-webkit-background-clip:text;background-clip:text;}',
    '.dr-end .dr-line{font-size:1.5rem;margin:0;}',
    '.dr-end.win .dr-line{font-family:Orbitron,monospace;font-size:2rem;color:#ffd700;}'
  ].join('\n');
  if(RD2)css.textContent+='\n'+[
    '.dr-nowfind{font-size:1.1rem;height:1.45rem;color:#fff;text-shadow:0 2px 3px #000,0 0 10px rgba(0,0,0,0.95),0 0 2px #000;}',
    '.dr-word.carry{font-size:2.3rem;color:#f1f1f6;text-shadow:0 0 16px rgba(255,255,255,0.35),0 2px 0 rgba(0,0,0,0.7);}',
    '.dr-carry{display:none;margin-top:4px;font-family:"Space Mono",monospace;font-weight:700;font-size:2.6rem;line-height:1.1;color:#fff;background:rgba(6,4,18,0.8);border:2px solid rgba(255,255,255,0.35);border-radius:14px;padding:2px 22px;text-shadow:0 0 14px rgba(200,190,255,0.7);}',
    '.dr-carry.show{display:block;}',
    '.dr-msg.good{border-color:rgba(46,204,142,0.8);}',
    '.dr-new{font-family:Syne,sans-serif;font-weight:800;font-size:1.25rem;color:#ffd700;margin:-2px 0 12px;}',
    '.dr-new:empty{display:none;}'
  ].join('\n');
  document.head.appendChild(css);
  root=document.createElement('div');root.className='dr-root';root.id='dragon-round';
  root.innerHTML=
    '<canvas></canvas>'+
    '<div class="dr-hud l" id="dr-gate">Gate 1 / 8</div>'+
    '<div class="dr-hud r" id="dr-hearts"></div>'+
    '<div class="dr-top" id="dr-top"><div class="dr-nowfind" id="dr-nowfind">Now find:</div><div class="dr-word" id="dr-word"></div><div class="dr-msg" id="dr-msg"></div></div>'+
    '<div class="dr-card" id="dr-intro"><div class="dr-title">DRAGON ROUND</div>'+
      '<div class="dr-line">Fly through the gate whose number matches the word at the top.</div>'+
      '<div class="dr-hint">Click, tap, or Space to flap · 8 gates · 2 hearts</div>'+
      '<button class="dr-btn" id="dr-start">▶ Start</button></div>'+
    '<div class="dr-count" id="dr-count">3</div>'+
    '<div class="dr-card dr-end" id="dr-end"><div class="dr-title" id="dr-end-title"></div><div class="dr-line" id="dr-end-sub"></div></div>';
  document.body.appendChild(root);
  cv=root.querySelector('canvas');cx=cv.getContext('2d');
  elWord=root.querySelector('#dr-word');elNowFind=root.querySelector('#dr-nowfind');elMsg=root.querySelector('#dr-msg');
  elGate=root.querySelector('#dr-gate');elHearts=root.querySelector('#dr-hearts');elIntro=root.querySelector('#dr-intro');
  elCount=root.querySelector('#dr-count');elEnd=root.querySelector('#dr-end');elEndTitle=root.querySelector('#dr-end-title');
  elEndSub=root.querySelector('#dr-end-sub');elTop=root.querySelector('#dr-top');
  if(RD2){
    elCarry=document.createElement('div');elCarry.className='dr-carry';elCarry.id='dr-carry';elWord.parentNode.insertBefore(elCarry,elMsg);
    elNew=document.createElement('div');elNew.className='dr-new';elNew.id='dr-new';
    var hint=elIntro.querySelector('.dr-hint');elIntro.insertBefore(elNew,hint);
  }
  root.querySelector('#dr-start').addEventListener('click',function(e){e.stopPropagation();beginCountdown();});
  cv.addEventListener('pointerdown',function(e){e.preventDefault();flap();});
  // While the round is open, Space belongs to the dragon only (capture phase, nothing underneath sees it).
  var keyGuard=function(e){
    if(!D.open)return;
    var isSpace=e.code==='Space'||e.key===' ';
    e.preventDefault();e.stopImmediatePropagation();
    if(e.type==='keydown'&&isSpace&&!e.repeat){if(D.state==='intro')beginCountdown();else flap();}
  };
  window.addEventListener('keydown',keyGuard,true);
  window.addEventListener('keyup',keyGuard,true);
  window.addEventListener('keypress',keyGuard,true);
  window.addEventListener('resize',function(){if(D.open){var oldH=H;resize();if(oldH)D.dr.y=D.dr.y*H/oldH;}});
}

// ── HOOKS INTO THE MAIN GAME ──
var origLevelUp=window.triggerLevelUp;
window.triggerLevelUp=function(newMode){
  if(D.open||trainingMode||!gameActive)return origLevelUp(newMode);
  openRound(newMode);
};
var origStart=window.startGame,helpersUsed=false;
window.startGame=function(){
  var r=origStart.apply(this,arguments);
  if(!helpersUsed){
    helpersUsed=true;
    var s=parseInt(P.get('streak')||'',10);
    if(s>0&&mode==='normal'){streak=Math.min(s,MODES.normal.threshold-1);document.getElementById('s-streak').textContent=streak;}
    if(P.get('dragon')==='now')setTimeout(function(){if(!trainingMode&&MODES[mode].next)openRound(MODES[mode].next);},300);
    var PREV={crazy:'mega',ultra:'crazy',insane:'ultra'},dn=P.get('dragon');
    if(RD2&&PREV[dn])setTimeout(function(){if(trainingMode)return;mode=PREV[dn];updateModeUI();openRound(dn);},300);
  }
  return r;
};

buildDom();

// Debug/test hook (flag on only)
window.__dragon={
  get state(){return D.state;},get open(){return D.open;},get target(){return D.target;},get passed(){return D.passed;},
  get hearts(){return D.hearts;},get cur(){return D.cur;},get gates(){return D.gates;},get log(){return D.log;},
  get tailCells(){return D.tailCells;},get tier(){return D.tier;},get next(){return D.next;},
  set autopilot(v){D.autopilot=v;},get autopilot(){return D.autopilot;},
  set timeScale(v){D.timeScale=v;},set freeze(v){D.freeze=!!v;},
  buildTail:buildTail,tailDigitCount:tailDigitCount,openRound:openRound,setTarget:function(t){setTarget(t,true);},
  start:beginCountdown,metrics:function(){return{W:W,H:H,S:S,R:R,EDGE:EDGE,speed:speed(),spacing:spacing(),dr:{x:D.dr.x,y:D.dr.y,vy:D.dr.vy}};},
  get rd2(){return RD2;},get cfg(){return D.cfg;},get plan(){return D.plan;},get carry(){return D.carry;},get reveal(){return D.reveal;},
  zin:ZIN,look:LOOK,makePlan:makePlan,rounds:ROUNDS
};
})();
