/* RD3 "say it" animations after a sort + bigger bin words. Only with ?rd3=1 (default off: this file does nothing).
   Hooks in index.html call rd3Then(kind, cont): without RD3X it just runs cont() straight away.
   kind: 'miss' (every mistake), 'learn' (correct sort in a bin with no crown yet), 'train' (Training, every sort), '' (no animation).
   All fraction / GCD / digit work is exact (BigInt), never floating point. */
(function(){
'use strict';
var P=new URLSearchParams(location.search);
if(P.get('rd3')!=='1')return;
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
  '0.1221221':{groups:6,group:function(k){return k===0?'1':'22'+'1'.repeat(k);},label:function(k){return k===0?'':k+' one'+(k>1?'s':'');}}
};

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
  var key=disp.replace(/\.+$/,'');
  if(num.pattern&&PATTERNS[key]){var R2=PATTERNS[key],gs=[];for(var q=0;q<R2.groups;q++)gs.push({s:R2.group(q),label:R2.label(q)});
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
function at(ms,fn){if(!run)return;var r=run;r.timers.push(setTimeout(function(){if(run===r)fn();},ms));}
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
function finish(){
  if(!run)return;var r=run;run=null;r.timers.forEach(clearTimeout);
  r.root.remove();
  if(window.__rd3)window.__rd3.log.push({closed:r.num.display,after:Date.now()-r.t0});
  if(r.cont)r.cont();
}
function abort(){if(!run)return;var r=run;run=null;r.timers.forEach(clearTimeout);r.root.remove();}
window.addEventListener('keydown',function(e){
  if(!run)return;
  e.preventDefault();e.stopImmediatePropagation();
  if((e.code==='Space'||e.key===' '||e.key==='Enter'||e.key==='Escape')&&!e.repeat)finish();
},true);
['keyup','keypress'].forEach(function(t){window.addEventListener(t,function(e){if(run){e.preventDefault();e.stopImmediatePropagation();}},true);});

window.RD3X={
  then:function(num,kind,cont){
    var tr=document.getElementById('training-ready');
    if(!kind||!num||!gameActive||(tr&&tr.classList.contains('show')))return cont();
    open(num,kind,cont);
  }
};
// leaving the game mid-animation drops it (no continuation)
['goToSplash','restartGame'].forEach(function(f){var o=window[f];if(typeof o!=='function')return;window[f]=function(){abort();return o.apply(this,arguments);};});

// ── TEST HELPERS: &explain=<display> plays one animation on Play; &explain=all plays the sample set; &training=1 opens Training ──
function findNum(q){
  var n=norm(q).replace(/^sqrt/i,'√').replace(/^pi$/i,'π');
  for(var i=0;i<BANK.length;i++){var d=norm(BANK[i].display);if(d===n||d.replace(/\.+$/,'')===n)return BANK[i];}
  if(/^-?\d+$/.test(n))return{display:n.replace('-','\u2212'),dec:n,answer:'whole'};
  if(/^-?\d*\.\d+$/.test(n))return{display:n,dec:n,answer:'frac-term'};
  return null;
}
var SAMPLE=['7','√49','−5','0.625','0.04','3.125','0.7','5/8','7/4','1/3','1/7','0.142857̄','√13','π','2π','0.101001…','0.313113…','0.1221221…'];
function playList(list){var q=list.slice();(function nx(){if(!q.length)return;var n=findNum(q.shift());if(!n)return nx();open(n,'test',function(){setTimeout(nx,250);});})();}
var exQ=P.get('explain');
if(exQ){
  var os=window.startGame,used=false;
  window.startGame=function(){var r=os.apply(this,arguments);
    if(!used){used=true;setTimeout(function(){playList(exQ==='all'?SAMPLE:exQ.split(','));},500);}
    return r;};
}
if(P.get('training')==='1')setTimeout(function(){if(typeof startTraining==='function')startTraining();},300);

window.__rd3={log:[],plan:planFor,open:open,finish:finish,patterns:PATTERNS,findNum:findNum,piFamily:piFamily,sqrtDigits:sqrtDigits,
  get running(){return run?{display:run.num.display,kind:run.kind,type:run.plan.type,end:run.end}:null;}};
})();
