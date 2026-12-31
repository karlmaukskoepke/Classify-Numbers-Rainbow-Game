/* LOGIN TICKETS: a student types a code name and a secret code, and their saved game follows them to any computer.
   TEST ONLY: on with ?login=1. Signing in is always optional; without it the game saves on this computer, as before.

   No names here, ever. The teacher's private sheet is the only place that knows who OTTER27 is.
   The database is Google Firebase, reached with plain web requests (no library to load). What it holds:
     students/{id}/saves/{site}   one saved game per site
     students/{id}/misses/{id}    wrong answers, in small bundles
   What a ticket may reach is decided by the rules in login/firestore.rules, not by this file.

   To use it on another site: load this file with its own SITE and KEYS (the localStorage names that hold a student's progress). */
(function(){
'use strict';
var FB={key:'AIzaSyAUPrcQCrVnJOQKH8vXG6qL3ULlCGEB6rc',project:'math-tickets'};            // ← from Firebase: Project settings > Your apps (both are meant to be public). Empty = login is off.
var SITE='feed-or-fire';
var KEYS=['rd5-tiers','gallery-awake','lessons-seen','home-gate','dragon-pals','rd5-pictures'];
var NEWEST=['owe','miss','fix','pick']; // when two computers disagree, the newer one wins on these. Everything else only ever grows.
var MAIL='@tickets.example.com';       // Firebase wants an email shape. This address can't receive mail and belongs to nobody.

var P=new URLSearchParams(location.search),HERE=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
if(P.get('login')!=='1')return;
var A='https://identitytoolkit.googleapis.com/v1/',T='https://securetoken.googleapis.com/v1/',D='https://firestore.googleapis.com/v1/';
if(HERE&&P.get('emu')==='1'){FB={key:'demo',project:'demo-tickets'};A='http://localhost:9099/identitytoolkit.googleapis.com/v1/';T='http://localhost:9099/securetoken.googleapis.com/v1/';D='http://localhost:8085/v1/';}
if(!FB.key||!FB.project)return;
var ROOT='projects/'+FB.project+'/databases/(default)/documents';

// ── THIS COMPUTER ──
function get(k){try{var v=localStorage.getItem(k);return v==null?null:JSON.parse(v);}catch(e){return null;}}
function put(k,v){try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function snap(){var o={};KEYS.forEach(function(k){var v=get(k);if(v!=null)o[k]=v;});return o;}
function restore(o){KEYS.forEach(function(k){put(k,o&&o[k]!=null?o[k]:null);});}
function started(o){return['rd5-tiers','gallery-awake','lessons-seen'].some(function(k){return o[k]&&Object.keys(o[k]).length;})||!!(o['home-gate']&&Object.keys(o['home-gate'].done||{}).length);}
function isObj(v){return v&&typeof v==='object'&&!Array.isArray(v);}
function merge(old,now){ // now = the newer one
  if(old==null)return now;if(now==null)return old;
  if(isObj(old)&&isObj(now)){var r={};Object.keys(old).concat(Object.keys(now)).forEach(function(k){r[k]=NEWEST.indexOf(k)>=0?(k in now?now[k]:old[k]):merge(old[k],now[k]);});return r;}
  if(typeof old==='number'&&typeof now==='number')return Math.max(old,now);
  return now;
}
function same(a,b){return stable(a)===stable(b);}
function stable(v){return isObj(v)?'{'+Object.keys(v).sort().map(function(k){return JSON.stringify(k)+':'+stable(v[k]);}).join(',')+'}':JSON.stringify(v);}

// ── WHO ── {name, uid, refresh} stays on this computer until "Not me"
var me=get('ml-me'),token=null,tokenEnd=0,cloud=null,stamp=null,pulled=false;
function fail(code){var e=new Error(code);e.code=code;return e;}
async function call(url,o,ms){
  var c=new AbortController(),t=setTimeout(function(){c.abort();},ms||8000),r,j;
  try{r=await fetch(url,Object.assign({signal:c.signal},o));j=await r.json().catch(function(){return null;});}
  catch(e){throw fail('offline');}finally{clearTimeout(t);}
  if(Array.isArray(j))j=j[0];
  if(!r.ok){if(!j||!j.error)throw fail('offline');var e=fail(String(j.error.status||'')+' '+String(j.error.message||''));e.http=r.status;throw e;}
  return j;
}
function post(url,body,o){return call(url,Object.assign({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)},o));}
async function auth(){
  if(token&&Date.now()<tokenEnd)return token;
  var j;
  try{j=await call(T+'token?key='+FB.key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(me.refresh)});}
  catch(e){if(e.http===400||e.http===403)throw fail('ticket');throw e;} // the teacher made a new ticket, or turned this one off
  token=j.id_token;tokenEnd=Date.now()+(Number(j.expires_in)-120)*1000;if(me){me.refresh=j.refresh_token;put('ml-me',me);}
  return token;
}
async function db(path,body,o){var t=await auth(),h={Authorization:'Bearer '+t};
  return body?call(D+path,Object.assign({method:'POST',headers:Object.assign({'Content-Type':'application/json'},h),body:JSON.stringify(body)},o)):call(D+path,{headers:h});}
function savePath(){return ROOT+'/students/'+me.uid+'/saves/'+SITE;}

// ── SAVED GAME ──
async function pull(){
  try{var d=await db(savePath());cloud=JSON.parse(d.fields.data.stringValue);stamp=d.updateTime;}
  catch(e){if(e.http===404){cloud=null;stamp=null;}else throw e;}
  pulled=true;return cloud;
}
async function write(o,fetchOpts){
  var w={update:{name:savePath(),fields:{data:{stringValue:JSON.stringify(o)}}},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}],currentDocument:stamp?{updateTime:stamp}:{exists:false}};
  var j=await db(ROOT+':commit',{writes:[w]},fetchOpts);cloud=o;stamp=j.writeResults[0].updateTime;
}
var saving=null;
function push(fetchOpts){ // sends the saved game if anything is new. If another computer saved in between, take that in first.
  if(!me||!pulled)return Promise.resolve();
  if(saving)return saving;
  saving=(async function(){
    for(var i=0;i<3;i++){
      var now=merge(cloud||{},snap());
      if(cloud&&same(now,cloud)){put('ml-sent',snap());return;}
      try{var s=snap();await write(now,fetchOpts);put('ml-sent',s);return;}
      catch(e){if(e.http===409||/FAILED_PRECONDITION|ALREADY_EXISTS/.test(e.code)){await pull();continue;}throw e;}
    }
  })().finally(function(){saving=null;});
  return saving;
}

