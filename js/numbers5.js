/* NUMBERS FOR TIER 1 (?rd5=1): no roots yet. Patterns that grow (irrational) and decimals written with dots that repeat (rational),
   so that "strange dots" never gives the answer away. Used by the sorting levels, Fly and Meteors. The rules of the patterns are in js/explain.js. */
(function(){
'use strict';
function grow(f,n){var s='0.';for(var k=0;s.length<n;k++)s+=f(k);return s;}
function pat(d,f,n){return{display:d,dec:grow(f,n||28),cat:'irr-dec',answer:'irr-dec',tier:1,pattern:true};}
function rep(d,pre,r){var s=pre;while(s.length<14)s+=r;return{display:d,dec:s,cat:'frac-rep',answer:'frac-rep',tier:1,repeat:r};}
window.N5={
  pats:[
    pat('0.2020020002…',function(k){return'0'.repeat(k)+'2';}),
    pat('0.454554555…',function(k){return'4'+'5'.repeat(k+1);}),
    pat('0.24681012141618…',function(k){return String(2*k+2);}),
    pat('0.149162536496481…',function(k){return String((k+1)*(k+1));})],
  dots:[rep('0.333…','0.','3'),rep('0.121212…','0.','12'),rep('0.1666…','0.1','6'),rep('0.272727…','0.','27'),rep('0.101101101…','0.','101'),rep('0.202020…','0.','20'),rep('0.313131…','0.','31'),rep('0.456456456…','0.','456'),rep('2.666…','2.','6'),rep('0.58333…','0.58','3'),rep('0.142857142857…','0.','142857')]
};
})();
