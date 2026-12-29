/* RD3 "say it" animations after a sort + bigger bin words. Only with ?rd3=1 (default off: this file does nothing).
   Hooks in index.html call rd3Then(kind, cont): without RD3X it just runs cont() straight away.
   kind: 'miss' (every mistake), 'learn' (correct sort in a bin with no crown yet), 'train' (Training, every sort), '' (no animation).
   All fraction / GCD / digit work is exact (BigInt), never floating point. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
var RD4=(P.get('rd4')||(P.get('rd2')==='0'?'0':'1'))!=='0'||P.get('rd5')==='1'; // LIVE since 12/28 (?rd4=0 = the version before): turns on all of rd3 plus the RD4 pictures (see the RD4 part below)
var RD5=P.get('rd5')==='1'; // ?rd5=1: the picture stays until "click for next"; cube roots; NEITHER
if(P.get('rd3')!=='1'&&!RD4)return;
if(typeof BANK==='undefined'||typeof classify!=='function')return;

// ── WORDS (same everywhere new) ──
var W_TERM='terminates (stops)',W_REP='repeats',W_NEVER='never stops or repeats';
var LINE_RAT='Every rational number can be written as a fraction.';
var LINE_IRR="It can't be written as a fraction.";
var LINE_PAT="There's a pattern, but it grows every time. No block repeats the same, so it never repeats.";

// One fixed color per place value, the same every time.
var PLACE_FRAC=[['tenths','#22c55e'],['hundredths','#a855f7'],['thousandths','#ff8c00'],['ten-thousandths','#f72585'],['hundred-thousandths','#ffe600'],['millionths','#06c9c9']];
var PLACE_WHOLE=[['ones','#3b82f6'],['tens','#f0abfc'],['hundreds','#a3e635'],['thousands','#fca5a5']];
var RAINBOW=['#ff3b3b','#ff8c00','#ffe600','#7ed321','#22c55e','#06c9c9','#3b82f6','#a855f7','#f72585'];
var BIN_COLOR={};ZONES.forEach(function(z){BIN_COLOR[z.id]=z.color;});

// ── PATTERNED (not repeating) RULES: group k, label k. BANK dec must be exactly these groups joined. ──
var PATTERNS={
  '0.101001':{groups:6,group:function(k){return '0'.repeat(k)+'1';},label:function(k){return k===0?'no zeros':k+' zero'+(k>1?'s':'');}},
  '0.313113':{groups:5,group:function(k){return '3'+'1'.repeat(k+1);},label:function(k){return (k+1)+' one'+(k?'s':'');}},
  '0.1221221':{groups:6,group:function(k){return k===0?'1':'22'+'1'.repeat(k);},label:function(k){return k===0?'':k+' one'+(k>1?'s':'');}},
  '0.202002000':{groups:6,group:function(k){return '0'.repeat(k)+'2';},label:function(k){return k===0?'no zeros':k+' zero'+(k>1?'s':'');}},
  '0.454554555':{groups:5,group:function(k){return '4'+'5'.repeat(k+1);},label:function(k){return (k+1)+' five'+(k?'s':'');}},
  '0.24681012141618':{groups:10,group:function(k){return String(2*k+2);},label:function(k){return k?'+2':'';}},
  '0.149162536496481':{groups:9,group:function(k){return String((k+1)*(k+1));},label:function(k){return (k+1)+'\u00b2';}}
};

// '0.101001' and '0.1010010001' are the same number, written shorter or longer
function patternFor(key){for(var k in PATTERNS){if(k===key)return PATTERNS[k];var r=PATTERNS[k],s='0.';for(var i=0;i<r.groups;i++)s+=r.group(i);if(key.length>=8&&s.indexOf(key)===0)return r;}return null;}

// ── EXACT MATH ──
function big(s){return BigInt(s);}
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){var t=a%b;a=b;b=t;}return a;}
function pow10(k){return 10n**BigInt(k);}
function isqrt(n){if(n<2n)return n;var x=n,y=(x+1n)/2n;while(y<x){x=y;y=(x+n/x)/2n;}return x;}
function scaledToStr(v,k){var s=v.toString();while(s.length<=k)s='0'+s;return s.slice(0,s.length-k)+'.'+s.slice(s.length-k);}
function sqrtDigits(n,k){return scaledToStr(isqrt(big(n)*pow10(2*k)),k);}
function atanInv(x,one){var X=big(x),x2=X*X,term=one/X,sum=term,n=1n,sign=-1n;while(term!==0n){term=term/x2;n+=2n;sum+=sign*(term/n);sign=-sign;}return sum;}
var PI_CACHE=null;
function piScaled(k){ // floor(pi*10^k), with guard digits
  if(PI_CACHE&&PI_CACHE.k>=k)return PI_CACHE.v/pow10(PI_CACHE.k-k);
  var g=k+12,one=pow10(g),v=(16n*atanInv(5,one)-4n*atanInv(239,one))/pow10(12);PI_CACHE={k:k,v:v};return v;
}
function piFamily(disp,k){ // π, 2π, π/2, π/4 → decimal string with k digits after the point
  var g=k+4,p=piScaled(g),v=disp==='2π'?2n*p:disp==='π/2'?p/2n:disp==='π/4'?p/4n:p;
  return scaledToStr(v/pow10(4),k);
}
// long division a/b: integer part, digits after the point, index where the repeating block starts (-1 = stops)
function longDiv(a,b,maxD){
  a=big(a);b=big(b);var ip=a/b,r=a%b,digits='',seen=new Map();
  while(r!==0n&&digits.length<(maxD||400)){
    var key=r.toString();if(seen.has(key))return{ip:ip,digits:digits,rep:seen.get(key)};
    seen.set(key,digits.length);r*=10n;digits+=(r/b).toString();r=r%b;
  }
  return{ip:ip,digits:digits,rep:-1};
}
function simplify(n,d){var g=gcd(n,d);return{n:n,d:d,g:g,sn:n/g,sd:d/g};}
function norm(s){return String(s||'').replace(/\u0305/g,'').replace(/…/g,'').replace(/\u2212/g,'-').replace(/\s/g,'');}

// ── PLAN: what to show for one number (also used by the test script) ──
function planFor(num){
  var disp=norm(num.display),ans=num.answer;
  if(ans==='whole'){
    if(disp[0]==='√'){var n=big(disp.slice(1)),r=isqrt(n);return{type:'sqrtWhole',n:n,r:r,ok:r*r===n};}
    return{type:'int',v:big(disp),shown:num.display};
  }
  if(ans==='frac-term'){
    if(disp.indexOf('/')>0){var ab=disp.split('/'),ld=longDiv(ab[0],ab[1]);
      return{type:'termFrac',a:big(ab[0]),b:big(ab[1]),ip:ld.ip,digits:ld.digits,stops:ld.rep===-1};}
    var neg=disp[0]==='-',abs=neg?disp.slice(1):disp,parts=abs.split('.'),ip2=parts[0],fd=parts[1]||'';
    var cells=[];
    for(var i=0;i<ip2.length;i++){var pw=PLACE_WHOLE[ip2.length-1-i]||['',"#ccc"];cells.push({c:ip2[i],name:pw[0],color:pw[1]});}
    for(var j=0;j<fd.length;j++){var pf=PLACE_FRAC[j]||['','#ccc'];cells.push({c:fd[j],name:pf[0],color:pf[1]});}
    var numer=big(ip2+fd),den=pow10(fd.length),s=simplify(numer,den);
    return{type:'termDec',neg:neg,ip:ip2,fd:fd,cells:cells,numer:numer,den:den,
      words:numer.toString()+' '+(fd.length?PLACE_FRAC[fd.length-1][0]:'ones'),lastColor:fd.length?PLACE_FRAC[fd.length-1][1]:PLACE_WHOLE[0][1],
      g:s.g,sn:s.sn,sd:s.sd};
  }
  if(ans==='frac-rep'){
    if(disp.indexOf('/')>0){var ab2=disp.split('/'),l2=longDiv(ab2[0],ab2[1]);
      return{type:'repFrac',a:big(ab2[0]),b:big(ab2[1]),ip:l2.ip,pre:l2.digits.slice(0,l2.rep),block:l2.digits.slice(l2.rep)};}
    // decimal with a bar: prefix + block from dec/repeat, fraction by the place-value rule
    var dp=num.dec.split('.'),I=dp[0],D=dp[1]||'',R=num.repeat,k=-1;
    for(var t=0;t<=D.length-R.length;t++){var tail=D.slice(t);if(R.repeat(Math.ceil(tail.length/R.length)+1).slice(0,tail.length)===tail){k=t;break;}}
    var pre=D.slice(0,k),den2=pow10(pre.length)*(pow10(R.length)-1n),num2=big(I)*den2+big(pre+R)-big(pre||'0'),s2=simplify(num2,den2);
    return{type:'repDec',ip:I,pre:pre,block:R,n:num2,d:den2,sn:s2.sn,sd:s2.sd,stored:num.frac||null};
  }
  if(ans==='irr-sqrt'){var m=disp.slice(1);return{type:'sqrtIrr',n:big(m),digits:sqrtDigits(m,220)};}
  var R2=num.pattern&&patternFor(disp.replace(/\.+$/,''));
  if(R2){var gs=[];for(var q=0;q<R2.groups;q++)gs.push({s:R2.group(q),label:R2.label(q)});
    return{type:'pattern',ip:'0',groups:gs,rule:R2};}
  return{type:'pi',disp:num.display,digits:piFamily(num.display,320)};
}

// ── CSS ──
var css=document.createElement('style');css.id='rd3-css';
css.textContent=[
// bigger bin words + parent words
'body.rd3 .zone-header{padding:10px 6px 7px;background:rgba(0,0,0,0.6);}',
'body.rd3 .zone-col{container-type:inline-size;}',
'body.rd3 .zone-name{font-size:min(clamp(1.02rem,1.5vw,1.95rem),10cqw);line-height:1.12;filter:brightness(1.3) saturate(1.1);text-shadow:0 2px 4px #000;}',
'body.rd3 .zone-math{font-size:clamp(1.7rem,2.4vw,3rem);filter:brightness(1.2);}',
'body.rd3 .zone-name>div{font-size:min(clamp(0.72rem,0.9vw,1.15rem),6.5cqw)!important;color:#c8c8e8!important;}',
'body.rd3 .zone-math-sub{font-size:min(clamp(1rem,1.45vw,1.8rem),9.5cqw);color:#ffb870;font-weight:800;line-height:1.1;}',
'body.rd3 .zone-header .rd3-key{font-size:min(clamp(0.85rem,1.08vw,1.4rem),7.4cqw);font-weight:800;color:#fff;margin-top:4px;letter-spacing:0.02em;white-space:normal;}',
'body.rd3 .zone-header .rd3-key b{border-bottom:2px solid currentColor;}',
'body.rd3 .mastery-pips{margin-top:4px;}',
// brighter bin names when the half is not opened: Normal 0.85, MEGA 0.55, CRAZY and up 0.35 (they were 0.20 / 0.08 / 0)
'body.rd3 .parent-zone:not(.expanded):not(.collapsed) .sub-row{opacity:calc(0.35 + var(--hint-opacity,0) * 2.5);}',
'.rd3-pword{flex-shrink:0;container-type:inline-size;text-align:center;padding:4px 4px 2px;background:rgba(0,0,0,0.45);position:relative;z-index:3;pointer-events:none;}',
'.rd3-pword span{display:block;font-family:Orbitron,sans-serif;font-weight:900;letter-spacing:0.1em;font-size:min(2.5rem,11.5cqw);line-height:1.15;white-space:nowrap;}',
'.rational .rd3-pword span{color:var(--rational-glow);text-shadow:0 0 18px rgba(46,204,142,0.55);}',
'.irrational .rd3-pword span{color:var(--irrational-glow);text-shadow:0 0 18px rgba(247,37,133,0.55);}',
'body.rd3 .parent-label-text{display:none;}',
'body.rd3 .parent-label-hint{font-size:0.8rem;color:#a0a0c8;}',
'body.rd3 .training-banner{top:auto;bottom:8px;}',
// overlay
'.rd3x{position:fixed;inset:0;z-index:92;background:radial-gradient(ellipse at center,rgba(22,18,48,0.985),rgba(5,4,14,0.99));display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.6vh;overflow:hidden;cursor:pointer;user-select:none;-webkit-user-select:none;color:#f1f1f8;font-family:Syne,sans-serif;opacity:0;transition:opacity 0.18s;}',
'.rd3x.show{opacity:1;}',
'.rd3x.shake{animation:rd3Shake 0.34s ease;}',
'.rd3x-bin{font-weight:800;font-size:clamp(1rem,2.6vh,1.6rem);letter-spacing:0.04em;padding:0.25em 0.9em;border:2px solid currentColor;border-radius:999px;background:rgba(0,0,0,0.35);white-space:nowrap;}',
'.rd3x-stage{display:flex;flex-direction:column;align-items:center;gap:2vh;max-width:100vw;}',
'.rd3x-row{display:flex;align-items:center;justify-content:center;gap:0.35em;white-space:nowrap;font-family:"Space Mono",monospace;font-weight:700;}',
'.rd3x-big{font-size:clamp(3rem,10vh,7rem);line-height:1;}',
'.rd3x-mid{font-size:clamp(2rem,6.4vh,4.4rem);line-height:1;}',
'.rd3x-small{font-size:clamp(1rem,2.8vh,1.7rem);color:#b8b8d8;font-family:Syne,sans-serif;font-weight:700;}',
'.rd3x-cap{font-size:clamp(1.05rem,3vh,1.9rem);font-weight:800;text-align:center;max-width:88vw;white-space:normal;line-height:1.3;}',
'.rd3x-word{font-size:clamp(1.6rem,5vh,3.2rem);font-weight:800;letter-spacing:0.03em;min-height:1.2em;text-align:center;}',
'.rd3x-stampwrap{min-height:clamp(3.4rem,11vh,7.4rem);display:flex;align-items:center;justify-content:center;}',
'.rd3x-stamp{font-family:Orbitron,sans-serif;font-weight:900;font-size:clamp(2.6rem,8.5vh,6rem);letter-spacing:0.08em;padding:0.04em 0.35em;border:0.08em solid currentColor;border-radius:0.16em;transform:rotate(-4deg);line-height:1.1;}',
'.rd3x-stamp.rat{color:#2ecc8e;text-shadow:0 0 24px rgba(46,204,142,0.6);box-shadow:0 0 30px rgba(46,204,142,0.35),inset 0 0 20px rgba(46,204,142,0.2);}',
'.rd3x-stamp.irr{color:#f72585;border-color:#f72585;box-shadow:0 0 30px rgba(247,37,133,0.35);}',
'.rd3x-line{font-size:clamp(1rem,3vh,1.8rem);font-weight:700;color:#e6e6f6;min-height:1.3em;text-align:center;max-width:90vw;}',
'.rd3x-skip{position:absolute;bottom:1.6vh;left:0;right:0;text-align:center;font-size:clamp(0.75rem,1.8vh,1rem);color:#8080a8;letter-spacing:0.08em;}',
'.rd3x .hide{visibility:hidden;}',
'.rd3x .slam{animation:rd3Slam 0.3s cubic-bezier(0.2,1.4,0.5,1) both;}',
'.rd3x .pop{animation:rd3Pop 0.3s ease both;}',
'.rd3x .stampin{animation:rd3Stamp 0.36s cubic-bezier(0.25,1.5,0.5,1) both;}',
'.rd3x .fade{transition:opacity 0.3s;opacity:0.0;}',
'@keyframes rd3Slam{0%{transform:scale(1.9);opacity:0;}70%{transform:scale(0.94);opacity:1;}100%{transform:scale(1);opacity:1;}}',
'@keyframes rd3Pop{0%{transform:translateY(0.4em);opacity:0;}100%{transform:none;opacity:1;}}',
'@keyframes rd3Stamp{0%{transform:scale(2.8) rotate(-12deg);opacity:0;}65%{transform:scale(0.92) rotate(-4deg);opacity:1;}100%{transform:scale(1) rotate(-4deg);opacity:1;}}',
'@keyframes rd3Shake{0%,100%{transform:none;}20%{transform:translate(-9px,4px);}40%{transform:translate(8px,-5px);}60%{transform:translate(-6px,3px);}80%{transform:translate(4px,-2px);}}',
// stacked fraction
'.rd3x-frac{display:inline-grid;grid-template-columns:auto auto;align-items:center;column-gap:0.25em;vertical-align:middle;}',
'.rd3x-frac .fn,.rd3x-frac .fd{text-align:center;line-height:1.05;}',
'.rd3x-frac .fb{height:0.08em;background:currentColor;border-radius:0.04em;margin:0.06em 0;}',
'.rd3x-frac .dv{font-size:0.42em;color:#ffd700;font-family:Syne,sans-serif;font-weight:800;}',
'.rd3x-frac .gap{height:0.08em;}',
// place-value walk
'.rd3x-pv{display:flex;align-items:flex-start;justify-content:center;gap:0.95em;font-family:"Space Mono",monospace;font-weight:700;}',
'.rd3x-pv .cell{position:relative;display:flex;flex-direction:column;align-items:center;}',
'.rd3x-pv .dg{color:#6d6d80;transition:color 0.2s;line-height:1.05;}',
'.rd3x-pv .ul{width:110%;height:0.07em;border-radius:0.04em;transform:scaleX(0);transition:transform 0.2s;}',
'.rd3x-pv .nm{position:absolute;left:-6em;right:-6em;text-align:center;white-space:nowrap;font-family:Syne,sans-serif;font-weight:800;font-size:0.24em;}',
'.rd3x-pv .nm.r0{top:calc(100% + 0.25em);}.rd3x-pv .nm.r1{top:calc(100% + 1.55em);}',
// repeating block
'.rd3x .blk{position:relative;display:inline-block;border-radius:0.12em;padding:0 0.04em;transition:background 0.2s,box-shadow 0.2s;}',
'.rd3x .blk.lit{background:rgba(124,106,247,0.35);box-shadow:0 0 0 0.04em #a99cff,0 0 18px rgba(124,106,247,0.6);}',
'.rd3x .blk .bar{position:absolute;left:0.04em;right:0.04em;top:-0.02em;height:0.08em;background:#fff;border-radius:0.04em;transform:scaleX(0);transform-origin:left;transition:transform 0.35s;}',
'.rd3x .blk.barred .bar{transform:scaleX(1);}',
'.rd3x .ell{color:#9a9ac0;}',
'.rd3x .stopwall{display:inline-block;width:0.09em;height:1em;background:#ff5577;margin-left:0.12em;vertical-align:middle;box-shadow:0 0 12px #ff5577;}',
// √ square
'.rd3x-sq{position:relative;width:clamp(150px,28vh,280px);height:clamp(150px,28vh,280px);}',
'.rd3x-sq .box{position:absolute;inset:0;border:5px solid #ff9f43;border-radius:6px;box-shadow:0 0 22px #ff9f43,inset 0 0 22px rgba(255,159,67,0.45);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:"Space Mono",monospace;font-weight:700;color:#ffd2a6;}',
'.rd3x-sq .area{font-family:Syne,sans-serif;font-size:clamp(0.9rem,2.4vh,1.4rem);color:#ffb870;font-weight:800;}',
'.rd3x-sq .an{font-size:clamp(2.6rem,9vh,5.4rem);line-height:1;}',
'.rd3x-sq .side{position:absolute;left:0;right:0;bottom:-16px;height:10px;border-left:3px solid #ffe600;border-right:3px solid #ffe600;}',
'.rd3x-sq .side:before{content:"";position:absolute;left:0;right:0;top:4px;height:3px;background:#ffe600;}',
'.rd3x-sq .stream{position:absolute;left:0;top:calc(100% + 22px);white-space:nowrap;font-family:"Space Mono",monospace;font-weight:700;color:#ffe600;display:flex;align-items:baseline;}',
'.rd3x-sq .stream .sl{font-family:Syne,sans-serif;color:#ffe600;margin-right:0.3em;}',
// π stream
'.rd3x-pi{width:100vw;height:clamp(6rem,24vh,14rem);position:relative;overflow:visible;}',
'.rd3x-pi .str{position:absolute;left:50%;top:50%;width:max-content;white-space:nowrap;font-family:"Space Mono",monospace;font-weight:700;font-size:clamp(3rem,10vh,6.5rem);transform:translate(-50%,-50%) scale(1);transform-origin:center;transition:transform 0.12s linear;}',
// pattern groups
'.rd3x-pat{display:flex;align-items:flex-start;justify-content:center;font-family:"Space Mono",monospace;font-weight:700;}',
'.rd3x-pat .grp{display:flex;flex-direction:column;align-items:center;margin:0 0.14em;}',
'.rd3x-pat .gd{line-height:1.05;}',
'.rd3x-pat .br{align-self:stretch;height:0.22em;border:0.06em solid currentColor;border-top:none;border-radius:0 0 0.08em 0.08em;margin-top:0.08em;}',
'.rd3x-pat .gl{font-family:Syne,sans-serif;font-weight:800;font-size:0.3em;margin-top:0.25em;white-space:nowrap;text-align:center;padding:0 0.3em;}'
].join('\n');
document.head.appendChild(css);
document.body.classList.add('rd3');

// ── BIGGER BIN WORDS (rd3 only) ──
var KEY={'frac-term':W_TERM,'frac-rep':W_REP,'irr-sqrt':W_NEVER,'irr-dec':W_NEVER};
function decorateGallery(){
  ['rational','irrational'].forEach(function(pid){
    var pz=document.getElementById('parent-'+pid);if(!pz||pz.querySelector('.rd3-pword'))return;
    var w=document.createElement('div');w.className='rd3-pword';w.innerHTML='<span>'+pid.toUpperCase()+'</span>';pz.insertBefore(w,pz.firstChild);
  });
  if(RD4)return; // the RD4 titles come from js/shuffle.js
  document.querySelectorAll('.zone-col').forEach(function(col){
    var id=col.dataset.zoneId,hdr=col.querySelector('.zone-header');if(!hdr||hdr.querySelector('.rd3-key')||!KEY[id])return;
    var k=document.createElement('div');k.className='rd3-key';k.innerHTML='<b>'+KEY[id]+'</b>';
    var pips=hdr.querySelector('.mastery-pips');hdr.insertBefore(k,pips);
  });
}
decorateGallery();
var origBuild=window.buildGallery;
window.buildGallery=function(){var r=origBuild.apply(this,arguments);decorateGallery();return r;};

// Data fix shown only with rd3: the bar on 0.09̄ belongs over "09" (it is 1/11), not only the 9.
// Data fix shown only with rd3: √11 and √13 had wrong digits after about the 17th place (exact values, 26 decimals).
BANK.forEach(function(b){if(b.display==='√11')b.dec='3.31662479035539984911493273';if(b.display==='√13')b.dec='3.60555127546398929311922126';});
BANK.forEach(function(b){if(b.display==='0.09̄'&&b.repeat==='09'){b.displayHTML='0.<span class="overbar">09</span>';b.display='0.0̅9̅';}});

// ── PLAYER ──
var run=null;
function el(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function esc(s){return String(s).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c];});}
function fmtInt(v){return v<0n?'\u2212'+(-v).toString():v.toString();}
function frac(n,d,opts){
  opts=opts||{};var f=el('div','rd3x-frac');
  f.innerHTML='<div class="fn">'+n+'</div><div class="dv'+(opts.div?'':' hide')+'">'+(opts.div||'')+'</div>'+
    '<div class="fb"></div><div class="gap"></div>'+
    '<div class="fd"'+(opts.denColor?' style="color:'+opts.denColor+'"':'')+'>'+d+'</div><div class="dv'+(opts.div?'':' hide')+'">'+(opts.div||'')+'</div>';
  return f;
}
function at(ms,fn){if(!run)return;var r=run,it={ms:ms,fn:fn,done:false,n:(r.q||(r.q=[])).length};r.q.push(it);r.timers.push(setTimeout(function(){if(run===r&&!it.done){it.done=true;fn();}},ms));}
function toEnd(){ // rd5: play everything that is left at once, in order
  var r=run,g=0;if(r){r.skip=true;hush5();}while(run===r&&g++<4000){var left=r.q.filter(function(i){return!i.done;});if(!left.length)return;left.sort(function(a,b){return a.ms-b.ms||a.n-b.n;});left[0].done=true;left[0].fn();}
}
function ready5(){ // rd5: the finished picture waits
  var r=run;if(!r||r.waiting)return;r.waiting=true;
  var h=r.root.querySelector('.rd3x-skip');
  if(r.kind==='fast'){var b=el('div','r5hold');r.root.appendChild(b);r.timers.push(setTimeout(function(){if(run===r)finish();},r.hold||1500));if(r.hold)b.style.animationDuration=r.hold+'ms';}
  else if(h){h.textContent='Click for next ▶';h.classList.add('r5next');}
}
function step5(){if(!run)return;if(!RD5)return finish();if(run.waiting||run.kind==='fast')return finish();if(run.kind!=='miss')toEnd();}
function show(e,cls){e.classList.remove('hide');if(cls){e.classList.remove(cls);void e.offsetWidth;e.classList.add(cls);}}

function stamp(o,rational,t){
  at(t,function(){
    var s=o.stamp;s.className='rd3x-stamp '+(rational?'rat':'irr');
    if(rational)s.textContent='RATIONAL';
    else s.innerHTML='IRRATIONAL'.split('').map(function(c,i){return '<span style="color:'+RAINBOW[i%RAINBOW.length]+';text-shadow:0 0 16px '+RAINBOW[i%RAINBOW.length]+'99">'+c+'</span>';}).join('');
    show(s,'stampin');
  });
  at(t+240,function(){o.root.classList.remove('shake');void o.root.offsetWidth;o.root.classList.add('shake');});
  at(t+380,function(){o.line.textContent=rational?LINE_RAT:LINE_IRR;show(o.line,'pop');});
  return t+380+1100;
}
function word(o,text,color,t){at(t,function(){o.word.textContent=text;o.word.style.color=color;show(o.word,'slam');});}

// Each builder fills o.stage and returns the time (ms) the animation ends.
var BUILD={
  int:function(o,p){
    var row=el('div','rd3x-row rd3x-big'),a=el('span',null,esc(p.shown)),eq=el('span','hide','='),f=frac(fmtInt(p.v),'1',{denColor:'#ffd700'});
    f.classList.add('hide');row.appendChild(a);row.appendChild(eq);row.appendChild(f);o.stage.appendChild(row);
    at(650,function(){show(eq,'pop');show(f,'slam');});
    return stamp(o,true,1350);
  },
  sqrtWhole:function(o,p){
    var row=el('div','rd3x-row rd3x-big'),a=el('span',null,'√'+p.n),e1=el('span','hide','= '+p.r),e2=el('span','hide','='),f=frac(p.r.toString(),'1',{denColor:'#ffd700'});
    f.classList.add('hide');[a,e1,e2,f].forEach(function(x){row.appendChild(x);});
    var chk=el('div','rd3x-small hide',p.r+' × '+p.r+' = '+p.n);
    o.stage.appendChild(row);o.stage.appendChild(chk);
    at(500,function(){show(e1,'pop');show(chk,'pop');});
    at(1300,function(){show(e2,'pop');show(f,'slam');});
    return stamp(o,true,2000);
  },
  termDec:function(o,p){
    var pv=el('div','rd3x-pv rd3x-big');var cells=[],ci=0;
    if(p.neg)pv.appendChild(el('div','cell',''+'<div class="dg">\u2212</div>'));
    p.cells.forEach(function(c,i){
      if(i===p.ip.length){var dot=el('div','cell','<div class="dg" style="color:#ddd">.</div>');pv.appendChild(dot);}
      var cell=el('div','cell','<div class="dg">'+c.c+'</div><div class="ul" style="background:'+c.color+'"></div><div class="nm r'+(ci%2)+'" style="color:'+c.color+';visibility:hidden">'+c.name+'</div>');
      cells.push({cell:cell,c:c});pv.appendChild(cell);ci++;
    });
    var pvWrap=el('div',null);pvWrap.style.paddingBottom='clamp(2.6rem,7.2vh,4.8rem)';pvWrap.appendChild(pv);
    var say=el('div','rd3x-row rd3x-mid hide','<span>'+p.numer+'</span><span style="color:'+p.lastColor+';font-family:Syne,sans-serif;font-weight:800">'+p.words.split(' ')[1]+'</span>');
    var fr=el('div','rd3x-row rd3x-mid');
    var f1=frac(p.numer.toString(),p.den.toString(),p.g>1n?{div:'÷'+p.g}:{});f1.classList.add('hide');
    var eq=el('span','hide','='),f2=frac(p.sn.toString(),p.sd.toString());f2.classList.add('hide');
    fr.appendChild(f1);if(p.g>1n){fr.appendChild(eq);fr.appendChild(f2);}
    o.stage.appendChild(pvWrap);o.stage.appendChild(say);o.stage.appendChild(fr);
    var dvs=f1.querySelectorAll('.dv');dvs.forEach(function(d){d.style.visibility='hidden';});
    var t=300,STEP=330;
    cells.forEach(function(x){at(t,function(){
      var dg=x.cell.querySelector('.dg'),ul=x.cell.querySelector('.ul'),nm=x.cell.querySelector('.nm');
      dg.style.color=x.c.color;ul.style.transform='scaleX(1)';nm.style.visibility='visible';nm.classList.add('slam');
    });t+=STEP;});
    at(t,function(){show(say,'slam');});t+=650;
    at(t,function(){show(f1,'slam');});t+=600;
    if(p.g>1n){
      at(t,function(){dvs.forEach(function(d){d.style.visibility='visible';d.classList.add('pop');});});t+=650;
      at(t,function(){show(eq,'pop');show(f2,'slam');});t+=600;
    }
    word(o,W_TERM,'#2ecc8e',t);
    return stamp(o,true,t+550);
  },
  termFrac:function(o,p){
    var row=el('div','rd3x-row rd3x-big');row.appendChild(el('span',null,p.a+' ÷ '+p.b+' ='));
    var out=el('span',null,'');row.appendChild(out);o.stage.appendChild(row);
    var s=p.ip.toString()+'.'+p.digits,t=350;
    for(var i=0;i<s.length;i++)(function(i){at(t,function(){out.textContent=s.slice(0,i+1);});t+=(i<p.ip.toString().length?120:210);})(i);
    at(t,function(){var w=el('span','stopwall');out.appendChild(w);w.classList.add('slam');});t+=500;
    word(o,W_TERM,'#2ecc8e',t);
    return stamp(o,true,t+550);
  },
  repFrac:function(o,p){
    var row=el('div','rd3x-row rd3x-big');row.appendChild(el('span',null,p.a+' ÷ '+p.b+' ='));
    var out=el('span',null,'');row.appendChild(out);o.stage.appendChild(row);
    shrinkToFit(row,p.ip.toString().length+1+p.pre.length+3*p.block.length+(p.a+' ÷ '+p.b+' =').length+3);
    return repStream(o,out,p,350,function(t){word(o,W_REP,'#a99cff',t);return stamp(o,true,t+550);});
  },
  repDec:function(o,p){
    var row=el('div','rd3x-row rd3x-big'),out=el('span',null,'');row.appendChild(out);
    var eq=el('span','hide','='),f=frac(p.sn.toString(),p.sd.toString());f.classList.add('hide');row.appendChild(eq);row.appendChild(f);
    o.stage.appendChild(row);
    shrinkToFit(row,p.ip.length+1+p.pre.length+3*p.block.length+6);
    return repStream(o,out,p,300,function(t){
      at(t,function(){show(eq,'pop');show(f,'slam');});
      word(o,W_REP,'#a99cff',t+600);return stamp(o,true,t+1150);
    });
  },
  sqrtIrr:function(o,p){
    o.stage.appendChild(el('div','rd3x-cap','√'+p.n+' is the side of a square with area '+p.n));
    var sq=el('div','rd3x-sq hide');sq.innerHTML='<div class="box"><div class="area">area</div><div class="an">'+p.n+'</div></div><div class="side"></div><div class="stream"></div>';
    var spacer=el('div');spacer.style.height='clamp(3.6rem,10vh,6rem)';
    o.stage.appendChild(sq);o.stage.appendChild(spacer);
    var stream=sq.querySelector('.stream'),side=sq.querySelector('.side');side.style.visibility='hidden';
    at(150,function(){show(sq,'slam');});
    at(650,function(){side.style.visibility='visible';side.classList.add('pop');var l=el('span','sl','side =');l.style.fontSize=startFs()+'px';stream.appendChild(l);});
    var digits=p.digits.replace(/0+$/,''),i=0,fs=0,t=850;
    function startFs(){return Math.max(22,Math.min(46,innerHeight*0.055));}
    function add(n){for(var k=0;k<n&&i<digits.length;k++,i++){if(!fs)fs=startFs();var s=el('span',null,digits[i]);s.style.fontSize=fs.toFixed(1)+'px';stream.appendChild(s);if(digits[i]!=='.')fs=Math.max(8,fs*0.955);}}
    for(var a=0;a<5;a++){at(t,function(){add(1);});t+=150;}
    for(var b=0;b<45;b++){at(t,function(){add(4);});t+=28;}
    word(o,W_NEVER,'#ff9f43',t+150);
    return stamp(o,false,t+700);
  },
  pi:function(o,p){
    var box=el('div','rd3x-pi'),str=el('div','str','');box.appendChild(str);
    o.stage.appendChild(el('div','rd3x-cap',esc(p.disp)+' ='));o.stage.appendChild(box);
    var d=p.digits,i=0,t=300;
    // zoom out as it grows: the whole number fits (3.14159… shrinking) until the digits are tiny, then they run off both edges
    function add(n){str.textContent=d.slice(0,i=Math.min(d.length,i+n));var w=str.offsetWidth||1;
      str.style.transform='translate(-50%,-50%) scale('+Math.max(0.16,Math.min(1,innerWidth*0.92/w)).toFixed(4)+')';}
    for(var a=0;a<7;a++){at(t,function(){add(1);});t+=140;}
    for(var b=0;b<52;b++){at(t,function(){add(6);});t+=44;}
    word(o,W_NEVER,'#f76a8a',t);
    return stamp(o,false,t+550);
  },
  pattern:function(o,p){
    var row=el('div','rd3x-pat');var n=2,gs=[];p.groups.forEach(function(g){n+=g.s.length+0.5;});
    row.style.fontSize=Math.min(innerHeight*0.085,innerWidth*0.86/(n*0.62+1.4))+'px';
    var lead=el('div','grp','<div class="gd">0.</div>');row.appendChild(lead);
    p.groups.forEach(function(g,k){
      var c=RAINBOW[(k*2)%RAINBOW.length];
      var e=el('div','grp hide','<div class="gd">'+g.s+'</div><div class="br"></div><div class="gl">'+esc(g.label||'\u00a0')+'</div>');e.style.color=c;gs.push(e);row.appendChild(e);
    });
    var ell=el('div','grp hide','<div class="gd ell">…</div>');row.appendChild(ell);
    var cap=el('div','rd3x-cap hide',esc(LINE_PAT));
    o.stage.appendChild(row);o.stage.appendChild(cap);
    var t=300;gs.forEach(function(e){at(t,function(){show(e,'slam');});t+=380;});
    at(t,function(){show(ell,'pop');});t+=350;
    at(t,function(){show(cap,'pop');});t+=2000;
    word(o,W_NEVER,'#f76a8a',t);
    return stamp(o,false,t+550);
  }
};
// Digits of a repeating decimal: prefix, then the block lights up and comes back twice, then the bar collapses it.
function repStream(o,out,p,t0,then){
  out.innerHTML='';var head=el('span',null,'');out.appendChild(head);
  var blocks=[0,1,2].map(function(){var b=el('span','blk hide','<span class="bd"></span><span class="bar"></span>');out.appendChild(b);return b;});
  var ell=el('span','ell hide','…');out.appendChild(ell);
  var lead=p.ip.toString()+'.'+p.pre,t=t0;
  for(var i=0;i<lead.length;i++)(function(i){at(t,function(){head.textContent=lead.slice(0,i+1);});t+=150;})(i);
  var bd0=blocks[0].querySelector('.bd');
  at(t,function(){show(blocks[0]);});
  for(var j=0;j<p.block.length;j++)(function(j){at(t,function(){bd0.textContent=p.block.slice(0,j+1);});t+=p.block.length>2?110:180;})(j);
  at(t,function(){blocks[0].classList.add('lit');});t+=260;
  [1,2].forEach(function(k){at(t,function(){blocks[k].querySelector('.bd').textContent=p.block;blocks[k].classList.add('lit');show(blocks[k],'slam');});t+=320;});
  at(t,function(){show(ell,'pop');});t+=320;
  at(t,function(){[blocks[1],blocks[2],ell].forEach(function(b){b.style.display='none';});blocks[0].classList.remove('lit');blocks[0].classList.add('barred');});t+=480;
  return then(t);
}
function shrinkToFit(row,chars){var px=Math.min(innerHeight*0.1,112,innerWidth*0.9/(chars*0.62));row.style.fontSize=px+'px';}

function open(num,kind,cont){
  abort();
  var p;try{p=planFor(num);}catch(e){console.warn('rd3 plan',e);cont&&cont();return;}
  var root=el('div','rd3x');root.id='rd3x';
  var bin=el('div','rd3x-bin',esc(ZONE_NAMES[num.answer]||''));bin.style.color=BIN_COLOR[num.answer]||'#fff';
  var stage=el('div','rd3x-stage'),wd=el('div','rd3x-word hide','\u00a0'),sw=el('div','rd3x-stampwrap'),st=el('div','rd3x-stamp hide','\u00a0'),line=el('div','rd3x-line hide','\u00a0');
  sw.appendChild(st);
  [bin,stage,wd,sw,line,el('div','rd3x-skip','tap, click or press Space to skip')].forEach(function(x){root.appendChild(x);});
  document.body.appendChild(root);
  run={timers:[],cont:cont,root:root,num:num,kind:kind,plan:p,t0:Date.now()};
  var o={root:root,stage:stage,word:wd,stamp:st,line:line};
  var end=BUILD[p.type](o,p);run.end=end;
  requestAnimationFrame(function(){root.classList.add('show');});
  at(end,finish);
  root.addEventListener('click',function(e){e.stopPropagation();finish();});
  if(window.__rd3)window.__rd3.log.push({display:num.display,kind:kind,type:p.type,end:end});
}
// ══════════════════ RD4 (?rd4=1): every rational ends on fraction = decimal, with the picture of the unit counted ══════════════════
// The COUNT is blue, the UNIT is red. All numbers are BigInt.
var BLUE='#6cb2ff',RED='#ff6166',REDFILL='#e2363d',INK='#f4f4fb';
var FAST=P.get('fast')==='1';
function arrange(n){ // [rows, cols] for n equal squares
  if(n<=5)return[1,n];
  for(var r=Math.floor(Math.sqrt(n));r>1;r--)if(n%r===0&&n/r/r<=3)return[r,n/r];
  if(n<=7)return[1,n];
  var c=Math.ceil(Math.sqrt(n*1.8));return[Math.ceil(n/c),c];
}
function cutGrid(d){ // [rows, cols] of equal parts of the 1: strips for small or prime d, a grid for the rest
  if(d<=5)return[1,d];
  for(var r=Math.floor(Math.sqrt(d));r>1;r--)if(d%r===0)return[r,d/r];
  return[1,d];
}
function picFor(n,d){
  if(n>2000n||d>1000n)return null;
  var N=Number(n),D=Number(d),S=Math.max(1,Math.ceil(N/D));
  if(S*D>4000)return null;
  return{n:N,d:D,squares:S,arr:arrange(S),cut:cutGrid(D)};
}
function cbrt(n){var r=1n;if(n<1n)return 0n;while((r+1n)*(r+1n)*(r+1n)<=n)r++;return r;}
function cbrtDigits(n,k){var N=big(n)*pow10(3*k),lo=0n,hi=1n;while(hi*hi*hi<=N)hi*=2n;while(hi-lo>1n){var m=(lo+hi)/2n;if(m*m*m<=N)lo=m;else hi=m;}return scaledToStr(lo,k);}
function decRoot(s){var m=/^√(\d*)\.(\d+)$/.exec(s);return m?[s,String(+(m[1]+m[2])),'1'+'0'.repeat(m[2].length)]:null;} // √1.44 is √(144/100)
function plan4(num){
  if(num.val){var wv=valOf(num.val);return{type:'work',rational:!!wv.rational,shown:num.display,digits:wv.digits};}
  if(num.answer==='neither')return{type:'neither',rational:false,shown:num.display};
  var rf=/^√\((\d+)\/(\d+)\)$/.exec(norm(num.display)),dr=decRoot(norm(num.display));if(dr)rf=dr;
  if(rf&&num.answer==='irr-sqrt')return{type:'pi',rational:false,shown:num.display,of:dr?rf[1]+'/'+rf[2]:null,digits:scaledToStr(isqrt(big(rf[1])*pow10(640)/big(rf[2])),320)};
  if(num.answer==='irr-sqrt'&&/^-?[√∛]/.test(norm(num.display))&&!/^√/.test(norm(num.display))){var ds=norm(num.display),ng=ds[0]==='-',cu=ds.indexOf('∛')>=0,rd=ds.replace(/[^0-9]/g,'');
    return{type:'pi',rational:false,shown:num.display,digits:(ng?'\u2212':'')+(cu?cbrtDigits(rd,320):sqrtDigits(rd,320))};}
  if(ZONE_PARENT[num.answer]==='irrational'){var b=planFor(num);b.rational=false;b.shown=num.display;return b;}
  var disp=norm(num.display),neg=disp[0]==='-',abs=neg?disp.slice(1):disp,q={rational:true,neg:neg,shown:num.display},n,d,base;
  if(rf){q.type='rootf';q.of=rf[1]+'/'+rf[2];n=isqrt(big(rf[1]));d=isqrt(big(rf[2]));}
  else if(abs[0]==='√'){q.type='root';q.area=big(abs.slice(1));n=isqrt(q.area);d=1n;}
  else if(abs[0]==='∛'){q.type='root';q.cube=true;q.inNeg=abs[1]==='-';q.area=big(abs.slice(q.inNeg?2:1));n=cbrt(q.area);d=1n;if(q.inNeg)neg=q.neg=true;}
  else if(abs.indexOf('/')>0){var ab=abs.split('/');q.type='frac';q.a=big(ab[0]);q.b=big(ab[1]);var s=simplify(q.a,q.b);n=s.sn;d=s.sd;}
  else if(num.repeat){base=planFor(num);q.type='rep';n=base.sn;d=base.sd;}
  else if(abs.indexOf('.')>=0){base=planFor(num);q.type='dec';q.walk=base;n=base.sn;d=base.sd;}
  else{q.type='int';n=big(abs);d=1n;}
  var ld=longDiv(n,d,3000);
  q.n=n;q.d=d;q.ip=ld.ip.toString();
  q.pre=ld.rep<0?ld.digits:ld.digits.slice(0,ld.rep);q.block=ld.rep<0?'':ld.digits.slice(ld.rep);
  q.pic=picFor(n,d);
  return q;
}
var BIN4={'whole':'INTEGER','frac-term':'TERMINATES (stops)','frac-rep':'REPEATS','irr-sqrt':'√ of a NON-PERFECT SQUARE','irr-dec':'NEVER STOPS or REPEATS','neither':'NOT A REAL NUMBER'};
if(RD4){
  css.textContent+='\n'+[
  '.r4x{--f:min(11.5vh,6.4vw);display:block;background:radial-gradient(ellipse at center,#18143a,#06050f);}',
  '.r4x>*{position:absolute;}',
  '.r4x .r4pill{top:1.6vh;left:0;right:0;text-align:center;}',
  '.r4x .r4pill span{display:inline-block;font-weight:800;font-size:min(3.4vh,2.6vw);letter-spacing:0.05em;padding:0.12em 0.9em;border:2px solid currentColor;border-radius:999px;background:rgba(0,0,0,0.4);}',
  '.r4L,.r4R{top:8.5vh;height:23vh;display:flex;align-items:center;font-family:"Space Mono",monospace;font-weight:700;font-size:var(--f);line-height:1;white-space:nowrap;}',
  '.r4L{left:2vw;width:43vw;justify-content:center;}',
  '.r4R{left:52vw;width:46vw;justify-content:flex-start;}',
  '.r4eq{top:8.5vh;height:23vh;left:45vw;width:7vw;display:flex;align-items:center;justify-content:center;font-family:"Space Mono",monospace;font-weight:700;font-size:var(--f);}',
  '.r4slot{width:2.2em;height:1.9em;border:3px dashed #4a4a70;border-radius:0.14em;}',
  '.r4pic{left:2vw;width:43vw;top:33vh;height:32vh;}',
  '.r4pic svg{display:block;width:100%;height:100%;overflow:visible;}',
  '.r4pic svg *,.r4R svg *{transform-box:fill-box;transform-origin:center;}',
  '.r4cap{left:0;width:47vw;top:66vh;height:10vh;display:flex;align-items:center;justify-content:center;gap:0.35em;font-weight:800;font-size:min(4.6vh,2.75vw);white-space:nowrap;}',
  '.r4cap .c{color:'+BLUE+';font-family:"Space Mono",monospace;font-size:1.25em;}',
  '.r4cap .u{color:'+RED+';}',
  '.r4cap .two{display:inline-flex;align-items:center;gap:0.35em;}',
  '.r4f{display:inline-flex;flex-direction:column;align-items:center;font-family:"Space Mono",monospace;font-weight:700;line-height:1;vertical-align:middle;}',
  '.r4f i{display:block;align-self:stretch;height:0.075em;min-height:2px;background:'+INK+';border-radius:0.04em;margin:0.07em 0;}',
  '.r4f b,.r4f u{font-weight:700;text-decoration:none;padding:0 0.12em;}',
  '.r4f.cu b{color:'+BLUE+';}.r4f.cu u{color:'+RED+';}',
  '.r4f.uu b,.r4f.uu u{color:'+RED+';}.r4f.uu i{background:'+RED+';}',
  '.r4R2{left:52vw;width:46vw;top:33vh;height:42vh;display:flex;flex-direction:column;align-items:flex-start;gap:2.4vh;font-family:"Space Mono",monospace;font-weight:700;}',
  '.r4stops{color:#ff7d95;font-family:Syne,sans-serif;font-weight:800;font-size:min(4.6vh,3vw);}',
  '.r4stampwrap{left:0;right:0;top:77vh;height:16.5vh;display:flex;align-items:center;justify-content:center;}',
  '.r4stamp{width:84vw;text-align:center;font-family:Orbitron,sans-serif;font-weight:900;font-size:min(10vh,7.4vw);letter-spacing:0.12em;border:0.07em solid currentColor;border-radius:0.16em;transform:rotate(-1.6deg);line-height:1.22;background:rgba(6,5,16,0.72);white-space:nowrap;}',
  '.r4stamp.rat{color:#35e39d;text-shadow:0 0 24px rgba(46,204,142,0.6);box-shadow:0 0 34px rgba(46,204,142,0.4),inset 0 0 24px rgba(46,204,142,0.18);}',
  '.r4stamp.irr{color:#f72585;box-shadow:0 0 34px rgba(247,37,133,0.45),inset 0 0 24px rgba(247,37,133,0.15);}',
  '.rd3x .r4stampin{animation:r4Stamp 0.3s cubic-bezier(0.25,1.5,0.5,1) both;}',
  '@keyframes r4Stamp{0%{transform:scale(2.2) rotate(-6deg);opacity:0;}65%{transform:scale(0.95) rotate(-1.6deg);opacity:1;}100%{transform:scale(1) rotate(-1.6deg);opacity:1;}}',
  '.r4R .rd3x-pv{gap:0.62em;}',
  '.r4R .rd3x-pv .nm{font-size:max(15px,0.24em);}.r4R .rd3x-pv .nm.r1{top:calc(100% + 1.75em);}.r4R .rd3x-pv .nm.r2{top:calc(100% + 3.2em);}',
  '.r4R2 .rd3x-frac .dv{font-size:0.52em;}',
  // irrational: narrow left (empty fraction), wide right that runs off the screen
  '.r4x.irrat .r4L{left:2vw;width:25vw;top:12vh;height:56vh;flex-direction:column;justify-content:center;gap:3vh;}',
  '.r4x.irrat .r4R{left:31vw;width:69vw;top:8.5vh;height:67vh;display:block;}',
  '.r4none{display:flex;flex-direction:column;align-items:center;gap:0.16em;width:2em;}',
  '.r4none span{width:1.3em;height:1.1em;border:4px dashed #8d8db4;border-radius:0.14em;}',
  '.r4none i{width:1.9em;height:0.09em;background:#8d8db4;border-radius:0.05em;}',
  '.r4nt{font-family:Syne,sans-serif;font-weight:800;font-size:min(5.2vh,2.9vw);white-space:nowrap;color:#ff8fae;}',
  '.r4R>*{position:absolute;}.r4x:not(.irrat) .r4R>*{position:relative;}',
  '.r4run{left:0;white-space:nowrap;font-family:"Space Mono",monospace;font-weight:700;line-height:1.1;}'
  ].join('\n');
}
if(RD5)css.textContent+='\n'+['.r4stamp.r5nei{color:#dfe4ff;border-style:dashed;box-shadow:0 0 30px rgba(200,210,255,0.3);}',
  '.rd3x .r5next{top:auto;bottom:0.6vh;font-family:Syne,sans-serif;font-weight:800;font-size:min(4.2vh,3vw);line-height:1.25;color:#ffd700;letter-spacing:0.02em;animation:r5Blink 1.1s ease-in-out infinite;cursor:pointer;}','@keyframes r5Blink{0%,100%{opacity:1;}50%{opacity:0.35;}}',
  '.r4x .r5hold{left:0;bottom:0;height:7px;width:100%;background:#ffd700;transform-origin:0 50%;animation:r5Hold 1.5s linear forwards;}','@keyframes r5Hold{to{transform:scaleX(0);}}'].join('\n');
var SVGN='http://www.w3.org/2000/svg';
function sv(tag,a,to,txt){var e=document.createElementNS(SVGN,tag);for(var k in a)e.setAttribute(k,a[k]);if(txt!=null)e.textContent=txt;if(to)to.appendChild(e);return e;}
function fr4(a,b,cls,neg){return(neg?'<span style="margin-right:0.12em">\u2212</span>':'')+'<span class="r4f '+(cls||'')+'"><b>'+a+'</b><i></i><u>'+b+'</u></span>';}
function unitHTML(q){return q.d===1n?'<span class="u" style="font-family:\'Space Mono\',monospace;font-size:1.25em">1</span>':fr4('1',q.d,'uu');}
function vis(e,on){e.style.visibility=on?'visible':'hidden';}
function slam(e){vis(e,true);e.classList.remove('slam');void e.getBoundingClientRect();e.classList.add('slam');}

// The key picture: the 1 slaps down, is cut into units, one unit lights up, then it is counted.
function makePic(host,cap,q){
  var G=q.pic,neg=q.neg?'\u2212':'',nTxt=neg+q.n;
  cap.innerHTML='<span class="c">'+nTxt+'</span><span class="x">×</span>'+unitHTML(q)+
    (q.neg?'':'<span class="two"><span>=</span><span class="c">'+q.n+'</span><span>'+(q.n===1n?'copy':'copies')+' of</span>'+unitHTML(q)+'</span>');
  var cN=cap.querySelector('.c'),cX=cap.querySelector('.x'),cTwo=cap.querySelector('.two'),cU=cap.querySelector('.u,.uu');
  var ks=0;[].forEach.call(cap.children,function(e){ks+=e.offsetWidth;});ks+=(cap.children.length-1)*0.35*parseFloat(getComputedStyle(cap).fontSize);
  if(ks>cap.clientWidth-24)cap.style.fontSize=(parseFloat(getComputedStyle(cap).fontSize)*(cap.clientWidth-24)/ks).toFixed(1)+'px';
  if(!G){return{play:function(t){at(t,function(){slam(cap);});vis(cap,false);return t+700;}};}
  var W=host.clientWidth,H=host.clientHeight,svg=sv('svg',{viewBox:'0 0 '+W+' '+H},host);
  var cut=G.d>1,lab=cut?Math.max(18,H*0.11):0,R=G.arr[0],C=G.arr[1],gap=cut?Math.max(8,W*0.02):Math.max(3,Math.min(10,W*0.01));
  var side=Math.min((W-gap*(C-1))/C,(H-gap*(R-1))/R-lab,H*0.92),x0=(W-side*C-gap*(C-1))/2,y0=(H-(side+lab)*R-gap*(R-1))/2;
  var sq=[],cells=[],cw=side/G.cut[1],ch=side/G.cut[0],small=Math.min(cw,ch),i,j;
  for(i=0;i<G.squares;i++){
    var r=Math.floor(i/C),c=i%C,x=x0+c*(side+gap),y=y0+r*(side+lab+gap)+lab,g=sv('g',{},svg),S={g:g,x:x,y:y};
    S.box=sv('rect',{x:x,y:y,width:side,height:side,rx:cut?3:Math.min(6,side*0.1),fill:'#20203a'},g);
    S.parts=sv('g',{},g);
    for(j=0;j<G.d;j++){
      var cr=Math.floor(j/G.cut[1]),cc=j%G.cut[1],k=i*G.d+j,ce={s:S};
      if(!cut&&k>=G.n&&G.n>0)break;
      ce.r=sv('rect',{x:x+cc*cw,y:y+cr*ch,width:cw,height:ch,rx:cut?0:Math.min(6,side*0.1),fill:k<G.n?REDFILL:'transparent'},S.parts);
      var mx=x+(cc+0.5)*cw,my=y+(cr+0.5)*ch;
      if(cut&&k<G.n&&G.n>1&&small>=26){ // the count, blue on white
        ce.num=sv('g',{},S.parts);var rad=Math.min(H*0.09,small*0.4);sv('circle',{cx:mx,cy:my,r:rad,fill:'#fff'},ce.num);
        sv('text',{x:mx,y:my+rad*0.37,'text-anchor':'middle','font-size':rad*(k>8?1:1.15),'font-weight':700,fill:'#0b57d0','font-family':'Space Mono, monospace'},ce.num,String(k+1));
      }
      if(!cut&&side>=20)ce.one=sv('text',{x:mx,y:my+side*0.17,'text-anchor':'middle','font-size':side*0.5,'font-weight':700,fill:'#fff','font-family':'Space Mono, monospace'},S.parts,'1');
      cells.push(ce);
    }
    S.lines=sv('g',{stroke:'#dcdcf4','stroke-width':G.d>40?1:2},g);
    if(cut){for(j=1;j<G.cut[1];j++)sv('line',{x1:x+j*cw,y1:y,x2:x+j*cw,y2:y+side},S.lines);for(j=1;j<G.cut[0];j++)sv('line',{x1:x,y1:y+j*ch,x2:x+side,y2:y+j*ch},S.lines);}
    sv('rect',{x:x,y:y,width:side,height:side,rx:cut?3:Math.min(6,side*0.1),'vector-effect':'non-scaling-stroke',fill:'none',stroke:'#fff','stroke-width':side<40?1.5:4,'stroke-dasharray':G.n===0?'10 8':'none'},g);
    if(cut)S.label=sv('text',{x:x+side/2,y:y-lab*0.22,'text-anchor':'middle','font-size':lab*0.95,'font-weight':700,fill:INK,'font-family':'Space Mono, monospace'},g,'1');
    sq.push(S);
  }
  var S0=sq[0],c0=cells[0];
  function play(t){
    var bigS=Math.min(H*0.92,W),mid=S0.x+side/2,big1,uLab=null,k;
    vis(cap,false);[cN,cX,cU,cTwo].forEach(function(e){if(e)vis(e,false);});
    sq.forEach(function(s){s.g.style.visibility='hidden';});
    cells.forEach(function(c){c.r.setAttribute('fill','transparent');if(c.num)c.num.style.display='none';if(c.one)c.one.style.display='none';});
    S0.lines.style.opacity=0;S0.lines.style.transition='opacity 0.15s';if(S0.label)S0.label.style.opacity=0;
    big1=sv('text',{x:mid,y:S0.y+side*0.67,'text-anchor':'middle','font-size':side*0.5,'font-weight':700,fill:'#fff','font-family':'Space Mono, monospace'},S0.g,'1');
    var away=!cut&&G.n>1; // an integer: one big 1 first, then it takes its place in the row
    if(away){var sc=bigS/side;S0.g.style.transformBox='view-box';S0.g.style.transformOrigin='0 0';
      S0.g.style.transform='translate('+(W/2-sc*(S0.x+side/2))+'px,'+(H/2-sc*(S0.y+side/2))+'px) scale('+sc+')';}
    at(t,function(){if(away){S0.g.style.visibility='visible';S0.g.animate([{opacity:0},{opacity:1}],160);}else slam(S0.g);});t+=430;
    if(G.n===0){at(t,function(){vis(cap,true);[cN,cX,cU].forEach(function(e){vis(e,true);});slam(cN);});t+=450;at(t,function(){slam(cTwo);});return t+350;}
    if(cut){
      at(t,function(){S0.lines.style.opacity=1;big1.style.display='none';S0.label.style.opacity=1;S0.g.animate([{transform:'translate(0,0)'},{transform:'translate(0,5px)'},{transform:'translate(0,0)'}],160);});t+=380;
    }
    at(t,function(){ // one unit
      c0.r.setAttribute('fill',REDFILL);
      if(cut&&cw>=34&&ch>=52){var fs=Math.min(30,cw*0.62,ch*0.34),mx=S0.x+cw/2,my=S0.y+ch/2;uLab=sv('g',{fill:'#fff','font-size':fs,'font-weight':700,'text-anchor':'middle','font-family':'Space Mono, monospace'},S0.g);
        sv('text',{x:mx,y:my-fs*0.22},uLab,'1');sv('rect',{x:mx-fs*0.5,y:my-1.5,width:fs,height:3},uLab);sv('text',{x:mx,y:my+fs*0.98},uLab,String(G.d));}
      vis(cap,true);slam(cU);
    });t+=400;
    if(away){at(t,function(){S0.g.style.transition='transform 0.24s ease-in';S0.g.style.transform='translate(0px,0px) scale(1)';if(!c0.one)big1.remove();});t+=260;}
    var steps=Math.min(G.n,24),dur=G.n===1?0:Math.min(820,Math.max(300,(G.n-1)*130)),done=0;
    for(k=1;k<=steps;k++)(function(k){at(t+(steps>1?dur*(k-1)/(steps-1):0),function(){
      var upto=Math.round(G.n*k/steps);
      if(uLab){uLab.remove();uLab=null;}
      for(;done<upto;done++){var c=cells[done];if(c.s.g.style.visibility==='hidden')slam(c.s.g);c.r.setAttribute('fill',REDFILL);if(c.num)c.num.style.display='';if(c.one)c.one.style.display='';}
      vis(cN,true);vis(cX,true);cN.textContent=neg+upto;
    });})(k);
    t+=dur+260;
    if(cTwo){at(t,function(){slam(cTwo);});t+=300;}
    return t;
  }
  return{play:play,cells:cells};
}

// digits of a repeating decimal: run off the right edge, then snap back into one block under the bar
function rep4(host,q,t,fast){
  host.innerHTML='<span class="r4run"><span class="hd"></span></span>';
  var line=host.firstChild,hd=line.firstChild,lead=(q.neg?'\u2212':'')+q.ip+'.'+q.pre,fs=parseFloat(getComputedStyle(host).fontSize);
  var need=(lead.length+q.block.length)*0.61+0.2;if(need*fs>host.clientWidth){fs=host.clientWidth/need;line.style.fontSize=fs+'px';}
  hd.textContent=lead;
  var room=innerWidth-host.getBoundingClientRect().left,n=Math.max(3,Math.ceil((room/(fs*0.6)-lead.length)/q.block.length)+1),bl=[];
  for(var i=0;i<n;i++){var b=el('span','blk',esc(q.block)+'<span class="bar"></span>');line.appendChild(b);bl.push(b);}
  function collapse(){for(var i=1;i<n;i++)bl[i].style.display='none';bl[0].classList.add('barred');}
  if(fast){collapse();return t;}
  vis(line,false);bl.forEach(function(b){vis(b,false);});
  at(t,function(){slam(hd);vis(hd,true);});t+=220;
  var step=Math.max(28,Math.min(170,900/n));
  bl.forEach(function(b,i){at(t+(i<3?i*150:450+(i-3)*step),function(){vis(b,true);b.classList.add('lit');});});
  t+=450+Math.max(0,n-3)*step+260;
  at(t,function(){var x=bl[0].offsetLeft;bl.forEach(function(b,i){if(!i)return;b.style.transition='transform 0.24s ease-in,opacity 0.24s ease-in';b.style.transform='translateX('+(x-b.offsetLeft)+'px)';b.style.opacity=0.15;});});t+=250;
  at(t,function(){collapse();bl[0].classList.remove('lit');});
  return t+420;
}
function plainDec(q){return(q.neg?'\u2212':'')+q.ip+(q.pre?'.'+q.pre:'');}

function rat4(o,q,fast){
  var L=o.L,R=o.R,fracHTML=fr4(q.n,q.d,'cu',q.neg),pic,t;
  var fEl=el('span','',fracHTML);fEl.style.cssText='display:inline-flex;align-items:center;';
  var slot=el('div','r4slot');
  pic=makePic(o.pic,o.cap,q);
  function dec(tt,quick){ // decimal made from the fraction
    if(q.block)return rep4(R,q,tt,quick);
    var s=plainDec(q),sp=el('span','');R.innerHTML='';R.appendChild(sp);sp.textContent=s;if(q.type==='root')s=esc(RD5?q.shown:'√'+q.area)+' = '+s,sp.textContent=s;
    if(sp.offsetWidth>R.clientWidth)sp.style.fontSize=(R.clientWidth/sp.offsetWidth*0.96)+'em';
    var wall=q.pre?el('span','stopwall'):null,stops=q.pre?el('div','r4stops','stops'):null;
    if(wall){R.appendChild(wall);o.R2.appendChild(stops);}
    if(quick)return tt;
    sp.textContent='';if(wall){vis(wall,false);vis(stops,false);}
    var step=Math.min(110,700/s.length);
    for(var i=1;i<=s.length;i++)(function(i){at(tt+(i-1)*step,function(){sp.textContent=s.slice(0,i);});})(i);
    tt+=s.length*step+60;
    if(wall){at(tt,function(){slam(wall);slam(stops);});tt+=220;}
    return tt;
  }
  if(fast){ // boom, boom, boom
    L.appendChild(fEl);slam(fEl);dec(0,true);
    [R,o.R2,o.eq].forEach(function(e){vis(e,false);});
    at(210,function(){vis(o.eq,true);slam(R);slam(o.R2);});
    return stamp4(o,true,420,true);
  }
  vis(o.eq,false);
  if(q.type==='frac'){
    var given=q.b!==q.d?el('span','',fr4(q.a,q.b,'',q.neg)):fEl;given.style.cssText='display:inline-flex;align-items:center;';
    L.appendChild(given);slam(given);t=300;
    if(given!==fEl){at(650,function(){given.replaceWith(fEl);slam(fEl);});t=900;}
    R.appendChild(slot);
    t=pic.play(t);
    at(t-250,function(){slot.remove();vis(o.eq,true);});
    if(q.block){R.innerHTML='';var keep=R;t=rep4(keep,q,t-250,false);R.appendChild(slot);slot.style.position='absolute';}
    else{var tmp=t-250;R.innerHTML='';t=dec(tmp,false);R.appendChild(slot);slot.style.position='absolute';}
    return stamp4(o,true,t);
  }
  L.appendChild(slot);
  function fracIn(tt){at(tt,function(){slot.replaceWith(fEl);slam(fEl);vis(o.eq,true);});return tt+330;}
  if(q.type==='int'){R.innerHTML='<span>'+esc(q.shown)+'</span>';slam(R.firstChild);t=fracIn(420);}
  else if(q.type==='root'){
    R.innerHTML='<span>'+(RD5?esc(q.shown):'√'+q.area)+'</span><span style="margin-left:0.3em">= '+(q.neg?'\u2212':'')+q.n+'</span>';slam(R.firstChild);var e2=R.lastChild;vis(e2,false);
    var nn=(q.inNeg?'\u2212':'')+q.n,chk=el('div','r4stops',q.cube?nn+' × '+nn+' × '+nn+' = '+(q.inNeg?'\u2212':'')+q.area:q.n+' × '+q.n+' = '+q.area);chk.style.color='#ffd700';vis(chk,false);o.R2.appendChild(chk);
    at(420,function(){slam(e2);slam(chk);});t=fracIn(950);
  }
  else if(q.type==='rootf'){
    R.innerHTML='<span>'+esc(q.shown)+'</span>';slam(R.firstChild);
    var me=q.n+'/'+q.d,ck=el('div','r4stops',me+' × '+me+' = '+q.of),dc=el('div','','= '+(q.block?q.ip+'.'+q.pre+'<span style="border-top:0.09em solid;line-height:1;display:inline-block">'+q.block+'</span>':plainDec(q)));
    ck.style.color='#ffd700';dc.style.fontSize='min(8vh,5vw)';[ck,dc].forEach(function(e){vis(e,false);o.R2.appendChild(e);});
    at(420,function(){slam(ck);});t=fracIn(950);at(t,function(){slam(dc);});t+=350;
  }
  else if(q.type==='rep'){t=rep4(R,q,150,false);t=fracIn(t+50);}
  else{ // a terminating decimal: Karl's place-value walk, then the fraction, then the picture
    t=walk4(o,q,250);t=fracIn(t);
  }
  t=pic.play(t);
  return stamp4(o,true,t);
}
function walk4(o,q,t,S){ // S (rd5) = the song that times the digits
  var p=q.walk,pv=el('div','rd3x-pv'),cells=[],ci=0,STEP=p.cells.length>3?240:290;
  if(p.neg)pv.appendChild(el('div','cell','<div class="dg" style="color:#ddd">\u2212</div>'));
  p.cells.forEach(function(c,i){
    if(i===p.ip.length)pv.appendChild(el('div','cell','<div class="dg" style="color:#ddd">.</div>'));
    var cell=el('div','cell','<div class="dg">'+c.c+'</div><div class="ul" style="background:'+c.color+'"></div><div class="nm r'+(ci%(p.fd.length>3?3:2))+'" style="color:'+c.color+';visibility:hidden">'+c.name+'</div>');
    cells.push({cell:cell,c:c});pv.appendChild(cell);ci++;
  });
  o.R.innerHTML='';o.R.appendChild(pv);
  if(p.fd.length>4)pv.style.fontSize=(o.R.clientWidth/pv.offsetWidth*0.86)+'em';
  else if(pv.offsetWidth>o.R.clientWidth)pv.style.fontSize=(o.R.clientWidth/pv.offsetWidth*0.96)+'em';
  var say=el('div','','<span>'+p.numer+'</span> <span style="color:'+p.lastColor+';font-family:Syne,sans-serif;font-weight:800">'+p.words.split(' ')[1]+'</span>');
  say.style.cssText='font-size:min(5.6vh,3.5vw);margin-top:4.5vh;visibility:hidden;white-space:nowrap;';
  var row=el('div','rd3x-row');row.style.fontSize='min(6.4vh,4vw)';
  var f1=frac(p.numer.toString(),p.den.toString(),p.g>1n?{div:'÷'+p.g}:{}),eq=el('span','','='),f2=el('span','',fr4(p.sn,p.sd,'cu'));
  row.appendChild(f1);vis(f1,false);vis(eq,false);vis(f2,false);if(p.g>1n){row.appendChild(eq);row.appendChild(f2);}
  o.R2.appendChild(say);o.R2.appendChild(row);
  var dvs=f1.querySelectorAll('.dv');dvs.forEach(function(d){d.style.visibility='hidden';});
  if(S){play5(S,t);var ws=(p.neg?'\u2212':'')+p.ip+'.'+p.fd,di=ws.split('').map(function(c,i){return i;}).filter(function(i){return/\d/.test(ws[i]);});
    t=follow(ws,S,t,function(i,lit){var x=cells[di.indexOf(i)];if(!x)return;var nm=x.cell.querySelector('.nm'),dg=x.cell.querySelector('.dg');dg.style.color=x.c.color;x.cell.querySelector('.ul').style.transform='scaleX(1)';nm.style.visibility='visible';if(!run.skip)nm.classList.add('slam');if(lit)flash(dg);})+420;}
  else cells.forEach(function(x){at(t,function(){
    var nm=x.cell.querySelector('.nm');x.cell.querySelector('.dg').style.color=x.c.color;x.cell.querySelector('.ul').style.transform='scaleX(1)';nm.style.visibility='visible';nm.classList.add('slam');
  });t+=STEP;});
  at(t,function(){slam(say);});t+=520;
  at(t,function(){slam(f1);});t+=460;
  if(p.g>1n){at(t,function(){dvs.forEach(function(d){d.style.visibility='visible';d.classList.add('pop');});});t+=600;at(t,function(){vis(eq,true);slam(f2);});t+=350;}
  return t;
}

function noFrac(o,t,fast){
  var box=el('div','r4none','<span></span><i></i><span></span>'),tx=el('div','r4nt','no fraction');
  o.L.appendChild(box);o.L.appendChild(tx);
  if(fast)return;
  vis(box,false);vis(tx,false);at(t,function(){slam(box);});at(t+260,function(){slam(tx);});
}
function colored(s){var k=-1,dot=false;return s.split('').map(function(c){if(c==='.'){dot=true;k=0;return'<span style="color:'+placeColor(0)+'">.</span>';}if(dot)k++;return'<span style="color:'+placeColor(dot?k:0)+'">'+c+'</span>';}).join('');}
function placeColor(k){return k===0?PLACE_WHOLE[0][1]:PLACE_FRAC[k-1]?PLACE_FRAC[k-1][1]:'#d9d9ec';}
var IRR4={
  // the square with area n; its side √n, magnified: one sliver per digit, each thinner, never reaching the end
  sqrtIrr:function(o,p,fast){
    var W=o.R.clientWidth,H=o.R.clientHeight,run=el('div','r4run');o.R.innerHTML='<svg width="'+W+'" height="'+H+'" style="overflow:visible"></svg>';
    var svg=o.R.firstChild,F='Space Mono, monospace',s=H*0.45,bw=W*0.955,sx=bw/2-s/2,sy=4,by=H*0.62,bh=H*0.13,left=p.digits.split('.')[0].length;
    var wedge=sv('path',{d:'M'+sx+' '+(sy+s)+' L0 '+by+' L'+bw+' '+by+' L'+(sx+s)+' '+(sy+s)+' Z',fill:'rgba(255,230,0,0.10)'},svg);
    var g=sv('g',{},svg);g.style.transformBox='fill-box';g.style.transformOrigin='center';
    sv('rect',{x:sx,y:sy,width:s,height:s,rx:4,fill:'rgba(255,159,67,0.18)',stroke:'#ff9f43','stroke-width':5},g);
    sv('text',{x:bw/2,y:sy+s*0.27,'text-anchor':'middle','font-size':s*0.15,'font-weight':800,fill:'#ffc88f','font-family':'Syne, sans-serif'},g,'area');
    sv('text',{x:bw/2,y:sy+s*0.72,'text-anchor':'middle','font-size':s*0.42,'font-weight':700,fill:'#fff','font-family':F},g,p.n.toString());
    var sideG=sv('g',{},svg);sideG.style.transformBox='fill-box';sideG.style.transformOrigin='center';
    sv('line',{x1:sx,x2:sx+s,y1:sy+s,y2:sy+s,stroke:'#ffe600','stroke-width':8,'stroke-linecap':'round'},sideG);
    sv('text',{x:bw/2,y:sy+s+(by-sy-s)*0.78,'text-anchor':'middle','font-size':(by-sy-s)*0.72,'font-weight':700,fill:'#ffe600','font-family':F},sideG,'√'+p.n);
    var bar=sv('g',{},svg);
    sv('text',{x:bw,y:by-H*0.03,'text-anchor':'end','font-size':Math.max(15,H*0.042),'font-weight':700,fill:'#c9c9e2','font-family':'Syne, sans-serif'},bar,'side, zoomed in');
    sv('rect',{x:0,y:by,width:bw,height:bh,fill:'#191930',stroke:'#7d7da8','stroke-width':2},bar);
    sv('line',{x1:bw,x2:bw,y1:by-H*0.02,y2:by+bh+H*0.02,stroke:'#fff','stroke-width':3},bar);
    var digs=p.digits.replace('.',''),RT=0.62,N=16,x=0,sl=[],k;
    digs=[digs.slice(0,left)].concat(digs.slice(left).split(''));
    for(k=0;k<N;k++){var w=bw*(1-RT)*Math.pow(RT,k),dk=digs[k],zero=/^0+$/.test(dk),e=sv('g',{},bar);
      sv('rect',{x:x+(zero?1.5:0),y:by+(zero?1.5:0),width:Math.max(0.6,w-(zero?3:1)),height:bh-(zero?3:0),fill:zero?'none':placeColor(k),stroke:zero?placeColor(k):'none','stroke-width':2,'stroke-dasharray':zero?'5 4':'none'},e);
      if(w>17)sv('text',{x:x+w/2,y:by+bh*0.5+Math.min(bh*0.6,w*1.1)*0.34,'text-anchor':'middle','font-size':Math.min(bh*0.6,w*1.1),'font-weight':700,fill:zero?placeColor(k):'#0c0c18','font-family':F},e,dk);
      sl.push(e);x+=w;}
    run.style.top=(by+bh+H*0.025)+'px';o.R.appendChild(run);
    var fs=H*0.19,room=innerWidth-o.R.getBoundingClientRect().left,n=Math.ceil(room/(fs*0.6))+2,sp=[];run.style.fontSize=fs+'px';
    for(k=0;k<n;k++){var d2=el('span','',(k?digs[k]:digs[0]+'.'));d2.style.color=placeColor(k);run.appendChild(d2);sp.push(d2);}
    noFrac(o,2350,fast);
    if(fast){[bar,wedge].forEach(function(e){vis(e,false);});vis(run,false);slam(g);slam(sideG);at(210,function(){vis(bar,true);vis(wedge,true);slam(run);});return stamp4(o,false,420,true);}
    [g,sideG,bar,wedge].forEach(function(e){vis(e,false);});sl.concat(sp).forEach(function(e){vis(e,false);});
    at(80,function(){slam(g);});at(520,function(){slam(sideG);});at(950,function(){vis(bar,true);vis(wedge,true);});
    var t=1050;
    for(k=0;k<n;k++)(function(k){at(t,function(){if(sl[k])slam(sl[k]);vis(sp[k],true);});t+=k<5?150:k<9?80:34;})(k);
    at(t,function(){sl.forEach(function(e){vis(e,true);});});
    return stamp4(o,false,Math.max(t+80,2800));
  },
  pi:function(o,p,fast){
    var H=o.R.clientHeight,name=el('div','r4run',esc(p.shown)+' ='),run=el('div','r4run');
    name.style.cssText='top:'+H*0.16+'px;color:#ff8fae;font-size:'+H*0.22+'px';run.style.cssText='top:'+H*0.46+'px;font-size:'+H*0.27+'px;transform-origin:0 50%;transition:transform 0.5s ease-out;';
    o.R.innerHTML='';o.R.appendChild(name);o.R.appendChild(run);
    var room=innerWidth-o.R.getBoundingClientRect().left,cw=H*0.27*0.61,END=0.62,n=Math.ceil(room/(cw*END))+3,d=p.digits.slice(0,n),first=Math.floor(room/cw);
    noFrac(o,1900,fast);
    if(fast){run.innerHTML=colored(d);run.style.transform='scale('+END+')';vis(run,false);slam(name);at(210,function(){vis(run,true);run.animate([{opacity:0},{opacity:1}],120);});return stamp4(o,false,420,true);}
    slam(name);var t=400,i;
    for(i=1;i<=d.length;i++)(function(i){at(t,function(){run.innerHTML=colored(d.slice(0,i));});t+=i<8?120:i<=first?50:28;if(i===first+1)at(t,function(){run.style.transform='scale('+END+')';});})(i);
    return stamp4(o,false,Math.max(t+300,2450));
  },
  pattern:function(o,p,fast){
    var W=o.R.clientWidth,H=o.R.clientHeight,row=el('div','rd3x-pat'),n=2,gs=[],t=300;p.groups.forEach(function(g){n+=g.s.length;});
    row.style.cssText='left:0;top:'+H*0.2+'px;font-size:'+Math.min(H*0.17,W*0.97/(n*0.6+p.groups.length*0.28+0.9))+'px';
    row.appendChild(el('div','grp','<div class="gd">0.</div>'));
    p.groups.forEach(function(g,k){var e=el('div','grp','<div class="gd">'+g.s+'</div><div class="br"></div><div class="gl">'+esc(g.label||'\u00a0')+'</div>');e.style.color=RAINBOW[(k*2)%RAINBOW.length];gs.push(e);row.appendChild(e);});
    var ell=el('div','grp','<div class="gd ell">…</div>'),cap=el('div','r4run',esc(LINE_PAT));
    cap.style.cssText='left:0;width:'+W*0.94+'px;white-space:normal;top:'+H*0.6+'px;font-family:Syne,sans-serif;font-weight:800;font-size:'+Math.min(H*0.072,W*0.036)+'px;line-height:1.3;';
    row.appendChild(ell);o.R.innerHTML='';o.R.appendChild(row);o.R.appendChild(cap);
    var pf=parseFloat(row.style.fontSize);if(row.offsetWidth>W*0.95)row.style.fontSize=pf*W*0.95/row.offsetWidth+'px';
    if(fast){cap.remove();noFrac(o,0,true);vis(row,false);at(210,function(){slam(row);});return stamp4(o,false,420,true);}
    vis(cap,false);vis(ell,false);gs.forEach(function(e){vis(e,false);at(t,function(){slam(e);});t+=330;});
    at(t,function(){vis(ell,true);});t+=250;at(t,function(){slam(cap);});t+=1900;
    noFrac(o,t,false);
    return stamp4(o,false,t+500);
  }
};
IRR4.neither=function(o,p,fast){
  var H=o.R.clientHeight,d=norm(p.shown),zero=/\/0$/.test(d),n=zero?d.split('/')[0]:d.slice(2),r=zero?0n:isqrt(big(n)),sq=!zero&&r*r===big(n),M='\u2212';
  o.L.style.display='none';o.R.style.cssText='left:0;width:100vw;';o.R.innerHTML='';
  var L=zero?['? × 0 = '+n,'1 × 0 = 0','100 × 0 = 0','Nothing times 0 makes '+n+'.']:['? × ? = '+M+n,(sq?r+' × '+r:'+ × +')+' = '+(sq?n:'positive'),(sq?M+r+' × '+M+r:M+' × '+M)+' = '+(sq?n:'positive'),'No real number times itself is '+M+n+'.'];
  var big1=el('div','r4run',esc(p.shown));big1.style.cssText='left:0;width:100%;text-align:center;top:'+H*0.02+'px;font-size:'+H*0.25+'px;color:#fff;';o.R.appendChild(big1);
  var es=L.map(function(x,i){var e=el('div','r4run',esc(x));e.style.cssText='left:0;width:100%;text-align:center;top:'+H*[0.32,0.47,0.6,0.79][i]+'px;font-size:'+(i===3?'min('+H*0.105+'px,3.9vw)':H*0.12+'px')+';color:'+['#ffd700','#c9c9e2','#c9c9e2','#fff'][i]+';'+(i===3?'font-family:Syne,sans-serif;font-weight:800;':'');o.R.appendChild(e);return e;});
  if(fast){es[1].remove();es[2].remove();slam(big1);vis(es[0],false);vis(es[3],false);at(210,function(){slam(es[0]);slam(es[3]);});return stamp4(o,'neither',420,true);}
  slam(big1);es.forEach(function(e,i){vis(e,false);at(600+i*650,function(){slam(e);});});
  return stamp4(o,'neither',3300);
};
// ── RD5: THE PICTURE FOLLOWS THE SONG ── every digit appears and lights up on its own note (js/song.js keeps the time)
if(RD5)css.textContent+='\n'+['.r5d{display:inline-block;}','.r5lit{animation:r5Lit 0.45s ease-out;}',
  '@keyframes r5Lit{0%,25%{transform:translateY(-0.1em) scale(1.32);filter:brightness(1.7);text-shadow:0 0 0.18em #fff,0 0 0.5em currentColor;}100%{transform:none;filter:none;}}',
  '.r5rad{display:inline-flex;align-items:stretch;vertical-align:middle;line-height:1;}.r5rad>svg{width:0.52em;flex:none;overflow:visible;}.r5rad>span{border-top:0.075em solid '+INK+';padding:0.1em 0.12em 0 0.06em;display:flex;align-items:center;}',
  '.r5work{left:0;right:0;top:9vh;height:67vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.2vh;font-family:"Space Mono",monospace;font-weight:700;font-size:min(8vh,5vw);line-height:1.1;}.r5work .top{font-size:1.45em;}.r5work em{font-style:normal;font-family:Syne,sans-serif;font-weight:800;font-size:0.68em;color:#ffd700;}.r5work .dec{display:flex;align-items:center;width:62vw;}.r5work sup{font-size:0.62em;vertical-align:0.55em;line-height:0;}',
  '.r5pq{display:flex;flex-direction:column;justify-content:space-around;align-self:stretch;font-family:Syne,sans-serif;font-weight:800;font-size:min(3.3vh,1.9vw);gap:0.2em;}.r5pq .y{color:#35e39d;}.r5pq .n{color:#ff8fae;}',
  '.r5row{display:flex;align-items:center;gap:0.3em;white-space:nowrap;}.r5row .r4f u,.r5row .r4f b{padding:0 0.14em;}'].join('\n');
function rad(inner){return'<span class="r5rad"><svg viewBox="0 0 10 20" preserveAspectRatio="none"><path d="M0.4 12 L2.6 10.6 L5.6 19.2 L10 0.4" fill="none" stroke="'+INK+'" stroke-width="3.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg><span>'+inner+'</span></span>';}
function rootHTML(disp){var m=/^√\((\d+)\/(\d+)\)$/.exec(norm(disp));return m?rad(fr4(m[1],m[2])):null;} // √ over a whole fraction, written tall
function songNum(num){return num.val?valSong(num.val):DigitSong.songOf(num);}
// ── WORKED NUMBERS (tier 4) ── {display, steps:[...], val}. val is what it equals: '1/8', '4', '√6', '2+√5' or '1/π'
var INV_PI='0.3183098861837906715377675267450287240689192914809128974953346881177935952684530701802';
function valOf(v){ // {rational, n, d} or {digits}
  if(v==='1/π')return{digits:INV_PI};
  var m=/^(?:(\d+)\+)?√(?:(\d+)|\((\d+)\/(\d+)\))$/.exec(v);
  if(m){var a=big(m[1]||0),n=big(m[2]||m[3]),d=big(m[4]||1);return{digits:scaledToStr(isqrt(n*pow10(160)/d)+a*pow10(80),80)};}
  var p=v.split('/');return{rational:true,n:big(p[0]),d:big(p[1]||1)};
}
function valSong(v){var q=valOf(v);if(q.rational)return DigitSong.songOf(v);var p=q.digits.split('.');return{kind:'never',pre:((p[0]==='0'?'':p[0])+p[1]).slice(0,40),rep:''};}
function decimalOf(num){ // {s:'0.375', block:'', more:false}: the decimal as text, for the sorting page
  if(num.val){var q=valOf(num.val);if(!q.rational)return{s:q.digits,block:'',more:true};var l=longDiv(q.n,q.d,400);return{s:l.ip+(l.digits?'.'+(l.rep<0?l.digits:l.digits.slice(0,l.rep)):''),block:l.rep<0?'':l.digits.slice(l.rep),more:l.rep>=0};}
  if(num.answer==='neither')return null;var p=plan4(num);
  if(!p.rational)return{s:p.digits||num.dec,block:'',more:true};
  return{s:(p.neg?'\u2212':'')+p.ip+(p.pre||p.block?'.'+p.pre:''),block:p.block,more:!!p.block};
}
function work5(o,p,fast){
  var num=run.num,q=valOf(num.val),S=song5(fast?1700:5200),H=innerHeight,box=el('div','r5work');o.root.appendChild(box);
  if(o.eq)o.eq.style.display='none';
  var st=num.steps.slice();if(q.rational&&q.d===1n&&st[st.length-1]===q.n.toString()&&st.length>1)st.pop(); // a whole number is written once, big
  var t=250,lines=[num.displayHTML||esc(num.display)].concat(st.map(function(x){return'= '+x;}));
  if(num.why)lines.push('<em>'+num.why+'</em>');
  var tall=0;lines.forEach(function(x){tall+=/r4f/.test(x)?2.6:1.35;});if(tall>6)box.style.fontSize='min('+(8*6/tall).toFixed(2)+'vh,5vw)';
  lines.forEach(function(x,i){var e=el('div',i?'':'top',x);box.appendChild(e);vis(e,false);if(fast){at(0,function(){slam(e);});}else{at(t,function(){slam(e);});t+=i?1150:800;}});
  var h=el('div','dec');box.appendChild(h);if(fast)t=210;
  var fs=Math.min(H*0.13,innerWidth*0.075);h.style.fontSize=fs+'px';h.appendChild(el('span','','=&nbsp;'));var hold=el('div','');hold.style.cssText='position:relative;flex:1;height:1.2em;display:flex;align-items:center;';h.appendChild(hold);vis(h.firstChild,false);at(t,function(){vis(h.firstChild,true);});
  var e;
  if(q.rational&&num.answer!=='frac-rep'){h.style.width='auto';hold.style.flex='0 0 '+decimalOf(num).s.length*0.62+'em';}
  if(q.rational){var l=longDiv(q.n,q.d,400),z={neg:false,ip:l.ip.toString(),pre:l.rep<0?l.digits:l.digits.slice(0,l.rep),block:l.rep<0?'':l.digits.slice(l.rep)};e=z.block?rep5(hold,z,S,t):dec5(hold,plainDec(z),S,t,null);}
  else e=run5({R:hold},0,fs,q.digits,place(q.digits),S,t);
  return fast?stamp4(o,!!q.rational,420,true):stamp4(o,!!q.rational,Math.max(e,q.rational?0:t+S.ms*0.85)+80);
}
function song5(max){ // the notes of the number on screen: when each one sounds
  var S={a:[0],n:1,ms:600,max:max,kind:'whole'};
  try{var g=songNum(run.num),c=DigitSong.score(g),z=max&&c.ms>max?max/c.ms:1;S={a:c.a.map(function(n){return n.at*z;}),n:c.a.length,ms:c.ms*z,max:max,kind:g.kind};}catch(e){}
  return S;
}
function play5(S,t){at(t,function(){if(run.skip||!window.DigitSong)return;try{DigitSong.play(songNum(run.num),S.max?{max:S.max}:{});}catch(e){}});}
function flash(e){if(!run||run.skip)return;e.classList.remove('r5lit');void e.getBoundingClientRect();e.classList.add('r5lit');}
// s = the digits as text; onChar(i,lit) shows character i. Returns when the last one has come.
function follow(s,S,t,onChar){
  var j=0,last=t,skip0=/^\u2212?0\./.test(s)&&S.kind!=='whole',end=t;
  s.split('').forEach(function(c,i){
    var lit=false;
    if(/\d/.test(c)){if(skip0)skip0=false;else{lit=j<S.n;last=t+(lit?S.a[j]:S.a[S.n-1]+(j-S.n+1)*26);j++;}}
    at(last,function(){onChar(i,lit);});end=last;
  });
  return end;
}
function spans(host,s,col){return s.split('').map(function(c,i){var e=el('span','r5d',c);if(col)e.style.color=col(i);host.appendChild(e);return e;});}
// a decimal that stops, or a whole number
function dec5(host,s,S,t,stopsAt){
  var line=el('span','');host.appendChild(line);var sp=spans(line,s),wall=null,note=null;
  if(line.offsetWidth>host.clientWidth*0.96)line.style.fontSize=(host.clientWidth/line.offsetWidth*0.93)+'em';
  if(stopsAt){wall=el('span','stopwall');host.appendChild(wall);note=el('div','r4stops','stops');stopsAt.appendChild(note);vis(wall,false);vis(note,false);}
  sp.forEach(function(e){vis(e,false);});play5(S,t);
  var e=follow(s,S,t,function(i,lit){vis(sp[i],true);if(lit)flash(sp[i]);})+260;
  if(wall){at(e,function(){slam(wall);slam(note);});e+=240;}
  return e;
}
// a repeating decimal: note by note, off the right edge, then it all snaps back under the bar while the song fades
function rep5(host,q,S,t){
  host.innerHTML='<span class="r4run"></span>';
  var line=host.firstChild,lead=(q.neg?'\u2212':'')+q.ip+'.'+q.pre,fs=parseFloat(getComputedStyle(host).fontSize),L=q.block.length,i;
  var need=(lead.length+L)*0.61+0.2;if(need*fs>host.clientWidth){fs=host.clientWidth/need;line.style.fontSize=fs+'px';}
  var hd=el('span',''),sp=spans(hd,lead);line.appendChild(hd);
  var room=innerWidth-host.getBoundingClientRect().left,n=Math.max(3,Math.ceil((room/(fs*0.6)-lead.length)/L)+1),bl=[];
  for(i=0;i<n;i++){var b=el('span','blk'),d=el('span','');sp=sp.concat(spans(d,q.block));b.appendChild(d);b.appendChild(el('span','bar'));line.appendChild(b);bl.push(b);}
  sp.forEach(function(e){vis(e,false);});play5(S,t);
  var e=follow(lead+q.block.repeat(n),S,t,function(i,lit){vis(sp[i],true);var k=i-lead.length;if(k>=0&&k%L===0)bl[k/L].classList.add('lit');if(lit)flash(sp[i]);})+120;
  at(e,function(){var x=bl[0].offsetLeft;bl.forEach(function(b,i){if(!i)return;b.style.transition='transform 0.3s ease-in,opacity 0.3s ease-in';b.style.transform='translateX('+(x-b.offsetLeft)+'px)';b.style.opacity=0.15;});});e+=310;
  at(e,function(){for(var i=1;i<n;i++)bl[i].style.display='none';bl[0].classList.add('barred');bl[0].classList.remove('lit');});
  return e+420;
}
// √49: a square made of 49 unit squares, laid down row by row, then its side
function squarePic(host,cap,q){
  var n=Number(q.n),W=host.clientWidth,H=host.clientHeight,F='Space Mono, monospace',m=H*0.17,c=Math.min((H-m)/n,c0(n)),side=c*n,x=W/2-side/2+m*0.4,y=(H-m-side)/2,rows=[],svg=sv('svg',{viewBox:'0 0 '+W+' '+H},host),i,j;
  function c0(k){return k<3?H*0.3:H;}
  for(i=0;i<n;i++){var g=sv('g',{},svg);for(j=0;j<n;j++)sv('rect',{x:x+j*c,y:y+i*c,width:c,height:c,fill:REDFILL,stroke:'#ffd0d0','stroke-width':c<14?0.8:1.6},g);rows.push(g);vis(g,false);}
  var lab=sv('g',{},svg);
  sv('path',{d:'M'+(x-15)+' '+y+' h10 M'+(x-10)+' '+y+' V'+(y+side)+' M'+(x-15)+' '+(y+side)+' h10 M'+x+' '+(y+side+5)+' v10 M'+x+' '+(y+side+10)+' H'+(x+side)+' M'+(x+side)+' '+(y+side+5)+' v10',stroke:'#ffd700','stroke-width':3.5,fill:'none'},lab);
  sv('text',{x:x-22,y:y+side/2+m*0.24,'text-anchor':'end','font-size':m*0.72,'font-weight':700,fill:'#ffd700','font-family':F},lab,q.n.toString());
  sv('text',{x:x+side/2,y:y+side+10+m*0.72,'text-anchor':'middle','font-size':m*0.72,'font-weight':700,fill:'#ffd700','font-family':F},lab,q.n.toString());vis(lab,false);
  cap.innerHTML='<span>'+q.area+' unit square'+(n>1?'s':'')+'</span>';vis(cap,false);
  return{play:function(t){var st=Math.min(150,900/n);rows.forEach(function(g,i){at(t+i*st,function(){vis(g,true);});});t+=n*st+120;at(t,function(){vis(lab,true);slam(cap);});return t+450;}};
}
function perfect(n){var r=isqrt(big(n));return r*r===big(n);}
function pqLabels(a,b){return'<span class="r5pq">'+[a,b].map(function(n){return'<span class="'+(perfect(n)?'y':'n')+'">◀ '+(perfect(n)?'perfect square':'not a perfect square')+'</span>';}).join('')+'</span>';}
function fitRow(e){requestAnimationFrame(function(){var r=e.getBoundingClientRect(),w=Math.max(e.scrollWidth,e.lastElementChild.getBoundingClientRect().right-r.left),m=innerWidth*0.985-r.left;if(w>m){e.style.transformOrigin='0 50%';e.style.transform='scale('+m/w+')';}});} // √144/√100 is wider than √9/√16
function rat5(o,q,fast){
  var L=o.L,R=o.R,t,tall=q.type==='rootf',S=song5(fast?(q.block?1700:1200):4600);
  function frIn(html){var e=el('span','',html);e.style.cssText='display:inline-flex;align-items:center;';return e;}
  var fEl=frIn(fr4(q.n,q.d,'cu',q.neg)),slot=el('div','r4slot');
  function digits(host,tt){return q.block?rep5(host,q,S,tt):dec5(host,plainDec(q),S,tt,q.pre?o.R2:null);}
  function rootRow(){return'<span class="r5row">'+(rootHTML(q.shown)||esc(q.shown))+'</span>';}
  if(fast){
    if(tall){L.innerHTML='<span class="r5row" style="font-size:0.72em">'+(rootHTML(q.shown)||esc(q.shown))+'<span>=</span>'+fr4(q.n,q.d,'cu')+'</span>';slam(L.firstChild);}
    else{L.appendChild(fEl);slam(fEl);}
    if(q.type==='root'){R.appendChild(el('span','',esc(q.shown)+' =&nbsp;'));}
    vis(o.eq,false);at(210,function(){vis(o.eq,true);});
    var e=digits(R,210);if(q.type==='root'&&R.scrollWidth>R.clientWidth)R.style.fontSize='0.8em';
    if(q.block)run.hold=1100;
    return Math.max(stamp4(o,true,420,true),e);
  }
  var sqr=q.type==='root'&&!q.cube&&q.n>0n&&q.n<=20n,pic=(sqr?squarePic:makePic)(o.pic,o.cap,q);vis(o.eq,false);
  if(tall){ // √(9/16) = √9/√16 = 3/4, then its decimal
    var ab=q.of.split('/'),z=[],row=el('div','r5row');L.innerHTML=rootRow();L.firstChild.style.fontSize='0.82em';slam(L.firstChild);
    row.style.fontSize='0.72em';row.innerHTML='<span>'+fr4(rad(ab[0]),rad(ab[1]))+'</span>'+pqLabels(ab[0],ab[1])+'<span class="r5row"><span>=</span>'+fr4(q.n,q.d,'cu')+'</span>';R.appendChild(row);fitRow(row);z=[row.children[0],row.children[2],row.children[1]];
    z.forEach(function(e){vis(e,false);});
    at(750,function(){vis(o.eq,true);slam(z[0]);});at(1500,function(){slam(z[2]);});at(2500,function(){slam(z[1]);});
    var ck=el('div','r4stops',rootHTML(q.shown)?q.n+'/'+q.d+' × '+q.n+'/'+q.d+' = '+q.of:esc(q.shown.replace('√',''))+' = '+q.of);ck.style.color='#ffd700';vis(ck,false);
    t=pic.play(3100);
    var dl=el('div','r5row'),dh=el('div','');dl.style.cssText='width:100%;font-size:min(9vh,5.4vw);gap:0.3em;line-height:1.15;';dh.style.cssText='flex:1;position:relative;height:1.15em;display:flex;align-items:center;';
    dl.innerHTML='<span>=</span>';dl.appendChild(dh);o.R2.appendChild(ck);o.R2.appendChild(dl);vis(dl.firstChild,false);
    at(2850,function(){slam(ck);});at(t,function(){vis(dl.firstChild,true);});
    return stamp4(o,true,digits(dh,t+80)+60);
  }
  if(q.type==='frac'){
    var given=q.b!==q.d?frIn(fr4(q.a,q.b,'',q.neg)):fEl;L.appendChild(given);slam(given);t=300;
    if(given!==fEl){at(650,function(){given.replaceWith(fEl);slam(fEl);});t=900;}
    t=pic.play(t);var t0=t;t=digits(R,t0)+60; // the song waits for the decimal
    slot.style.position='absolute';R.appendChild(slot);at(t0-60,function(){slot.remove();vis(o.eq,true);});
    return stamp4(o,true,t);
  }
  if(sqr){ // √49: lay down 49 unit squares, read the side, and only then write 7 and 7/1
    var g0=el('span','',esc(q.shown)),fr=el('span','r5row','<span>=</span>'),ck0=el('div','r4stops',q.n+' × '+q.n+' = '+q.area);g0.style.fontSize='0.9em';ck0.style.color='#ffd700';
    L.appendChild(g0);slam(g0);fr.appendChild(fEl);fr.style.marginLeft='0.35em';vis(fr,false);vis(ck0,false);o.R2.appendChild(ck0);
    t=pic.play(500);at(t-250,function(){slam(ck0);});at(t,function(){vis(o.eq,true);});
    t=dec5(R,plainDec(q),S,t+80,null);R.appendChild(fr);at(t+250,function(){slam(fr);});
    return stamp4(o,true,t+700);
  }
  L.appendChild(slot);
  function fracIn(tt){at(tt,function(){slot.replaceWith(fEl);slam(fEl);vis(o.eq,true);});return tt+330;}
  if(q.type==='int'){t=dec5(R,plainDec(q),S,120,null);t=fracIn(Math.max(t,700));}
  else if(q.type==='root'){
    var g=el('span','',esc(q.shown)),h=el('span','','=');h.style.margin='0 0.3em';R.appendChild(g);R.appendChild(h);slam(g);vis(h,false);
    var nn=(q.inNeg?'\u2212':'')+q.n,chk=el('div','r4stops',q.cube?nn+' × '+nn+' × '+nn+' = '+(q.inNeg?'\u2212':'')+q.area:q.n+' × '+q.n+' = '+q.area);chk.style.color='#ffd700';vis(chk,false);o.R2.appendChild(chk);
    at(480,function(){vis(h,true);slam(chk);});t=dec5(R,plainDec(q),S,480,null);t=fracIn(Math.max(t,1150));
  }
  else if(q.type==='rep'){t=rep5(R,q,S,250);t=fracIn(t+50);}
  else{t=walk4(o,q,300,S);t=fracIn(t);}
  return stamp4(o,true,pic.play(t));
}
// an endless decimal, one digit a note, each a little smaller, off the edge of the screen
function run5(o,top,fs,s,col,S,t,also){
  var line=el('div','r4run');line.style.cssText='left:0;top:'+top+'px;font-size:'+fs+'px;display:flex;align-items:baseline;';o.R.appendChild(line);
  var room=innerWidth-o.R.getBoundingClientRect().left,w=0,k=0,n=0;while(n<s.length&&w<room+fs*0.4){w+=0.6*fs*Math.max(0.3,Math.pow(0.92,Math.max(0,n-6)));n++;}
  var sp=spans(line,s.slice(0,n),col);sp.forEach(function(e,i){e.style.fontSize=Math.max(0.3,Math.pow(0.92,Math.max(0,i-6)))+'em';vis(e,false);});
  play5(S,t);
  return follow(s.slice(0,n),S,t,function(i,lit){vis(sp[i],true);if(lit)flash(sp[i]);if(also)also(i);});
}
function place(s){var dot=s.indexOf('.');return function(i){return placeColor(i<=dot?0:i-dot);};}
function rootIrr(o,p,S){ // √(2/3) = √2/√3: is the 2 a perfect square? is the 3?
  var H=o.R.clientHeight,m=/(\d+)\/(\d+)/.exec(p.of||p.shown),row=el('div','r4run r5row');o.R.innerHTML='';
  row.style.cssText='left:0;top:'+H*0.02+'px;font-size:'+H*0.145+'px;';row.innerHTML='<span>'+(rootHTML(p.shown)||esc(p.shown))+'</span><span class="r5row"><span>=</span>'+fr4(rad(m[1]),rad(m[2]))+'</span>'+pqLabels(m[1],m[2]);o.R.appendChild(row);fitRow(row);
  var pq=row.lastChild,L=pq.children,rule=el('div','r4run','In lowest terms, both must<br>be perfect squares.');pq.style.fontSize='min(4.2vh,2.5vw)';
  rule.style.cssText='left:0;top:'+H*0.79+'px;line-height:1.2;font-family:Syne,sans-serif;font-weight:800;color:#ffd700;font-size:min('+H*0.075+'px,2.7vw);';o.R.appendChild(rule);
  [row.children[1],L[0],L[1],rule].forEach(function(e){vis(e,false);});slam(row.firstChild);
  at(750,function(){slam(row.children[1]);});at(1600,function(){slam(L[0]);});at(2300,function(){slam(L[1]);});at(3100,function(){slam(rule);});
  var e=run5(o,H*0.52,H*0.24,p.digits,place(p.digits),S,3900);noFrac(o,3900+S.ms*0.6,false);
  return stamp4(o,false,Math.max(e,3900+S.ms*0.85)+80);
}
var IRR5={
  // The square with area n. Its side is built digit by digit: the whole number first, then thinner and thinner slivers, never reaching the end.
  sqrtIrr:function(o,p,fast){
    var W=o.R.clientWidth,H=o.R.clientHeight,F='Space Mono, monospace',S=song5(fast?1700:6000),s=H*0.555,bw=W*0.955,sx=bw/2-s/2,sy=5,by=H*0.665,bh=H*0.115,dot=p.digits.indexOf('.'),k;
    o.R.innerHTML='<svg width="'+W+'" height="'+H+'" style="overflow:visible"></svg>';var svg=o.R.firstChild;
    var wedge=sv('path',{d:'M'+sx+' '+(sy+s)+' L0 '+by+' L'+bw+' '+by+' L'+(sx+s)+' '+(sy+s)+' Z',fill:'rgba(255,255,255,0.07)'},svg);
    var digs=[p.digits.slice(0,dot)].concat(p.digits.slice(dot+1).split('')),val=parseFloat(p.digits.slice(0,dot+9)),wd=[],sum=0;
    for(k=1;k<9;k++){var dv=+digs[k];wd[k]=dv?Math.max(s*dv/val/Math.pow(10,k),s*0.045*Math.pow(0.72,k-1)):0;sum+=wd[k];}wd[0]=s-sum; // true widths, but never too thin to see
    var g=sv('g',{},svg);sv('rect',{x:sx,y:sy,width:s,height:s,fill:'#191930',stroke:'#ff9f43','stroke-width':4},g);
    var La=[],c=0,B=sy+s;
    for(k=0;k<9;k++){var a=c,b=c+wd[k],q=sv('g',{},svg);c=b;La.push(q);if(!wd[k])continue;
      sv('path',{d:k?'M'+sx+' '+(B-a)+' V'+(B-b)+' H'+(sx+b)+' V'+B+' H'+(sx+a)+' V'+(B-a)+' Z':'M'+sx+' '+B+' V'+(B-b)+' H'+(sx+b)+' V'+B+' Z',fill:placeColor(k),'fill-opacity':k?0.8:0.42},q);
      sv('rect',{x:sx+a,y:B-1,width:Math.max(1,b-a),height:11,fill:placeColor(k)},q);}
    var tx=sv('g',{},svg);
    sv('text',{x:sx+s+26,y:sy+s*0.17,'font-size':s*0.13,'font-weight':800,fill:'#ffb35c','font-family':'Syne, sans-serif'},tx,'area'); // beside the square: 13 is all of it, not the blue part
    sv('text',{x:sx+s+24,y:sy+s*0.46,'font-size':s*0.27,'font-weight':700,fill:'#ffb35c','font-family':F},tx,p.n.toString());
    var rt=isqrt(big(p.n)),near=[0n,1n].map(function(k){return(rt+k)+' × '+(rt+k)+' = '+(rt+k)*(rt+k);});
    near.forEach(function(x,i){sv('text',{x:sx+s+26,y:sy+s*(0.83+i*0.13),'font-size':s*0.095,'font-weight':700,fill:'#c9c9e2','font-family':F},tx,x);});
    var sideG=sv('g',{},svg);
    sv('path',{d:'M'+(sx-26)+' '+sy+' h14 M'+(sx-19)+' '+sy+' V'+B+' M'+(sx-26)+' '+B+' h14',stroke:'#ffe600','stroke-width':5,fill:'none'},sideG);
    sv('text',{x:sx-38,y:sy+s/2+s*0.09,'text-anchor':'end','font-size':s*0.27,'font-weight':700,fill:'#ffe600','font-family':F},sideG,'√'+p.n);
    var bar=sv('g',{},svg);
    sv('text',{x:bw,y:by-H*0.02,'text-anchor':'end','font-size':Math.max(14,H*0.036),'font-weight':700,fill:'#c9c9e2','font-family':'Syne, sans-serif'},bar,'the side, zoomed in (not to scale)');
    sv('rect',{x:0,y:by,width:bw,height:bh,fill:'#191930',stroke:'#7d7da8','stroke-width':2},bar);
    sv('line',{x1:bw,x2:bw,y1:by-H*0.012,y2:by+bh+H*0.012,stroke:'#fff','stroke-width':3},bar);
    var RT=0.62,x=0,sl=[];
    for(k=0;k<16;k++){var w=bw*(1-RT)*Math.pow(RT,k),dk=digs[k],zero=/^0+$/.test(dk),e=sv('g',{},svg),fz=Math.min(bh*0.62,w*1.1/(k?1:dk.length*0.62));
      sv('rect',{x:x+(zero?1.5:0),y:by+(zero?1.5:0),width:Math.max(0.6,w-(zero?3:1)),height:bh-(zero?3:0),fill:zero?'none':placeColor(k),stroke:zero?placeColor(k):'none','stroke-width':2,'stroke-dasharray':zero?'5 4':'none'},e);
      if(w>17)sv('text',{x:x+w/2,y:by+bh*0.5+fz*0.34,'text-anchor':'middle','font-size':fz,'font-weight':700,fill:zero?placeColor(k):'#0c0c18','font-family':F},e,dk);
      sl.push(e);x+=w;}
    var all=[wedge,bar].concat(La,sl);all.concat([g,tx,sideG]).forEach(function(e){vis(e,false);});
    var t=fast?210:1250;
    if(fast){slam(g);vis(tx,true);slam(sideG);at(t,function(){vis(bar,true);vis(wedge,true);});}
    else{at(80,function(){slam(g);vis(tx,true);});at(560,function(){slam(sideG);});at(950,function(){vis(bar,true);vis(wedge,true);});}
    var e=run5(o,by+bh+H*0.012,H*0.178,p.digits,place(p.digits),S,t,function(i){
      if(i===dot)return;var k=i<dot?0:i-dot;if(i<dot-1)return; // the whole number once all its digits are there
      [La[k],sl[k]].forEach(function(z){if(z){vis(z,true);if(!run.skip)z.animate([{opacity:0.1},{opacity:1}],160);}});});
    noFrac(o,t+S.ms*0.6,fast);
    return fast?stamp4(o,false,420,true):stamp4(o,false,Math.max(e,t+S.ms*0.85)+80);
  },
  pi:function(o,p,fast){
    var H=o.R.clientHeight,tall=rootHTML(p.shown),name=el('div','r4run',(tall||esc(p.shown))+' ='),S=song5(fast?1700:6000);
    if((tall||p.of)&&!fast)return rootIrr(o,p,S);
    name.style.cssText='display:flex;align-items:center;gap:0.3em;top:'+H*(tall?0.05:0.13)+'px;color:#ff8fae;font-size:'+H*(tall?0.17:0.22)+'px';o.R.innerHTML='';o.R.appendChild(name);slam(name);
    var t=fast?210:550,e=run5(o,H*0.5,H*0.27,p.digits,place(p.digits),S,t);
    noFrac(o,t+S.ms*0.6,fast);
    return fast?stamp4(o,false,420,true):stamp4(o,false,Math.max(e,t+S.ms*0.85)+80);
  },
  pattern:function(o,p,fast){
    var W=o.R.clientWidth,H=o.R.clientHeight,row=el('div','rd3x-pat'),n=2,gs=[],sp=[],own=[],S=song5(fast?1700:6000);p.groups.forEach(function(g){n+=g.s.length;});
    row.style.cssText='left:0;top:'+H*0.2+'px;font-size:'+Math.min(H*0.17,W*0.97/(n*0.6+p.groups.length*0.28+0.9))+'px';
    var z=el('div','grp','<div class="gd"></div>');row.appendChild(z);sp=spans(z.firstChild,'0.');own=[-1,-1];
    p.groups.forEach(function(g,k){var e=el('div','grp','<div class="gd"></div><div class="br"></div><div class="gl">'+esc(g.label||'\u00a0')+'</div>');e.style.color=RAINBOW[(k*2)%RAINBOW.length];spans(e.firstChild,g.s).forEach(function(d,i){sp.push(d);own.push(i===g.s.length-1?k:-1);});gs.push(e);row.appendChild(e);});
    var ell=el('div','grp','<div class="gd ell">…</div>'),cap=el('div','r4run',esc(LINE_PAT));
    cap.style.cssText='left:0;width:'+W*0.94+'px;white-space:normal;top:'+H*0.6+'px;font-family:Syne,sans-serif;font-weight:800;font-size:'+Math.min(H*0.072,W*0.036)+'px;line-height:1.3;';
    row.appendChild(ell);o.R.innerHTML='';o.R.appendChild(row);o.R.appendChild(cap);
    var pf=parseFloat(row.style.fontSize);if(row.offsetWidth>W*0.95)row.style.fontSize=pf*W*0.95/row.offsetWidth+'px';
    sp.forEach(function(e){vis(e,false);});gs.forEach(function(e){vis(e.children[1],false);vis(e.children[2],false);});vis(ell,false);vis(cap,false);
    var t=fast?210:300,s='0.'+p.groups.map(function(g){return g.s;}).join('');play5(S,t);
    var e=follow(s,S,t,function(i,lit){vis(sp[i],true);if(lit)flash(sp[i]);if(own[i]>=0){var g=gs[own[i]];vis(g.children[1],true);vis(g.children[2],true);}})+120;
    at(e,function(){vis(ell,true);});
    if(fast){cap.remove();noFrac(o,0,true);return stamp4(o,false,420,true);}
    at(e+250,function(){slam(cap);});noFrac(o,e+1900,false);
    return stamp4(o,false,e+2400);
  },
  neither:function(o,p,fast){play5({max:0},fast?0:120);return IRR4.neither(o,p,fast);}
};

function stamp4(o,rational,t,fast){
  at(t,function(){
    if(rational==='neither'){var sn=o.stamp;sn.className='r4stamp r5nei';sn.textContent='NEITHER';vis(sn,true);sn.classList.add('r4stampin');return;}
    var s=o.stamp;s.className='r4stamp '+(rational?'rat':'irr');
    if(rational)s.textContent='RATIONAL';
    else s.innerHTML='IRRATIONAL'.split('').map(function(c,i){return '<span style="color:'+RAINBOW[i%RAINBOW.length]+';text-shadow:0 0 16px '+RAINBOW[i%RAINBOW.length]+'99">'+c+'</span>';}).join('');
    vis(s,true);s.classList.add('r4stampin');
  });
  if(!fast)at(t+200,function(){o.root.classList.remove('shake');void o.root.offsetWidth;o.root.classList.add('shake');});
  return t+(fast?540:1150);
}
function open4(num,kind,cont){
  abort();
  var p;try{p=plan4(num);}catch(e){console.warn('rd4 plan',e);cont&&cont();return;}
  var fast=kind==='fast',root=el('div','rd3x r4x'+(p.rational?'':' irrat'));root.id='rd3x';
  function add(cls,html){var e=el('div',cls,html);root.appendChild(e);return e;}
  var pill=add('r4pill','<span>'+esc(num.val&&!p.rational?'IRRATIONAL':num.answer==='irr-sqrt'&&/√|∛/.test(num.display)&&RD5?'NON-PERFECT ROOT':BIN4[num.answer]||'')+'</span>');pill.style.color=BIN_COLOR[num.answer]||'#fff';
  var o={root:root,L:add('r4L'),R:add('r4R')};
  if(p.rational){o.eq=add('r4eq','=');o.pic=add('r4pic');o.cap=add('r4cap');o.R2=add('r4R2');}
  var sw=add('r4stampwrap','<div class="r4stamp" style="visibility:hidden">\u00a0</div>');o.stamp=sw.firstChild;
  if(!fast)add('rd3x-skip',RD5?(kind==='miss'?'watch how it works':'click to see the whole picture'):'tap, click or press Space to skip');
  document.body.appendChild(root);
  if(fast)root.style.transition='none',root.classList.add('show');
  run={timers:[],cont:cont,root:root,num:num,kind:kind,plan:p,t0:Date.now()};
  var end=p.type==='work'?work5(o,p,fast):p.rational?(RD5?rat5:rat4)(o,p,fast):(RD5?IRR5:IRR4)[p.type](o,p,fast);run.end=end;
  if(!fast)requestAnimationFrame(function(){root.classList.add('show');});
  at(end,RD5?ready5:finish);
  root.addEventListener('click',function(e){e.stopPropagation();step5();});
  if(window.__rd3)window.__rd3.log.push({display:num.display,kind:kind,type:p.type,end:end});
}
if(RD4)open=open4;
// RD4: Home during an animation keeps what comes next (next number, popup, level-up) and does it when Play is pressed again.
var pend=null;
function gameHidden(){return document.getElementById('game-screen').classList.contains('hidden');}
function finish(){
  if(!run)return;var r=run;run=null;r.timers.forEach(clearTimeout);hush5();
  r.root.remove();
  if(window.__rd3)window.__rd3.log.push({closed:r.num.display,after:Date.now()-r.t0});
  if(r.cont)r.cont();
}
function abort(){if(!run)return;var r=run;run=null;r.timers.forEach(clearTimeout);hush5();r.root.remove();}
function hush5(){if(RD5&&window.DigitSong)DigitSong.stop();}
window.addEventListener('keydown',function(e){
  if(!run)return;
  e.preventDefault();e.stopImmediatePropagation();
  if((e.code==='Space'||e.key===' '||e.key==='Enter'||e.key==='Escape')&&!e.repeat)step5();
},true);
['keyup','keypress'].forEach(function(t){window.addEventListener(t,function(e){if(run){e.preventDefault();e.stopImmediatePropagation();}},true);});

window.RD3X={
  then:function(num,kind,cont){
    var tr=document.getElementById('training-ready');
    if(RD4){
      if(gameHidden()&&gameActive){pend=cont;return;}
      if(!kind&&!trainingMode)kind='fast';
    }
    if(!kind||!num||!gameActive||(tr&&tr.classList.contains('show')))return cont();
    open(num,kind,cont);
  }
};
// leaving the game mid-animation drops it (no continuation)
['goToSplash','restartGame'].forEach(function(f){var o=window[f];if(typeof o!=='function')return;window[f]=function(){if(RD4)pend=f==='goToSplash'&&run&&gameActive?run.cont:null;abort();return o.apply(this,arguments);};});
if(RD4){
  var oTrain=window.startTraining,oPlay=window.startGame;
  window.startTraining=function(){pend=null;return oTrain.apply(this,arguments);};
  window.startGame=function(){var r=oPlay.apply(this,arguments),c=pend;pend=null;if(c)c();return r;};
}

// ── TEST HELPERS: &explain=<display> plays one animation on Play; &explain=all plays the sample set; &training=1 opens Training ──
function findNum(q){
  var n=norm(q).replace(/^sqrt/i,'√').replace(/^pi$/i,'π');
  if(RD4){ // any whole number, decimal, fraction or √; a bar has to be typed to mean "repeats"
    var bar=/[\u0304\u0305]/.test(q);
    if(/^-?\d+\/0*[1-9]\d*$/.test(n)){var ab=n.replace('-','').split('/'),l=longDiv(ab[0],ab[1],3000);return{display:n.replace('-','\u2212'),dec:'',answer:big(ab[0])%big(ab[1])===0n?'whole':l.rep<0?'frac-term':'frac-rep'};}
    if(/^√\d+$/.test(n)){var sr=isqrt(big(n.slice(1)));return{display:n,dec:'',answer:sr*sr===big(n.slice(1))?'whole':'irr-sqrt'};}
    if(!bar&&!patternFor(n.replace(/\.+$/,''))&&/^-?\d*\.\d+$/.test(n))return{display:n.replace(/^(-?)\./,'$10.').replace('-','\u2212'),dec:n,answer:'frac-term'};
  }
  for(var i=0;i<BANK.length;i++){var d=norm(BANK[i].display);if(d===n||d.replace(/\.+$/,'')===n)return BANK[i];}
  var pt=patternFor(n.replace(/\.+$/,''));if(pt)for(i=0;i<BANK.length;i++)if(BANK[i].pattern&&patternFor(norm(BANK[i].display).replace(/\.+$/,''))===pt)return BANK[i];
  if(/^-?\d+$/.test(n))return{display:n.replace('-','\u2212'),dec:n,answer:'whole'};
  if(/^-?\d*\.\d+$/.test(n))return{display:n,dec:n,answer:'frac-term'};
  return null;
}
var SAMPLE=['7','√49','−5','0.625','0.04','3.125','0.7','5/8','7/4','1/3','1/7','0.142857̄','√13','π','2π','0.101001…','0.313113…','0.1221221…'];
function playList(list){var q=list.slice();(function nx(){if(!q.length)return;var n=findNum(q.shift());if(!n)return nx();open(n,RD4&&FAST?'fast':'test',function(){setTimeout(nx,250);});})();}
var exQ=P.get('explain');
if(exQ){
  var os=window.startGame,used=false;
  window.startGame=function(){var r=os.apply(this,arguments);
    if(!used){used=true;setTimeout(function(){playList(exQ==='all'?(RD4?['5/4'].concat(SAMPLE):SAMPLE):exQ.split(','));},500);}
    return r;};
}
if(P.get('training')==='1')setTimeout(function(){if(typeof startTraining==='function')startTraining();},300);

window.__rd3={log:[],decRoot:function(d){return decRoot(norm(d));},plan:RD4?plan4:planFor,open:function(){return open.apply(null,arguments);},rootHTML:rootHTML,decimalOf:function(n){return decimalOf(n);},songNum:function(n){return songNum(n);},valOf:valOf,finish:finish,patterns:PATTERNS,findNum:findNum,piFamily:piFamily,sqrtDigits:sqrtDigits,
  get running(){return run?{display:run.num.display,kind:run.kind,type:run.plan.type,end:run.end}:null;}};
})();