// ── MISTAKES ── kept in line on this computer until the database has them, each bundle sent once
function line(){return get('ml-misses')||[];}
function miss(m){
  if(!me||!m||m.picked==null)return;
  var lv=null;try{lv=window.__rounds.R.round;}catch(e){}
  var q=line();q.push({n:String(m.display).slice(0,40),a:String(m.answer),p:String(m.picked),l:lv,t:Date.now()});put('ml-misses',q.slice(-300));
  if(q.length>=10)sendMisses().catch(trouble);
}
var sending=null;
function sendMisses(fetchOpts){
  if(sending)return sending;if(!me)return Promise.resolve();
  sending=(async function(){
    var out=get('ml-bundle');
    if(!out){var q=line();if(!q.length)return;out={id:rid(),items:q.slice(0,40)};put('ml-bundle',out);put('ml-misses',q.slice(40));}
    var w={update:{name:ROOT+'/students/'+me.uid+'/misses/'+out.id,fields:{site:{stringValue:SITE},items:{stringValue:JSON.stringify(out.items)}}},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}};
    try{await db(ROOT+':commit',{writes:[w]},fetchOpts);}catch(e){if(e.http!==409)throw e;} // 409 = it got there the first time
    put('ml-bundle',null);
  })().finally(function(){sending=null;});
  return sending;
}
function rid(){return Array.from(crypto.getRandomValues(new Uint8Array(12))).map(function(b){return('0'+b.toString(16)).slice(-2);}).join('');}
var L=window.MissLog,oAdd=L&&L.add;
if(L)L.add=function(m){try{miss(m);}catch(e){}return oAdd.apply(this,arguments);};else window.MissLog={add:miss};

// ── IN THE BACKGROUND ──
var lastMiss=0;
function trouble(e){if(e&&e.code==='ticket')changed();else paint('off');}
function tick(){
  if(!me)return;
  (pulled?Promise.resolve():pull()).then(function(){if(!same(snap(),get('ml-sent')))return push();}).then(function(){if(Date.now()-lastMiss>30000){lastMiss=Date.now();return sendMisses();}}).then(function(){paint('');},trouble);
}
setInterval(tick,6000);
function leaving(){if(!me)return;if(pulled&&!same(snap(),get('ml-sent')))push({keepalive:true}).catch(function(){});sendMisses({keepalive:true}).catch(function(){});}
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')leaving();});
addEventListener('pagehide',leaving);

