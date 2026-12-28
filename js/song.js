/* SONGS: every number has a song, one note per digit. Shared by the opening screen and all the dragon games.
   On with ?rd5=1, ?gallery=1 or ?castle=1|2|3.

   var s = DigitSong.play(number, {max, onNote, onEnd});   → {ms, kind, stop()}
     number   '√2', '3/8', '−5' ... or a BANK entry, or a ready song {kind, pre, rep} with digits as strings
     max      longest the song may run, in ms (the notes get closer together)
     onNote(digit, i)  as each note sounds, also when the sound is off, so a dragon can puff out the digit in time
     onEnd()  once, when it finishes by itself. Not after stop().
   Kinds: 'whole'   one long note            'ends'    just its notes, then silence
          'repeats' the same tune, over and over, trailing off (steady speed)
          'never'   never the same tune, faster and faster, wobbling, trailing off
          'neither' a machine that breaks down: there is no number to sing
   A negative number sings an octave lower: the display starts with −, its value is negative (∛−8), or the song has neg:true.
   A new song stops the one before. stop() can be called twice. Nothing here ever throws because of audio.

   Sound is ON until someone turns it off (the browser waits for the first click): DigitSong.setOn(true|false), DigitSong.on. The choice lasts while the tab is open.
   DigitSong.note(digit, volume) rings one note. DigitSong.onChange(fn) tells you when the setting changes. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('rd5')!=='1'&&P.get('gallery')!=='1'&&!P.get('castle'))return;

// 0-9 on a five-note scale (C D E G A), so any two digits sound good together
var NOTE=[261.63,293.66,329.63,392,440,523.25,587.33,659.25,783.99,880];
var AC=null,out=null,on=true,voices=0,subs=[];
try{on=sessionStorage.getItem('digit-sound')!=='0';}catch(e){}

function ready(){ // the browser only allows sound after a click or a key
  if(!on)return false;
  try{
    if(!AC){var C=window.AudioContext||window.webkitAudioContext;if(!C)return false;AC=new C();out=AC.createGain();out.gain.value=0.5;var c=AC.createDynamicsCompressor();out.connect(c);c.connect(AC.destination);}
    if(AC.state==='suspended')AC.resume().catch(function(){});
    return AC.state==='running';
  }catch(e){return false;}
}
['pointerdown','keydown'].forEach(function(t){window.addEventListener(t,function(){if(on)ready();},true);});

function note(d,vol,o){ // o: {len in seconds, bend in cents, low: an octave down}
  if(!ready()||voices>13||!(d>=0&&d<=9))return;o=o||{};
  try{
    var t=AC.currentTime,len=o.len||1.4,f=NOTE[d]*(o.low?0.5:1),g=AC.createGain();voices++;g.connect(out);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol==null?0.26:vol,t+0.005);if(o.hold)g.gain.setValueAtTime(vol==null?0.26:vol,t+o.hold);g.gain.exponentialRampToValueAtTime(0.0004,t+len);
    [[1,1],[2.76,0.28],[5.4,0.1]].forEach(function(p,i){var q=AC.createOscillator(),h=AC.createGain();q.frequency.value=f*p[0];if(o.bend){q.detune.setValueAtTime(-o.bend,t);q.detune.linearRampToValueAtTime(o.bend,t+Math.min(len,0.25));}
      h.gain.setValueAtTime(p[1],t);h.gain.exponentialRampToValueAtTime(0.001,t+len*[1,0.5,0.18][i]);q.connect(h);h.connect(g);q.start(t);q.stop(t+len+0.03);if(!i)q.onended=function(){voices--;g.disconnect();};});
  }catch(e){}
}
function glitch(){ // a malfunction: it tries a note, stutters, jumps around, then winds down
  if(!ready())return;
  try{
    var t=AC.currentTime,g=AC.createGain(),q=AC.createOscillator(),r=AC.createOscillator(),f=AC.createBiquadFilter();
    q.type='square';r.type='sawtooth';f.type='lowpass';f.frequency.setValueAtTime(2200,t);f.frequency.exponentialRampToValueAtTime(260,t+0.95);
    [440,440,466,220,622,208,440,147].forEach(function(v,i){q.frequency.setValueAtTime(v,t+i*0.06);r.frequency.setValueAtTime(v*1.06,t+i*0.06);});
    q.frequency.setValueAtTime(300,t+0.5);q.frequency.exponentialRampToValueAtTime(42,t+0.98);r.frequency.setValueAtTime(318,t+0.5);r.frequency.exponentialRampToValueAtTime(38,t+0.98);
    g.gain.setValueAtTime(0,t);[0,0.06,0.12,0.24,0.3,0.42].forEach(function(p){g.gain.setValueAtTime(0.13,t+p);g.gain.setValueAtTime(0.0,t+p+0.042);});
    g.gain.setValueAtTime(0.13,t+0.5);g.gain.linearRampToValueAtTime(0.0001,t+1);
    q.connect(f);r.connect(f);f.connect(g);g.connect(out);q.start(t);r.start(t);q.stop(t+1.02);r.stop(t+1.02);q.onended=function(){g.disconnect();};
  }catch(e){}
}

// ── WHAT A NUMBER SINGS ── its digits without the point; the 0 of 0.375 is left off
function lead(ip,rest){return(ip==='0'&&rest?'':ip)+rest;}
function gcd(a,b){while(b){var t=a%b;a=b;b=t;}return a;}
function root(N,k){var lo=0n,hi=1n;function f(v){return k===2?v*v:v*v*v;}while(f(hi)<=N)hi*=2n;while(hi-lo>1n){var m=(lo+hi)/2n;if(f(m)<=N)lo=m;else hi=m;}return lo;}
function ratio(s){var m;if((m=/^(\d+)\/(\d+)$/.exec(s)))return[BigInt(m[1]),BigInt(m[2])];if((m=/^(\d*)\.?(\d*)$/.exec(s))&&s)return[BigInt((m[1]||'0')+m[2]),10n**BigInt(m[2].length)];return null;}
function divide(n,d){ // long division, exact
  var ip=(n/d).toString(),r=n%d,dig='',seen={};while(r&&dig.length<400){if(seen[r]!=null)return{kind:'repeats',pre:ip==='0'?dig.slice(0,seen[r]):ip+dig.slice(0,seen[r]),rep:dig.slice(seen[r])};seen[r]=dig.length;r*=10n;dig+=r/d;r%=d;}
  return dig?{kind:'ends',pre:lead(ip,dig),rep:''}:{kind:'whole',pre:ip,rep:''};
}
function exact(raw){ // whole numbers, fractions, decimals that stop, and any √ or ∛ of those; null for the rest
  var s=raw.replace(/\s|,/g,'').replace(/\u2212/g,'-').replace(/^-/,''),m=/^([√∛])\(?(-?)([\d.\/]+)\)?$/.exec(s),q=ratio(m?m[3]:s),none={kind:'neither',pre:'',rep:''};
  if(!q)return null;if(q[1]===0n)return none;if(!m)return divide(q[0],q[1]);
  if(m[1]==='√'&&m[2])return none;
  var k=m[1]==='√'?2:3,g=gcd(q[0],q[1])||1n,n=q[0]/g,d=q[1]/g,rn=root(n,k),rd=root(d,k),K=BigInt(k);
  if(rn**K===n&&rd**K===d)return divide(rn,rd);
  var v=root(n*10n**(45n*K)/d,k).toString().padStart(46,'0');return{kind:'never',pre:lead(v.slice(0,-45),v.slice(-45)).slice(0,40),rep:''};
}
function songOf(x){
  var s=song0(x),d=typeof x==='string'?x:x&&(x.display||''),m=norm(d);
  s.neg=x&&x.neg!=null&&typeof x!=='string'?!!x.neg:s.kind!=='neither'&&(/^-/.test(m)!==/^-?∛\(?-/.test(m))&&/[1-9]/.test(s.pre+s.rep);return s;
}
function norm(d){return String(d||'').replace(/\s/g,'').replace(/[\u2212−]/g,'-');}
function song0(x){
  if(x&&x.kind)return{kind:x.kind,pre:String(x.pre||''),rep:String(x.rep||'')};
  var num=typeof x==='string'?null:x,R=window.__rd3,s=typeof x==='string'?x:x.display;
  var ex=num&&num.repeat?null:exact(s);if(ex)return ex;
  var zp=/^0\.([1-9])0\1(?:00\1)?0*(…|\.\.\.)$/.exec(s); // 0.101001…, 0.404004…: one more zero each time
  if(zp){var g='';for(var k=0;g.length<40;k++)g+='0'.repeat(k)+zp[1];return{kind:'never',pre:g,rep:''};}
  if(!R)return{kind:'whole',pre:'1',rep:''};
  if(!num||!num.answer)num=R.findNum(s)||{display:s,dec:'',answer:'irr-sqrt'};
  var p=R.plan(num);
  if(!p.rational){var d=p.digits||(num.dec||'');return{kind:'never',pre:lead(d.split('.')[0].replace(/\D/g,''),(d.split('.')[1]||'').replace(/\D/g,'')).slice(0,40),rep:''};}
  if(p.block)return{kind:'repeats',pre:lead(p.ip,p.pre)===p.ip&&p.ip==='0'?'':lead(p.ip,p.pre),rep:p.block};
  return p.pre?{kind:'ends',pre:lead(p.ip,p.pre),rep:''}:{kind:'whole',pre:p.ip,rep:''};
}
// → [{d, at (ms), v (volume), bend, len, hold}]
function score(s){
  var a=[],t=0,i,n;
  if(s.kind==='whole'){n=s.pre.length;s.pre.split('').forEach(function(d){a.push({d:d,at:0,v:0.3/Math.sqrt(n),len:2.1,hold:0.9});});return{a:a,ms:1500};} // all its digits at once: one long note
  if(s.kind==='ends'){s.pre.split('').forEach(function(d,k){a.push({d:d,at:t,v:0.28,len:k===s.pre.length-1?1.6:0.9});t+=250;});return{a:a,ms:t+350};}
  if(s.kind==='repeats'){
    var loops=Math.max(2,Math.min(8,Math.ceil(12/s.rep.length))),all=s.pre+s.rep.repeat(loops);if(s.rep.length>9)all=(s.pre+s.rep.repeat(2)).slice(0,26);
    n=all.length;for(i=0;i<n;i++){var first=(i-s.pre.length)%s.rep.length===0;a.push({d:all[i],at:t,v:(first?0.3:0.22)*(1-0.85*Math.max(0,(i/n-0.35)/0.65)),len:0.9});t+=200;}
    return{a:a,ms:t+200};
  }
  if(s.kind==='never'){
    var g=430;n=Math.min(s.pre.length,36);for(i=0;i<n;i++){a.push({d:s.pre[i],at:t,v:0.27*(1-0.85*Math.max(0,(i/n-0.6)/0.4)),len:Math.max(0.3,g/300),bend:i<6?0:Math.min(90,(i-5)*5)});t+=g;g=i<5?g-28:Math.max(48,g*0.91);}
    return{a:a,ms:t+250};
  }
  return{a:[],ms:1000};
}
var now=null;
function play(x,o){
  o=o||{};if(now)now.stop();
  var s;try{s=songOf(x);}catch(e){s={kind:'neither',pre:'',rep:''};}
  var sc=score(s),z=o.max&&sc.ms>o.max?o.max/sc.ms:1,timers=[],over=false,me={ms:Math.round(sc.ms*z),kind:s.kind,song:s,
    stop:function(){if(over)return;over=true;timers.forEach(clearTimeout);if(now===me)now=null;}};
  now=me;if(s.kind==='neither')glitch();
  sc.a.forEach(function(n,i){function f(){if(over)return;n.low=s.neg;note(+n.d,n.v,n);if(o.onNote)o.onNote(n.d,i);}
    timers.push(setTimeout(f,n.at*z));});
  timers.push(setTimeout(function(){if(over)return;over=true;if(now===me)now=null;if(o.onEnd)o.onEnd();},me.ms));
  return me;
}
function setOn(v){on=!!v;try{sessionStorage.setItem('digit-sound',on?'1':'0');}catch(e){}if(on)ready();subs.forEach(function(f){f(on);});}
window.DigitSong={play:play,stop:function(){if(now)now.stop();},note:function(d,v,o){note(+d,v,o);},songOf:songOf,score:score,setOn:setOn,get on(){return on;},onChange:function(f){subs.push(f);}};
})();
