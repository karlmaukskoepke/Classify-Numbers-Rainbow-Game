const SCORES_URL='https://script.google.com/macros/s/AKfycbyWqrduHlqJqHN-AWP6sy4TLaheNEuTRbMeu0gCxfiWH4RekvBJa_m1Qbbnsm-XqfSjwQ/exec';   // ← paste the Apps Script web app URL here (ends in /exec). Empty = scores stay on this computer.
/* RD2 high-score board: Google Sheet + Apps Script backend (see Code.gs). On by default since 12/26/26; ?rd2=0 brings back the old (Supabase) board.
   One line per student (best score per initials + math period), top 10, tabs ALL · P1 · P2 · P4 · P9.
   If SCORES_URL is empty or a request fails, it falls back quietly to localStorage (same API shape). */
(function(){
'use strict';
if(new URLSearchParams(location.search).get('rd2')==='0')return;
if(typeof triggerGameOver!=='function'||typeof saveScore!=='function')return;

var PERIODS=['1','2','4','9'];
var TABS=['all','1','2','4','9'];
var BLOCK=['ASS','FUK','FUC','FCK','SEX','DIK','DIC','COK','CUM','FAG','GAY','NIG','NGR','KKK','TIT','WTF','STD','POO','PEE','JEW','HOE','SUK','SUC','XXX','DAM','GOD','KYS','DIE','FKU','BCH','CNT','VAG','PUS'];
var TIMEOUT_MS=8000,CACHE_MS=60000,LOCAL_KEY='nc-lb2',PERIOD_KEY='nc-period';
var ORD=['1ST','2ND','3RD','4TH','5TH','6TH','7TH','8TH','9TH','10TH'];

// ── API (server first, localStorage fallback; never throws) ──
function clean(s){return String(s||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,3);}
function timedFetch(url,opts){
  var ac=new AbortController(),t=setTimeout(function(){ac.abort();},TIMEOUT_MS);
  return fetch(url,Object.assign({},opts||{},{signal:ac.signal})).finally(function(){clearTimeout(t);});
}
function localRows(){try{var r=JSON.parse(localStorage.getItem(LOCAL_KEY)||'[]');return Array.isArray(r)?r:[];}catch(e){return[];}}
function localAdd(rec){
  try{var rows=localRows();rows.push({initials:rec.initials,period:rec.period,score:rec.score,streak:rec.streak,mode:rec.mode,time:Date.now()});
    if(rows.length>300)rows=rows.slice(-300);localStorage.setItem(LOCAL_KEY,JSON.stringify(rows));}catch(e){}
}
function bestOf(rows,period){ // same logic as Code.gs doGet
  var best={};
  rows.forEach(function(r){
    var ini=clean(r.initials),per=String(r.period),sc=Number(r.score)||0;
    if(!ini||(period&&per!==period))return;
    var k=ini+'|'+per;
    if(!best[k])best[k]={name:ini,period:per,score:sc,streak:Number(r.streak)||0,plays:0};
    best[k].plays++;
    if(sc>best[k].score){best[k].score=sc;best[k].streak=Number(r.streak)||0;}
  });
  return Object.keys(best).map(function(k){return best[k];}).sort(function(a,b){return b.score-a.score;});
}
function localTop(period){return bestOf(localRows(),period).slice(0,10);}
function validate(rec){
  if(rec.initials.length!==3)return'initials';
  if(BLOCK.indexOf(rec.initials)>=0)return'blocked';
  if(PERIODS.indexOf(rec.period)<0)return'period';
  if(!(rec.score>0&&rec.score<100000))return'score';
  return'';
}
var cache={};
async function getTop(tab){ // tab: 'all' or a period → {list, source}
  var c=cache[tab];if(c&&Date.now()-c.t<CACHE_MS)return c.v;
  var period=tab==='all'?'':tab;
  if(SCORES_URL){
    try{
      var res=await timedFetch(SCORES_URL+(SCORES_URL.indexOf('?')>=0?'&':'?')+'action=top'+(period?'&period='+period:''));
      var j=await res.json();
      if(j&&j.ok&&Array.isArray(j.list)){var v={list:j.list.slice(0,10),source:'server'};cache[tab]={t:Date.now(),v:v};return v;}
    }catch(e){}
  }
  return{list:localTop(period),source:'local'};
}
async function postScore(rec){ // → {ok:true, source} or {ok:false, error}
  rec={initials:clean(rec.initials),period:String(rec.period),score:Math.floor(Number(rec.score)),streak:Math.floor(Number(rec.streak))||0,mode:String(rec.mode||'').slice(0,12)};
  var bad=validate(rec);if(bad)return{ok:false,error:bad};
  if(SCORES_URL){
    try{
      var res=await timedFetch(SCORES_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(rec)});
      var j=await res.json();
      if(j&&j.ok){localAdd(rec);cache={};return{ok:true,source:'server'};}
      if(j&&j.ok===false)return{ok:false,error:String(j.error||'error')};
    }catch(e){}
  }
  localAdd(rec);cache={};
  return{ok:true,source:'local'};
}

// ── ROW RENDERING (one line per student: rank · score · initials · P4 · ×7) ──
function rowEl(e,i,me){
  var row=document.createElement('div');
  var isMe=!!(me&&clean(e.name)===me.initials&&String(e.period)===me.period);
  row.className='arcade-row rd2'+(isMe?' me':'');
  var parts=[['arcade-rank',ORD[i]||String(i+1)],['arcade-score',String(Number(e.score)||0)],['arcade-name',clean(e.name)||'???'],
    ['arcade-per',PERIODS.indexOf(String(e.period))>=0?'P'+e.period:''],['arcade-plays',(Number(e.plays)||0)>1?'×'+Number(e.plays):'']];
  parts.forEach(function(p){var s=document.createElement('span');s.className=p[0];s.textContent=p[1];row.appendChild(s);});
  return row;
}
function emptyEl(text){var d=document.createElement('div');d.className='arcade-empty';d.innerHTML=text;return d;}

// ── SPLASH BOARD: tabs ALL · P1 · P2 · P4 · P9, rotating every 7 s ──
function buildTabs(){
  var wrap=document.querySelector('#arcade-lb .lb-tabs');if(!wrap)return;
  wrap.innerHTML='';
  TABS.forEach(function(t){
    var b=document.createElement('button');b.className='lb-tab';b.id='tab-'+t;b.textContent=t==='all'?'ALL':'P'+t;
    b.addEventListener('click',function(ev){ev.stopPropagation();window.switchLbTab(t);});
    wrap.appendChild(b);
  });
}
var splashToken=0;
window.switchLbTab=function(tab){
  if(TABS.indexOf(tab)<0)tab='all';
  lbTab=tab;
  TABS.forEach(function(t){var b=document.getElementById('tab-'+t);if(b)b.className='lb-tab'+(t===tab?' active':'');});
  window.renderSplashLb();window.resetLbRotate();
};
window.resetLbRotate=function(){
  if(lbRotateTimer)clearInterval(lbRotateTimer);
  lbRotateTimer=setInterval(function(){window.switchLbTab(TABS[(TABS.indexOf(lbTab)+1)%TABS.length]);},7000);
};
window.cycleLbTab=function(){window.switchLbTab(TABS[(TABS.indexOf(lbTab)+1)%TABS.length]);};
window.renderSplashLb=async function(){
  var container=document.getElementById('lb-cols');if(!container)return;
  var tab=TABS.indexOf(lbTab)>=0?lbTab:'all',my=++splashToken;
  if(!cache[tab]){container.innerHTML='';container.appendChild(emptyEl('LOADING...'));}
  var r=await getTop(tab);
  if(my!==splashToken)return; // a newer tab was picked meanwhile
  container.innerHTML='';
  if(!r.list.length){container.appendChild(emptyEl(tab==='all'?'NO SCORES YET<br>BE THE FIRST!':'NO SCORES IN P'+tab+' YET<br>BE THE FIRST!'));return;}
  r.list.slice(0,10).forEach(function(e,i){container.appendChild(rowEl(e,i,null));});
};

// ── GAME-OVER CARD: initials + math period, then the ALL board (top 8) ──
var picked=localStorage.getItem(PERIOD_KEY)||'',saving=false,lastMe=null;
function iniBoxes(){return['ini-0','ini-1','ini-2'].map(function(id){return document.getElementById(id);});}
function typedInitials(){return iniBoxes().map(function(b){return b?b.value:'';}).join('').toUpperCase();}
function setMsg(text,kind){var m=document.getElementById('score-msg');if(!m)return;m.textContent=text||'';m.className='score-msg'+(kind?' '+kind:'');}
function refreshSave(){
  var btn=document.getElementById('save-score-btn');if(!btn)return;
  var ok=/^[A-Z]{3}$/.test(typedInitials())&&PERIODS.indexOf(picked)>=0&&!saving;
  btn.disabled=!ok;btn.classList.toggle('rd2-disabled',!ok);
}
function pickPeriod(p){
  picked=p;
  PERIODS.forEach(function(q){var b=document.getElementById('per-'+q);if(b){b.classList.toggle('active',q===p);b.setAttribute('aria-pressed',q===p?'true':'false');}});
  refreshSave();
}
function buildPicker(){
  var ini=document.getElementById('initials-wrap');if(!ini||document.getElementById('period-wrap'))return;
  var wrap=document.createElement('div');wrap.className='period-wrap';wrap.id='period-wrap';
  var lab=document.createElement('div');lab.className='period-label';lab.textContent='MATH PERIOD';wrap.appendChild(lab);
  var row=document.createElement('div');row.className='period-btns';
  PERIODS.forEach(function(p){
    var b=document.createElement('button');b.type='button';b.className='period-btn';b.id='per-'+p;b.textContent=p;
    b.addEventListener('click',function(){pickPeriod(p);setMsg('');});
    row.appendChild(b);
  });
  wrap.appendChild(row);
  ini.parentNode.insertBefore(wrap,ini.nextSibling);
  var msg=document.createElement('div');msg.className='score-msg';msg.id='score-msg';
  var btnRow=document.getElementById('save-score-btn').parentNode;
  btnRow.parentNode.insertBefore(msg,btnRow.nextSibling);
  iniBoxes().forEach(function(b){
    if(!b)return;
    b.addEventListener('input',function(){
      var v=b.value.toUpperCase().replace(/[^A-Z]/g,'');
      if(v!==b.value){b.value=v;if(!v)b.focus();}
      setMsg('');refreshSave();
    });
    b.addEventListener('keydown',function(e){if(e.key==='Enter'){var btn=document.getElementById('save-score-btn');if(btn&&!btn.disabled)window.saveScore();}});
  });
}

var origGameOver=window.triggerGameOver;
window.triggerGameOver=function(){
  saving=false;lastMe=null;
  var p=origGameOver.apply(this,arguments); // runs synchronously up to its first await: initials shown/hidden, board starts loading
  var ini=document.getElementById('initials-wrap'),show=ini&&ini.style.display!=='none';
  var wrap=document.getElementById('period-wrap');if(wrap)wrap.style.display=show?'flex':'none';
  var btn=document.getElementById('save-score-btn');if(btn)btn.textContent='Save Score';
  picked=localStorage.getItem(PERIOD_KEY)||'';pickPeriod(PERIODS.indexOf(picked)>=0?picked:'');
  setMsg('');
  return p;
};
window.saveScore=async function(){
  if(saving)return;
  var initials=typedInitials(),period=picked;
  if(!/^[A-Z]{3}$/.test(initials)||PERIODS.indexOf(period)<0){refreshSave();return;}
  var finalScore=parseInt(document.getElementById('go-score').textContent,10)||0;
  saving=true;refreshSave();
  var btn=document.getElementById('save-score-btn');btn.textContent='Saving…';setMsg('Saving…');
  var res=await postScore({initials:initials,period:period,score:finalScore,streak:bestStreak,mode:mode});
  saving=false;btn.textContent='Save Score';
  if(!res.ok){
    if(res.error==='blocked'||res.error==='initials'){
      setMsg('Try different initials','bad');
      iniBoxes().forEach(function(b){if(b)b.value='';});
      var b0=document.getElementById('ini-0');if(b0)b0.focus();
    } else setMsg('Could not save that score.','bad');
    refreshSave();return;
  }
  try{localStorage.setItem(PERIOD_KEY,period);}catch(e){}
  document.getElementById('initials-wrap').style.display='none';
  document.getElementById('period-wrap').style.display='none';
  btn.style.display='none';
  setMsg('Saved!','good');
  lastMe={initials:initials,period:period};
  await window.renderGameOverLb(lastMe);
};
var goToken=0;
window.renderGameOverLb=function(me){ // returns at once (the card never waits for the network); fills in when the list arrives
  if(!me||typeof me!=='object')me=null;
  var container=document.getElementById('leaderboard-list');if(!container)return Promise.resolve();
  var my=++goToken;
  container.innerHTML='';container.appendChild(emptyEl('LOADING...'));
  return getTop('all').then(function(r){
    if(my!==goToken)return;
    container.innerHTML='';
    if(!r.list.length)container.appendChild(emptyEl('NO SCORES YET'));
    var shown=r.list.slice(0,8),found=false;
    shown.forEach(function(e,i){var el=rowEl(e,i,me);if(el.classList.contains('me'))found=true;container.appendChild(el);});
    if(me&&!found){
      var best=0;
      r.list.concat(localTop(me.period)).forEach(function(e){if(clean(e.name)===me.initials&&String(e.period)===me.period)best=Math.max(best,Number(e.score)||0);});
      bestOf(localRows(),me.period).forEach(function(e){if(e.name===me.initials)best=Math.max(best,e.score);});
      if(best>0){var d=document.createElement('div');d.className='your-best';d.textContent='Your best: '+best+' (P'+me.period+')';container.appendChild(d);}
    }
  });
};

// ── STYLE (arcade look; compact enough for 1366x768 with no scrolling) ──
var css=document.createElement('style');
css.textContent=[
  '.arcade-row.rd2{grid-template-columns:40px 1fr 30px 22px 28px;gap:0 4px;}',
  '.arcade-row.rd2 .arcade-score{text-align:right;}',
  '.arcade-per{color:#9d93ff;text-align:right;}',
  '.arcade-plays{color:#6b6b80;text-align:left;font-size:0.9em;}',
  '#leaderboard-list .arcade-row.rd2{font-family:"Press Start 2P",monospace;font-size:0.5rem;grid-template-columns:48px 64px 50px 30px 40px;justify-content:center;gap:0 10px;padding:3px 4px;}',
  '#leaderboard-list .arcade-row.me{background:rgba(255,215,0,0.08);outline:1px solid rgba(255,215,0,0.5);border-radius:4px;}',
  '#leaderboard-list .arcade-empty{color:var(--dim,#7070a0);font-size:0.46rem;padding:8px;}',
  '.your-best{font-family:"Press Start 2P",monospace;font-size:0.5rem;color:var(--irrational-glow,#f72585);margin-top:6px;text-align:center;}',
  '.gameover-box{padding:24px 34px;}',
  '.gameover-box .gameover-score{margin:6px 0;}',
  '.gameover-box .gameover-label{margin-bottom:10px;}',
  '.gameover-box .initials-wrap{margin-bottom:8px;}',
  '.period-wrap{display:flex;flex-direction:column;align-items:center;gap:6px;margin-bottom:6px;}',
  '.period-label{font-family:"Press Start 2P",monospace;font-size:0.5rem;color:var(--dim,#9ca3af);letter-spacing:0.08em;}',
  '.period-btns{display:flex;gap:10px;justify-content:center;}',
  '.period-btn{font-family:"Press Start 2P",monospace;font-size:1rem;width:56px;height:46px;border-radius:10px;border:2px solid var(--border,#33335a);background:var(--surface2,#1c1c30);color:var(--text,#e8e8f0);cursor:pointer;transition:all 0.15s;}',
  '.period-btn:hover{border-color:var(--accent,#6c63ff);}',
  '.period-btn.active{background:var(--accent,#6c63ff);border-color:#fff;color:#fff;box-shadow:0 0 14px rgba(108,99,255,0.6);}',
  '.score-msg{font-family:"Press Start 2P",monospace;font-size:0.5rem;min-height:0.9rem;margin-top:8px;color:var(--dim,#9ca3af);line-height:1.6;}',
  '.score-msg.bad{color:#ff5577;}',
  '.score-msg.good{color:#2ecc8e;}',
  '.go-btn.rd2-disabled{opacity:0.4;cursor:not-allowed;transform:none!important;}',
  '.gameover-box .lb-title-go{margin:8px 0 6px!important;}'
].join('\n');
document.head.appendChild(css);

// ── INIT ──
buildTabs();buildPicker();
lbTab='all';
window.switchLbTab('all');

// test hook
window.__scores={get url(){return SCORES_URL;},getTop:getTop,postScore:postScore,localTop:localTop,clearCache:function(){cache={};}};
})();
