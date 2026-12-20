/* RD1 Dragon Round: a Flappy round between streak levels.
   On by default (live 12/20/26). ?flappy=0 turns it off (the old game, no round).
   Test helpers (flag on only): &streak=9 (start Normal at streak 9), &dragon=now (open a round when Play is pressed). */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('flappy')==='0')return;
if(typeof triggerLevelUp!=='function'||typeof BANK==='undefined'||typeof MODES==='undefined')return;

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
var root,cv,cx,elWord,elNowFind,elMsg,elGate,elHearts,elIntro,elCount,elEnd,elEndTitle,elEndSub,elTop;
var D={open:false,state:'off',next:null,tier:1,used:null,gates:[],particles:[],stars:[],tailSegs:[],tailCells:[],
  cur:null,dr:{x:0,y:0,vy:0},hearts:HEARTS,passed:0,spawned:0,target:'rational',switchIn:2,
  theme:0,themeGoal:0,invinc:0,explodeT:0,finishT:0,msgT:0,lastT:0,tf:0,
  autopilot:'off',timeScale:1,freeze:false,log:[]};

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
function spacing(){return Math.max(SPACING0,SPACING0*S);}
function speed(){return SPEED0*S;}

// ── GATES: two portals in non-adjacent zones, energy walls elsewhere ──
function spawnGate(x){
  var avail=[1,2,3,4],p1,p2;
  do{p1=avail[Math.floor(Math.random()*4)];p2=avail[Math.floor(Math.random()*4)];}while(p1===p2||Math.abs(p1-p2)===1);
  var pair=pickPair(),ratTop=Math.random()<0.5;
  var zoneH=(H-EDGE*2)/ZONE_N;
  var portalH=Math.max(100*S*0.8,Math.min(200,zoneH*1.1));
  var zs=[p1,p2].sort(function(a,b){return a-b;});
  var nums=ratTop?[pair.rat,pair.irr]:[pair.irr,pair.rat];
  var portals=zs.map(function(z,i){var cy=EDGE+z*zoneH+zoneH/2;return{cy:cy,y1:cy-portalH/2,y2:cy+portalH/2,num:nums[i]};});
  D.spawned++;
  D.gates.push({x:x,portals:portals,scored:false,flash:0,fc:'',alpha:1,dying:false,idx:D.spawned});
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
function showMsg(text){
  elMsg.textContent=text;elMsg.classList.remove('show');void elMsg.offsetWidth;elMsg.classList.add('show');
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
  g.scored=true;g.dying=true;D.passed++;
  var correct=false;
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
    showMsg(portal?numText(portal.num)+' is '+parentOf(portal.num):'Crashed into the wall!');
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
function trySwitch(){
  var d=nextGateDist();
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
    var g=D.gates[i];g.x-=sp*dt;if(g.scored)continue;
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
  var want=D.autopilot==='correct'?D.target:(D.target==='rational'?'irrational':'rational');
  var p=g.portals.filter(function(p){return parentOf(p.num)===want;})[0];
  var ty=D.autopilot==='wall'?(g.portals[0].y2+g.portals[1].y1)/2:(D.autopilot==='floor'?H:p.cy);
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
  cx.font='700 '+fs+'px '+family;
  var tw=cx.measureText(numText(p.num)).width,padX=12*S,padY=8*S;
  cx.fillStyle='rgba(6,4,18,0.88)';cx.strokeStyle=col+'aa';cx.lineWidth=2;
  cx.beginPath();cx.roundRect(pcx-tw/2-padX,p.cy-fs/2-padY,tw+padX*2,fs+padY*2,[10*S]);cx.fill();cx.stroke();
  cx.fillStyle='#fff';drawNum(p.num,pcx,p.cy+fs*0.04,fs,family,700);
  cx.restore();
}
function drawGateBack(g){
  if(g.alpha<=0)return;var t=D.tf*0.0167;
  var gaps=g.portals.map(function(p){return{y1:p.y1,y2:p.y2};}).sort(function(a,b){return a.y1-b.y1;});
  var wy=0;gaps.forEach(function(gp){drawEnergyWall(g.x,wy,gp.y1,t);wy=gp.y2;});drawEnergyWall(g.x,wy,H,t);
  g.portals.forEach(function(p){drawPortalBack(g.x,p,g.alpha,t);});
  if(g.flash>0){cx.globalAlpha=Math.min(1,g.flash/35)*0.45;cx.fillStyle=g.fc;cx.fillRect(0,0,W,H);cx.globalAlpha=1;}
}
function drawGateFront(g){if(g.alpha<=0)return;var t=D.tf*0.0167;g.portals.forEach(function(p){drawPortalFront(g.x,p,g.alpha,t);});}
function drawTail(){
  var segs=D.tailSegs,cells=D.tailCells;if(!segs.length||!cells.length)return;
  var n=cells.length,i;
  cx.save();cx.strokeStyle='rgba(120,100,200,0.25)';cx.lineWidth=3;cx.lineCap='round';cx.beginPath();
  for(i=0;i<n;i++){var sg=segs[Math.min(i+1,segs.length-1)];i===0?cx.moveTo(sg.x,sg.y):cx.lineTo(sg.x,sg.y);}
  cx.stroke();cx.restore();
  for(i=n-1;i>=0;i--){
    var c=cells[i],seg=segs[Math.min(i+1,segs.length-1)];
    var sc=Math.max(0.40,1-(i/n)*0.58),r=CELL*sc,al=Math.max(0.15,1-(i/n)*0.72);
    if(c.dot){cx.globalAlpha=al*0.6;cx.fillStyle='rgba(200,190,240,0.9)';cx.beginPath();cx.arc(seg.x,seg.y,r*0.35,0,Math.PI*2);cx.fill();cx.globalAlpha=1;continue;}
    if(c.ellipsis){cx.globalAlpha=Math.max(0.5,al);cx.fillStyle='rgba(220,210,255,0.95)';cx.font='bold '+Math.round(Math.max(14*S,r*1.3))+'px Space Mono,monospace';
      cx.textAlign='center';cx.textBaseline='middle';cx.fillText('…',seg.x,seg.y);cx.globalAlpha=1;continue;}
    cx.globalAlpha=al;cx.shadowColor=c.color;cx.shadowBlur=r*0.8*al;
    cx.fillStyle='#0a0a1a';cx.beginPath();cx.arc(seg.x,seg.y,r,0,Math.PI*2);cx.fill();
    cx.strokeStyle=c.color;cx.lineWidth=r*0.28;cx.beginPath();cx.arc(seg.x,seg.y,r*0.78,0,Math.PI*2);cx.stroke();cx.shadowBlur=0;
    if(r>6){cx.fillStyle='#fff';cx.font='700 '+Math.round(r*0.88)+'px Space Mono,monospace';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(c.ch,seg.x,seg.y+1);}
    cx.globalAlpha=1;
  }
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
  start:beginCountdown,metrics:function(){return{W:W,H:H,S:S,R:R,speed:speed(),spacing:spacing(),dr:{x:D.dr.x,y:D.dr.y,vy:D.dr.vy}};}
};
})();