// ── SIGN IN AND OUT ──
async function signIn(name,secret){
  var j;
  try{j=await post(A+'accounts:signInWithPassword?key='+FB.key,{email:name.toLowerCase()+MAIL,password:secret,returnSecureToken:true});}
  catch(e){if(/TOO_MANY/.test(e.code))throw fail('many');if(/INVALID|NOT_FOUND|DISABLED|MISSING/.test(e.code))throw fail('wrong');throw e;}
  me={name:name,uid:j.localId,refresh:j.refreshToken};token=j.idToken;tokenEnd=Date.now()+(Number(j.expiresIn)-120)*1000;
  try{await pull();}catch(e){me=null;token=null;pulled=false;throw e.http===403?fail('wrong'):e;}
}
function settle(mine){ // after a sign-in: put this student's game on this computer
  var here=snap(),game=cloud||{},left=get('ml-left:'+me.name);
  if(left){game=merge(game,left);put('ml-left:'+me.name,null);}
  if(mine)game=merge(here,game);else if(started(here))put('ml-guest',here); // a guest's game waits here until they are back
  restore(game);put('ml-me',me);put('ml-sent',cloud||{});go();
}
function go(){sessionStorage.setItem('ml-ok','1');location.reload();}
async function signOut(){
  var late=false;
  try{await Promise.race([(async function(){if(!pulled)await pull();await push();while(line().length||get('ml-bundle'))await sendMisses();})(),new Promise(function(_,no){setTimeout(function(){no(fail('offline'));},5000);})]);}catch(e){late=true;}
  if(late&&me)put('ml-left:'+me.name,merge(get('ml-left:'+me.name),snap())); // not saved online yet: kept for the next time this ticket signs in here
  me=null;['ml-me','ml-sent','ml-misses','ml-bundle'].forEach(function(k){put(k,null);});
  restore(get('ml-guest'));put('ml-guest',null);
  sessionStorage.removeItem('ml-ok');
}

// ── SCREENS ──
var css=document.createElement('style');css.textContent=[
'#ml-chip{position:fixed;z-index:4;left:50%;bottom:9vh;transform:translateX(-50%);font:700 min(2.5vh,1.6vw)/1.2 Syne,sans-serif;color:#ffe9b0;background:rgba(26,16,30,0.92);border:2px solid #b98a3e;border-radius:999px;padding:0.45em 1.2em;cursor:pointer;white-space:nowrap;}#ml-chip:hover,#ml-chip:focus-visible{background:#4a3014;outline:none;}#splash-screen.hidden~#ml-chip,#ml-chip.away{display:none;}',
'#ml{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3vh;padding:3vh 5vw;box-sizing:border-box;text-align:center;background:radial-gradient(ellipse at center,#2a1c3e,#0b0714);color:#f4f4fb;font-family:Syne,sans-serif;font-weight:700;}',
'#ml h2{margin:0;font-size:min(8vh,5vw);line-height:1.15;}#ml p{margin:0;font-size:min(3.8vh,2.4vw);line-height:1.35;color:#d6d2ee;max-width:30em;min-height:1.35em;}#ml p.bad{color:#ff8fae;}#ml b{color:#ffd700;font-family:"Space Mono",monospace;}',
'#ml form{display:flex;gap:2vw;flex-wrap:wrap;justify-content:center;}#ml label{display:flex;flex-direction:column;gap:1vh;font-size:min(3.2vh,2vw);color:#ffb347;}',
'#ml input{font:700 min(7vh,4.2vw)/1.2 "Space Mono",monospace;width:9.5ch;text-align:center;text-transform:uppercase;letter-spacing:0.04em;color:#fff;background:#120c20;border:3px solid #7a6cff;border-radius:16px;padding:0.25em 0.3em;}#ml input:focus{outline:none;border-color:#ffd700;}',
'#ml .row{display:flex;gap:2vw;flex-wrap:wrap;justify-content:center;}#ml button{font:inherit;font-size:min(4.6vh,2.9vw);line-height:1.15;color:#fff;background:#2a2360;border:3px solid #7a6cff;border-radius:18px;padding:0.45em 1em;cursor:pointer;}#ml button:hover,#ml button:focus-visible{background:#43389a;outline:none;}#ml button.go{background:#ffd700;border-color:#ffd700;color:#14141f;}#ml button:disabled{opacity:0.5;cursor:default;}'
].join('\n');document.head.appendChild(css);
var chip=document.createElement('button');chip.id='ml-chip';chip.type='button';
var splash=document.getElementById('splash-screen');if(splash)splash.insertAdjacentElement('afterend',chip);else document.body.appendChild(chip);
function paint(s){chip.textContent=me?(s==='off'?'🎟 '+me.name+': saved on this computer for now':'🎟 '+me.name):'🎟 Sign in to keep your dragons';}
chip.onclick=function(){me?who():ask();};
var box=null;
function close(){if(box){box.remove();box=null;}}
function screen(html){close();box=document.createElement('div');box.id='ml';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.innerHTML=html;
  ['keydown','keyup','keypress','pointerdown','mousedown','click'].forEach(function(n){box.addEventListener(n,function(e){e.stopPropagation();});}); // the game behind it must not hear the typing
  document.body.appendChild(box);return function(q){return box.querySelector(q);};}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return'&#'+c.charCodeAt(0)+';';});}
