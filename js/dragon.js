/* RD1 Dragon Round: a Flappy round between streak levels.
   On by default (live 12/20/26). ?flappy=0 turns it off (the old game, no round).
   Test helpers (flag on only): &streak=9 (start Normal at streak 9), &dragon=now (open a round when Play is pressed).
   RD2 (on by default since 12/26/26; ?rd2=0 off): harder rounds by the level being earned (CRAZY look-alikes, ULTRA x²/√x zones,
   INSANE zones + drifting portals), a small speed step per level; &dragon=crazy|ultra|insane opens that round.
   RD4 (only with ?rd4=1): snappy flap, word slap, plain egg, no zones, cave scenery, low stalactites (CRAZY), climbs and
   dives (ULTRA), a ground run (INSANE), and the FLY or FIRE chooser (needs js/meteors.js; contract at openChooser).
   &dragon=now|crazy|ultra|insane fly straight away, &dragon=run opens at the ground run, &choose=1 opens the chooser.
   RD5 (only with ?rd5=1, which also turns RD4 on): window.DragonRound5.open({level,round,hearts},done) = the run-or-fly round.
   &fly=1|2|3 opens that level right after Play. It never touches the main score, hearts or mode; done({won,points}) once. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('flappy')==='0')return;
if(typeof triggerLevelUp!=='function'||typeof BANK==='undefined'||typeof MODES==='undefined')return;
var RD2=P.get('rd2')!=='0',RD5=P.get('rd5')==='1',RD4=(P.get('rd4')||(P.get('rd2')==='0'?'0':'1'))!=='0'||RD5;
if(RD4)RD2=true;

// ── CONSTANTS (old Number Dragon values, per 60 Hz frame, at 768 px screen height) ──
var GATES_TOTAL=8,HEARTS=2;
var DR_R0=26,GRAVITY0=0.17,FLAP0=-3.8,MAX_UP0=-9,MAX_DOWN0=12;
var SPEED0=2.5;            // constant gate speed, no ramps
var GATE_THICK0=RD5?70:55,EDGE_BUFFER0=60,ZONE_N=6,SPACING0=600;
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
  cfg:null,plan:null,carry:null,reveal:null,neutral:0,
  // RD4 (y values are world y; the tunnel is shifted by yoffAt(world x), the camera follows)
  scroll:0,cam:0,segs:[],obs:[],run:null,runDone:false,runK:0,slap:null,eggT:0,shake:0,hover:0,rewind:0,pilot:null,
  r5:null,gnd:null,coy:0}; // RD5: r5 = the open run-or-fly round, gnd = what the dragon stands on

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
  if(RD5&&p.pre[0]==='∛')return drawCbrt(p.pre.slice(1),x,y,fs,family,weight,maxW);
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

function drawCbrt(t,x,y,fs,family,weight,maxW){ // cube root as √ with a small 3, so it looks the same with every font
  cx.font=weight+' '+fs+'px '+family;var ix=fs*0.32,w=cx.measureText('√'+t).width+ix;
  if(maxW&&w>maxW){fs=Math.max(6,fs*maxW/w);cx.font=weight+' '+fs+'px '+family;ix=fs*0.32;w=cx.measureText('√'+t).width+ix;}
  cx.textAlign='left';cx.textBaseline='middle';cx.fillText('√'+t,x-w/2+ix,y);
  cx.font=weight+' '+fs*0.6+'px '+family;cx.fillText('3',x-w/2-fs*0.02,y-fs*0.32);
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
  if(RD4)return spawnGate4(x);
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
  D.target=t;if(RD4&&pulse)startSlap(null);D.themeGoal=t==='irrational'?1:0;renderWord();
  if(pulse&&!RD4){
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
  elGate.textContent='Gate '+Math.min(GATES_TOTAL,D.passed+1)+' / '+GATES_TOTAL+(D.r5?' · '+D.r5.points+' points':'');
  elHearts.textContent='❤️'.repeat(Math.max(0,D.hearts))+'🖤'.repeat(Math.max(0,HEARTS-D.hearts));
}
function showMsg(text,good){
  elMsg.textContent=text;elMsg.classList.toggle('good',!!good);elMsg.classList.remove('show');void elMsg.offsetWidth;elMsg.classList.add('show');
  clearTimeout(showMsg._t);showMsg._t=setTimeout(function(){elMsg.classList.remove('show');},MSG_MS);
}

// ── OPEN / FLOW ──
function openRound(next,opt){
  if(D.open)return;
  D.open=true;D.next=next;D.r5=null;
  D.tier=streak<6?1:streak<16?2:3;
  D.used=new Set();
  if(typeof stopTimer==='function')stopTimer();
  if(typeof stopHintGlow==='function')stopHintGlow();
  answered=true;
  var tile=document.getElementById('drag-tile');if(tile)tile.classList.add('gone');
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  resize();
  D.gates=[];D.particles=[];D.hearts=HEARTS;D.passed=0;D.spawned=0;D.invinc=0;D.switchWait=0;D.log=[];
  D.cfg=RD4?(ROUNDS4[next]||ROUNDS4.mega):RD2?(ROUNDS[next]||PLAIN):PLAIN;D.plan=makePlan(D.cfg);D.carry=null;D.hold=null;D.reveal=null;D.neutral=0;
  if(elNew)elNew.textContent=D.cfg.news;
  if(RD4)reset4(opt||{});
  D.dr.y=H*0.5;D.dr.vy=0;
  var start=current||BANK[0];D.used.add(start.display);setNumber(start);if(RD4)D.tailCells=plainTail();initTailSegs();
  setTarget(Math.random()<0.5?'rational':'irrational',false);D.theme=D.themeGoal;
  D.switchIn=Math.random()<0.5?2:3;
  updateHud();
  elTop.classList.remove('show');elIntro.classList.add('show');elEnd.classList.remove('show');elCount.classList.remove('show');
  root.classList.add('open');
  D.state='intro';D.lastT=performance.now();
  if(RD4&&window.MeteorRound&&!(opt&&opt.direct))openChooser();
  requestAnimationFrame(loop);
}
function beginCountdown(){
  if(D.state!=='intro')return;
  elIntro.classList.remove('show');elTop.classList.add('show');
  if(D.r5){D.state='countdown';build5();startSlap(countdown4);return;}
  if(RD4){D.state='countdown';startSlap(countdown4);return;}
  D.state='countdown';var n=3;
  var show=function(){elCount.textContent=n;elCount.classList.remove('show');void elCount.offsetWidth;elCount.classList.add('show');};
  show();
  var tick=function(){n--;if(!D.open)return;if(n<=0){elCount.classList.remove('show');startPlay();return;}show();setTimeout(tick,1000);};
  setTimeout(tick,1000);
}
function startPlay(){
  if(D.r5)return startPlay5();
  if(RD4)return startPlay4();
  D.state='playing';D.dr.y=H*0.45;D.dr.vy=0;
  spawnGate(W+40);
}
function flap(){
  if(D.r5)return flap5();
  if(RD4)return flap4();
  if(D.state==='playing'||D.state==='finishing')D.dr.vy=Math.max(MAX_UP0*S,D.dr.vy+FLAP0*S);
}
function addBonus(){
  var bonus=5*MODES[D.next].mult;
  score+=bonus;
  document.getElementById('s-score').textContent=score;if(typeof popVal==='function')popVal('s-score','flash-green');
  if(score>topScore){topScore=score;localStorage.setItem('nc-topscore',topScore);document.getElementById('s-top').textContent=topScore;if(typeof popVal==='function')popVal('s-top','flash-green');}
  return bonus;
}
function endRound(success){
  if(D.r5)return endRound5(success);
  D.state='end';
  var md=MODES[mode];
  if(success){
    var bonus=addBonus();
    elEndTitle.textContent='Round complete!';elEndSub.textContent='+'+bonus+' bonus';elEnd.className='dr-card dr-end show win';
  } else {
    elEndTitle.textContent='Dragon down!';elEndSub.textContent='Back to '+md.name+'. Streak restarts.';elEnd.className='dr-card dr-end show lose';
  }
  D.log.push({ev:'end',success:success});
  setTimeout(function(){closeRound(success);},END_CARD_MS);
}
function closeRound(success){
  root.classList.remove('open');elTop.classList.remove('show');elEnd.classList.remove('show');
  D.open=false;D.state='off';if(RD4)endSlap();
  if(success){origLevelUp(D.next);}
  else{
    streak=0;cleanStreak=0;
    document.getElementById('s-clean').textContent=0;
    if(typeof updateStreak==='function')updateStreak(0);
    nextNumber();
  }
}

// ── SONGS (rd5) ── the dragon sings what it eats; an irrational speeds up and makes it dizzy (js/song.js)
function sing5(num,wrong){
  if(!D.r5)return;D.dizzy=0;
  var irr=parentOf(num)==='irrational';if(wrong&&!irr){if(window.DigitSong)DigitSong.stop();return;}
  if(irr&&wrong)D.dizzy=D.dizzyN=1900; // it ate one (a right irrational gets burned instead)
  if(window.DigitSong)try{var sg=DigitSong.songOf(num);if(irr&&sg.kind!=='never')sg={kind:'never',pre:String(num.dec).replace(/\D/g,'').replace(/^0/,'').slice(0,36)};DigitSong.play(sg,{max:wrong?1500:1300});}catch(e){}
}
function drawDizzy5(ex,ey){ // spiral eye and three stars circling the head
  var a=D.tf*0.16,i;
  cx.fillStyle='#fff';cx.beginPath();cx.arc(ex,ey,R*0.33,0,6.283);cx.fill();
  cx.strokeStyle='#7a1fd1';cx.lineWidth=R*0.07;cx.beginPath();for(i=0;i<=40;i++){var q=i/40,t=a+q*13;cx.lineTo(ex+Math.cos(t)*q*R*0.29,ey+Math.sin(t)*q*R*0.29);}cx.stroke();
  stars5(0,0);
}
function stars5(X,Y){
  var a=D.tf*0.16,i;
  for(i=0;i<3;i++){var b=a*0.9+i*2.094,sx=X+Math.cos(b)*R*1.25,sy=Y-R*1.35+Math.sin(b)*R*0.32,k;cx.fillStyle='#ffd700';cx.beginPath();for(k=0;k<10;k++){var rr=R*(k%2?0.1:0.24),c=k*0.628+a;cx.lineTo(sx+Math.cos(c)*rr,sy+Math.sin(c)*rr);}cx.closePath();cx.fill();}
}

// ── EAT OR BURN (rd5) ── Karl, 12/29: whatever the student flies through, the dragon does what the WORD says: RATIONAL = chomp the number, IRRATIONAL = breathe fire on it.
// It starts just before the gate and looks the same for a right and a wrong number, so it never gives the answer away.
var jet5=null;
function fly5(){return{x:D.dr.x,y:D.dr.y-R*0.2*D.runK,r:R*1.14,ang:Math.min(Math.max((D.gnd?0:D.dr.vy*0.8)/S*0.035,-0.36),0.5),t:D.tf/60,flap:D.tf-(D.flapT==null?-99:D.flapT),run:D.runK,step:D.tf*0.3,air:!D.gnd,open:D.jaw||0,fire:D.fire5||0,dizzy:D.dizzy>0};}
function mouth5(){if(window.DragonFlyer)return DragonFlyer.mouth(fly5());var a=Math.min(Math.max((D.gnd?0:D.dr.vy*0.8)/S*0.04,-0.45),0.65),l=R*1.5;return{mx:D.dr.x+Math.cos(a)*l-Math.sin(a)*R*0.12,my:D.dr.y+Math.sin(a)*l+Math.cos(a)*R*0.12,dx:Math.cos(a),dy:Math.sin(a)};}
function ash5(p,digits){ // sparks, or the digits that fly off
  var y=p.cy,x=D.dr.x+R*1.5;for(var i=0;i<(digits?16:1);i++)D.particles.push(digits?{x:x+rnd(-20,50)*S,y:y+rnd(-26,26)*S,vx:rnd(-1,3.5)*S,vy:rnd(-4.5,-1)*S,life:1,decay:0.016,sz:rnd(20,34)*S,ch:String(Math.floor(Math.random()*10)),color:RAINBOW[i%RAINBOW.length],rot:rnd(-0.4,0.4),rv:rnd(-0.06,0.06)}
    :{x:p.nx+rnd(-34,34)*S,y:y+rnd(-14,14)*S,vx:rnd(-0.5,2)*S,vy:rnd(-2.6,-0.6)*S,life:1,decay:0.035,sz:rnd(2,5)*S,spark:true,color:Math.random()<0.5?'#ff9a3d':'#7d7488'});
}
function act5(dt){
  var g=null,p=null,d,i,open=0,fire=0,dr=D.dr,irr=D.target==='irrational';
  if(D.state==='playing'&&!D.slap)for(i=0;i<D.gates.length;i++)if(!D.gates[i].scored){g=D.gates[i];break;}
  if(g){
    d=g.x+GATE_THICK/2-dr.x;
    if(d<R*6.6)p=g.pick||g.portals.filter(function(q){return dr.y>q.y1-R*0.4&&dr.y<q.y2+R*0.4;})[0]||null;
    g.portals.forEach(function(q){q.nx=g.x+GATE_THICK/2;if(q!==p&&q.k)q.k=Math.max(0,q.k-0.05*dt);}); // changed course: the number is still there
  }
  if(p){
    p.how=irr?'burn':'eat';p.k=p.k||0;
    if(irr){open=1;fire=p.k<1?1:0;if(d<R*5.6){p.k=Math.min(1,p.k+dt*spdMult()/36);if(p.k<0.95&&Math.random()<0.5*dt)ash5(p,false);}}
    else if(d>R*2.2&&!p.k)open=clamp((6.6-d/R)/2.4,0,1);
    else{
      if(!p.k)D.chomp=D.tf;p.k=Math.min(1,p.k+dt*spdMult()/9);
      if(Math.random()<0.45*dt&&D.tf-D.chomp<34){var m=mouth5();D.particles.push({x:m.mx+rnd(0,18)*S,y:m.my+rnd(-6,8)*S,vx:rnd(0.5,3)*S,vy:rnd(-2.4,0.2)*S,life:1,decay:0.035,sz:rnd(2.5,5.5)*S,spark:true,color:['#7cbcff','#ff777b','#ffd75e'][Math.floor(Math.random()*3)]});}
    }
  }
  if(D.chomp!=null&&D.tf-D.chomp<48)open=p&&p.k<0.6?1:0.45-0.45*Math.cos((D.tf-D.chomp)*0.52); // three bites
  D.busy5=(D.busy5||0)+((p||D.chomp!=null&&D.tf-D.chomp<48?1:0)-(D.busy5||0))*Math.min(1,0.2*dt);
  D.jaw+=(open-D.jaw)*Math.min(1,0.34*dt);D.fire5+=(fire-D.fire5)*Math.min(1,0.25*dt);
  if(jet5&&fire&&D.fire5>0.3){var q5=mouth5();jet5.emit(q5,{to:{x:p.nx+R*0.4,y:p.cy},dt:dt/60,u:R*1.7,spread:R*1.1});}
}

// ── PASS / CRASH ──
function passGate(g,portal){
  if(g.kind==='words')return passWordGate(g,portal);
  g.scored=true;g.dying=true;D.passed++;
  var correct=false;
  if(g.kind==='prezone')armZone(g,portal);
  if(portal&&(!RD4||parentOf(portal.num)===D.target)){ // RD4: only a right number becomes the tail
    if(RD4)D.eggT=EGG_MS;
    if(D.r5&&D.target==='irrational'){D.eggT=0;ash5(portal,true);} // burned: nothing left to hold
    setNumber(portal.num); // the dragon eats the number: egg + tail rebuild
    correct=parentOf(portal.num)===D.target;
  }
  D.log.push({ev:'gate',idx:g.idx,num:portal?portal.num.display:null,correct:correct,target:D.target});
  if(correct){
    g.flash=20;g.fc='rgba(46,204,142,0.2)';sparkle(D.dr.x,D.dr.y);if(D.r5){D.r5.points+=5;sing5(portal.num,false);}
  } else {
    g.flash=35;g.fc='rgba(247,37,133,0.28)';
    D.hearts--;
    if(portal)sing5(portal.num,true);
    showMsg(portal?portal.say||(portal.look?lookMsg(portal):numText(portal.num)+' is '+parentOf(portal.num)):'Crashed into the wall!');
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
  if(RD4)return trySwitch4();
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
  explode(D.dr.x,D.dr.y);if(RD4)planRewind();
}
function respawn(){
  if(D.hearts<=0){endRound(false);return;}
  if(D.r5)return respawn5();
  if(RD4)return respawn4();
  D.dr.y=EDGE+R+20*S;D.dr.vy=1*S;D.invinc=INVINC_MS;
  initTailSegs();
  D.state=D.passed>=GATES_TOTAL?'finishing':'playing';
  if(D.state==='finishing')D.finishT=FINISH_MS;
}

// ── UPDATE (time-based; dt = elapsed / 16.67 ms, sub-stepped) ──
function step(dt,ms){
  if(D.r5)return step5(dt,ms);
  if(RD4)return step4(dt,ms);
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
  var gap=SEG_GAP0*S,fpb=gap/speed(),back=D.r5&&window.DragonFlyer?R*2.05:0,horizon=segs.length*fpb+back/speed()+10; // the digits follow the 3D dragon's own tail
  while(hist.length>2&&hist[1].t<D.tf-horizon)hist.shift();
  var j=hist.length-1;
  for(var i=0;i<segs.length;i++){
    var tt=D.tf-i*fpb-back/speed();
    while(j>0&&hist[j].t>tt)j--;
    var h0=hist[j],h1=hist[Math.min(j+1,hist.length-1)],y;
    if(tt<=h0.t||h1===h0)y=h0.y;else y=h0.y+(h1.y-h0.y)*(tt-h0.t)/(h1.t-h0.t||1);
    segs[i].x=D.dr.x-R*0.7-back-i*gap;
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
  cx.globalAlpha=1;if(RD4)return;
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
  var k=D.r5&&p.k||0;if(k>=1)return;
  cx.save();cx.globalAlpha=a;
  var fs=Math.round((D.r5?42:30)*S),family="'Space Mono',monospace";
  if(k){ // on its way: into the mouth, or up in flames
    cx.shadowColor='#000';cx.shadowBlur=6*S;
    if(p.how==='eat'){var mo=mouth5();cx.translate(pcx+(mo.mx-pcx)*k,p.cy+(mo.my-p.cy)*k);cx.scale(1-0.75*k,1-0.75*k);cx.globalAlpha=a*(k<0.7?1:(1-k)/0.3);cx.fillStyle='#fff';}
    else{cx.translate(pcx+Math.sin(D.tf*1.7)*2*S,p.cy);cx.globalAlpha=a*(k<0.55?1:(1-k)/0.45);cx.fillStyle=k<0.2?'#ffe9b0':k<0.6?'#ff9a3d':'#a4553a';}
    drawNum(p.num,0,fs*0.04,fs,family,700);cx.restore();return;
  }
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
  var wy=RD4?g.yo-20*S:0,wb=RD4?g.yo+H+20*S:H;gaps.forEach(function(gp){drawEnergyWall(g.x,wy,gp.y1,t);wy=gp.y2;});drawEnergyWall(g.x,wy,wb,t);
  g.portals.forEach(function(p){drawPortalBack(g.x,p,g.alpha,t);});
  if(g.flash>0&&!RD4){cx.globalAlpha=Math.min(1,g.flash/35)*0.45;cx.fillStyle=g.fc;cx.fillRect(0,0,W,H);cx.globalAlpha=1;}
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
  if(c.plain){cx.globalAlpha=al*0.8;cx.fillStyle='#4a3f8c';cx.strokeStyle='rgba(160,140,255,0.6)';cx.lineWidth=1.5;cx.beginPath();cx.arc(seg.x,seg.y,r*0.8,0,Math.PI*2);cx.fill();cx.stroke();cx.globalAlpha=1;return;}
  if(c.dot){cx.globalAlpha=al*0.6;cx.fillStyle='rgba(200,190,240,0.9)';cx.beginPath();cx.arc(seg.x,seg.y,r*0.35,0,Math.PI*2);cx.fill();cx.globalAlpha=1;return;}
  if(c.ellipsis){cx.globalAlpha=Math.max(0.5*alphaMul,al);cx.fillStyle='rgba(220,210,255,0.95)';cx.font='bold '+Math.round(Math.max(14*S,r*1.3))+'px Space Mono,monospace';
    cx.textAlign='center';cx.textBaseline='middle';cx.fillText('…',seg.x,seg.y);cx.globalAlpha=1;return;}
  cx.globalAlpha=al;cx.shadowColor=c.color;cx.shadowBlur=r*0.8*al;
  cx.fillStyle='#0a0a1a';cx.beginPath();cx.arc(seg.x,seg.y,r,0,Math.PI*2);cx.fill();
  cx.strokeStyle=c.color;cx.lineWidth=r*0.28;cx.beginPath();cx.arc(seg.x,seg.y,r*0.78,0,Math.PI*2);cx.stroke();cx.shadowBlur=0;
  if(r>6){cx.fillStyle='#fff';cx.font='700 '+Math.round(r*0.88)+'px Space Mono,monospace';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(c.ch,seg.x,seg.y+1);}
  cx.globalAlpha=1;
}
// the picked dragon's colors (js/pals.js, rd5 only); mama keeps the colors this game always had
var SKIN=null;
function pickSkin(){SKIN=null;if(D.r5)try{var k=window.DragonSkin&&DragonSkin.current();if(k&&k.id!=='mama')SKIN=k;}catch(e){}}
function pc(name,own,alpha){return SKIN&&SKIN[name]?SKIN[name]+(alpha||''):own;}
function drawHead(x,y,vy){
  var egg=RD4?(D.eggT>0?Math.min(1,D.eggT/250):0):1; // RD4: the number shows in the egg only right after eating it
  if(D.state==='exploding')return;
  if(D.invinc>0&&Math.floor(D.invinc/50)%2===0)return;
  if(D.r5&&window.DragonFlyer){DragonFlyer.draw(cx,fly5());if(D.dizzy>0)stars5(x+R*1.3,y-R*0.4);return;}
  var ang=Math.min(Math.max(vy/S*0.04,-0.45),0.65),f=D.tf;
  cx.save();cx.translate(x,y);if(RD4&&D.runK>0.02)drawLegs(D.runK);cx.rotate(ang);
  // neck
  cx.fillStyle=pc('dark','#181830');cx.beginPath();cx.arc(-R*0.8,0,R*0.55,0,Math.PI*2);cx.fill();
  cx.strokeStyle=pc('line','rgba(120,100,255,0.4)');cx.lineWidth=1;cx.beginPath();cx.arc(-R*0.8,0,R*0.55,0,Math.PI*2);cx.stroke();
  // wings
  var wb=Math.sin(f*0.12)*10*S;
  cx.fillStyle=pc('wing','rgba(108,99,255,0.5)','cc');cx.beginPath();cx.moveTo(-R*0.2,-R*0.4);
  cx.quadraticCurveTo(-R*1.6,-R*1.3+wb,0,-R*0.95+wb*0.3);cx.quadraticCurveTo(R*0.1,-R*0.6,-R*0.2,-R*0.4);cx.fill();
  cx.fillStyle=pc('wing','rgba(108,99,255,0.28)','77');cx.beginPath();cx.moveTo(-R*0.2,R*0.3);
  cx.quadraticCurveTo(-R*1.5,R*1.2-wb,0,R*0.85-wb*0.3);cx.quadraticCurveTo(R*0.1,R*0.55,-R*0.2,R*0.3);cx.fill();
  // skull
  var sg=cx.createRadialGradient(-R*0.15,-R*0.25,R*0.1,0,0,R);sg.addColorStop(0,pc('belly','#3a3a70'));sg.addColorStop(0.6,pc('body','#20204a'));sg.addColorStop(1,pc('dark','#0c0c22'));
  cx.fillStyle=sg;cx.beginPath();cx.arc(0,0,R,0,Math.PI*2);cx.fill();
  cx.strokeStyle=pc('line','rgba(140,120,255,0.5)');cx.lineWidth=1.5;cx.beginPath();cx.arc(0,0,R,0,Math.PI*2);cx.stroke();
  // horns
  cx.fillStyle=pc('horn','#8070e0');cx.shadowColor=pc('wing','#6c63ff');cx.shadowBlur=8;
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
  if(D.r5&&D.dizzy>0)drawDizzy5(ex,ey);
  // snout
  var jw=D.r5?D.jaw||0:0,hinge=function(a){cx.translate(R*0.6,R*0.08);cx.rotate(a);cx.translate(-R*0.6,-R*0.08);};
  if(jw>0.05){cx.fillStyle='#5a1030';cx.beginPath();cx.moveTo(R*0.55,R*0.08);cx.arc(R*0.6,R*0.08,R*1.15,-0.42*jw,0.5*jw);cx.closePath();cx.fill();if(D.fire5>0.1){cx.globalAlpha*=D.fire5;cx.fillStyle='#ffb02e';cx.beginPath();cx.arc(R*0.95,R*0.1,R*0.3*jw,0,7);cx.fill();cx.globalAlpha/=D.fire5;}}
  cx.save();hinge(-0.42*jw);
  var sl=R*(D.r5?1.6:2.8),tip=R*0.10;
  cx.fillStyle=pc('body','#1c1c40');cx.beginPath();cx.moveTo(R*0.7,-R*0.15);cx.quadraticCurveTo(R*1.4,-R*0.22,R*0.7+sl,-tip*0.5);
  cx.lineTo(R*0.7+sl,tip*0.5);cx.quadraticCurveTo(R*1.4,R*0.05,R*0.7,R*0.08);cx.closePath();cx.fill();
  cx.strokeStyle=pc('line','rgba(140,120,255,0.45)');cx.lineWidth=1;cx.stroke();
  cx.restore();cx.save();hinge(0.5*jw);
  cx.fillStyle=pc('leg','#161630');cx.beginPath();cx.moveTo(R*0.7,R*0.18);cx.quadraticCurveTo(R*1.4,R*0.30,R*0.7+sl,tip*0.5+2);
  cx.lineTo(R*0.7+sl,-tip*0.5);cx.quadraticCurveTo(R*1.4,R*0.08,R*0.7,R*0.08);cx.closePath();cx.fill();
  cx.strokeStyle=pc('line','rgba(130,110,255,0.38)');cx.lineWidth=1;cx.stroke();
  cx.restore();cx.save();hinge(-0.42*jw);
  cx.fillStyle='rgba(235,230,255,0.9)';
  for(var t1=0;t1<5;t1++){var tx=R*0.85+t1*(sl-R*0.3)/5,ty=R*0.08-(t1/5)*R*0.08;cx.beginPath();cx.moveTo(tx-3*S,ty);cx.lineTo(tx,ty+7*S);cx.lineTo(tx+3*S,ty);cx.fill();}
  cx.restore();cx.save();hinge(0.5*jw);cx.fillStyle='rgba(235,230,255,0.9)';
  for(var t2=0;t2<5;t2++){var tx2=R*0.85+t2*(sl-R*0.3)/5+R*0.05,ty2=R*0.18-(t2/5)*R*0.06;cx.beginPath();cx.moveTo(tx2-3*S,ty2-1);cx.lineTo(tx2,ty2-7*S);cx.lineTo(tx2+3*S,ty2-1);cx.fill();}
  cx.restore();cx.save();hinge(-0.42*jw);
  cx.fillStyle=pc('dark','rgba(100,80,200,0.55)');
  cx.beginPath();cx.ellipse(R*0.7+sl-R*0.35,-R*0.08,3*S,2*S,0.2,0,Math.PI*2);cx.fill();
  cx.beginPath();cx.ellipse(R*0.7+sl-R*0.22,-R*0.04,2.5*S,1.5*S,0.2,0,Math.PI*2);cx.fill();
  cx.restore();
  var bz=D.r5?D.busy5||0:0;if(bz>0.97){cx.restore();return;}cx.globalAlpha*=1-bz; // the egg is out of the way while the mouth works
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
  if(RD4&&egg<1){ // plain egg
    var pg=cx.createRadialGradient(ex2-er*0.3,ey2-er*0.35,er*0.1,ex2,ey2,er);pg.addColorStop(0,'#f6f0ff');pg.addColorStop(0.55,'#c9b8f5');pg.addColorStop(1,'#8d78d0');
    cx.save();cx.globalAlpha*=1-egg;cx.fillStyle=pg;cx.beginPath();cx.arc(ex2,ey2,er*0.95,0,Math.PI*2);cx.fill();
    cx.fillStyle='rgba(108,84,190,0.55)';[[0.25,-0.35,0.13],[-0.3,0.3,0.16],[0.35,0.3,0.1],[-0.05,0.02,0.08],[-0.5,-0.15,0.09]].forEach(function(q){cx.beginPath();cx.arc(ex2+q[0]*er,ey2+q[1]*er,q[2]*er,0,Math.PI*2);cx.fill();});
    cx.restore();
  }
  if(D.cur&&egg>0){
    cx.globalAlpha*=egg;cx.fillStyle='#fff';cx.shadowColor='rgba(220,210,255,0.95)';cx.shadowBlur=6;
    drawNum(D.cur,ex2,ey2+1,Math.round(er*0.95),"'Space Mono',monospace",700,er*1.7);cx.shadowBlur=0;
  }
  cx.restore();
}
function drawParticles(){
  D.particles.forEach(function(p){
    cx.globalAlpha=Math.max(0,p.life);
    if(p.spark){cx.fillStyle=p.color;cx.beginPath();cx.arc(p.x,p.y,Math.max(0,p.sz*p.life),0,Math.PI*2);cx.fill();}
    else if(p.ch){cx.save();cx.translate(p.x,p.y);cx.rotate(p.rot);cx.fillStyle=p.color;cx.font='700 '+Math.round(p.sz)+'px "Space Mono",monospace';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(p.ch,0,0);cx.restore();}
    else{cx.save();cx.translate(p.x,p.y);cx.rotate(p.rot||0);cx.fillStyle=p.color;cx.shadowColor=p.color;cx.shadowBlur=p.sz;
      var s=Math.max(0,p.sz*p.life);cx.beginPath();cx.roundRect(-s/2,-s/2,s,s,[s*0.2]);cx.fill();cx.shadowBlur=0;
      if(s>7&&p.ch){cx.fillStyle='rgba(0,0,0,0.7)';cx.font='700 '+Math.round(s*0.54)+'px Space Mono,monospace';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(p.ch,0,0);}
      cx.restore();}
    cx.globalAlpha=1;
  });
}
function draw(){
  if(D.r5)return draw5();
  if(RD4)return draw4();
  drawBg();
  D.gates.forEach(drawZone);
  D.gates.forEach(drawGateBack);
  if(D.state!=='exploding')drawTail();
  drawHead(D.dr.x,D.dr.y,D.dr.vy);
  D.gates.forEach(drawGateFront);
  drawParticles();
}

// ════════════════════════════ RD4 (only with ?rd4=1) ════════════════════════════
// ── tuning (per 60 Hz frame at 768 px height, times S) ──
var FLY={g:0.20,flap:-5.0,maxDown:6.5};          // one hop = 62 px; ~1.2 flaps/s holds a height, 2.5/s climbs ~155 px/s
var RUNP={g:0.33,jump:-11.3,spd:0.92,every:108,buffer:9}; // jump 193 px high, 68 frames long; one number every ~1.8 s
var EGG_MS=1200,SLAP_HOLD=700,SLAP_FLY=350,SLAP_MS=SLAP_HOLD+SLAP_FLY;
var RUN_AFTER=3,RUN_GATES=2,RUN_IN=1400,RUN_OUT=1100;
var ROUNDS4={
  mega:  {kind:'plain',speed:1.0,low:false,climb:false,run:false,news:'New: one click = one big hop.'},
  crazy: {kind:'look', speed:1.1,low:true, climb:false,run:false,news:'New: look-alikes and low stalactites.'},
  ultra: {kind:'look', speed:1.2,low:true, climb:true, run:false,news:'New: the cave climbs and dives.'},
  insane:{kind:'look', speed:1.3,low:true, climb:true, run:true, news:'New: land, run, and jump over the wrong numbers.'}
};
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function ease(k){return k*k*(3-2*k);}
function hash(i,l){var v=Math.sin(i*127.1+l*311.7)*43758.5453;return v-Math.floor(v);}
function plainTail(){var a=[];for(var i=0;i<6;i++)a.push({plain:true,ch:''});return a;}

// ── the cave: every climb or dive is one segment {x0,x1,d} in world x ──
function yoffAt(w){
  var y=0;
  for(var i=0;i<D.segs.length;i++){var s=D.segs[i];if(w<=s.x0)continue;y+=s.d*ease(Math.min(1,(w-s.x0)/(s.x1-s.x0)));}
  return y;
}
function drW(){return D.scroll+D.dr.x;}
function surface(w){return yoffAt(w)+H-EDGE+14*S;}         // where critters and the running dragon stand
function runY(){return surface(drW())-R*1.5;}
function gap4(){return spacing()*(D.cfg.climb?1.12:1);}
function reset4(opt){
  D.scroll=0;D.cam=0;D.segs=[];D.obs=[];D.run=null;D.runDone=false;D.runK=0;D.slap=null;D.eggT=0;D.shake=0;D.hover=0;D.rewind=0;D.jumpBuf=0;
  fitCards();D.plan.zoneAt={};D.startAtRun=!!opt.run;elWord.style.visibility='';
  // which stretches between gates tilt (key = gate after the stretch); the others are flat and get a low stalactite
  D.tilt={};
  if(D.cfg.climb){
    var dir=Math.random()<0.5?1:-1,flat=shuffle([3,4,5,7]).slice(0,2);
    for(var i=2;i<=GATES_TOTAL;i++){if(flat.indexOf(i)>=0||(D.cfg.run&&i>RUN_AFTER&&i<=RUN_AFTER+RUN_GATES+1))continue;D.tilt[i]=dir;dir=-dir;}
  }
}
function rescale4(f){
  D.gates.forEach(function(g){g.yo*=f;g.portals.forEach(function(p){p.cy*=f;p.y1*=f;p.y2*=f;});});
  D.segs.forEach(function(s){s.d*=f;});D.obs.forEach(function(o){o.tip*=f;});
  if(D.run)D.run.items.forEach(function(it){it.y=itemY(it);});
}
function spawnGate4(x){
  D.spawned++;
  var idx=D.spawned,prev=D.gates[D.gates.length-1],wx=D.scroll+x;
  var zoneH=(H-EDGE*2)/ZONE_N,portalH=clamp(zoneH*1.3,80*S,240),p1,p2;
  do{p1=1+Math.floor(Math.random()*4);p2=1+Math.floor(Math.random()*4);}while(Math.abs(p1-p2)<2);
  var zs=[Math.min(p1,p2),Math.max(p1,p2)];
  if(prev&&prev.idx===idx-1){
    var a=D.scroll+prev.x+GATE_THICK+70*S,b=wx-190*S*D.cfg.speed;
    if(D.tilt[idx]){
      var d=D.tilt[idx]*rnd(190,225)*S;
      if(d<0){ // a climb: never ask for more height than a gentle player can gain in time
        var need=prev.portals[1].cy-prev.yo-(EDGE+zs[0]*zoneH+zoneH/2);
        d=-Math.min(-d,Math.max(130*S,430*S-Math.max(0,need)));
      }
      D.segs.push({x0:a,x1:b,d:d});
    } else if(D.cfg.low&&(D.cfg.climb||hash(idx,Math.floor(D.seed||0))<0.72||idx%3===0)){
      var ow=wx-(1.9*60*speed())-34*S,oy=yoffAt(ow); // ~1.9 s before the gate, ~1.6 s after the one before
      D.obs.push({w:ow,half:36*S,tip:oy+EDGE+(H-2*EDGE)*rnd(0.34,0.44),gone:false,hit:0,idx:idx});
    }
  }
  var yo=yoffAt(wx+GATE_THICK/2),g={x:x,scored:false,flash:0,fc:'',alpha:1,dying:false,idx:idx,kind:'num',yo:yo},items;
  if(D.plan.look[idx]){
    var lk=pickLook();g.kind='look';items=[{num:lk.rat,look:lk},{num:B(lk.irr),look:lk}];
  } else {var pair=pickPair();items=[{num:pair.rat},{num:pair.irr}];}
  if(Math.random()<0.5)items.reverse();
  g.portals=zs.map(function(z,i){var cy=yo+EDGE+z*zoneH+zoneH/2,o={cy:cy,y1:cy-portalH/2,y2:cy+portalH/2};for(var k in items[i])o[k]=items[i][k];return o;});
  D.gates.push(g);
}
function pickLook(){
  var la=LOOK.filter(function(l){return !D.used.has(l.rat.display);});if(!la.length)la=LOOK;
  var lk=la[Math.floor(Math.random()*la.length)];D.used.add(lk.rat.display);return lk;
}
function spawnAhead(){ // one gate further than the screen, so a tilted stretch is never drawn late
  for(var guard=0;guard<4;guard++){
    if(D.spawned>=GATES_TOTAL||(D.cfg.run&&!D.runDone&&D.spawned>=RUN_AFTER))return;
    var last=D.gates[D.gates.length-1];
    if(last&&last.x>=W+60*S)return;
    spawnGate4(last?last.x+gap4():W+40);
  }
}

// ── flow ──
function countdown4(){
  if(!D.open||D.state!=='countdown')return;
  var n=3,show=function(){elCount.textContent=n;elCount.classList.remove('show');void elCount.offsetWidth;elCount.classList.add('show');};
  show();
  var tick=function(){n--;if(!D.open||D.state!=='countdown')return;if(n<=0){elCount.classList.remove('show');startPlay();return;}show();setTimeout(tick,650);};
  setTimeout(tick,650);
}
function startPlay4(){
  D.state='playing';D.dr.y=H*0.45;D.dr.vy=0;D.hover=1500;D.seed=Math.random()*1000;initTailSegs();
  if(D.startAtRun){D.spawned=RUN_AFTER;D.passed=RUN_AFTER;startRun();}
  else spawnAhead();
}
function flap4(){
  var r=D.run;
  if(r&&r.ph!=='out'){D.jumpBuf=RUNP.buffer;return;}
  if(r)return; // rising out of the run: the portal carries the dragon
  if(D.state==='playing'||D.state==='finishing'){D.hover=0;D.dr.vy=FLY.flap*S;D.flapT=D.tf;}
}
function planRewind(){ // after a crash between gates, give the next number at least 2.4 s again
  var d=nextGateDist();if(d===null)return;
  D.rewind=Math.max(0,2.4*60*speed()-d);
  D.obs.forEach(function(o){if(o.w-D.scroll-D.dr.x<60*S)o.gone=true;});
}
function shiftBack(px){D.scroll-=px;D.gates.forEach(function(g){g.x+=px;});}
function respawn4(){
  if(D.rewind>0){shiftBack(D.rewind);D.rewind=0;}
  D.dr.y=yoffAt(drW())+H*0.42;D.dr.vy=0;D.hover=900;D.invinc=1100;initTailSegs();
  D.state=D.passed>=GATES_TOTAL?'finishing':'playing';
  if(D.state==='finishing')D.finishT=FINISH_MS;
}
function trySwitch4(){
  var d=nextGateDist();
  if(D.slap||(D.run&&!(D.run.ph==='in'&&D.run.t<300)&&D.run.ph!=='out')||(d!==null&&d<speed()*(90+SLAP_MS/16.67))){D.switchIn=1;return;}
  setTarget(D.target==='rational'?'irrational':'rational',true);
  if(D.run)D.run.items.forEach(function(it){D.used.delete(it.num.display);}),fillRun(D.run);
  D.switchIn=Math.random()<0.5?2:3;
}

// ── word slap: big in the middle, then up to its place ──
function startSlap(then){
  D.slap={t:0,then:then,hit:false};elWord.style.visibility='hidden';elNowFind.classList.remove('show');
  D.log.push({ev:'slap',word:D.target,gateSec:nextGateDist()===null?null:+(nextGateDist()/speed()/60).toFixed(2),passed:D.passed});
}
function endSlap(){D.slap=null;elWord.style.visibility='';}
function stepSlap(ms){
  var s=D.slap;if(!s)return;s.t+=ms;
  if(!s.hit&&s.t>130){s.hit=true;D.shake=1;}
  if(s.t>=SLAP_MS){
    var then=s.then;endSlap();elWord.classList.remove('pulse');void elWord.offsetWidth;elWord.classList.add('pulse');
    if(then)then();
  }
}
function drawSlap(){
  var s=D.slap;if(!s)return;
  var word=D.target==='rational'?'RATIONAL':'IRRATIONAL',big=Math.min(H*0.21,W*0.78/(word.length*0.92)),k=ease(clamp((s.t-SLAP_HOLD)/SLAP_FLY,0,1));
  var r=elWord.getBoundingClientRect(),ty=r.top+r.height/2,small=parseFloat(getComputedStyle(elWord).fontSize)||54;
  var into=clamp(s.t/130,0,1),fs=(big+(small-big)*k)*(1+1.3*(1-into)*(1-into)),y=H*0.5+(ty-H*0.5)*k;
  cx.save();
  cx.globalAlpha=0.78*into*(1-k);var bh=big*1.55;
  var bg=cx.createLinearGradient(0,H/2-bh/2,0,H/2+bh/2);bg.addColorStop(0,'rgba(6,4,18,0)');bg.addColorStop(0.18,'#060412');bg.addColorStop(0.82,'#060412');bg.addColorStop(1,'rgba(6,4,18,0)');
  cx.fillStyle=bg;cx.fillRect(0,H/2-bh/2,W,bh);
  cx.globalAlpha=into;cx.font='900 '+fs+'px Orbitron,monospace';cx.textAlign='left';cx.textBaseline='middle';
  var sp=fs*0.06,tw=-sp,i;for(i=0;i<word.length;i++)tw+=cx.measureText(word[i]).width+sp;
  var x=W/2-tw/2;
  for(i=0;i<word.length;i++){
    var col=D.target==='irrational'?RAINBOW[i%RAINBOW.length]:'#efe6ff';
    cx.shadowColor=D.target==='irrational'?col:'rgba(190,160,255,0.9)';cx.shadowBlur=22;cx.fillStyle=col;
    cx.fillText(word[i],x,y);x+=cx.measureText(word[i]).width+sp;
  }
  cx.restore();
}

// ── ground run ──
function itemFs(){return Math.round(36*S);}
function itemY(it){return surface(it.w)-(it.float?192:34)*S;}
function fillRun(r){ // four kinds: on the ground or floating, matching or not. Every one needs a decision.
  var T=D.target,O=T==='rational'?'irrational':'rational',pools={rational:[],irrational:[]};
  BANK.forEach(function(n){if(n.tier<=Math.max(2,D.tier)&&numText(n).length<=4)pools[parentOf(n)].push(n);});
  LOOK.forEach(function(l){if(l.rat.display.length<=4)pools.rational.push(l.rat);});
  var kinds;do{kinds=shuffle(['gx','gx','gx','fm','fm','gm','fx']);}while(kinds[0]==='fx'||kinds[0]==='gm'||/gx,gx,gx|fm,fm/.test(kinds.join()));
  kinds=kinds.slice(0,6);if(kinds.indexOf('fm')<0)kinds[2]='fm';if(kinds.indexOf('gx')<0)kinds[3]='gx';
  var sp=SPEED0*S*spdMult()*RUNP.spd;
  cx.font='700 '+itemFs()+"px 'Space Mono',monospace";
  r.items=kinds.map(function(k,i){
    var num=pickFrom(pools[k[1]==='m'?T:O]),it={w:r.portalW+(135+i*RUNP.every)*sp,float:k[0]==='f',num:num,match:k[1]==='m',done:false,fade:1,ph:Math.random()*6};
    it.half=Math.max(34*S,cx.measureText(numText(num)).width/2+15*S);it.h=62*S;it.y=itemY(it);return it;
  });
}
function startRun(){
  var r=D.run={ph:'in',t:0,y0:D.dr.y,items:[],got:0,ground:false};
  r.portalW=drW()+speed()*RUN_IN/16.67;fillRun(r);D.jumpBuf=0;
  elGate.textContent='Run!';showMsg('Run! Click to jump.',true);
  D.log.push({ev:'run',ph:'in',tf:D.tf});
}
function stepRun(dt,ms){
  var r=D.run,dr=D.dr;r.t+=ms;
  if(r.ph==='in'){
    var k=clamp(r.t/RUN_IN,0,1);dr.y=r.y0+(runY()-r.y0)*k*k;dr.vy=6*S*k;D.jumpBuf=0;
    if(k>=1){r.ph='run';r.ground=true;dr.vy=0;D.shake=0.6;poof(dr.x,surface(drW()));D.log.push({ev:'run',ph:'run',tf:D.tf});}
    return;
  }
  if(r.ph==='out'){
    var o=clamp(r.t/RUN_OUT,0,1);dr.y=r.y0+(yoffAt(drW())+H*0.45-r.y0)*ease(o);dr.vy=-4*S*(1-o);
    if(o>=1){D.run=null;D.hover=1100;dr.vy=0;}
    return;
  }
  var gy=runY();
  if(D.jumpBuf>0){D.jumpBuf-=dt;if(r.ground){dr.vy=RUNP.jump*S;r.ground=false;D.jumpBuf=0;}}
  if(!r.ground){dr.vy+=RUNP.g*S*dt;dr.y+=dr.vy*dt;if(dr.y>=gy){dr.y=gy;dr.vy=0;r.ground=true;}} else dr.y=gy;
  for(var i=0;i<r.items.length;i++){
    var it=r.items[i],x=it.w-D.scroll;if(it.done){it.fade=Math.max(0,it.fade-0.07*dt);continue;}
    var hx=dr.x+R*0.4,cxn=clamp(hx,x-it.half*0.74,x+it.half*0.74),cyn=clamp(dr.y,it.y-it.h*0.42,it.y+it.h*0.42),hr=R*0.7;
    if((hx-cxn)*(hx-cxn)+(dr.y-cyn)*(dr.y-cyn)<hr*hr){hitItem(it);if(D.state==='exploding')return;}
    else if(x+it.half<dr.x-R*2){it.done=true;D.log.push({ev:'item',num:it.num.display,match:it.match,float:it.float,hit:false,ok:!it.match});}
  }
  var last=r.items[r.items.length-1];
  if(last.done&&drW()>last.w+speed()*32){
    r.ph='out';r.t=0;r.y0=dr.y;D.runDone=true;D.passed=RUN_AFTER+RUN_GATES;D.spawned=RUN_AFTER+RUN_GATES;updateHud();
    poof(dr.x,surface(drW()));D.log.push({ev:'run',ph:'out',tf:D.tf,got:r.got});
    spawnGate4(Math.max(W+40,D.dr.x+speed()*60*4.6));spawnAhead();
    D.switchIn--;if(D.switchIn<=0)trySwitch();
  }
}
function hitItem(it){
  it.done=true;var x=it.w-D.scroll;
  D.log.push({ev:'item',num:it.num.display,match:it.match,float:it.float,hit:true,ok:it.match});
  if(it.match){D.run.got++;D.eggT=EGG_MS;setNumber(it.num);sparkle(x,it.y);return;}
  D.hearts--;elHearts.textContent='❤️'.repeat(Math.max(0,D.hearts))+'🖤'.repeat(Math.max(0,HEARTS-D.hearts));
  showMsg(numText(it.num)+' is '+parentOf(it.num));D.shake=1;D.invinc=900;
  if(D.hearts<=0){explode(D.dr.x,D.dr.y);return;}
  for(var i=0;i<24;i++){var a=Math.random()*Math.PI*2,sp=3+Math.random()*7;
    D.particles.push({x:x,y:it.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,decay:0.03,color:i%2?'#f72585':'#ffb3d1',sz:4+Math.random()*5,spark:true});}
}
function poof(x,y){
  for(var i=0;i<26;i++){var a=Math.PI+Math.random()*Math.PI,sp=2+Math.random()*7;
    D.particles.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:1,decay:0.03,color:i%2?PORTAL_COLOR:'#fff',sz:3+Math.random()*5,spark:true});}
}

// ── update ──
function moveCam(){var w=drW(),span=gap4()*0.72,y=0;for(var i=0;i<=8;i++)y+=yoffAt(w+span*i/8);D.cam=y/9;}
function step4(dt,ms){
  D.tf+=dt;stepSlap(ms);
  D.theme+=(D.themeGoal-D.theme)*Math.min(1,0.05*dt);D.shake=Math.max(0,D.shake-0.06*dt);if(D.eggT>0)D.eggT-=ms;
  D.gates.forEach(function(g){if(g.flash>0)g.flash-=dt;if(g.dying)g.alpha=Math.max(0,g.alpha-0.045*dt);});
  D.obs.forEach(function(o){if(o.hit>0)o.hit=Math.max(0,o.hit-0.04*dt);});
  D.particles.forEach(function(p){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=0.1*dt;if(!p.spark)p.rot=(p.rot||0)+(p.rv||0)*dt;p.life-=p.decay*dt;});
  D.particles=D.particles.filter(function(p){return p.life>0;});
  if(D.switchWait>0){D.switchWait-=ms;if(D.switchWait<=0&&D.passed<GATES_TOTAL&&D.hearts>0)trySwitch();}
  var st=D.state,dr=D.dr,running=!!D.run&&D.run.ph==='run';
  D.runK=clamp(D.runK+(running?0.12:-0.08)*dt,0,1);
  if(st==='choose'||st==='intro'||st==='countdown'){idleTail(dt);return;}
  if(st==='end'){moveTail(dt);return;}
  if(st==='exploding'){
    if(D.rewind>0){var b=Math.min(D.rewind,D.rewind*0.12*dt+0.5);shiftBack(b);D.rewind-=b;moveCam();}
    D.explodeT-=ms;if(D.explodeT<=0)respawn();return;
  }
  if(st==='playing'){if(D.pilot)D.pilot(D,dt);else if(D.autopilot!=='off')autopilot4();}
  var sp=speed()*(running?RUNP.spd:1);
  if(D.invinc>0)D.invinc-=ms;
  if(st==='playing'){D.scroll+=sp*dt;D.gates.forEach(function(g){g.x-=sp*dt;});}
  if(D.run)stepRun(dt,ms);
  else{
    if(D.cfg.run&&!D.runDone&&D.passed>=RUN_AFTER&&st==='playing'){startRun();moveTail(dt);moveCam();return;}
    var yo=yoffAt(drW());
    if(D.hover>0){D.hover-=ms;dr.y+=Math.sin(D.tf*0.12)*0.5*S*dt;dr.vy=0;}
    else{dr.vy=Math.min(dr.vy+FLY.g*S*dt,FLY.maxDown*S);dr.y+=dr.vy*dt;}
    if(dr.y<yo+EDGE+R){dr.y=yo+EDGE+R;if(dr.vy<0)dr.vy=1*S;}
    if(dr.y>yo+H-EDGE-R){
      dr.y=yo+H-EDGE-R;
      if(st==='finishing'||D.invinc>0)dr.vy=FLY.flap*0.7*S;
      else{crashFloor();return;}
    }
  }
  if(D.state==='exploding')return;
  moveTail(dt);moveCam();
  if(st==='finishing'){D.finishT-=ms;if(D.finishT<=0)endRound(D.hearts>0);return;}
  if(D.invinc<=0&&!D.run)for(var q=0;q<D.obs.length;q++)if(touchObs(D.obs[q])){
    var o=D.obs[q];o.gone=true;o.hit=1;D.hearts--;updateHud();showMsg('Watch the stalactites!');D.log.push({ev:'stalactite',idx:o.idx});explode(dr.x,dr.y);planRewind();return;
  }
  for(var i=0;i<D.gates.length;i++){
    var g=D.gates[i];if(g.scored)continue;
    if(dr.x-R>g.x+GATE_THICK){
      var chosen=null;
      for(var j=0;j<g.portals.length;j++){var p=g.portals[j];if(dr.y>=p.y1-R&&dr.y<=p.y2+R){chosen=p;break;}}
      passGate(g,chosen);if(D.state==='exploding')return;continue;
    }
    if(dr.x+R>g.x&&dr.x-R<g.x+GATE_THICK&&D.invinc<=0&&!g.portals.some(function(p){return dr.y+R>p.y1&&dr.y-R<p.y2;})){passGate(g,null);return;}
  }
  spawnAhead();
  D.gates=D.gates.filter(function(g,i){return i===D.gates.length-1||(g.x>-GATE_THICK-20&&g.alpha>0);}); // keep the last one: the next gate is placed from it
  D.obs=D.obs.filter(function(o){return o.w-D.scroll>-200*S;});
  if(D.passed>=GATES_TOTAL&&D.state==='playing'){D.state='finishing';D.finishT=FINISH_MS;}
}
function touchObs(o){
  if(o.gone)return false;
  var x=o.w-D.scroll,dx=Math.abs(D.dr.x-x),r=R*0.8,top=yoffAt(o.w)+EDGE*0.5;
  if(dx>o.half+r||D.dr.y-r>o.tip)return false;
  var halfAt=o.half*clamp((o.tip-(D.dr.y-r*0.5))/(o.tip-top),0,1); // a cone: narrow at the tip
  return dx<halfAt+r*0.75;
}
function autopilot4(){ // test helper
  var right=D.autopilot==='correct',dr=D.dr;
  if(D.autopilot==='floor')return;
  if(D.run){
    if(D.run.ph!=='run'||!D.run.ground)return;
    var it=D.run.items.filter(function(i){return !i.done;})[0];if(!it)return;
    var eta=(it.w-drW()-R*0.4)/(speed()*RUNP.spd);
    if(eta<=RUNP.jump/-RUNP.g&&eta>0&&it.float===(it.match===right))flap();
    return;
  }
  var g=D.gates.filter(function(g){return !g.scored;})[0],ty;if(!g){ty=yoffAt(drW())+H*0.5;}
  else{var want=right?D.target:(D.target==='rational'?'irrational':'rational');
    ty=D.autopilot==='wall'?(g.portals[0].y2+g.portals[1].y1)/2:g.portals.filter(function(p){return parentOf(p.num)===want;})[0].cy;}
  D.obs.forEach(function(o){var x=o.w-D.scroll-dr.x;if(!o.gone&&x>-70*S&&x<330*S&&g&&o.w-D.scroll<g.x)ty=Math.max(ty,o.tip+R+55*S);});
  var a=yoffAt(drW()),b=yoffAt(drW()+90*S);
  ty=clamp(ty,Math.max(a,b)+EDGE+R+45*S,Math.min(a,b)+H-EDGE-R-70*S);
  if(dr.y>ty+30*S&&dr.vy>-1*S)flap();
}

// ── draw ──
function drawLayer(l,par,cell,col,amp){ // soft far-away rock shapes, top and bottom
  var off=D.scroll*par,i0=Math.floor(off/cell)-1,i1=Math.ceil((off+W)/cell)+1,vy=-D.cam*par*0.7,i,x,h;
  cx.fillStyle=col;cx.beginPath();cx.moveTo(-10,H+10);
  for(i=i0;i<=i1;i++){x=i*cell-off;h=(0.12+hash(i,l)*amp)*H;cx.lineTo(x,H-h*0.35+vy);cx.quadraticCurveTo(x+cell*0.28,H-h*1.5+vy,x+cell*0.62,H-h*0.35+vy);}
  cx.lineTo(W+10,H+10);cx.closePath();cx.fill();
  cx.beginPath();cx.moveTo(-10,-10);
  for(i=i0;i<=i1;i++){x=i*cell-off+cell*0.4;h=(0.1+hash(i,l+7)*amp)*H;cx.lineTo(x,h*0.3+vy);cx.quadraticCurveTo(x+cell*0.3,h*0.5+vy,x+cell*0.34,h*1.35+vy);cx.quadraticCurveTo(x+cell*0.4,h*0.5+vy,x+cell*0.7,h*0.3+vy);}
  cx.lineTo(W+10,-10);cx.closePath();cx.fill();
}
function drawCave(){ // near rock: ceiling with teeth, floor with critters (camera already applied)
  var x,w,step=24*S,top=D.cam-60,bot=D.cam+H+60,i,cell=74*S;
  var cg=cx.createLinearGradient(0,D.cam-40*S,0,D.cam+EDGE*1.2);cg.addColorStop(0,'#0d0726');cg.addColorStop(1,'#33226e');
  cx.fillStyle=cg;cx.beginPath();cx.moveTo(-20,top);cx.lineTo(-20,yoffAt(D.scroll-20)+EDGE*0.5);
  var i0=Math.floor(D.scroll/cell)-1,i1=Math.ceil((D.scroll+W)/cell)+1;
  for(i=i0;i<=i1;i++){
    w=i*cell+hash(i,1)*18*S;x=w-D.scroll;var c=yoffAt(w)+EDGE*0.5,c2=yoffAt(w+cell*0.5)+EDGE*0.5,len=(10+hash(i,2)*40)*S,tw=(12+hash(i,3)*12)*S;
    cx.lineTo(x,c);cx.lineTo(x+tw*0.5,c+len);cx.lineTo(x+tw,yoffAt(w+tw)+EDGE*0.5);cx.lineTo(x+cell*0.6,c2-4*S);
  }
  cx.lineTo(W+20,yoffAt(D.scroll+W+20)+EDGE*0.5);cx.lineTo(W+20,top);cx.closePath();cx.fill();
  cx.strokeStyle='rgba(170,140,255,0.45)';cx.lineWidth=2;cx.stroke();
  // floor
  if(D.r5)drawFloor5();else{
  var fg=cx.createLinearGradient(0,D.cam+H-EDGE,0,D.cam+H+10);fg.addColorStop(0,'#3b2478');fg.addColorStop(1,'#120a30');
  cx.fillStyle=fg;cx.beginPath();cx.moveTo(-20,bot);
  for(x=-20;x<=W+step;x+=step)cx.lineTo(x,yoffAt(D.scroll+x)+H-EDGE+14*S);
  cx.lineTo(W+step,bot);cx.closePath();cx.fill();
  // edge line: pink = do not touch while flying, green while running
  cx.save();cx.lineWidth=4*S;cx.strokeStyle=D.runK>0.5?'#2ecc8e':'#f72585';cx.shadowColor=cx.strokeStyle;cx.shadowBlur=14;cx.beginPath();
  for(x=-20;x<=W+step;x+=step){var fy=yoffAt(D.scroll+x)+H-EDGE+14*S;x<-19?cx.moveTo(x,fy):cx.lineTo(x,fy);}
  cx.stroke();cx.restore();}
  // critters
  var bc=260*S,b0=Math.floor(D.scroll/bc)-1,b1=Math.ceil((D.scroll+W)/bc)+1;
  if(!D.run||D.run.ph==='out')D.bunK=Math.min(1,(D.bunK===undefined?1:D.bunK)+0.03);else D.bunK=Math.max(0,(D.bunK===undefined?1:D.bunK)-0.04);
  if(D.bunK>0.02)for(i=b0;i<=b1;i++){
    if(hash(i,4)<0.3)continue;
    var t=D.tf*0.045*(0.8+hash(i,5)*0.5)+hash(i,6)*9,hop=Math.max(0,Math.sin(t*2)),dir=hash(i,8)<0.5?-1:1;
    w=(i+hash(i,7)*0.6)*bc+Math.sin(t*0.5)*40*S;if(D.r5&&bunnyOff5(w))continue;dir=Math.cos(t*0.5)>0?1:-1;
    cx.save();cx.globalAlpha=D.bunK;drawBunny(w-D.scroll,surface(w)-hop*20*S,(0.85+hash(i,9)*0.4)*S,dir,hop,hash(i,10));cx.restore();
  }
}
function bunnyOff5(w){ // bunnies stay on quiet green ground
  var r=D.r5,near=function(o){return !o.gone&&w>o.x0-60*S&&w<o.x1+60*S;};
  return r.floor.some(near)||r.roofs.some(near)||r.rocks.some(function(o){return Math.abs(o.w-w)<70*S;});
}
function drawBunny(x,y,s,dir,hop,c){
  var body=c<0.34?'#8a78c8':c<0.67?'#6f8fc4':'#b07ab8',dark='#241648';
  cx.save();cx.translate(x,y);cx.scale(dir*s,s);cx.rotate(-hop*0.16);
  cx.fillStyle=body;cx.strokeStyle=dark;cx.lineWidth=2;
  var ear=function(ex,rot){cx.save();cx.translate(ex,-31);cx.rotate(rot-hop*0.7);cx.beginPath();cx.ellipse(0,-11,4,12,0,0,Math.PI*2);cx.fill();cx.stroke();cx.restore();};
  ear(8,-0.35);
  cx.beginPath();cx.arc(-15,-11,5,0,Math.PI*2);cx.fillStyle='#e6dcff';cx.fill();cx.fillStyle=body;
  cx.beginPath();cx.ellipse(-2,-12,14,11,0,0,Math.PI*2);cx.fill();cx.stroke();
  cx.beginPath();cx.ellipse(-7,-2+hop*3,8,3.5,hop*0.6,0,Math.PI*2);cx.fill();cx.stroke();
  cx.beginPath();cx.ellipse(8,-2+hop*2,5,3,0,0,Math.PI*2);cx.fill();cx.stroke();
  cx.beginPath();cx.arc(11,-24,9,0,Math.PI*2);cx.fill();cx.stroke();
  ear(13,0.05);
  cx.fillStyle='#fff';cx.beginPath();cx.arc(14,-26,2.6,0,Math.PI*2);cx.fill();cx.fillStyle=dark;cx.beginPath();cx.arc(14.8,-26,1.5,0,Math.PI*2);cx.fill();
  cx.fillStyle='#ffb3d1';cx.beginPath();cx.arc(20,-22,1.8,0,Math.PI*2);cx.fill();
  cx.restore();
}
function drawObs(o){
  var x=o.w-D.scroll;if(x<-90*S||x>W+90*S||(o.gone&&o.hit<=0))return;
  var top=yoffAt(o.w)+EDGE*0.35,h=o.tip-top,b=o.half;
  cx.save();cx.globalAlpha=o.gone?o.hit:1;
  var g=cx.createLinearGradient(x-b,0,x+b,0);g.addColorStop(0,'#ffd9a0');g.addColorStop(0.45,'#e8903c');g.addColorStop(1,'#8a3f1c');
  cx.fillStyle=g;cx.strokeStyle='#fff0d0';cx.lineWidth=3*S;cx.shadowColor='#ff9f43';cx.shadowBlur=18;cx.lineJoin='round';
  cx.beginPath();cx.moveTo(x-b*1.25,top);cx.lineTo(x-b*0.8,top+h*0.3);cx.lineTo(x-b*0.62,top+h*0.34);cx.lineTo(x-b*0.34,top+h*0.7);cx.lineTo(x,o.tip);
  cx.lineTo(x+b*0.3,top+h*0.72);cx.lineTo(x+b*0.58,top+h*0.42);cx.lineTo(x+b*0.82,top+h*0.36);cx.lineTo(x+b*1.25,top);cx.closePath();cx.fill();cx.stroke();
  cx.shadowBlur=0;cx.strokeStyle='rgba(90,35,10,0.55)';cx.lineWidth=2*S;
  cx.beginPath();cx.moveTo(x-b*0.2,top+h*0.12);cx.lineTo(x-b*0.05,top+h*0.55);cx.moveTo(x+b*0.35,top+h*0.1);cx.lineTo(x+b*0.22,top+h*0.4);cx.stroke();
  cx.restore();
}
function drawRing(x,y){ // floor portal
  if(x<-120*S||x>W+120*S)return;
  cx.save();cx.strokeStyle=PORTAL_COLOR;cx.shadowColor=PORTAL_COLOR;cx.shadowBlur=26;cx.lineWidth=6*S;cx.fillStyle='rgba(255,215,0,0.25)';
  cx.beginPath();cx.ellipse(x,y,76*S,17*S,0,0,Math.PI*2);cx.fill();cx.stroke();cx.lineWidth=2*S;
  for(var i=0;i<3;i++){var k=(D.tf*0.02+i/3)%1;cx.globalAlpha=1-k;cx.beginPath();cx.ellipse(x,y-k*70*S,(76-k*30)*S,(17-k*7)*S,0,0,Math.PI*2);cx.stroke();}
  cx.restore();
}
function drawItem(it){ // right and wrong ones look the same: only the number tells
  var x=it.w-D.scroll;if(it.fade<=0||x<-150*S||x>W+150*S)return;
  var y=it.y+(it.float?Math.sin(D.tf*0.05+it.ph)*5*S:0),w=it.half*2,h=it.h;
  cx.save();cx.globalAlpha=it.done?it.fade*0.5:1;cx.shadowColor=PORTAL_COLOR;cx.shadowBlur=16;cx.fillStyle='rgba(6,4,18,0.94)';cx.strokeStyle=PORTAL_COLOR;cx.lineWidth=3*S;
  if(it.float){cx.save();cx.shadowBlur=0;cx.fillStyle='rgba(200,190,255,0.75)';var f=Math.sin(D.tf*0.35+it.ph)*0.35;
    [-1,1].forEach(function(s){cx.beginPath();cx.ellipse(x+s*(w/2+9*S),y-10*S,15*S,7*S,s*(-0.5+f),0,Math.PI*2);cx.fill();});cx.restore();}
  else{cx.save();cx.shadowBlur=0;cx.fillStyle='#8b77c9';[-0.55,0.55].forEach(function(s){cx.beginPath();cx.ellipse(x+s*w/2,y+h/2,9*S,6*S,0,0,Math.PI*2);cx.fill();});cx.restore();}
  cx.beginPath();cx.roundRect(x-w/2,y-h/2,w,h,[15*S]);cx.fill();cx.stroke();cx.shadowBlur=0;
  cx.fillStyle='#fff';drawNum(it.num,x,y+itemFs()*0.05,itemFs(),"'Space Mono',monospace",700);
  cx.restore();
}
function drawLegs(k){ // the dragon grows a body and legs for the ground run
  var air=D.r5?!D.gnd:D.run&&D.run.ph==='run'&&!D.run.ground,ph=D.tf*0.3;
  cx.save();cx.lineCap='round';cx.lineJoin='round';
  var leg=function(hx,p,front){
    var a=air?(front?0.7:-0.7):Math.sin(ph+p)*0.75,lift=air?0.3:Math.max(0,Math.cos(ph+p))*0.32;
    var kx=hx+Math.sin(a)*R*0.5,ky=R*0.3+R*0.55*k,fx=hx+Math.sin(a)*R*0.95,fy=R*0.3+(R*1.17-lift*R)*k;
    cx.strokeStyle=front?pc('leg','#6f62d6'):pc('dark','#463c92');cx.lineWidth=R*0.32;cx.beginPath();cx.moveTo(hx,R*0.3);cx.lineTo(kx,ky);cx.lineTo(fx,fy-R*0.12);cx.stroke();
    cx.fillStyle=front?pc('horn','#8f82f0'):pc('leg','#5b50ae');cx.beginPath();cx.ellipse(fx+R*0.14,fy-R*0.08,R*0.3,R*0.13,0,0,Math.PI*2);cx.fill();
  };
  leg(-R*1.45,Math.PI,false);leg(R*0.05,0,false);
  cx.globalAlpha=k;cx.fillStyle=pc('body','#2a2860');cx.strokeStyle=pc('line','rgba(140,120,255,0.6)');cx.lineWidth=2;cx.beginPath();cx.ellipse(-R*0.8,R*0.2,R*1.15,R*0.66,0,0,Math.PI*2);cx.fill();cx.stroke();cx.globalAlpha=1;
  leg(-R*1.2,0,true);leg(R*0.3,Math.PI,true);
  cx.restore();
}
function draw4(){
  drawBg();
  drawLayer(20,0.12,330*S,'rgba(110,90,200,0.13)',0.26);
  drawLayer(40,0.3,250*S,'rgba(16,9,44,0.55)',0.17);
  cx.save();
  if(D.shake>0)cx.translate(Math.sin(D.tf*2.1)*9*S*D.shake,Math.cos(D.tf*2.7)*9*S*D.shake);
  cx.translate(0,-D.cam);
  var seen=D.gates.filter(function(g){return g.x<W+120*S;});
  seen.forEach(drawGateBack);
  D.obs.forEach(drawObs);
  drawCave();
  if(D.run&&D.run.ph!=='out')drawRing(D.run.portalW-D.scroll,surface(D.run.portalW));
  if(D.run)D.run.items.forEach(drawItem);
  if(D.slap){seen.forEach(drawGateFront);cx.restore();drawSlap();cx.save();cx.translate(0,-D.cam);}
  if(D.state!=='exploding')drawTail();
  drawHead(D.dr.x,D.dr.y,D.run&&D.run.ph==='run'?D.dr.vy*0.5:D.dr.vy);
  if(!D.slap)seen.forEach(drawGateFront);
  drawParticles();
  cx.restore();
  seen.forEach(function(g){if(g.flash>0){cx.globalAlpha=Math.min(1,g.flash/35)*0.45;cx.fillStyle=g.fc;cx.fillRect(0,0,W,H);cx.globalAlpha=1;}});
}

// ── FLY or FIRE chooser ──
// js/meteors.js sets window.MeteorRound={open:function(next,tier,done){}}; it calls done({won:true|false}) once, after its
// own end card is closed. Every consequence (bonus, level-up, streak) is handled here, the same as after a dragon round.
var elChoose=null,chooseSel=0;
var MINI='<g><path d="M-30 4q-26 18 -52 4q22 0 30 -14z" fill="#6c63ff"/><path d="M-8 -14q-26 -34 -46 -22q16 4 22 26z" fill="#8f82f0"/><path d="M-14 -20l-8 -20l18 12zM2 -22l0 -20l14 16z" fill="#a89cff"/>'+
  '<circle r="24" fill="#3d3796" stroke="#a89cff" stroke-width="3"/><path d="M16 -8q24 -4 44 8q-20 12 -46 10z" fill="#524ab8" stroke="#a89cff" stroke-width="2.5"/><circle cx="4" cy="-7" r="7" fill="#fff"/><circle cx="6.500" cy="-7" r="3.500" fill="#1a0838"/></g>';
var CSS4='\n'+[
  '#dr-intro{width:max-content;}',
  '#dragon-round .dr-word{font-size:max(3.4rem,7.2vh);}#dragon-round .dr-msg{font-size:max(1.25rem,2.7vh);}#dragon-round .dr-hud.l{font-size:max(1rem,2.1vh);}#dragon-round .dr-hud.r{font-size:max(1.3rem,2.7vh);}',
  '#dr-choose{padding:30px 40px 24px;}',
  '#dr-choose .dr-title{font-size:3rem;margin-bottom:4px;}',
  '.dr-pick{display:flex;gap:28px;justify-content:center;margin:18px 0 14px;}',
  '.dr-pick button{width:min(330px,40vw);background:#120a30;border:4px solid rgba(160,140,255,0.4);border-radius:22px;padding:12px 12px 14px;cursor:pointer;color:#fff;font-family:Orbitron,monospace;font-weight:900;font-size:2.4rem;letter-spacing:0.08em;transition:transform 0.12s;outline:none;}',
  '.dr-pick button svg{display:block;width:100%;height:auto;border-radius:12px;margin-bottom:8px;}',
  '.dr-pick button.sel{border-color:#ffd700;box-shadow:0 0 34px rgba(255,215,0,0.55);transform:scale(1.04);}',
  '#dr-choose .dr-hint{margin-bottom:0;}'
].join('\n');
function buildChooser(){
  elChoose=document.createElement('div');elChoose.className='dr-card';elChoose.id='dr-choose';
  var stars='<g fill="#fff" opacity="0.6"><circle cx="30" cy="30" r="2"/><circle cx="120" cy="22" r="1.500"/><circle cx="270" cy="150" r="2"/><circle cx="60" cy="160" r="1.500"/><circle cx="285" cy="26" r="1.500"/></g>';
  var rock=function(x,y,s){return '<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M8 -40L30 -92M-14 -40L0 -84M26 -30L52 -74" stroke="#ff9f43" stroke-width="7" stroke-linecap="round" opacity="0.75"/><path d="M-30 -6L-20 -28L4 -34L28 -22L34 4L18 28L-10 32L-30 16Z" fill="#8a5a44" stroke="#ffd9a0" stroke-width="4"/><circle cx="-8" cy="-8" r="6" fill="#5c382a"/><circle cx="12" cy="10" r="8" fill="#5c382a"/></g>';};
  elChoose.innerHTML='<div class="dr-title">FLY or FIRE?</div><div class="dr-pick">'+
    '<button type="button" id="dr-fly"><svg viewBox="0 0 300 180"><rect width="300" height="180" fill="#1d0f45"/>'+stars+
      '<path d="M0 0H300V14L262 16L250 44L240 16L160 14L150 34L140 14L60 14L48 48L38 14L0 16Z" fill="#33226e"/><path d="M0 180V164H300V180Z" fill="#3b2478"/>'+
      '<path d="M212 14h22v28h-22zM212 142h22v22h-22z" fill="#00d4ff" opacity="0.5"/><path d="M223 40a17 52 0 0 0 0 104" fill="none" stroke="#ffd700" stroke-width="7"/>'+
      '<g transform="translate(150 92) scale(1.15)">'+MINI+'</g><path d="M223 40a17 52 0 0 1 0 104" fill="none" stroke="#ffd700" stroke-width="7"/></svg>FLY</button>'+
    '<button type="button" id="dr-fire"><svg viewBox="0 0 300 180"><rect width="300" height="180" fill="#1d0f45"/>'+stars+rock(66,82,0.85)+rock(232,70,1.05)+
      '<path d="M0 180V168H300V180Z" fill="#3b2478"/><path d="M150 84V24" stroke="#ffd700" stroke-width="10" stroke-linecap="round" stroke-dasharray="16 14"/><path d="M150 14l9 18h-18z" fill="#fff"/>'+
      '<g transform="translate(150 134) rotate(-90) scale(0.85)">'+MINI+'</g></svg>FIRE</button></div>'+
    '<div class="dr-hint">Click, or ← → and Enter</div>';
  root.appendChild(elChoose);
  var bs=elChoose.querySelectorAll('button');
  [0,1].forEach(function(i){
    bs[i].addEventListener('click',function(e){e.stopPropagation();pickGame(i);});
    bs[i].addEventListener('pointerenter',function(){selGame(i);});
  });
}
function selGame(i){chooseSel=i;var bs=elChoose.querySelectorAll('button');bs[0].classList.toggle('sel',i===0);bs[1].classList.toggle('sel',i===1);}
function fitCards(){[elIntro,elEnd,elChoose].forEach(function(c){c.style.zoom=Math.max(1,Math.min(S,W/1100));});} // same share of the screen on a projector
function openChooser(){D.state='choose';elIntro.classList.remove('show');elChoose.classList.add('show');selGame(0);}
function pickGame(i){
  if(D.state!=='choose')return;
  elChoose.classList.remove('show');
  if(i===0){D.state='intro';elIntro.classList.add('show');return;}
  D.state='meteors';root.classList.remove('open');
  var used=false;
  window.MeteorRound.open(D.next,D.tier,function(res){
    if(used)return;used=true;
    var won=!!(res&&res.won);if(won)addBonus();
    closeRound(won);
  });
}
function key4(e,isSpace){
  var go=isSpace||e.key==='Enter';
  if(e.repeat)return;
  if(D.state==='choose'){
    if(e.key==='ArrowLeft'||e.key==='ArrowUp')selGame(0);else if(e.key==='ArrowRight'||e.key==='ArrowDown')selGame(1);else if(go)pickGame(chooseSel);
  } else if(D.state==='intro'){if(go)beginCountdown();}
  else if(isSpace||e.key==='ArrowUp')flap();
}
function helpers4(dn){
  if(dn==='run')setTimeout(function(){if(trainingMode)return;mode='ultra';updateModeUI();openRound('insane',{direct:true,run:true});},300);
  else if(P.get('choose')==='1')setTimeout(function(){
    if(trainingMode||!MODES[mode].next)return;
    if(!window.MeteorRound)window.MeteorRound=stubMeteors(); // test stand-in when js/meteors.js is not there
    openRound(MODES[mode].next);
  },300);
}
function stubMeteors(){return{open:function(next,tier,done){
  var o=document.createElement('div');o.className='dr-root open';o.id='meteor-stub';
  o.innerHTML='<div class="dr-card show"><div class="dr-title">METEORS (test)</div><div class="dr-line">To '+MODES[next].name+'</div><button class="dr-btn" data-w="1">Win</button> <button class="dr-btn" data-w="0">Lose</button></div>';
  document.body.appendChild(o);
  o.addEventListener('click',function(e){var w=e.target.getAttribute('data-w');if(w===null)return;o.remove();done({won:w==='1'});});
}};}

// ════════════════════════════ RD5: RUN OR FLY (only with ?rd5=1, opened by DragonRound5.open) ════════════════════════════
// One dragon, no modes: touch safe ground and it runs, press and it jumps, press in the air and it flies.
// ── tuning (per 60 Hz frame at 768 px height, times S) ── copied by other games: keep these numbers in this one object
var FLY5={g:0.32,flap:-5.3,maxDown:9,jump:-9};   // a flap SETS the speed; one hop = 44 px, 1.8 flaps/s hold a height; a jump = 126 px, 0.94 s
var LV5={ // calm = seconds of quiet after a gate, portal = height of an air portal, look = gates with look-alikes, tun = low-tunnel gates
  1:{speed:1.0, calm:1.7,portal:196,look:0,tun:1,tier:2,news:'New: touch the green ground and you run!'},
  2:{speed:1.12,calm:1.6,portal:190,look:4,tun:3,tier:3,news:'New: fire, spikes, tunnels, and roots up to √256.'},
  3:{speed:1.25,calm:1.4,portal:176,look:6,tun:4,tier:3,news:'New: faster and tighter, with cube roots. Run, fly, run!'}
};
var TUN5={h:128,top:208,cap:412,len:1.25};       // tunnel gate: heights above the floor, length in seconds
var LOW5=134,FLAME5=22;
var HOW5='Click to jump. Click in the air to fly. Eat the rationals. Burn the irrationals.';
var ROOT5=null;

// ── numbers: digits by exact integer arithmetic, cut (never rounded) ──
function rootDec(n,k,places){
  var B1=BigInt,N0=B1(n)*(B1(10)**B1(k*places)),lo=B1(0),hi=B1(n+1)*(B1(10)**B1(places)),one=B1(1);
  while(hi-lo>one){var m=(lo+hi)/B1(2);if(m**B1(k)<=N0)lo=m;else hi=m;}
  var s=lo.toString();while(s.length<=places)s='0'+s;
  return{exact:lo**B1(k)===N0,dec:s.slice(0,-places)+'.'+s.slice(-places)};
}
function rootNum(n,k){
  var r=rootDec(n,k,26),name=(k===3?'∛':'√')+n;
  return r.exact?N(name,r.dec.replace(/\.?0+$/,''),'whole'):N(name,r.dec,'irr-sqrt');
}
function roots5(){
  if(ROOT5)return ROOT5;
  var sq=function(n){return rootNum(n,2);},cb=function(n){return rootNum(n,3);};
  ROOT5={
    rational:[16,64,81,121,144,169,196,225,256].map(sq).concat([8,27,64,125,216].map(cb)),
    irrational:[8,10,12,50,200].map(sq).concat([2,9,100].map(cb)),
    pairs:[[cb(8),sq(8)],[sq(9),cb(9)],[cb(27),sq(27)],[sq(100),cb(100)],[cb(125),sq(125)],[cb(216),sq(216)],[sq(4),cb(2)],
           [sq(256),sq(250)],[sq(225),sq(220)],[sq(196),sq(200)],[sq(144),sq(140)],[sq(169),sq(160)],[cb(64),sq(60)]]
  };
  return ROOT5;
}
function say5(num){
  var t=numText(num);
  if(/^[√∛]/.test(t))return parentOf(num)==='rational'?t+' = '+num.dec+', so it is rational':t+' never ends or repeats: irrational';
  return null;
}
// Cube roots wait for level 11, so the second Fly round has none. The first one (tier 1) has no roots at all.
function cubeOk(n){return D.r5.level>2||n.display.indexOf('∛')<0;}
function cubesOk(p){return cubeOk(p[0])&&cubeOk(p[1]);}
var LOOK5=null;
function items5a(look){
  var N5=window.N5||{pats:[],dots:[]},it,f=function(l,d){return l.filter(function(n){return n.display===d;})[0]||B(d);};
  if(look){
    if(!LOOK5)LOOK5=LOOK.filter(function(l){return l.irr==='π';}).concat([['0.121212…','0.1221221122111…'],['0.101101101…','0.1010010001…'],['0.313131…','0.313113111…'],['0.202020…','0.2020020002…'],['0.456456456…','0.454554555…']].map(function(p){return{irr:p[1],rat:f(N5.dots,p[0]),why:'repeats'};}).filter(function(l){return l.rat;}));
    var la=LOOK5.filter(function(l){return !D.used.has(l.rat.display);});if(!la.length)la=LOOK5;
    var lk=la[Math.floor(Math.random()*la.length)];D.used.add(lk.rat.display);it=[{num:lk.rat,look:lk},{num:f(N5.pats,lk.irr),look:lk}];
  }else{
    var pool={rational:[],irrational:[]};BANK.concat(N5.pats,N5.dots).forEach(function(n){if(!/[√∛]/.test(n.display)&&(n.tier<=2||n.pattern))pool[parentOf(n)].push(n);});
    it=[{num:pickFrom(pool.rational)},{num:pickFrom(pool.irrational)}];
  }
  return Math.random()<0.5?it:[it[1],it[0]];
}
function items5(look,L){ // [rational side, irrational side] in random order
  var it,lv=D.r5.level;
  if(lv===1)return items5a(look);
  if(look&&Math.random()<0.4){var lk=pickLook();it=[{num:lk.rat,look:lk},{num:B(lk.irr),look:lk}];}
  else if(look){
    var ps=roots5().pairs.filter(cubesOk).filter(function(p){return !D.used.has(p[0].display)&&!D.used.has(p[1].display);});if(!ps.length)ps=roots5().pairs.filter(cubesOk);
    var p=ps[Math.floor(Math.random()*ps.length)];D.used.add(p[0].display);D.used.add(p[1].display);it=[{num:p[0]},{num:p[1]}];
  } else {
    var pool={rational:[],irrational:[]};BANK.forEach(function(n){if(n.tier<=L.tier)pool[parentOf(n)].push(n);});
    if(Math.random()<0.6)pool={rational:roots5().rational.filter(cubeOk),irrational:roots5().irrational.filter(cubeOk)};
    it=[{num:pickFrom(pool.rational)},{num:pickFrom(pool.irrational)}];
  }
  it.forEach(function(o){if(!o.look)o.say=say5(o.num);});
  return Math.random()<0.5?it:[it[1],it[0]];
}

// ── the course: built once, in world x. Lengths are given in seconds so every speed gives the same time to react ──
function px5(sec){return sec*60*speed();}
function haz5(x0,x1,kind){var h={x0:x0,x1:x1,kind:kind,gone:false};D.r5.floor.push(h);return h;}
function low5(x0,x1){D.r5.low.push({x0:x0,x1:x1});}
var STR5={ // every stretch gets its start x and returns its end x
  open:function(x){return x+px5(0.7);},
  rocks:function(x,n){for(var i=0;i<n;i++)D.r5.rocks.push({w:x+px5(0.3+i*1.4),half:27*S,h:rnd(38,46)*S,gone:false,sd:Math.random()*99});return x+px5(0.6+(n-1)*1.4);},
  burn:function(x,sec,kind){haz5(x,x+px5(sec),kind);return x+px5(sec);},
  roof:function(x,sec,rock){
    var x1=x+px5(sec);D.r5.roofs.push({x0:x,x1:x1,h:(LOW5+(rock?18:0))*S,sd:Math.random()*99,gone:false});low5(x,x1);
    if(rock)D.r5.rocks.push({w:(x+x1)/2,half:19*S,h:29*S,gone:false,sd:Math.random()*99});
    return x1;
  },
  stals:function(x,sec){
    var x1=x+px5(sec),n=Math.max(3,Math.round((x1-x)/(66*S))),i;low5(x,x1);
    for(i=0;i<n;i++)D.obs.push({w:x+(i+0.5)*(x1-x)/n,half:27*S,hg:rnd(128,172)*S,crowd:true,gone:false,hit:0});
    return x1;
  },
  plats:function(x,n,kind){
    var a=x+px5(0.12),h=rnd(84,98),i;
    for(i=0;i<n;i++){D.r5.plats.push({x0:a,x1:a+px5(1.0),h:h*S,sd:Math.random()*99});a+=px5(1.5);h=clamp(h+(h>120?-1:1)*rnd(24,52),76,158);}
    haz5(x+px5(0.3),a-px5(0.2),kind);return a-px5(0.2);
  },
  needle:function(x,sec,kind,n){ // fire below, stalactites above: fly through the middle
    haz5(x,x+px5(sec),kind);
    for(var i=0;i<n;i++)D.obs.push({w:x+px5(0.75+i*(sec-1.3)/Math.max(1,n-1)),half:36*S,hg:rnd(222,262)*S,gone:false,hit:0});
    return x+px5(sec);
  },
  slope:function(x,sec,dir){D.segs.push({x0:x,x1:x+px5(sec),d:dir*rnd(170,215)*S});return x+px5(sec);}
};
function kind5(){D.r5.hk=D.r5.hk==='fire'?'spikes':'fire';return D.r5.hk;} // take turns: fire, spikes, fire ...
function stretch5(k,x){ // returns {x: end, low: true if it ends with the dragon on the ground}
  var s=STR5,e;
  if(/^(roof|stals|rockroof)/.test(k))x+=px5(0.45); // time to come down from a high gate
  switch(k){
    case 'open': return{x:s.open(x)};
    case 'rocks3': return{x:s.rocks(x,3)};
    case 'rocks1': return{x:s.rocks(x,1)};
    case 'fire1': return{x:s.burn(x,0.9,'fire')};
    case 'stal1': D.obs.push({w:x+px5(0.6),half:36*S,hg:rnd(300,340)*S,gone:false,hit:0});return{x:x+px5(1.0)};
    case 'burn': return{x:s.burn(x,2.7,kind5())};
    case 'burn2': e=s.burn(x,1.5,kind5());return{x:s.burn(e+px5(0.75),1.8,kind5())};
    case 'plats': return{x:s.plats(x,2,kind5())};
    case 'plats3': return{x:s.plats(x,3,kind5())};
    case 'roof': return{x:s.roof(x,1.9,false),low:true};
    case 'stals': return{x:s.stals(x,1.9),low:true};
    case 'rockroof': return{x:s.roof(x,2.3,true),low:true};
    case 'climb': e=s.slope(x,2.4,-1);haz5(x+px5(0.2),x+px5(2.4),kind5());return{x:e,up:true};
    case 'dive': e=s.slope(x,2.4,1);haz5(x+px5(0.2),x+px5(2.4),kind5());return{x:e};
    case 'climbrocks': e=s.slope(x,2.6,-1);s.rocks(x+px5(0.3),2);return{x:e,up:true};
    case 'needle': return{x:s.needle(x,2.6,kind5(),2),low:true};
    case 'burnroof': e=s.burn(x,1.9,kind5());return{x:s.roof(e+px5(1.0),1.5,false),low:true};
    case 'roofburn': e=s.roof(x,1.3,false);return{x:s.burn(e+px5(0.65),2.1,kind5())};
    case 'stalsburn': e=s.stals(x,1.4);return{x:s.burn(e+px5(0.65),2.1,kind5())};
    case 'platstals': e=s.plats(x,2,kind5());return{x:s.stals(e+px5(0.9),1.2),low:true};
    case 'divestals': e=s.slope(x,2.6,1);haz5(x+px5(0.4),x+px5(1.4),kind5());return{x:s.stals(x+px5(2.3),1.3),low:true};
  }
}
function pickStretches(lv){
  var a;
  if(lv===1){a=shuffle(['open','open','fire1','stal1','open']);return ['open','rocks3'].concat(a);}
  if(lv===2){a=shuffle(['spike2','plats','roof','stals','climb','dive']);return [Math.random()<0.5?'burn':'plats'].concat(a.map(function(k){return k==='spike2'?'burn2':k;}));}
  a=shuffle(['burnroof','roofburn','plats3','stalsburn','climb','needle','platstals','divestals','rockroof','climbrocks','burn2']).slice(0,7);
  if(a.indexOf('needle')<0)a[Math.floor(Math.random()*7)]='needle';
  return a;
}
function build5(){
  var r=D.r5,L=LV5[r.level],list=D.force5||pickStretches(r.level),tun={},look={},i,x,st;
  r.floor=[];r.roofs=[];r.rocks=[];r.plats=[];r.low=[];D.obs=[];D.segs=[];D.gates=[];r.list=list;
  shuffle([1,2,3,4,5,6,7,8]).slice(0,L.look).forEach(function(k){look[k]=true;});
  var t;do{t=shuffle(r.level===1?[4,5,6]:[2,3,4,5,6,7,8]).slice(0,L.tun);t.sort();}while(L.tun<4&&t.some(function(v,q){return q&&v-t[q-1]<2;})||t.join('')==='2345'||t.join('')==='5678');
  t.forEach(function(k){tun[k]=true;});
  x=drW()+px5(D.state==='countdown'?7.2:4.6);
  for(i=1;i<=GATES_TOTAL;i++){
    if(i>1){st=stretch5(list[i-2],x+px5(L.calm));x=st.x;}
    x=gate5(i,x,!!tun[i],st&&st.low,look[i],L,st&&st.up);
  }
}
function gate5(idx,x,tun,low,look,L,up){ // x = end of the stretch before; returns the x where the quiet part after the gate starts
  var pre=(tun?(low?1.55:1.35):(low?2.25:1.5))+(up?0.3:0),w=x+px5(pre),g={w:w,x:w-D.scroll,scored:false,flash:0,fc:'',alpha:1,dying:false,idx:idx,kind:look?'look':'num',yo:yoffAt(w+GATE_THICK/2),tun:tun},it=items5(look,L),end;
  if(tun){
    g.h=[(TUN5.top+TUN5.cap)/2*S,TUN5.h/2*S];g.half=[(TUN5.cap-TUN5.top)/2*S,TUN5.h/2*S];
    end=w+px5(TUN5.len);g.roof={x0:w,x1:end,h:TUN5.h*S,top:TUN5.top*S,cap:TUN5.cap*S,gate:g,sd:Math.random()*99};D.r5.roofs.push(g.roof);
  } else {
    var a=low||idx===1?rnd(150,166):rnd(160,212),b=a+L.portal+(low?rnd(22,30):rnd(26,46));
    g.h=[b*S,a*S];g.half=[L.portal/2*S,L.portal/2*S];end=w+GATE_THICK;
    if(D.r5.level>1){var f0=Math.max(x+px5(low?0.75:0.6),w-px5(1.6));if(idx===1)f0=w-px5(1.5);g.fire=haz5(f0,w+GATE_THICK+px5(0.06),kind5());}
  }
  g.portals=[0,1].map(function(i){var o={};for(var k in it[i])o[k]=it[i][k];return o;});
  place5(g);D.gates.push(g);return end;
}
function place5(g){
  var s=surface(g.w+GATE_THICK/2),top=g.yo+EDGE+8*S;
  g.portals.forEach(function(p,i){p.cy=Math.max(top+g.half[i],s-g.h[i]);p.y1=p.cy-g.half[i];p.y2=p.cy+g.half[i];});
}
function place5all(){
  D.gates.forEach(function(g){g.yo=yoffAt(g.w+GATE_THICK/2);g.x=g.w-D.scroll;place5(g);});
  D.obs.forEach(function(o){o.tip=surface(o.w)-o.hg;});
}
function rescale5(f,oldX){ // window size changed: the whole course grows or shrinks with S, the dragon stays at the same spot in it
  var r=D.r5,m=function(o,ks){ks.forEach(function(k){if(typeof o[k]==='number')o[k]*=f;});};
  D.scroll=(D.scroll+oldX)*f-D.dr.x;D.rewind*=f;D.dr.vy*=f;
  D.segs.forEach(function(o){m(o,['x0','x1','d']);});D.obs.forEach(function(o){m(o,['w','half','hg']);});
  r.floor.forEach(function(o){m(o,['x0','x1']);});r.low.forEach(function(o){m(o,['x0','x1']);});
  r.roofs.forEach(function(o){m(o,['x0','x1','h','top','cap']);});r.plats.forEach(function(o){m(o,['x0','x1','h']);});r.rocks.forEach(function(o){m(o,['w','half','h']);});
  D.gates.forEach(function(g){g.w*=f;g.h=g.h.map(function(v){return v*f;});g.half=g.half.map(function(v){return v*f;});});
  r.hgt*=f;place5all();D.dr.y=surface(drW())-r.hgt;moveCam();initTailSegs();fitCards();
}

// ── open / flow ──
function introText5(on){
  var t=elIntro.querySelector('.dr-title'),l=elIntro.querySelector('.dr-line'),h=elIntro.querySelector('.dr-hint');
  if(!introText5.old)introText5.old=[t.textContent,l.textContent];
  t.textContent=on?'RUN OR FLY':introText5.old[0];l.textContent=on?HOW5:introText5.old[1];h.style.display=on?'none':'';elNew.classList.toggle('r5',!!on);
}
function open5(opts,done){
  if(D.open)return;
  opts=opts||{};
  var lv=clamp(Math.round(opts.level||1),1,3),L=LV5[lv];
  D.open=true;D.next=null;D.tier=L.tier;D.used=new Set();
  if(typeof stopTimer==='function')stopTimer();
  if(typeof stopHintGlow==='function')stopHintGlow();
  answered=true;
  var tile=document.getElementById('drag-tile');if(tile)tile.classList.add('gone');
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  resize();
  D.r5={level:lv,round:opts.round,done:done,points:0,floor:[],roofs:[],rocks:[],plats:[],low:[],hgt:0,hk:Math.random()<0.5?'fire':'spikes'};
  pickSkin();
  D.gates=[];D.particles=[];D.hearts=HEARTS;D.passed=0;D.spawned=GATES_TOTAL;D.invinc=0;D.switchWait=0;D.log=[];
  D.jaw=0;D.fire5=0;D.busy5=0;D.chomp=null;
  D.cfg={kind:'r5',speed:L.speed,drift:false,climb:false,run:false,low:false,news:L.news};
  D.plan={look:{},zoneAt:{}};D.carry=null;D.hold=null;D.reveal=null;D.neutral=0;
  reset4({});introText5(true);elNew.textContent=L.news;
  D.gnd='floor';D.coy=0;D.runK=1;D.dr.vy=0;D.dr.y=surface(drW())-R*1.5;
  var start=B('1/2')||BANK[0];D.used.add(start.display);setNumber(start);D.tailCells=plainTail();initTailSegs();
  setTarget(Math.random()<0.5?'rational':'irrational',false);D.theme=D.themeGoal;
  D.switchIn=Math.random()<0.5?2:3;
  updateHud();
  elTop.classList.remove('show');elIntro.classList.add('show');elEnd.classList.remove('show');elCount.classList.remove('show');
  root.classList.add('open','r5');
  D.state='intro';D.lastT=performance.now();
  if(!D.looping)requestAnimationFrame(loop);
}
function startPlay5(){if(!D.gates.length)build5();D.state='playing';}
function endRound5(success){
  D.dizzy=0;
  var r=D.r5;D.state='end';
  elEndTitle.textContent=success?'Round complete!':'Dragon down!';elEndSub.textContent='+'+r.points+' points';
  elEnd.className='dr-card dr-end r5 show '+(success?'win':'lose');
  D.log.push({ev:'end',success:success,points:r.points});
  setTimeout(function(){ // the overlay goes first, then the engine hears about it, once
    if(D.r5!==r)return;
    root.classList.remove('open','r5');elTop.classList.remove('show');elEnd.classList.remove('show','r5');
    D.open=false;D.state='off';endSlap();D.r5=null;introText5(false);
    if(typeof r.done==='function')r.done({won:success,points:r.points});
  },END_CARD_MS);
}

// ── play ──
function flap5(){
  if(D.state!=='playing'&&D.state!=='finishing'&&D.state!=='countdown')return;
  var dr=D.dr;
  if(D.gnd||D.coy>0){D.gnd=null;D.coy=0;dr.vy=FLY5.jump*S;dust5(6);D.log.push({ev:'jump'});}
  else{dr.vy=Math.min(dr.vy,FLY5.flap*S);D.flapT=D.tf;D.log.push({ev:'flap'});}
}
function dust5(n){
  var x=D.dr.x-R*0.6,y=D.dr.y+R*1.5;
  for(var i=0;i<n;i++)D.particles.push({x:x+rnd(-14,14)*S,y:y,vx:-rnd(0.5,3)*S,vy:-rnd(0.3,2)*S,life:0.8,decay:0.04,color:i%2?'#9fe8c6':'#d9ccff',sz:rnd(2,5)*S,spark:true});
}
function floorAt5(w){var f=D.r5.floor;for(var i=0;i<f.length;i++)if(!f[i].gone&&w>=f[i].x0&&w<=f[i].x1)return f[i];return null;}
function topAt5(o,w){ // y of the top of the thing the dragon stands on, or null when it has ended
  if(o==='floor')return surface(w);
  if(w<o.x0-R*0.3||w>o.x1+R*0.3)return null;
  return surface(w)-(o.top||o.h);
}
function nextHaz5(w){ // px to the next thing that can hurt (tunnel gates do not count)
  var r=D.r5,m=Infinity,see=function(a,b){if(b>w)m=Math.min(m,Math.max(0,a-w));};
  r.floor.forEach(function(o){if(!o.gone)see(o.x0,o.x1);});r.roofs.forEach(function(o){if(!o.gate&&!o.gone)see(o.x0,o.x1);});
  r.rocks.forEach(function(o){if(!o.gone)see(o.w-o.half,o.w+o.half);});D.obs.forEach(function(o){if(!o.gone)see(o.w-o.half,o.w+o.half);});
  return m;
}
var OUCH5={fire:'Too hot! Fly over fire.',spikes:'Ouch! Fly over spikes.',rock:'Hop over the rocks.',roof:'Too low to fly. Run!',crowd:'Too low to fly. Run!',stal:'Watch the stalactites!'};
function crash5(kind,o){
  var r=D.r5,w=drW();
  D.hearts--;updateHud();showMsg(OUCH5[kind]);D.log.push({ev:'crash',kind:kind,passed:D.passed});
  if(o.crowd)D.obs.forEach(function(q){if(q.crowd&&Math.abs(q.w-o.w)<px5(2.5))q.gone=true;}); // what hit you is gone the next time
  o.gone=true;o.hit=1;explode(D.dr.x,D.dr.y);
  // back to a quiet, safe piece of ground: nothing near it, and time to read the next gate again
  var prev=D.gates[D.passed-1],min=prev?(prev.roof?prev.roof.x1:prev.w+GATE_THICK)+px5(0.3):w-px5(3),ng=D.gates[D.passed],to=(o.x0||o.w)-px5(0.9),bad=function(a){
    var t=a-px5(0.25),b=a+px5(0.9),h=function(x0,x1){return x1>t&&x0<b;};
    return ng&&ng.w-a<px5(2.7)||r.floor.some(function(f){return !f.gone&&h(f.x0,f.x1);})||r.roofs.some(function(f){return !f.gone&&h(f.x0,f.x1);})||
      r.rocks.some(function(f){return !f.gone&&h(f.w-f.half,f.w+f.half);})||D.obs.some(function(f){return !f.gone&&h(f.w-f.half,f.w+f.half);});};
  to=Math.min(to,w-px5(0.3));while(to>min&&bad(to))to-=px5(0.1);
  D.rewind=Math.max(0,w-Math.max(to,min));
}
function afterGate5(g){ // a gate cost a heart: put the fire under it out, and keep room for the new word
  if(g.fire)g.fire.gone=true;
  D.rewind=D.hearts>0?Math.max(0,px5(2.1)-nextHaz5(drW())):0;
}
function respawn5(){
  D.scroll-=D.rewind;D.rewind=0;D.r5.roofs.forEach(function(o){o.in=false;o.side='low';});
  D.gates.forEach(function(g){g.x=g.w-D.scroll;});
  D.gnd='floor';D.dr.vy=0;D.dr.y=surface(drW())-R*1.5;D.invinc=1100;initTailSegs();
  D.state=D.passed>=GATES_TOTAL?'finishing':'playing';if(D.state==='finishing')D.finishT=FINISH_MS;
}
function move5(dt){ // gravity, landing, bumping: returns nothing, never hurts
  var dr=D.dr,w=drW(),r=D.r5,LEG=R*1.5,t,i,o,s;
  if(D.coy>0)D.coy-=dt;
  if(D.gnd){
    t=topAt5(D.gnd,w);
    if(t===null){D.gnd=null;D.coy=6;dr.vy=0;}
    else{dr.y=t-LEG;dr.vy=0;}
  }
  if(!D.gnd){
    var y0=dr.y;dr.vy=Math.min(dr.vy+FLY5.g*S*dt,FLY5.maxDown*S);dr.y+=dr.vy*dt;
    if(dr.vy>=0){
      var land=null,best=surface(w);if(dr.y+LEG>=best)land='floor';
      var see=function(p){var q=topAt5(p,w);if(q!==null&&y0+LEG<=q+7*S&&dr.y+LEG>=q&&q<best){best=q;land=p;}};
      r.plats.forEach(see);r.roofs.forEach(function(p){if(p.gate&&p.side==='up')see(p);});
      if(land){dr.y=best-LEG;if(dr.vy>3*S)dust5(8);dr.vy=0;D.gnd=land;D.log.push({ev:'land',on:land==='floor'?'floor':'top'});}
    }
  }
  var c=yoffAt(w)+EDGE*0.75+R;if(dr.y<c){dr.y=c;if(dr.vy<0)dr.vy=0.5*S;}
  for(i=0;i<r.roofs.length;i++){
    o=r.roofs[i];if(!o.in||w+R*0.9<o.x0||w-R*0.4>o.x1)continue;
    s=surface(w);
    if(o.gate&&o.side==='up'){if(dr.y<s-o.cap+R*0.9){dr.y=s-o.cap+R*0.9;if(dr.vy<0)dr.vy=0.5*S;}if(!D.gnd&&w<o.x1&&dr.y+LEG>s-o.top){dr.y=s-o.top-LEG;dr.vy=0;D.gnd=o;}}
    else if(dr.y<s-o.h+R*0.85){dr.y=s-o.h+R*0.85;if(dr.vy<0)dr.vy=0.5*S;}
  }
}
function hurt5(){ // returns true when the dragon crashed
  var dr=D.dr,w=drW(),r=D.r5,s=surface(w),i,o,f;
  for(i=0;i<r.roofs.length;i++){
    o=r.roofs[i];if(o.gone||o.in||w+R*1.2<o.x0||w-R*0.4>o.x1)continue;
    if(o.gate){if(o.gate.scored){o.in=true;o.side=dr.y<s-(o.h+o.top)/2?'up':'low';}continue;}
    if(dr.y-R*0.45<s-o.h&&D.invinc<=0){crash5('roof',o);return true;}
    o.in=true;
  }
  if(D.invinc>0)return false;
  f=floorAt5(w-R*0.35)&&floorAt5(w+R*0.35);
  if(f&&dr.y+R*0.8>s-FLAME5*S){crash5(f.kind,f);return true;}
  for(i=0;i<r.rocks.length;i++){
    o=r.rocks[i];if(o.gone)continue;
    var dx=Math.max(0,Math.abs(dr.x+R*0.4-(o.w-D.scroll))-o.half*0.72),dy=Math.max(0,s-o.h-dr.y);
    if(dx*dx+dy*dy<R*R*0.5){crash5('rock',o);return true;}
  }
  for(i=0;i<D.obs.length;i++)if(touchObs(D.obs[i])){crash5(D.obs[i].crowd?'crowd':'stal',D.obs[i]);return true;}
  return false;
}
function gates5(){
  var dr=D.dr,i,j,g,p;
  for(i=0;i<D.gates.length;i++){
    g=D.gates[i];if(g.scored)continue;if(g.x>dr.x+R*2)return;
    if(g.tun){
      if(!g.pick&&dr.x+R*0.8>g.x){
        for(j=0;j<2;j++){p=g.portals[j];if(dr.y>p.y1-R*0.3&&dr.y<p.y2+R*0.3)g.pick=p;}
        if(!g.pick&&D.invinc>0)g.pick=dr.y<(g.portals[0].y2+g.portals[1].y1)/2?g.portals[0]:g.portals[1];
        g.roof.in=true;g.roof.side=g.pick===g.portals[0]?'up':'low';
        if(!g.pick){passGate(g,null);afterGate5(g);return;}
      }
      if(g.pick&&dr.x>g.x+GATE_THICK*0.5)passGate(g,g.pick);
    } else if(dr.x-R>g.x+GATE_THICK){
      var ch=null;for(j=0;j<2;j++){p=g.portals[j];if(dr.y>=p.y1-R&&dr.y<=p.y2+R)ch=p;}
      passGate(g,ch);
    } else if(dr.x+R>g.x&&D.invinc<=0&&!g.portals.some(function(p){return dr.y+R>p.y1&&dr.y-R<p.y2;}))passGate(g,null);
    if(D.state==='exploding')afterGate5(g);
    return;
  }
}
function step5(dt,ms){
  if(D.dizzy>0&&D.state!=='exploding')D.dizzy-=ms;
  var r=D.r5,dr=D.dr,st=D.state;
  D.tf+=dt;stepSlap(ms);st=D.state;
  D.theme+=(D.themeGoal-D.theme)*Math.min(1,0.05*dt);D.shake=Math.max(0,D.shake-0.06*dt);if(D.eggT>0)D.eggT-=ms;
  D.gates.forEach(function(g){if(g.flash>0)g.flash-=dt;if(g.dying)g.alpha=Math.max(0,g.alpha-0.045*dt);});
  D.obs.forEach(function(o){if(o.hit>0)o.hit=Math.max(0,o.hit-0.04*dt);});
  D.particles.forEach(function(p){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=0.1*dt;if(!p.spark)p.rot=(p.rot||0)+(p.rv||0)*dt;p.life-=p.decay*dt;});
  D.particles=D.particles.filter(function(p){return p.life>0;});
  if(D.switchWait>0){D.switchWait-=ms;if(D.switchWait<=0&&D.passed<GATES_TOTAL&&D.hearts>0)trySwitch();}
  if(st==='end'){moveTail(dt);return;}
  if(st==='exploding'){
    if(D.rewind>0){var b=Math.min(D.rewind,D.rewind*0.12*dt+0.5);shiftBack(b);D.rewind-=b;moveCam();}
    D.explodeT-=ms;if(D.explodeT<=0)respawn();return;
  }
  if(st==='playing'&&!(D.pilot&&D.pilot(D,dt))&&D.autopilot!=='off')brain5(D.autopilot);
  if(D.invinc>0)D.invinc-=ms;
  D.scroll+=speed()*dt;D.gates.forEach(function(g){g.x=g.w-D.scroll;});
  move5(dt);r.hgt=surface(drW())-dr.y;
  var under=D.gnd||r.hgt<R*2.6&&!floorAt5(drW()+R);
  D.runK=clamp(D.runK+(under?0.14:-0.09)*dt,0,1);
  if(D.gnd&&st==='playing'&&Math.floor(D.tf/9)!==Math.floor((D.tf-dt)/9))dust5(1);
  moveTail(dt);moveCam();
  if(st==='intro'||st==='countdown')return;
  if(st==='finishing'){D.finishT-=ms;if(D.finishT<=0)endRound(D.hearts>0);return;}
  if(hurt5())return;
  gates5();act5(dt);
  if(D.passed>=GATES_TOTAL&&D.state==='playing'){D.state='finishing';D.finishT=FINISH_MS;}
}

// ── a player for tests: sees, waits, taps, and makes mistakes ──
// rate = most taps per second, react = seconds to read a new gate or word, sloppy = aim error in px, err = share of numbers misjudged,
// time = error in seconds when jumping, lag = seconds behind, lapse = short blackouts per second
var PLAYERS5={
  correct:{rate:9,react:0,sloppy:0,err:0,time:0,lag:0,lapse:0},
  slow:{rate:2.6,react:0.5,sloppy:20,err:0,time:0.05,lag:0.05,lapse:0},
  student:{rate:2.7,react:0.6,sloppy:45,err:0.06,time:0.13,lag:0.12,lapse:0.12},
  weak:{rate:2.4,react:0.8,sloppy:60,err:0.14,time:0.2,lag:0.18,lapse:0.2},
  wrong:{rate:9,react:0,sloppy:0,err:1,time:0,lag:0,lapse:0}
};
function brain5(who){
  if(who==='floor'||who==='none')return;
  var pl=typeof who==='string'?PLAYERS5[who]:who,r=D.r5,b=r.b,w=drW(),sp=speed(),T=function(x){return(x-w)/sp/60;},tri=function(){return Math.random()+Math.random()-1;};
  if(who==='runner')pl=PLAYERS5.correct;if(!pl)return;
  if(!b)b=r.b={last:-99,q:[],lap:0,key:'',seen:0,aim:0,judge:{},jit:0};
  if(pl.lapse&&D.tf>b.lap&&Math.random()<pl.lapse/60)b.lap=D.tf+30;
  b.q.push([r.hgt,D.dr.vy]);while(b.q.length>1+pl.lag*60)b.q.shift();
  var h=b.q[0][0]-0.7*pl.lag*60*b.q[0][1],vy=b.q[0][1];
  var press=function(){if(D.tf<b.lap||D.tf-b.last<60/pl.rate*(0.85+Math.random()*0.3))return;b.last=D.tf;b.jit=tri()*pl.time;flap5();};
  var g=D.gates[D.passed],low=r.low.filter(function(o){return o.x1>w-R&&T(o.x0)<1.05;})[0],rock=r.rocks.filter(function(o){return !o.gone&&o.w>w-R*0.4;})[0];
  if(low&&!r.roofs.some(function(o){return !o.gone&&o.x0===low.x0;})&&!D.obs.some(function(o){return !o.gone&&o.w>low.x0&&o.w<low.x1;}))low=null;
  var hz=r.floor.filter(function(o){return !o.gone&&o.x1>w-R;})[0],eta=rock?T(rock.w)-0.06+(low&&rock.w<low.x1?0.13:0):9;
  var key=(g?g.idx:0)+D.target;if(key!==b.key){b.key=key;b.seen=D.tf;b.aim=tri()*pl.sloppy*S;}
  var tg=null,known=D.tf-b.seen>=pl.react*60; // the height the player wants for the gate
  if(g&&known){
    if(b.judge[key]===undefined)b.judge[key]=Math.random()<pl.err;
    var p=g.portals.filter(function(q){return(parentOf(q.num)===D.target)!==b.judge[key];})[0];
    tg=g.tun&&p===g.portals[1]?-1:surface(g.w)-p.cy+(g.tun?b.aim*0.4:b.aim);
    if(r.low.some(function(o){return o.x0>w&&o.x0<g.w;}))tg=null; // first a stretch to run
  }
  if(D.gnd){
    if(rock&&eta<=0.4+b.jit&&eta>-0.1){press();return;}
    if(low||who==='runner')return;
    if(D.gnd==='floor'){if(hz&&T(hz.x0)<=0.24+b.jit){press();return;}}
    else if(!D.gnd.gate&&T(D.gnd.x1)<0.13+b.jit*0.6&&floorAt5(D.gnd.x1+R*2)){press();return;}
    if(tg!==null&&tg>0&&T(g.w)<(g.tun?1.9:0.8+tg/S/140)&&(!rock||rock.w>g.w))press();
    return;
  }
  if(who==='runner')return;
  var ty=tg===null?150*S:tg===-1?-1e9:tg,near=hz&&T(hz.x0)<0.45&&hz.x1>w-R*0.5;
  if(low)ty=-1e9;
  if(near&&T(hz.x1)>0.05)ty=Math.max(ty,135*S);
  if(rock&&eta<0.45&&eta>-0.25)ty=Math.max(ty,95*S);
  D.obs.forEach(function(o){var t=T(o.w);if(!o.gone&&!o.crowd&&t>-0.4&&t<1)ty=Math.min(ty,o.hg-62*S);});
  if(h<ty-26*S&&vy>-1*S)press();
}
function sim5(level,n,who){ // plays n whole rounds without drawing; used only by tests
  var st=window.setTimeout,out={level:level,n:n,win:0,points:0,sec:0,why:{},slapHaz:9,slapGate:9,burn:0,taps:0};window.setTimeout=function(){return 0;};
  try{for(var i=0;i<n;i++){
    D.open=false;D.state='off';D.r5=null;D.slap=null;open5({level:level},null);D.autopilot=who;startPlay5();
    var f=0,r=D.r5,a=drW(),e=D.gates[7].w,q=0;r.floor.forEach(function(o){q+=o.x1-o.x0;});out.burn+=q/(e-a);
    while(D.state!=='end'&&f<30000){
      var was=!!D.slap;step(1,16.67);f++;
      if(D.slap&&!was){out.slapHaz=Math.min(out.slapHaz,+(nextHaz5(drW())/px5(1)).toFixed(2));out.slapGate=Math.min(out.slapGate,+(nextGateDist()/px5(1)).toFixed(2));}
    }
    out.sec+=f/60;out.points+=r.points;
    D.log.forEach(function(l){var k=l.ev==='crash'?l.kind:l.ev==='gate'&&!l.correct?(l.num?'wrong number':'wall'):null;if(k)out.why[k]=(out.why[k]||0)+1;if(l.ev==='end'&&l.success)out.win++;if(l.ev==='flap'||l.ev==='jump')out.taps++;});
    if(f>=30000)out.stuck=(out.stuck||0)+1;
  }}finally{window.setTimeout=st;D.autopilot='off';D.open=false;D.state='off';D.r5=null;D.slap=null;root.classList.remove('open','r5');introText5(false);}
  out.taps=+(out.taps/out.sec).toFixed(2);out.win=Math.round(100*out.win/n);out.points=+(out.points/n).toFixed(1);out.sec=+(out.sec/n).toFixed(1);out.burn=+(out.burn/n).toFixed(2);return out;
}

// ── draw ──
function vis5(a,b){return b-D.scroll>-80*S&&a-D.scroll<W+80*S;}
function drawFloor5(){
  var r=D.r5,x,step=20*S,bot=D.cam+H+60,fy=function(x){return surface(D.scroll+x);},i;
  var fg=cx.createLinearGradient(0,D.cam+H-EDGE,0,D.cam+H+10);fg.addColorStop(0,'#3b2478');fg.addColorStop(1,'#120a30');
  cx.fillStyle=fg;cx.beginPath();cx.moveTo(-20,bot);for(x=-20;x<=W+step;x+=step)cx.lineTo(x,fy(x));cx.lineTo(W+step,bot);cx.closePath();cx.fill();
  // safe ground: a thick green edge with grass
  var seg=function(a,b){
    a=Math.max(a,-20);b=Math.min(b,W+20);if(b<=a)return;
    var path=function(d){cx.beginPath();cx.moveTo(a,fy(a)+d);for(var q=Math.ceil(a/step)*step;q<b;q+=step)cx.lineTo(q,fy(q)+d);cx.lineTo(b,fy(b)+d);};
    cx.save();cx.lineCap='butt';cx.lineWidth=16*S;cx.strokeStyle='#145c43';path(9*S);cx.stroke();
    cx.shadowColor='#2ecc8e';cx.shadowBlur=12;cx.lineWidth=5*S;cx.strokeStyle='#3df0a8';path(0);cx.stroke();cx.restore();
    var gs=34*S,g0=Math.floor((a+D.scroll)/gs)+1,g1=Math.floor((b+D.scroll)/gs);cx.strokeStyle='#3df0a8';cx.lineWidth=2.5*S;cx.lineCap='round';cx.beginPath();
    for(var k=g0;k<=g1;k++){if(hash(k,31)<0.35)continue;var gx=k*gs-D.scroll,y=fy(gx),l=(6+hash(k,32)*7)*S,sw=Math.sin(D.tf*0.05+k)*2*S;cx.moveTo(gx,y);cx.lineTo(gx-4*S+sw,y-l);cx.moveTo(gx+3*S,y);cx.lineTo(gx+6*S+sw,y-l*0.8);}
    cx.stroke();
  };
  var a=-20,bad=r.floor.filter(function(o){return !o.gone&&vis5(o.x0,o.x1);});
  bad.forEach(function(o){seg(a,o.x0-D.scroll);a=o.x1-D.scroll;});seg(a,W+20);
  bad.forEach(function(o){(o.kind==='fire'?drawFire5:drawSpikes5)(o,fy,step);});
  r.floor.forEach(function(o){if(o.gone&&vis5(o.x0,o.x1)){cx.fillStyle='rgba(20,16,30,0.55)';cx.fillRect(o.x0-D.scroll,fy(o.x0-D.scroll)+4*S,o.x1-o.x0,12*S);}});
}
function glow5(o,fy,rgb){ // danger light: visible from far, pulsing as it comes close
  var x0=Math.max(-20,o.x0-D.scroll),x1=Math.min(W+20,o.x1-D.scroll),eta=(o.x0-drW())/px5(1),p=eta<3&&o.x1>drW()?0.5+0.5*Math.sin(D.tf*0.16):0.25,h=(130+60*p)*S,mid=(x0+x1)/2,y=Math.min(fy(x0),fy(x1)),y2=Math.max(fy(x0),fy(x1));
  var g=cx.createLinearGradient(0,y2,0,y-h);g.addColorStop(0,'rgba('+rgb+','+(0.4+0.25*p)+')');g.addColorStop(1,'rgba('+rgb+',0)');
  cx.fillStyle=g;cx.beginPath();cx.moveTo(x0,fy(x0));cx.lineTo(x0+10*S,fy(x0)-h);cx.lineTo(x1-10*S,fy(x1)-h);cx.lineTo(x1,fy(x1));cx.closePath();cx.fill();
}
function pit5(o,fy,step,c0,c1){
  var x0=Math.max(-20,o.x0-D.scroll),x1=Math.min(W+20,o.x1-D.scroll),x;
  var ya=Math.min(fy(x0),fy(x1)),yb=Math.max(fy(x0),fy(x1)),g=cx.createLinearGradient(0,ya,0,yb+50*S);g.addColorStop(0,c0);g.addColorStop(1,c1);
  cx.fillStyle=g;cx.beginPath();cx.moveTo(x0,D.cam+H+60);cx.lineTo(x0,fy(x0));for(x=Math.ceil(x0/step)*step;x<x1;x+=step)cx.lineTo(x,fy(x));cx.lineTo(x1,fy(x1));cx.lineTo(x1,D.cam+H+60);cx.closePath();cx.fill();
}
function drawFire5(o,fy,step){
  glow5(o,fy,'255,110,20');pit5(o,fy,step,'#ff8a1f','#5a0c10');
  var cell=30*S,L=[['#e0301e',1.5,0.9,0],['#ff8c1a',1.05,0.72,1],['#ffe45c',0.6,0.45,2]],n=Math.max(2,Math.round((o.x1-o.x0)/cell)),cw=(o.x1-o.x0)/n,t=D.tf;
  L.forEach(function(l){
    cx.fillStyle=l[0];cx.beginPath();
    for(var i=0;i<n;i++){
      var x=o.x0-D.scroll+(i+0.5)*cw;if(x<-50*S||x>W+50*S)continue;
      var y=fy(x)+6*S,k=0.75+0.25*Math.sin(t*0.17+i*2.1+l[3])+0.16*Math.sin(t*0.31+i*4.7),h=(34+hash(i,Math.floor(o.x0)%97)*22)*S*l[1]*k,b=cw*l[2],sw=Math.sin(t*0.11+i*1.7+l[3])*7*S*l[1];
      var yl=fy(x-b)+6*S,yr=fy(x+b)+6*S;cx.moveTo(x-b,yl);cx.quadraticCurveTo(x-b*0.75,yl-h*0.55,x+sw,y-h);cx.quadraticCurveTo(x+b*0.35+sw*0.4,y-h*0.62,x+b*0.42,y-h*0.5);cx.quadraticCurveTo(x+b*0.95,yr-h*0.35,x+b,yr);
    }
    cx.fill();
  });
  for(var j=0;j<n;j+=2){var k2=(t*0.013+hash(j,51))%1,ex=o.x0-D.scroll+(j+hash(j,52))*cw+Math.sin(t*0.05+j)*8*S;if(ex<-9||ex>W+9)continue;cx.globalAlpha=1-k2;cx.fillStyle='#ffd27a';cx.beginPath();cx.arc(ex,fy(ex)-(30+k2*110)*S,(3.2-2*k2)*S,0,Math.PI*2);cx.fill();}
  cx.globalAlpha=1;
}
function drawSpikes5(o,fy,step){
  glow5(o,fy,'255,45,110');pit5(o,fy,step,'#8f1747','#1d0620');
  var n=Math.max(2,Math.round((o.x1-o.x0)/(27*S))),cw=(o.x1-o.x0)/n,sd=Math.floor(o.x0)%89;
  [0,1].forEach(function(front){
    for(var i=0;i<n+(front?0:-1);i++){
      var x=o.x0-D.scroll+(i+(front?0.5:1))*cw;if(x<-40*S||x>W+40*S)continue;
      var y=fy(x)+7*S,h=(front?40+hash(i,sd)*12:56+hash(i,sd+3)*10)*S,b=cw*0.5,lean=(hash(i,sd+1)-0.5)*7*S;
      cx.fillStyle=front?'#fff0f6':'#a83868';cx.beginPath();cx.moveTo(x-b,y);cx.lineTo(x+lean,y-h);cx.lineTo(x+b*0.1,y);cx.closePath();cx.fill();
      cx.fillStyle=front?'#ff5a92':'#7a1f4c';cx.beginPath();cx.moveTo(x+b*0.1,y);cx.lineTo(x+lean,y-h);cx.lineTo(x+b,y);cx.closePath();cx.fill();
      if(front){cx.strokeStyle='#3a0820';cx.lineWidth=1.8*S;cx.beginPath();cx.moveTo(x-b,y);cx.lineTo(x+lean,y-h);cx.lineTo(x+b,y);cx.stroke();}
    }
  });
}
function rockFill5(y0,y1){var g=cx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#2a1b5e');g.addColorStop(0.7,'#4a35a0');g.addColorStop(1,'#7a62d6');return g;}
function drawRoofs5(){
  D.r5.roofs.forEach(function(o){
    if(!vis5(o.x0,o.x1))return;
    var x0=o.x0-D.scroll,x1=o.x1-D.scroll,sy=function(x){return surface(x+D.scroll);},n=Math.max(4,Math.round((x1-x0)/(38*S))),i,x,cw=(x1-x0)/n;
    var top=function(x){return o.gate?sy(x)-o.top:yoffAt(x+D.scroll)-20*S;},und=function(x,k){return sy(x)-o.h-hash(k,o.sd)*13*S;};
    cx.save();cx.globalAlpha=o.gone?0.3:1;cx.lineJoin='round';
    // the block itself
    cx.fillStyle=rockFill5(top(x0),sy(x0)-o.h);cx.beginPath();cx.moveTo(x0,top(x0));
    for(i=1;i<=n;i++)cx.lineTo(x0+i*cw,top(x0+i*cw)-(o.gate&&i<n?0:0));
    for(i=n;i>=0;i--)cx.lineTo(x0+i*cw,i===0||i===n?sy(x0+i*cw)-o.h:und(x0+i*cw,i));
    cx.closePath();cx.fill();
    // stones
    cx.strokeStyle='rgba(18,8,50,0.5)';cx.lineWidth=2.5*S;
    var a=top(x0),b=sy(x0)-o.h,rows=Math.max(1,Math.round((b-Math.max(a,yoffAt(o.x0)))/(56*S)));if(!o.gate)a=yoffAt(o.x0);
    cx.beginPath();for(var q=0;q<rows;q++){var y=a+(b-a)*(q+1)/rows;if(q<rows-1){cx.moveTo(x0+4*S,y+(hash(q,o.sd)-0.5)*8*S);cx.lineTo(x1-4*S,y+(hash(q+5,o.sd)-0.5)*8*S);}
      for(x=x0+(q%2?0.35:0.75)*84*S;x<x1-14*S;x+=(80+hash(q,o.sd+x-x0)*0)*S){cx.moveTo(x,y-(b-a)/rows+4*S);cx.lineTo(x+(hash(q+2,o.sd)-0.5)*12*S,y-3*S);}}
    cx.stroke();
    // bright edge below and on the front, so the opening is easy to see
    cx.shadowColor='#b49cff';cx.shadowBlur=12;cx.strokeStyle='#cbb8ff';cx.lineWidth=4*S;cx.beginPath();cx.moveTo(x0,Math.max(top(x0),D.cam-30));for(i=0;i<=n;i++)cx.lineTo(x0+i*cw,i===0||i===n?sy(x0+i*cw)-o.h:und(x0+i*cw,i));cx.lineTo(x1,Math.max(top(x1),D.cam-30));cx.stroke();cx.shadowBlur=0;
    if(o.gate){
      cx.lineWidth=14*S;cx.strokeStyle='#145c43';cx.beginPath();cx.moveTo(x0,top(x0)+7*S);cx.lineTo(x1,top(x1)+7*S);cx.stroke();
      cx.shadowColor='#2ecc8e';cx.shadowBlur=12;cx.lineWidth=5*S;cx.strokeStyle='#3df0a8';cx.beginPath();cx.moveTo(x0,top(x0));cx.lineTo(x1,top(x1));cx.stroke();cx.shadowBlur=0;
      // rock hanging over the upper opening
      var cy=sy(x0)-o.cap;cx.fillStyle=rockFill5(yoffAt(o.x0),cy);cx.beginPath();cx.moveTo(x0,yoffAt(o.x0)-20*S);cx.lineTo(x1,yoffAt(o.x1)-20*S);cx.lineTo(x1,cy);
      for(i=n-1;i>0;i--)cx.lineTo(x0+i*cw,cy-hash(i,o.sd+4)*15*S);cx.lineTo(x0,cy);cx.closePath();cx.fill();
      cx.strokeStyle='rgba(18,8,50,0.5)';cx.lineWidth=2.5*S;cx.beginPath();for(q=1;q<4;q++){y=yoffAt(o.x0)+(cy-yoffAt(o.x0))*q/4;cx.moveTo(x0+4*S,y);cx.lineTo(x1-4*S,y+6*S);cx.moveTo(x0+(q%2?0.3:0.65)*(x1-x0),y);cx.lineTo(x0+(q%2?0.34:0.6)*(x1-x0),y+(cy-yoffAt(o.x0))/4);}cx.stroke();
      cx.shadowColor='#b49cff';cx.shadowBlur=12;cx.strokeStyle='#cbb8ff';cx.lineWidth=4*S;cx.beginPath();cx.moveTo(x0,yoffAt(o.x0)-20*S);cx.lineTo(x0,cy);for(i=1;i<n;i++)cx.lineTo(x0+i*cw,cy-hash(i,o.sd+4)*15*S);cx.lineTo(x1,cy);cx.lineTo(x1,yoffAt(o.x1)-20*S);cx.stroke();
    }
    cx.restore();
  });
}
function drawPlats5(){
  D.r5.plats.forEach(function(o){
    if(!vis5(o.x0,o.x1))return;
    var x0=o.x0-D.scroll,x1=o.x1-D.scroll,y0=surface(o.x0)-o.h,y1=surface(o.x1)-o.h,w=x1-x0,t=34*S,i;
    cx.save();cx.lineJoin='round';cx.fillStyle=rockFill5(y0,y0+t);cx.beginPath();cx.moveTo(x0,y0);cx.lineTo(x1,y1);cx.lineTo(x1-10*S,y1+t*0.5);
    for(i=5;i>0;i--)cx.lineTo(x0+w*i/6,y0+(y1-y0)*i/6+t*(0.72+0.5*hash(i,o.sd)));cx.lineTo(x0+10*S,y0+t*0.5);cx.closePath();cx.fill();cx.strokeStyle='#cbb8ff';cx.lineWidth=2.5*S;cx.stroke();
    cx.lineWidth=11*S;cx.strokeStyle='#145c43';cx.beginPath();cx.moveTo(x0,y0+5*S);cx.lineTo(x1,y1+5*S);cx.stroke();
    cx.shadowColor='#2ecc8e';cx.shadowBlur=14;cx.lineWidth=5*S;cx.strokeStyle='#3df0a8';cx.beginPath();cx.moveTo(x0-2*S,y0);cx.lineTo(x1+2*S,y1);cx.stroke();cx.restore();
  });
}
function drawRocks5(){
  D.r5.rocks.forEach(function(o){
    var x=o.w-D.scroll;if(x<-80*S||x>W+80*S)return;var y=surface(o.w)+3*S,b=o.half,h=o.h;
    cx.save();cx.globalAlpha=o.gone?0.25:1;cx.lineJoin='round';
    var g=cx.createLinearGradient(x-b,y-h,x+b,y);g.addColorStop(0,'#ffd9a0');g.addColorStop(0.5,'#d9803a');g.addColorStop(1,'#7a3716');
    cx.fillStyle=g;cx.strokeStyle='#fff0d0';cx.lineWidth=3*S;cx.shadowColor='#ff9f43';cx.shadowBlur=14;
    cx.beginPath();cx.moveTo(x-b*1.1,y);cx.lineTo(x-b*0.88,y-h*0.52);cx.lineTo(x-b*0.42,y-h*0.94);cx.lineTo(x+b*0.12,y-h);cx.lineTo(x+b*0.68,y-h*0.72);cx.lineTo(x+b*1.1,y);cx.closePath();cx.fill();cx.stroke();cx.shadowBlur=0;
    cx.strokeStyle='rgba(90,35,10,0.6)';cx.lineWidth=2.2*S;cx.beginPath();cx.moveTo(x-b*0.42,y-h*0.94);cx.lineTo(x-b*0.1,y-h*0.5);cx.lineTo(x-b*0.3,y-h*0.1);cx.moveTo(x-b*0.1,y-h*0.5);cx.lineTo(x+b*0.68,y-h*0.72);cx.stroke();cx.restore();
  });
}
function draw5(){
  if(!jet5&&window.DragonHead)jet5=DragonHead.flames();
  D.obs.forEach(function(o){o.tip=surface(o.w)-o.hg;});
  drawBg();
  drawLayer(20,0.12,330*S,'rgba(110,90,200,0.13)',0.26);
  drawLayer(40,0.3,250*S,'rgba(16,9,44,0.55)',0.17);
  cx.save();
  if(D.shake>0)cx.translate(Math.sin(D.tf*2.1)*9*S*D.shake,Math.cos(D.tf*2.7)*9*S*D.shake);
  cx.translate(0,-D.cam);
  var seen=D.gates.filter(function(g){return g.x<W+160*S&&g.x>-160*S;});
  seen.forEach(function(g){if(!g.tun)drawGateBack(g);});
  D.obs.forEach(drawObs);
  drawRoofs5();
  drawCave();
  drawPlats5();drawRocks5();
  seen.forEach(function(g){if(g.tun)g.portals.forEach(function(p){drawPortalBack(g.x,p,g.alpha,D.tf*0.0167);});});
  if(D.slap){seen.forEach(drawGateFront);cx.restore();drawSlap();cx.save();cx.translate(0,-D.cam);}
  if(D.state!=='exploding')drawTail();
  drawHead(D.dr.x,D.dr.y,D.gnd?0:D.dr.vy*0.8);
  if(!D.slap)seen.forEach(drawGateFront);
  if(jet5)jet5.draw(cx,D.freeze?0:1/60);
  drawParticles();
  cx.restore();
  seen.forEach(function(g){if(g.flash>0){cx.globalAlpha=Math.min(1,g.flash/35)*0.45;cx.fillStyle=g.fc;cx.fillRect(0,0,W,H);cx.globalAlpha=1;}});
}
if(RD5)window.DragonRound5={open:open5,isOpen:function(){return D.open&&!!D.r5;}};

// ── LOOP ──
function loop(now){
  D.looping=false;if(!D.open||D.state==='meteors')return;D.looping=true;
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
  if(RD4)css.textContent+=CSS4;
  if(RD5)css.textContent+='\n#dr-intro .dr-new.r5{font-size:1.5rem;margin:4px 0 26px;}.r5 #dr-intro .dr-line{font-size:1.45rem;}.r5 .dr-word{background:rgba(6,4,18,0.72);border-radius:14px;padding:0 0.3em;}.r5 .dr-top{top:max(26px,3.4vh);}.r5 .dr-nowfind{display:none;}.dr-end.r5 .dr-line{font-family:Orbitron,monospace;font-size:2rem;color:#ffd700;}';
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
  if(RD4)buildChooser();
  root.querySelector('#dr-start').addEventListener('click',function(e){e.stopPropagation();beginCountdown();});
  cv.addEventListener('pointerdown',function(e){e.preventDefault();flap();});
  // While the round is open, Space belongs to the dragon only (capture phase, nothing underneath sees it).
  var keyGuard=function(e){
    if(!D.open||D.state==='meteors')return; // the meteor game has its own keys
    var isSpace=e.code==='Space'||e.key===' ';
    e.preventDefault();e.stopImmediatePropagation();
    if(RD4&&e.type==='keydown'){key4(e,isSpace);return;}
    if(e.type==='keydown'&&isSpace&&!e.repeat){if(D.state==='intro')beginCountdown();else flap();}
  };
  window.addEventListener('keydown',keyGuard,true);
  window.addEventListener('keyup',keyGuard,true);
  window.addEventListener('keypress',keyGuard,true);
  window.addEventListener('resize',function(){if(D.open){var oldH=H,oldS=S,oldX=D.dr.x;resize();if(D.r5)rescale5(S/oldS,oldX);else if(oldH){D.dr.y=D.dr.y*H/oldH;if(RD4)rescale4(H/oldH);}}});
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
    if(P.get('dragon')==='now')setTimeout(function(){if(!trainingMode&&MODES[mode].next)openRound(MODES[mode].next,{direct:true});},300);
    var PREV={crazy:'mega',ultra:'crazy',insane:'ultra'},dn=P.get('dragon');
    if(RD2&&PREV[dn])setTimeout(function(){if(trainingMode)return;mode=PREV[dn];updateModeUI();openRound(dn,{direct:true});},300);
    if(RD4)helpers4(dn);
    if(RD5&&/^[123]$/.test(P.get('fly')||''))setTimeout(function(){
      if(!trainingMode)open5({level:+P.get('fly'),round:2,hearts:3},function(res){window.__dragon.last=res;nextNumber();}); // stand-in: back to the main screen
    },300);
  }
  return r;
};

buildDom();

// Debug/test hook (flag on only)
window.__dragon={
  get state(){return D.state;},get open(){return D.open;},get target(){return D.target;},get passed(){return D.passed;},
  get dizzy(){return D.dizzy;},get hearts(){return D.hearts;},get cur(){return D.cur;},get gates(){return D.gates;},get log(){return D.log;},
  get tailCells(){return D.tailCells;},get tier(){return D.tier;},get next(){return D.next;},
  set autopilot(v){D.autopilot=v;},get autopilot(){return D.autopilot;},
  set timeScale(v){D.timeScale=v;},set freeze(v){D.freeze=!!v;},
  buildTail:buildTail,tailDigitCount:tailDigitCount,openRound:openRound,setTarget:function(t){setTarget(t,true);},
  start:beginCountdown,metrics:function(){return{W:W,H:H,S:S,R:R,EDGE:EDGE,speed:speed(),spacing:spacing(),dr:{x:D.dr.x,y:D.dr.y,vy:D.dr.vy}};},
  get rd2(){return RD2;},get cfg(){return D.cfg;},get plan(){return D.plan;},get carry(){return D.carry;},get reveal(){return D.reveal;},
  get D(){return D;},set pilot(f){D.pilot=f;},flap:function(){flap();},go:function(){elTop.classList.add('show');elIntro.classList.remove('show');startPlay();},
  tick:function(n){for(var i=0;i<n&&(D.state==='playing'||D.state==='exploding'||D.state==='finishing');i++)step(1,16.67);return D.state;},draw:function(){draw();},
  yoffAt:yoffAt,get rounds4(){return ROUNDS4;},phys:FLY,runPhys:RUNP,phys5:FLY5,sim:sim5,players:PLAYERS5,roots5:roots5,build5:build5,nextHaz5:nextHaz5,topAt5:topAt5,
  zin:ZIN,look:LOOK,makePlan:makePlan,rounds:ROUNDS
};
})();