var SAY={wrong:'That code name and secret code don’t go together. Check your ticket.',many:'Too many tries. Wait a few minutes, or play as a guest.',offline:'Can’t reach the saved games right now. Try again, or play as a guest.'};

function ask(note){
  var $=screen('<h2>Your ticket</h2><form autocomplete="off"><label>CODE NAME<input id="ml-n" maxlength="30" autocapitalize="characters" autocomplete="off" spellcheck="false"></label><label>SECRET CODE<input id="ml-s" maxlength="12" autocapitalize="characters" autocomplete="off" spellcheck="false"></label><button type="submit" hidden></button></form><p></p><div class="row"><button class="go" type="button">Sign in</button><button class="skip" type="button">Play as a guest</button></div>');
  var n=$('#ml-n'),s=$('#ml-s'),p=$('p'),b=$('.go'),busy=false;if(note)p.textContent=note;n.focus();
  n.oninput=function(){var m=n.value.toUpperCase().match(/^\s*([A-Z]+\d+)[\s\/,]+([A-Z0-9]{0,12})\s*$/);if(m){n.value=m[1];s.value=m[2];s.focus();}}; // the whole ticket typed or pasted in one box
  async function send(e){if(e)e.preventDefault();if(busy)return;
    var name=n.value.toUpperCase().replace(/[^A-Z0-9]/g,''),code=s.value.toUpperCase().replace(/[^A-Z0-9]/g,'');
    if(!name){n.focus();return;}if(!code){s.focus();return;}
    busy=true;b.disabled=true;p.className='';p.textContent='Looking for your dragons…';
    try{await signIn(name,code);if(!box)return;if(started(snap()))mine();else settle(false);}
    catch(x){busy=false;b.disabled=false;p.className='bad';p.textContent=SAY[x.code]||SAY.offline;if(x.code==='wrong')s.select();}
  }
  $('form').onsubmit=send;b.onclick=send;$('.skip').onclick=close;
}
function mine(){
  var $=screen('<h2>Is this game yours?</h2><p>Someone played on this computer without signing in.</p><div class="row"><button class="go">Yes, add it to <b style="color:inherit">'+esc(me.name)+'</b></button><button class="no">No, not mine</button></div>');
  $('.go').onclick=function(){settle(true);};$('.no').onclick=function(){settle(false);};
}
function who(start){
  var $=screen('<h2>'+(start?'Keep playing as <b>':'Playing as <b>')+esc(me.name)+'</b>'+(start?'?':'')+'</h2><p></p><div class="row"><button class="go">'+(start?'Yes, that’s me':'Keep playing')+'</button><button class="no">Not me</button></div>');
  var p=$('p'),yes=$('.go'),no=$('.no'),ready=start?catchUp():Promise.resolve(false);yes.focus();
  yes.onclick=async function(){yes.disabled=no.disabled=true;p.textContent='Getting your dragons…';var news=await Promise.race([ready,new Promise(function(r){setTimeout(r,3000);})]);if(!me)return;if(news)go();else{sessionStorage.setItem('ml-ok','1');close();}};
  no.onclick=async function(){yes.disabled=no.disabled=true;p.textContent='Saving first…';await ready;await signOut();sessionStorage.setItem('ml-ask','1');location.reload();};
}
async function catchUp(){ // true when another computer has something this one doesn't
  try{await pull();}catch(e){if(e.code==='ticket'||e.http===403)changed();return false;}
  if(!cloud)return false;
  var here=snap(),dirty=!same(here,get('ml-sent')),all=dirty?merge(cloud,here):merge(here,cloud);
  if(same(all,here))return false;
  restore(all);if(!dirty)put('ml-sent',all);return true;
}
async function changed(){ // the ticket no longer works
  if(!me)return;var n=me.name;put('ml-left:'+n,merge(get('ml-left:'+n),snap()));
  me=null;['ml-me','ml-sent','ml-misses','ml-bundle'].forEach(function(k){put(k,null);});restore(get('ml-guest'));put('ml-guest',null);sessionStorage.removeItem('ml-ok');paint();
  if(!splash||!splash.classList.contains('hidden'))ask('The ticket for '+n+' has changed. Ask your teacher for the new one.');
}

// ── START ──
paint();
if(me){if(sessionStorage.getItem('ml-ok')!=='1')who(true);else pull().then(tick,trouble);}
else if(sessionStorage.getItem('ml-ask')==='1'){sessionStorage.removeItem('ml-ask');ask();}
window.MathLogin={get name(){return me&&me.name;},ask:ask,push:push,sendMisses:sendMisses,merge:merge};
})();
