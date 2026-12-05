// @ts-nocheck
/* Financial Derivatives exam practice: generated tasks by family (bounds, parity, strategies, binomial trees,
   Black-Scholes, Greeks, hedging, payoffs, futures, theory, problem-set originals) with practice, cycle and mock
   modes, a cheat sheet, statistics and settings. Ported from the standalone HTML app; the generators below are kept
   as they were, `mount` renders the app into a shadow root in the site's design (see ./style.ts). Statistics and
   settings stay in this browser (localStorage). */
import { EXTRA_CSS } from '../../../lib/extra';
import { CSS } from './style';

/* =========================================================
   Math
   ========================================================= */
const KEY='fd_exam_practice_v1';
function npdf(x){return Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);}
function N(x){const t=1/(1+0.2316419*Math.abs(x));const d=0.3989422804014327*Math.exp(-x*x/2);const p=d*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>=0?1-p:p;}
function BS(S,X,T,r,s,q){q=q||0;const sq=Math.sqrt(T),d1=(Math.log(S/X)+(r-q+s*s/2)*T)/(s*sq),d2=d1-s*sq,eq=Math.exp(-q*T),er=Math.exp(-r*T),nd=npdf(d1);
 return {d1,d2,Nd1:N(d1),Nd2:N(d2),c:S*eq*N(d1)-X*er*N(d2),p:X*er*N(-d2)-S*eq*N(-d1),dc:eq*N(d1),dp:eq*(N(d1)-1),g:eq*nd/(S*s*sq),
  tc:-S*eq*nd*s/(2*sq)+q*S*eq*N(d1)-r*X*er*N(d2),tp:-S*eq*nd*s/(2*sq)-q*S*eq*N(-d1)+r*X*er*N(-d2),vega:S*eq*nd*sq};}
function tree(S,X,T,r,s,o){o=o||{};const n=o.n||2,q=o.q||0,put=!!o.put,amer=!!o.amer;const dt=T/n,u=o.u||Math.exp(s*Math.sqrt(dt)),d=o.d||1/u,a=Math.exp((r-q)*dt),p=(a-d)/(u-d),disc=Math.exp(-r*dt);
 const st=[],v=[],ex=[];for(let i=0;i<=n;i++){st[i]=[];for(let j=0;j<=i;j++)st[i][j]=S*Math.pow(u,i-j)*Math.pow(d,j);}
 const pay=x=>put?Math.max(X-x,0):Math.max(x-X,0);v[n]=st[n].map(pay);ex[n]=st[n].map(()=>false);
 for(let i=n-1;i>=0;i--){v[i]=[];ex[i]=[];for(let j=0;j<=i;j++){const cont=disc*(p*v[i+1][j]+(1-p)*v[i+1][j+1]),iv=pay(st[i][j]);if(amer&&iv>cont+1e-12){v[i][j]=iv;ex[i][j]=true;}else{v[i][j]=cont;ex[i][j]=false;}}}
 const delta=(i,j)=>(v[i+1][j]-v[i+1][j+1])/(st[i+1][j]-st[i+1][j+1]);
 return {n,dt,u,d,a,p,disc,st,v,ex,delta};}
function round(x,dp){const f=Math.pow(10,dp);return Math.round(x*f)/f;}
const R={u:(a,b)=>a+Math.random()*(b-a),r:(a,b,dp)=>round(a+Math.random()*(b-a),dp),i:(a,b)=>Math.floor(a+Math.random()*(b-a+1)),pick:a=>a[Math.floor(Math.random()*a.length)],
 shuffle:a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=a[i];a[i]=a[j];a[j]=t;}return a;},sgn:()=>Math.random()<0.5?-1:1};
function fmt(x,dp){if(dp==null)dp=2;if(!isFinite(x))return '–';const r=round(x,dp);const s=Math.abs(r).toLocaleString('en-US',{minimumFractionDigits:dp,maximumFractionDigits:dp});return (r<0?'−':'')+s;}
function fmtp(x,dp){return fmt(x*100,dp==null?2:dp)+' %';}

/* ---------- input parsing & tolerance (fixed rules) ---------- */
function parseNum(raw){
 let s=String(raw||'').trim().replace(/[−–]/g,'-').replace(/[€%\s ']|thousand|days|years|x$/gi,'');
 if(!s)return NaN;
 let neg=false;const m=s.match(/^\((.*)\)$/);if(m){neg=true;s=m[1];}
 const nc=(s.match(/,/g)||[]).length,nd=(s.match(/\./g)||[]).length;
 if(nc&&nd){if(s.lastIndexOf(',')>s.lastIndexOf('.'))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');}
 else if(nc)s=nc===1?s.replace(',','.'):s.replace(/,/g,'');
 else if(nd>1)s=s.replace(/\./g,'');
 if(!/^-?(\d+\.?\d*|\.\d+)$/.test(s))return NaN;
 const x=parseFloat(s);return neg?-Math.abs(x):x;
}
function isOk(ans,unit,x){
 if(!isFinite(x))return false;
 const TOL=0.02;const tol=Math.max(TOL*Math.abs(ans),unit==='pct'?0.05:unit==='g'?0.0011:0.011);
 const hit=y=>Math.abs(y-ans)<=tol;
 if(hit(x))return true;
 if(unit==='pct'&&Math.abs(x)<=1.5&&hit(x*100))return true;
 return false;
}

/* =========================================================
   Helpers for task HTML
   ========================================================= */
const CO=['Lusoterra Energia','Atlântico Telecom','Tagus Retail','Nordvik Shipping','Helvetia Pharma','Baltica Steel','Ibérica Foods','Rheinwerk','Aurora Mobility','Douro Holdings','Minho Tech','Alpina Chemicals','Sado Logistics','Corvo Airlines','Estrela Media'];
const IDX=['EuroStoxx-50','PSI-20','DAX','CAC-40','IBEX-35','FTSE-100'];
const FR=(a,b)=>`<span class="frac"><span>${a}</span><span>${b}</span></span>`;
function info(rows){return '<table class="tbl info"><tbody>'+rows.map(r=>`<tr><th>${r[0]}</th><td class="n">${r[1]}</td></tr>`).join('')+'</tbody></table>';}
function grid(head,rows){return '<table class="tbl"><thead><tr>'+head.map((h,i)=>`<th${i?' class="n"':''}>${h}</th>`).join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((c,i)=>`<td${i?' class="n"':''}>${c}</td>`).join('')+'</tr>').join('')+'</tbody></table>';}
function setT(P){if(P.T==null)P.T=P.days!=null?P.days/365:P.weeks!=null?P.weeks/52:P.Tm/12;return P;}
function tstr(P){return P.days!=null?P.days+' days':P.weeks!=null?P.weeks+(P.weeks>1?' weeks':' week'):P.Tm+(P.Tm>1?' months':' month');}
function tconv(P){return P.days!=null?`T = ${P.days}/365`:P.weeks!=null?`T = ${P.weeks}/52`:`T = ${P.Tm}/12`;}
const rr=x=>fmt(x*100,2)+' %';
const num=(q,ans,unit,dp)=>({k:'num',q,ans,unit:unit||'eur',dp});
const mc=(q,opts,correct)=>({k:'mc',q,opts,correct});
const pos=(q,rows)=>({k:'pos',q,rows});
function draw(base,fx,valid){let P;for(let a=0;a<3000;a++){P=Object.assign(base(),fx||{});setT(P);if(!valid||valid(P))return P;}return P;}
function pickStrike(S,f,step){step=step||(S<15?0.5:S<40?1:S<150?5:S<1000?10:50);return Math.max(step,Math.round(S*f/step)*step);}
const HINT_EUR='Enter amounts in € (comma or point as decimal separator). Continuous compounding, T in years.';

function treeHTML(t,lab,showDelta){
 const n=t.n;let h='';
 for(let i=0;i<=n;i++)h+=`<div class="th" style="grid-row:1;grid-column:${i+1}">t = ${i}·Δt</div>`;
 for(let i=0;i<=n;i++)for(let j=0;j<=i;j++){
  const row=n-i+2*j+2,col=i+1;
  h+=`<div class="node" style="grid-row:${row};grid-column:${col}">S = ${fmt(t.st[i][j],2)}<br>${lab} = ${fmt(t.v[i][j],4)}`+(showDelta&&i<n?`<br>Δ = ${fmt(t.delta(i,j),4)}`:'')+(t.ex[i]&&t.ex[i][j]&&i<n?'<br><i>exercise early</i>':'')+'</div>';
 }
 return `<div class="tree" style="grid-template-columns:repeat(${n+1},minmax(0,1fr))">${h}</div>`;
}

/* payoff legs: {t:'C'|'P'|'S', K, q, prem} */
function legPay(l,x){return l.t==='C'?Math.max(x-l.K,0):l.t==='P'?Math.max(l.K-x,0):x;}
function payAt(legs,x){return legs.reduce((s,l)=>s+l.q*legPay(l,x),0);}
function slopeAt(legs,x){return legs.reduce((s,l)=>s+l.q*(l.t==='C'?(x>l.K?1:0):l.t==='P'?(x<l.K?-1:0):1),0);}
function kinks(legs){return [...new Set(legs.filter(l=>l.t!=='S').map(l=>l.K))].sort((a,b)=>a-b);}
function costOf(legs){return legs.reduce((s,l)=>s+l.q*l.prem,0);}
function breakEvens(legs,cost){
 const ks=kinks(legs),hi=ks[ks.length-1]*10,xs=[0,...ks,hi],f=x=>payAt(legs,x)-cost,out=[];
 for(let i=0;i<xs.length-1;i++){const y1=f(xs[i]),y2=f(xs[i+1]);
  if(Math.abs(y1)<1e-9&&Math.abs(y2)<1e-9)continue;
  if(Math.abs(y1)<1e-9){if(!out.some(z=>Math.abs(z-xs[i])<1e-9))out.push(xs[i]);continue;}
  if(y1*y2<0)out.push(xs[i]+(-y1)*(xs[i+1]-xs[i])/(y2-y1));}
 return out;
}
function legName(l){return l.t==='S'?'Share':(l.t==='C'?'Call':'Put')+' X = '+fmt(l.K,l.K%1?2:0);}
function plotSVG(legs,cost,title){
 const ks=kinks(legs),lo=Math.max(0,ks[0]-(ks[ks.length-1]-ks[0]+ks[0]*0.25)),hi=ks[ks.length-1]+(ks[ks.length-1]-ks[0]+ks[0]*0.25);
 const xs=[lo,...ks.filter(k=>k>lo&&k<hi),hi];const f=x=>payAt(legs,x)-cost;const ys=xs.map(f);
 let ymin=Math.min(0,...ys),ymax=Math.max(0,...ys);if(ymax-ymin<1e-9){ymax+=1;ymin-=1;}const pad=(ymax-ymin)*0.12;ymin-=pad;ymax+=pad;
 const W=800,H=320,L=60,Rr=20,T=20,B=40;const X=x=>L+(x-lo)/(hi-lo)*(W-L-Rr),Y=y=>T+(ymax-y)/(ymax-ymin)*(H-T-B);
 let s=`<svg class="plot" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Georgia,serif" font-size="13">`;
 s+=`<line x1="${L}" y1="${Y(0)}" x2="${W-Rr}" y2="${Y(0)}" stroke="#111" stroke-width="1"/><line x1="${L}" y1="${T}" x2="${L}" y2="${H-B}" stroke="#111"/>`;
 ks.forEach(k=>{s+=`<line x1="${X(k)}" y1="${T}" x2="${X(k)}" y2="${H-B}" stroke="#d6d6d6" stroke-dasharray="3 3"/><text x="${X(k)}" y="${H-B+16}" text-anchor="middle" fill="#5f5f5f">${fmt(k,k%1?2:0)}</text>`;});
 [ymin+pad,0,ymax-pad].forEach(v=>{s+=`<text x="${L-6}" y="${Y(v)+4}" text-anchor="end" fill="#5f5f5f">${fmt(v,2)}</text>`;});
 s+=`<polyline fill="none" stroke="#111" stroke-width="2" points="${xs.map((x,i)=>X(x)+','+Y(ys[i])).join(' ')}"/>`;
 xs.slice(1,-1).forEach((x,i)=>{s+=`<circle cx="${X(x)}" cy="${Y(ys[i+1])}" r="3.5" fill="#111"/><text x="${X(x)+6}" y="${Y(ys[i+1])-8}" fill="#111">${fmt(ys[i+1],2)}</text>`;});
 s+=`<text x="${W-Rr}" y="${H-6}" text-anchor="end" fill="#5f5f5f">S<tspan font-size="10" dy="3">T</tspan></text><text x="${L+6}" y="${T+10}" fill="#5f5f5f">${title||(cost?'profit':'payoff')}</text></svg>`;
 return s;
}

/* =========================================================
   Generators: return {title, text, parts, sol, extra, hint}
   ========================================================= */
const GEN={};

/* ---------- Bounds ---------- */
GEN['bounds.call']=fx=>{
 const P=draw(()=>{const S=R.r(20,150,2),arb=Math.random()<0.35;return {name:R.pick(CO),S,days:R.pick([11,30,45,60,90,100,120,182]),r:R.r(0.02,0.065,4),sig:R.r(0.2,0.5,2),arb,X:pickStrike(S,R.u(arb?0.72:0.82,arb?0.9:1.18))};},fx,P=>{
  P.PVX=P.X*Math.exp(-P.r*P.T);P.LB=Math.max(P.S-P.PVX,0);
  if(P.c==null){if(P.arb){if(P.LB<1)return false;P.c=round(P.LB-R.u(0.05,Math.min(0.6,P.LB*0.3)),2);}else P.c=round(BS(P.S,P.X,P.T,P.r,P.sig).c,2);}
  return P.c>=0.02;});
 const IV=Math.max(P.S-P.X,0),TV=P.c-IV,corr=P.c<P.LB-1e-9?1:P.c>P.S?2:0;
 const opts=['No arbitrage: the price lies within the bounds','Buy the call, short-sell the share, invest X·e<sup>−rT</sup> at r','Sell the call and buy the share','Sell the call, short-sell the share, borrow X·e<sup>−rT</sup>'];
 const kind=P.amer?'American call (no dividends, so the same bounds as a European call)':'European call';
 return {title:P.amer?'American call: bounds':'European call: bounds',
  text:`<p>${P.name} pays no dividends during the life of the option. An ${kind} on one share trades at € ${fmt(P.c,P.c<1?4:2)}.</p>`+info([['Share price S','€ '+fmt(P.S,3)],['Strike X','€ '+fmt(P.X,2)],['Maturity',tstr(P)],['Risk-free rate r (cont.)',rr(P.r)]]),
  parts:[num('Intrinsic value',IV),num('Time value',TV),num('Lower bound',P.LB),num('Upper bound',P.S),mc('Is there an arbitrage opportunity? How do you exploit it?',opts,corr)],
  sol:[`IV = max(S − X, 0) = max(${fmt(P.S,3)} − ${fmt(P.X)}, 0) = ${fmt(IV,4)}`,`TV = c − IV = ${fmt(P.c,4)} − ${fmt(IV,4)} = ${fmt(TV,4)}`,
   `${tconv(P)} = ${fmt(P.T,5)}; X·e<sup>−rT</sup> = ${fmt(P.X)}·e<sup>−${fmt(P.r,4)}·${fmt(P.T,5)}</sup> = ${fmt(P.PVX,4)}`,
   `Lower bound = max(S − X·e<sup>−rT</sup>, 0) = ${fmt(P.LB,4)}`,`Upper bound = S = ${fmt(P.S,3)}`,
   corr===1?`c = ${fmt(P.c,4)} < ${fmt(P.LB,4)}: buy the call, short the share (+S), invest X·e<sup>−rT</sup>. Profit today = ${fmt(P.LB-P.c,4)} per option; at T you also keep max(X − S<sub>T</sub>, 0) ≥ 0.`:
   corr===2?`c > S: sell the call, buy the share: riskless profit c − S today.`:`Lower bound ≤ c ≤ upper bound, so there is no arbitrage.`],
  hint:HINT_EUR+' Days/365.'};
};
GEN['bounds.put']=fx=>{
 const P=draw(()=>{const S=R.r(15,120,2),m=Math.random(),deep=m<0.4,arb=m>=0.4&&m<0.65;
  return {name:R.pick(CO),S,days:R.pick(deep?[90,120,182,270,365]:[30,45,60,90,120,182]),r:R.r(deep?0.04:0.02,deep?0.09:0.06,4),sig:R.r(deep?0.15:0.2,deep?0.3:0.5,2),deep,arb,X:pickStrike(S,deep?R.u(1.3,1.7):arb?R.u(1.12,1.4):R.u(0.85,1.2))};},fx,P=>{
  P.PVX=P.X*Math.exp(-P.r*P.T);P.LB=Math.max(P.PVX-P.S,0);
  if(P.p==null){if(P.arb){if(P.LB<0.8)return false;P.p=round(P.LB-R.u(0.05,Math.min(0.5,P.LB*0.3)),2);}else P.p=round(BS(P.S,P.X,P.T,P.r,P.sig).p,2);}
  return P.p>=0.02;});
 const IV=Math.max(P.X-P.S,0),TV=P.p-IV,corr=P.p<P.LB-1e-9?1:P.p>P.PVX+1e-9?2:0;
 const opts=['No arbitrage: the price lies within the bounds','Buy the put, buy the share, borrow X·e<sup>−rT</sup>','Sell the put and invest X·e<sup>−rT</sup>','Buy the put, short-sell the share, invest X·e<sup>−rT</sup>'];
 return {title:'European put: bounds & time value',
  text:`<p>${P.name} pays no dividends during the life of the option. A <b>European</b> put on one share trades at € ${fmt(P.p,P.p<1?4:2)}.</p>`+info([['Share price S','€ '+fmt(P.S,3)],['Strike X','€ '+fmt(P.X,2)],['Maturity',tstr(P)],['Risk-free rate r (cont.)',rr(P.r)]]),
  parts:[num('Intrinsic value',IV),num('Time value (can be negative)',TV),num('Lower bound',P.LB),num('Upper bound',P.PVX),mc('Is there an arbitrage opportunity? How do you exploit it?',opts,corr)],
  sol:[`IV = max(X − S, 0) = ${fmt(IV,4)}`,`TV = p − IV = ${fmt(P.p,4)} − ${fmt(IV,4)} = ${fmt(TV,4)}`+(TV<0?' → <b>negative</b>: a deep ITM European put cannot be exercised early, so it can be worth less than X − S (its value moves towards X·e<sup>−rT</sup> − S).':''),
   `X·e<sup>−rT</sup> = ${fmt(P.X)}·e<sup>−${fmt(P.r,4)}·${fmt(P.T,5)}</sup> = ${fmt(P.PVX,4)}`,`Lower bound = max(X·e<sup>−rT</sup> − S, 0) = ${fmt(P.LB,4)}`,`Upper bound (European) = X·e<sup>−rT</sup> = ${fmt(P.PVX,4)} (American: X)`,
   corr===1?`p < lower bound: buy the put (−p), buy the share (−S), borrow X·e<sup>−rT</sup>. Profit today = ${fmt(P.LB-P.p,4)}; at T, max(S<sub>T</sub>, X) − X ≥ 0.`:corr===2?'p > X·e<sup>−rT</sup>: sell the put, invest the proceeds.':'No arbitrage.'],
  hint:HINT_EUR+' Days/365.'};
};
GEN['bounds.amput']=fx=>{
 const P=draw(()=>{const S=R.r(10,80,2);return {name:R.pick(CO),S,X:pickStrike(S,R.u(1.15,1.6)),Tm:R.pick([2,3,6]),r:R.r(0.02,0.06,4),below:Math.random()<0.55};},fx,P=>{
  const IV=P.X-P.S;if(IV<=0.5)return false;if(P.P==null)P.P=round(P.below?IV-R.u(0.05,Math.min(0.8,IV*0.15)):IV+R.u(0.05,1),2);return P.P>0;});
 const IV=Math.max(P.X-P.S,0),TV=P.P-IV,prof=Math.max(IV-P.P,0),corr=P.P<IV-1e-9?1:0;
 const opts=['No arbitrage: the put is worth at least its exercise value','Buy the put and the share, exercise the put immediately','Sell the put and short-sell the share','Buy the put and invest X at r until maturity'];
 return {title:'American put below intrinsic value?',
  text:`<p>An <b>American</b> put on ${P.name} (no dividends) trades at € ${fmt(P.P,2)}.</p>`+info([['Share price S','€ '+fmt(P.S,2)],['Strike X','€ '+fmt(P.X,2)],['Maturity',tstr(P)],['r (cont.)',rr(P.r)]]),
  parts:[num('Intrinsic value',IV),num('Time value',TV),num('Riskless profit per put from immediate exercise (0 if none)',prof),mc('What should you do?',opts,corr)],
  sol:[`IV = X − S = ${fmt(IV,4)}; TV = P − IV = ${fmt(TV,4)}`,`American put: P ≥ X − S must hold (it can be exercised now).`,corr?`P < X − S: buy the put (−P) and the share (−S), exercise immediately (+X): profit = X − S − P = ${fmt(prof,4)}.`:'P ≥ X − S: no arbitrage. The time value of an American option is never negative.'],
  hint:HINT_EUR};
};
GEN['bounds.div']=fx=>{
 const P=draw(()=>{const S=R.r(20,120,2),Tm=R.pick([3,4,6,9]);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.8,1.2)),Tm,r:R.r(0.02,0.07,4),D:R.r(0.5,Math.min(3,S*0.05),2),tDm:R.i(1,Tm-1)};},fx);
 const PVD=P.D*Math.exp(-P.r*P.tDm/12),PVX=P.X*Math.exp(-P.r*P.T),lbc=Math.max(P.S-PVD-PVX,0),lbp=Math.max(PVD+PVX-P.S,0);
 return {title:'Bounds with a known dividend',
  text:`<p>${P.name} will pay a dividend of € ${fmt(P.D)} per share in ${P.tDm} month${P.tDm>1?'s':''}. Consider European options with maturity ${tstr(P)}.</p>`+info([['S','€ '+fmt(P.S)],['X','€ '+fmt(P.X)],['T',tstr(P)],['r (cont.)',rr(P.r)]]),
  parts:[num('Present value of the dividend D',PVD),num('Lower bound of the European call',lbc),num('Lower bound of the European put',lbp),num('Upper bound of the European put',PVX)],
  sol:[`D = ${fmt(P.D)}·e<sup>−${fmt(P.r,4)}·${P.tDm}/12</sup> = ${fmt(PVD,4)}`,`X·e<sup>−rT</sup> = ${fmt(PVX,4)}`,`Call: c ≥ max(S − D − X·e<sup>−rT</sup>, 0) = ${fmt(lbc,4)}`,`Put: p ≥ max(D + X·e<sup>−rT</sup> − S, 0) = ${fmt(lbp,4)}`,`Put upper bound X·e<sup>−rT</sup> = ${fmt(PVX,4)} (call upper bound: S)`],
  hint:HINT_EUR+' D = present value of dividends.'};
};

/* ---------- Put-call parity ---------- */
GEN['pcp.nodiv']=fx=>{
 const P=draw(()=>{const S=R.r(10,150,2);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.85,1.15)),Tm:R.pick([1,2,3,6,9,12]),r:R.r(0.01,0.07,4),sig:R.r(0.15,0.5,2),giveCall:Math.random()<0.5};},fx,P=>{const b=BS(P.S,P.X,P.T,P.r,P.sig);if(P.c==null)P.c=round(b.c,3);if(P.p==null)P.p=round(b.p,3);return P.c>0.02&&P.p>0.02;});
 const PVX=P.X*Math.exp(-P.r*P.T),ans=P.giveCall?P.c-P.S+PVX:P.p+P.S-PVX;
 return {title:'Put-call parity (no income)',
  text:`<p>European options on ${P.name} (no dividends). The ${P.giveCall?'call':'put'} trades at € ${fmt(P.giveCall?P.c:P.p,3)}.</p>`+info([['S','€ '+fmt(P.S)],['X','€ '+fmt(P.X)],['T',tstr(P)],['r (cont.)',rr(P.r)]]),
  parts:[num('X·e<sup>−rT</sup>',PVX),num(`No-arbitrage price of the ${P.giveCall?'put':'call'}`,ans)],
  sol:[`X·e<sup>−rT</sup> = ${fmt(PVX,4)}`,`c + X·e<sup>−rT</sup> = p + S`,P.giveCall?`p = c − S + X·e<sup>−rT</sup> = ${fmt(P.c,3)} − ${fmt(P.S)} + ${fmt(PVX,4)} = ${fmt(ans,4)}`:`c = p + S − X·e<sup>−rT</sup> = ${fmt(ans,4)}`],hint:HINT_EUR};
};
GEN['pcp.div']=fx=>{
 const P=draw(()=>{const S=R.r(15,120,2),Tm=R.pick([3,4,6,9,12]);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.85,1.15)),Tm,r:R.r(0.01,0.07,4),sig:R.r(0.15,0.5,2),D:R.r(0.3,Math.min(3,S*0.05),2),tDm:R.i(1,Tm-1),giveCall:Math.random()<0.5};},fx,P=>{
  P.PVD=P.D*Math.exp(-P.r*P.tDm/12);const b=BS(P.S-P.PVD,P.X,P.T,P.r,P.sig);if(P.c==null)P.c=round(b.c,3);if(P.p==null)P.p=round(b.p,3);return P.c>0.02&&P.p>0.02;});
 const PVX=P.X*Math.exp(-P.r*P.T),ans=P.giveCall?P.c-P.S+P.PVD+PVX:P.p+P.S-P.PVD-PVX;
 return {title:'Put-call parity with a dividend',
  text:`<p>${P.name} pays a dividend of € ${fmt(P.D)} in ${P.tDm} month${P.tDm>1?'s':''}. A European ${P.giveCall?'call':'put'} (maturity ${tstr(P)}) trades at € ${fmt(P.giveCall?P.c:P.p,3)}.</p>`+info([['S','€ '+fmt(P.S)],['X','€ '+fmt(P.X)],['T',tstr(P)],['r (cont.)',rr(P.r)]]),
  parts:[num('Present value of the dividend D',P.PVD),num(`No-arbitrage price of the ${P.giveCall?'put':'call'}`,ans)],
  sol:[`D = ${fmt(P.D)}·e<sup>−r·${P.tDm}/12</sup> = ${fmt(P.PVD,4)}`,`c + D + X·e<sup>−rT</sup> = p + S`,P.giveCall?`p = c + D + X·e<sup>−rT</sup> − S = ${fmt(ans,4)}`:`c = p + S − D − X·e<sup>−rT</sup> = ${fmt(ans,4)}`],hint:HINT_EUR};
};
GEN['pcp.yield']=fx=>{
 const P=draw(()=>{const S=R.i(20,90)*100;return {name:R.pick(IDX),S,X:pickStrike(S,R.u(0.92,1.08)),Tm:R.pick([1,2,3,6,12]),r:R.r(0.01,0.06,4),q:R.r(0.01,0.04,4),sig:R.r(0.15,0.35,2),giveCall:Math.random()<0.5};},fx,P=>{const b=BS(P.S,P.X,P.T,P.r,P.sig,P.q);if(P.c==null)P.c=round(b.c,2);if(P.p==null)P.p=round(b.p,2);return P.c>1&&P.p>1;});
 const PVX=P.X*Math.exp(-P.r*P.T),SQ=P.S*Math.exp(-P.q*P.T),ans=P.giveCall?P.c-SQ+PVX:P.p+SQ-PVX;
 return {title:'Put-call parity, dividend yield',
  text:`<p>European options on the ${P.name} index (continuous dividend yield q). The ${P.giveCall?'call':'put'} trades at ${fmt(P.giveCall?P.c:P.p)} index points.</p>`+info([['Index level S',fmt(P.S,0)],['X',fmt(P.X,0)],['T',tstr(P)],['r (cont.)',rr(P.r)],['q (cont.)',rr(P.q)]]),
  parts:[num('S·e<sup>−qT</sup>',SQ,'x'),num(`No-arbitrage price of the ${P.giveCall?'put':'call'}`,ans,'x')],
  sol:[`S·e<sup>−qT</sup> = ${fmt(SQ,3)}; X·e<sup>−rT</sup> = ${fmt(PVX,3)}`,`c + X·e<sup>−rT</sup> = p + S·e<sup>−qT</sup>`,`${P.giveCall?'p':'c'} = ${fmt(ans,3)}`],hint:'Index points. Continuous compounding.'};
};
GEN['pcp.arb']=fx=>{
 const P=draw(()=>{const S=R.r(5,120,2);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.9,1.1)),Tm:R.pick([1,2,3,6]),r:R.r(0.01,0.07,4),sig:R.r(0.2,0.5,2)};},fx,P=>{
  if(P.c==null||P.p==null){const b=BS(P.S,P.X,P.T,P.r,P.sig),d=P.S*R.u(0.006,0.03)*R.sgn();if(Math.random()<0.5){P.c=round(b.c+d,3);P.p=round(b.p,3);}else{P.c=round(b.c,3);P.p=round(b.p+d,3);}}
  P.PVX=P.X*Math.exp(-P.r*P.T);P.diff=(P.c-P.p)-(P.S-P.PVX);return P.c>0.02&&P.p>0.02&&Math.abs(P.diff)>0.02;});
 const corr=P.diff>0?1:2;
 const opts=['No arbitrage','Sell the call, buy the put, buy the share, borrow X·e<sup>−rT</sup>','Buy the call, sell the put, short-sell the share, invest X·e<sup>−rT</sup>','Buy the call, buy the put, borrow X·e<sup>−rT</sup>'];
 return {title:'Put-call parity violation',
  text:`<p>European options on ${P.name} (no dividends), same strike and maturity.</p>`+info([['S','€ '+fmt(P.S)],['X','€ '+fmt(P.X)],['T',tstr(P)],['r (cont.)',rr(P.r)],['Call price','€ '+fmt(P.c,3)],['Put price','€ '+fmt(P.p,3)]]),
  parts:[num('c − p (market)',P.c-P.p),num('S − X·e<sup>−rT</sup>',P.S-P.PVX),num('Riskless profit today per call-put pair',Math.abs(P.diff)),mc('How do you exploit it?',opts,corr)],
  sol:[`c − p = ${fmt(P.c-P.p,4)}; S − X·e<sup>−rT</sup> = ${fmt(P.S-P.PVX,4)}`,P.diff>0?`c − p is too high: the call is expensive relative to the put. Sell the call (+c), buy the put (−p), buy the share (−S), borrow X·e<sup>−rT</sup>. At T the position is worth exactly 0 (you deliver/sell the share at X and repay X).`:`c − p is too low: buy the call, sell the put, short the share, invest X·e<sup>−rT</sup>.`,`Profit today = |(c − p) − (S − X·e<sup>−rT</sup>)| = ${fmt(Math.abs(P.diff),4)}`],hint:HINT_EUR};
};

/* ---------- Strategy builder ---------- */
const SEG3=['L','S','0'];
GEN['strat.arb']=fx=>{
 const P=draw(()=>{const S=R.r(10,120,2);return {name:R.pick(CO),S,Tm:R.pick([1,2,3,6]),r:R.r(0.02,0.07,4),sig:R.r(0.2,0.45,2),sc:R.pick(['pcpHi','pcpLo','callLB','putLB','callUB','amPut'])};},fx,P=>{
  P.X=P.X||pickStrike(P.S,P.sc==='callLB'?R.u(0.7,0.88):P.sc==='putLB'||P.sc==='amPut'?R.u(1.15,1.45):R.u(0.9,1.1));
  P.PVX=P.X*Math.exp(-P.r*P.T);const b=BS(P.S,P.X,P.T,P.r,P.sig);const d=P.S*R.u(0.008,0.03);
  if(P.sc==='pcpHi'){P.c=round(b.c+d,3);P.p=round(b.p,3);P.profit=(P.c-P.p)-(P.S-P.PVX);}
  else if(P.sc==='pcpLo'){P.c=round(b.c,3);P.p=round(b.p+d,3);P.profit=(P.S-P.PVX)-(P.c-P.p);}
  else if(P.sc==='callLB'){const lb=P.S-P.PVX;if(lb<1)return false;P.c=round(lb-R.u(0.05,lb*0.25),3);P.profit=lb-P.c;}
  else if(P.sc==='putLB'){const lb=P.PVX-P.S;if(lb<1)return false;P.p=round(lb-R.u(0.05,lb*0.25),3);P.profit=lb-P.p;}
  else if(P.sc==='callUB'){P.c=round(P.S+R.u(0.05,P.S*0.03),3);P.profit=P.c-P.S;}
  else {const iv=P.X-P.S;if(iv<1)return false;P.p=round(iv-R.u(0.05,iv*0.2),3);P.profit=iv-P.p;}
  return P.profit>0.01&&(P.c==null||P.c>0.02)&&(P.p==null||P.p>0.02);});
 const A={pcpHi:['S','L','L','S'],pcpLo:['L','S','S','L'],callLB:['L','0','S','L'],putLB:['0','L','L','S'],callUB:['S','0','L','0'],amPut:['0','L','L','0']}[P.sc];
 const am=P.sc==='amPut';
 const rows=[['Call (X = '+fmt(P.X)+')',A[0]],[(am?'American put':'Put')+' (X = '+fmt(P.X)+')',A[1]],['Share',A[2]],['Risk-free bond, PV = X·e<sup>−rT</sup> (long = invest, short = borrow)',A[3]]].map(r=>({name:r[0],ans:r[1]}));
 const data=[['S','€ '+fmt(P.S)],['X','€ '+fmt(P.X)],['T',tstr(P)],['r (cont.)',rr(P.r)]];if(P.c!=null)data.push(['Call price (European)','€ '+fmt(P.c,3)]);if(P.p!=null)data.push([(am?'American':'European')+' put price','€ '+fmt(P.p,3)]);
 const why={pcpHi:'c − p > S − X·e<sup>−rT</sup>: the call is too expensive relative to the put. Sell the call, buy the put, buy the share, borrow X·e<sup>−rT</sup>.',pcpLo:'c − p < S − X·e<sup>−rT</sup>: the put is too expensive relative to the call. Buy the call, sell the put, short the share, invest X·e<sup>−rT</sup>.',callLB:'c < S − X·e<sup>−rT</sup>: buy the cheap call, short the share, invest X·e<sup>−rT</sup>. At T you hold max(S<sub>T</sub>, X) − S<sub>T</sub> ≥ 0.',putLB:'p < X·e<sup>−rT</sup> − S: buy the put and the share, borrow X·e<sup>−rT</sup>. At T: max(S<sub>T</sub>, X) − X ≥ 0.',callUB:'c > S: sell the call and buy the share (covered). The share always covers the payoff.',amPut:'American put below X − S: buy the put and the share and exercise immediately.'}[P.sc];
 return {title:'Strategy builder: exploit the arbitrage',
  text:`<p>Options on ${P.name} (no dividends). Check the prices for an arbitrage opportunity and set up the positions that lock in a riskless profit <b>today</b>.</p>`+info(data),
  parts:[pos('Positions (one unit each, unused instruments: —)',rows),num('Riskless profit today per unit',P.profit)],
  sol:[`X·e<sup>−rT</sup> = ${fmt(P.PVX,4)}`,why,`Profit today = ${fmt(P.profit,4)}`],hint:'Long = buy/invest, Short = sell/borrow. '+HINT_EUR};
};
const VIEWS=[
 {v:'You expect a <b>large move in either direction</b> and want the classic volatility bet with <b>one strike X1</b>.',n:'Long straddle at X1',a:{c1:'L',p1:'L'}},
 {v:'You expect a <b>very large move in either direction</b> and want a <b>cheaper</b> volatility bet using out-of-the-money options (X1 < S < X2).',n:'Long strangle',a:{p1:'L',c2:'L'}},
 {v:'You are <b>moderately bullish</b> and want limited cost and limited upside, using <b>calls only</b>.',n:'Bull spread with calls',a:{c1:'L',c2:'S'}},
 {v:'You are <b>moderately bullish</b> and want to receive a premium today with limited risk, using <b>puts only</b>.',n:'Bull spread with puts',a:{p1:'L',p2:'S'}},
 {v:'You are <b>moderately bearish</b> and want limited cost and limited gain, using <b>puts only</b>.',n:'Bear spread with puts',a:{p2:'L',p1:'S'}},
 {v:'You are <b>moderately bearish</b> and want to receive a premium today with limited risk, using <b>calls only</b>.',n:'Bear spread with calls',a:{c1:'S',c2:'L'}},
 {v:'You own the share and want to <b>insure it against a fall below X1</b>.',n:'Protective put',a:{s:'L',p1:'L'}},
 {v:'You hold the share, expect it to <b>stay below X2</b> and want to earn extra income.',n:'Covered call',a:{s:'L',c2:'S'}},
 {v:'You hold the share and want a <b>floor at X1 financed by giving up the upside above X2</b>.',n:'Collar',a:{s:'L',p1:'L',c2:'S'}},
 {v:'You expect the price to <b>stay close to X2</b> and want to collect premiums (unlimited risk) with one strike.',n:'Short straddle at X2',a:{c2:'S',p2:'S'}},
 {v:'You want to replicate a <b>long forward with delivery price X1</b> using options only.',n:'Synthetic long forward (X1)',a:{c1:'L',p1:'S'}},
 {v:'You want a <b>riskless payoff of X2 − X1</b> at maturity using four options.',n:'Box spread',a:{c1:'L',c2:'S',p2:'L',p1:'S'}},
 {v:'You want the payoff of <b>short-selling the share</b> (synthetic short share) using options at X2 and borrowing/lending.',n:'Synthetic short: short call + long put at X2 (plus lending X2·e<sup>−rT</sup>)',a:{c2:'S',p2:'L'}}
];
GEN['strat.view']=fx=>{
 const P=draw(()=>{const S=R.r(20,120,2);return {name:R.pick(CO),S,V:R.pick(VIEWS)};},fx);
 const X1=pickStrike(P.S,0.9),X2=Math.max(pickStrike(P.S,1.1),X1+pickStrike(P.S,0.05)||X1+1);
 const keys=[['c1','Call X1 = '+fmt(X1)],['c2','Call X2 = '+fmt(X2)],['p1','Put X1 = '+fmt(X1)],['p2','Put X2 = '+fmt(X2)],['s','Share']];
 const rows=keys.map(k=>({name:k[1],ans:P.V.a[k[0]]||'0'}));
 return {title:'Strategy builder: build the position',
  text:`<p>${P.name} trades at € ${fmt(P.S)}. European options with the same maturity are available at X1 = ${fmt(X1)} and X2 = ${fmt(X2)}.</p><p>${P.V.v}</p>`,
  parts:[pos('Set the positions (one unit each)',rows)],
  sol:[`<b>${P.V.n}</b>`,'Legs: '+keys.filter(k=>P.V.a[k[0]]).map(k=>(P.V.a[k[0]]==='L'?'long ':'short ')+k[1]).join(', ')],hint:'Long = buy, Short = sell, — = not used.'};
};

/* ---------- Binomial ---------- */
function binomEu(put){return fx=>{
 const P=draw(()=>({name:R.pick(CO),S:R.i(30,120),Tm:R.pick([2,4,6,12]),sig:R.r(0.15,0.45,2),r:R.r(0.02,0.07,3)}),fx,P=>{if(P.X==null)P.X=pickStrike(P.S,R.u(0.92,1.1));P.t=tree(P.S,P.X,P.T,P.r,P.sig,{put});return P.t.v[0][0]>0.05&&P.t.p>0&&P.t.p<1;});
 const t=P.t,nd=put?[1,1]:[1,0];
 return {title:`Binomial tree: European ${put?'put':'call'}`,
  text:`<p>Value a European ${put?'put':'call'} on ${P.name} (no dividends) with a <b>2-step</b> binomial tree (Cox-Ross-Rubinstein).</p>`+info([['S','€ '+fmt(P.S,2)],['X','€ '+fmt(P.X,2)],['T',tstr(P)+' (Δt = '+fmt(P.T/2,4)+')'],['σ',rr(P.sig)],['r (cont.)',rr(P.r)]]),
  parts:[num('u',t.u,'x'),num('Risk-neutral probability p',t.p,'x'),num(`Value of the ${put?'put':'call'} today`,t.v[0][0]),num('Delta today',t.delta(0,0),'x'),num(`Delta at the ${put?'down':'up'} node (t = Δt)`,t.delta(nd[0],nd[1]),'x')],
  sol:[`u = e<sup>σ√Δt</sup> = ${fmt(t.u,4)}, d = 1/u = ${fmt(t.d,4)}`,`p = (e<sup>rΔt</sup> − d)/(u − d) = ${fmt(t.p,4)}`,`Node value = e<sup>−rΔt</sup>[p·f<sub>u</sub> + (1−p)·f<sub>d</sub>], delta = (f<sub>u</sub> − f<sub>d</sub>)/(S<sub>u</sub> − S<sub>d</sub>)`],
  extra:treeHTML(t,put?'put':'call',true),hint:'Decimals for u, p and delta (e.g. 0,55). '+HINT_EUR};
};}
GEN['binom.call']=binomEu(false);
GEN['binom.put']=binomEu(true);
GEN['binom.amput']=fx=>{
 const P=draw(()=>{const S=R.i(30,100);return {name:R.pick(CO),S,X:pickStrike(S,R.u(1.0,1.25)),Tm:R.pick([6,12]),r:R.r(0.05,0.1,3),sig:R.r(0.15,0.35,2)};},fx,P=>{P.tA=tree(P.S,P.X,P.T,P.r,P.sig,{put:true,amer:true});P.tE=tree(P.S,P.X,P.T,P.r,P.sig,{put:true});return P.tA.v[0][0]-P.tE.v[0][0]>0.02;});
 const a=P.tA,e=P.tE;
 return {title:'Binomial tree: American put',
  text:`<p>Value an <b>American</b> put on ${P.name} (no dividends) with a 2-step binomial tree, and compare it with the European put.</p>`+info([['S','€ '+fmt(P.S,2)],['X','€ '+fmt(P.X,2)],['T',tstr(P)],['σ',rr(P.sig)],['r (cont.)',rr(P.r)]]),
  parts:[num('American put value at the down node (t = Δt)',a.v[1][1]),num('American put value today',a.v[0][0]),num('European put value today',e.v[0][0]),num('Delta of the American put today',a.delta(0,0),'x')],
  sol:[`u = ${fmt(a.u,4)}, d = ${fmt(a.d,4)}, p = ${fmt(a.p,4)}`,`At each node: value = max(X − S, e<sup>−rΔt</sup>[p·f<sub>u</sub> + (1−p)·f<sub>d</sub>])`,`Down node: exercise = ${fmt(Math.max(P.X-a.st[1][1],0),4)}, continuation = ${fmt(e.v[1][1],4)}${a.ex[1][1]?' → exercise early':''}`,`Early exercise premium = ${fmt(a.v[0][0]-e.v[0][0],4)}`],
  extra:'<p class="muted">American:</p>'+treeHTML(a,'put',true)+'<p class="muted">European:</p>'+treeHTML(e,'put',false),hint:HINT_EUR};
};
GEN['binom.yield']=fx=>{
 const P=draw(()=>{const S=R.i(30,80)*100;return {name:R.pick(IDX),S,X:pickStrike(S,R.u(0.94,1.06)),Tm:R.pick([2,6]),q:R.r(0.01,0.04,3),r:R.r(0.02,0.06,3),sig:R.r(0.15,0.35,2),put:Math.random()<0.5};},fx,P=>{P.t=tree(P.S,P.X,P.T,P.r,P.sig,{q:P.q,put:P.put});return P.t.v[0][0]>1;});
 const t=P.t;
 return {title:`Binomial tree: index ${P.put?'put':'call'} (dividend yield)`,
  text:`<p>European ${P.put?'put':'call'} on the ${P.name} (continuous dividend yield q). Use a 2-step tree (Δt = ${P.Tm/2} month${P.Tm/2>1?'s':''}).</p>`+info([['Index S',fmt(P.S,0)],['X',fmt(P.X,0)],['T',tstr(P)],['σ',rr(P.sig)],['r (cont.)',rr(P.r)],['q (cont.)',rr(P.q)]]),
  parts:[num('Risk-neutral probability p',t.p,'x'),num(`Value of the ${P.put?'put':'call'} today`,t.v[0][0],'x'),num('Delta today',t.delta(0,0),'x')],
  sol:[`u = ${fmt(t.u,4)}, d = ${fmt(t.d,4)}`,`p = (e<sup>(r−q)Δt</sup> − d)/(u − d) = ${fmt(t.p,4)}`,`Value = ${fmt(t.v[0][0],3)}; delta = (f<sub>u</sub> − f<sub>d</sub>)/(S<sub>u</sub> − S<sub>d</sub>) = ${fmt(t.delta(0,0),4)}`],
  extra:treeHTML(t,P.put?'put':'call',true),hint:'Index points. Decimals for p and delta.'};
};
GEN['binom.divd']=fx=>{
 const P=draw(()=>{const S=R.i(40,120),Tm=R.pick([4,6]);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.95,1.15)),Tm,D:R.r(1,Math.max(1.2,S*0.05),2),tDm:Tm/2,sig:R.r(0.2,0.4,2),r:R.r(0.03,0.07,3)};},fx,P=>{P.PVD=P.D*Math.exp(-P.r*P.tDm/12);P.Ss=P.S-P.PVD;P.tc=tree(P.Ss,P.X,P.T,P.r,P.sig);P.tp=tree(P.Ss,P.X,P.T,P.r,P.sig,{put:true});return P.tc.v[0][0]>0.02&&P.tp.v[0][0]>0.02;});
 return {title:'Binomial tree with a known dividend',
  text:`<p>${P.name} pays a dividend of € ${fmt(P.D)} in ${P.tDm} months. Value European options (X = ${fmt(P.X)}, T = ${tstr(P)}) with a 2-step tree built on S* = S − PV(D), with the same σ.</p>`+info([['S','€ '+fmt(P.S,3)],['X','€ '+fmt(P.X)],['T',tstr(P)],['σ',rr(P.sig)],['r (cont.)',rr(P.r)]]),
  parts:[num('PV of the dividend',P.PVD),num('S* = S − PV(D)',P.Ss),num('European call value',P.tc.v[0][0]),num('European put value',P.tp.v[0][0])],
  sol:[`PV(D) = ${fmt(P.D)}·e<sup>−${fmt(P.r,3)}·${P.tDm}/12</sup> = ${fmt(P.PVD,4)}`,`S* = ${fmt(P.Ss,4)}; u = ${fmt(P.tc.u,4)}, p = ${fmt(P.tc.p,4)}`,`Call = ${fmt(P.tc.v[0][0],4)}, put = ${fmt(P.tp.v[0][0],4)}`,`Check: c − p = S* − X·e<sup>−rT</sup> = ${fmt(P.Ss-P.X*Math.exp(-P.r*P.T),4)}`],
  extra:'<p class="muted">Call tree on S*:</p>'+treeHTML(P.tc,'call',true),hint:HINT_EUR};
};

/* ---------- Black-Scholes ---------- */
GEN['bs.call']=fx=>{
 const P=draw(()=>{const S=R.r(10,150,2);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.85,1.15)),Tm:R.pick([1,2,3,6,9,12]),sig:R.r(0.15,0.6,2),r:R.r(0.01,0.06,3)};},fx,P=>{P.b=BS(P.S,P.X,P.T,P.r,P.sig);return P.b.c>0.01&&P.b.p>0.01;});
 const b=P.b;
 return {title:'Black-Scholes: call and put',
  text:`<p>European options on ${P.name} (no dividends).</p>`+info([['S','€ '+fmt(P.S)],['X','€ '+fmt(P.X)],['T',tstr(P)],['σ',rr(P.sig)],['r (cont.)',rr(P.r)]]),
  parts:[num('d<sub>1</sub>',b.d1,'x'),num('d<sub>2</sub>',b.d2,'x'),num('Call value',b.c),num('Put value',b.p)],
  sol:[`d<sub>1</sub> = [ln(S/X) + (r + σ²/2)T]/(σ√T) = ${fmt(b.d1,4)}`,`d<sub>2</sub> = d<sub>1</sub> − σ√T = ${fmt(b.d2,4)}`,`N(d<sub>1</sub>) = ${fmt(b.Nd1,4)}, N(d<sub>2</sub>) = ${fmt(b.Nd2,4)}`,`c = S·N(d<sub>1</sub>) − X·e<sup>−rT</sup>·N(d<sub>2</sub>) = ${fmt(b.c,4)}`,`p = X·e<sup>−rT</sup>·N(−d<sub>2</sub>) − S·N(−d<sub>1</sub>) = ${fmt(b.p,4)}`],hint:HINT_EUR+' Use exact N(·), e.g. NORM.S.DIST(d;TRUE).'};
};
GEN['bs.yield']=fx=>{
 const P=draw(()=>{const S=R.i(20,90)*100;return {name:R.pick(IDX),S,X:pickStrike(S,R.u(0.92,1.08)),Tm:R.pick([1,2,3,6,12]),sig:R.r(0.15,0.35,2),r:R.r(0.01,0.06,3),q:R.r(0.01,0.04,3)};},fx,P=>{P.b=BS(P.S,P.X,P.T,P.r,P.sig,P.q);return P.b.c>1&&P.b.p>1;});
 const b=P.b;
 return {title:'Black-Scholes-Merton with dividend yield',
  text:`<p>European options on the ${P.name} index.</p>`+info([['S',fmt(P.S,0)],['X',fmt(P.X,0)],['T',tstr(P)],['σ',rr(P.sig)],['r (cont.)',rr(P.r)],['q (cont.)',rr(P.q)]]),
  parts:[num('d<sub>1</sub>',b.d1,'x'),num('Call value',b.c,'x'),num('Put value',b.p,'x'),num('Delta of the call',b.dc,'x')],
  sol:[`d<sub>1</sub> = [ln(S/X) + (r − q + σ²/2)T]/(σ√T) = ${fmt(b.d1,4)}, d<sub>2</sub> = ${fmt(b.d2,4)}`,`c = S·e<sup>−qT</sup>N(d<sub>1</sub>) − X·e<sup>−rT</sup>N(d<sub>2</sub>) = ${fmt(b.c,3)}`,`p = X·e<sup>−rT</sup>N(−d<sub>2</sub>) − S·e<sup>−qT</sup>N(−d<sub>1</sub>) = ${fmt(b.p,3)}`,`Δ<sub>call</sub> = e<sup>−qT</sup>N(d<sub>1</sub>) = ${fmt(b.dc,4)}`],hint:'Index points.'};
};
GEN['bs.div']=fx=>{
 const P=draw(()=>{const S=R.r(10,120,2),Tm=R.pick([2,3,4,6]);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.85,1.15)),Tm,sig:R.r(0.2,0.6,2),r:R.r(0.01,0.06,3),D:R.r(0.2,Math.max(0.3,S*0.04),2),tDm:R.i(1,Tm-1)};},fx,P=>{P.PVD=P.D*Math.exp(-P.r*P.tDm/12);P.Ss=P.S-P.PVD;P.b=BS(P.Ss,P.X,P.T,P.r,P.sig);return P.b.c>0.01&&P.b.p>0.01;});
 const b=P.b;
 return {title:'Black-Scholes with a known dividend',
  text:`<p>${P.name} pays a dividend of € ${fmt(P.D)} in ${P.tDm} month${P.tDm>1?'s':''}. Value European options with X = ${fmt(P.X)} and T = ${tstr(P)}.</p>`+info([['S','€ '+fmt(P.S)],['σ',rr(P.sig)],['r (cont.)',rr(P.r)]]),
  parts:[num('PV of the dividend',P.PVD),num('S* = S − PV(D)',P.Ss),num('Call value',b.c),num('Put value',b.p)],
  sol:[`PV(D) = ${fmt(P.PVD,4)}, S* = ${fmt(P.Ss,4)}`,`Use S* in Black-Scholes: d<sub>1</sub> = ${fmt(b.d1,4)}, d<sub>2</sub> = ${fmt(b.d2,4)}`,`c = ${fmt(b.c,4)}, p = ${fmt(b.p,4)}`,'The dividend lowers the call value and raises the put value.'],hint:HINT_EUR};
};
GEN['bs.prob']=fx=>{
 const P=draw(()=>{const S=R.r(8,120,2);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.9,1.15)),weeks:R.pick([2,3,4,6,8,13]),mu:R.r(0.05,0.3,2),sig:R.r(0.2,0.5,2),r:R.r(0.01,0.1,3)};},fx,P=>{P.b=BS(P.S,P.X,P.T,P.r,P.sig);return P.b.c>0.005;});
 const sq=P.sig*Math.sqrt(P.T),d2m=(Math.log(P.S/P.X)+(P.mu-P.sig*P.sig/2)*P.T)/sq,b=P.b;
 return {title:'Exercise probabilities',
  text:`<p>The share price of ${P.name} follows dS = ${fmt(P.mu,2)}·S·dt + ${fmt(P.sig,2)}·S·dz. Consider a European call with X = ${fmt(P.X)} and T = ${tstr(P)}${P.cm!=null?`, which trades at € ${fmt(P.cm,2)}`:''}.</p>`+info([['S','€ '+fmt(P.S)],['μ',rr(P.mu)],['σ',rr(P.sig)],['r (cont.)',rr(P.r)]]),
  parts:[num('Real-world probability that the call is exercised',N(d2m)*100,'pct'),num('Risk-neutral probability that the call is exercised',b.Nd2*100,'pct'),num('Black-Scholes value of the call',b.c)],
  sol:[`${tconv(P)}; σ√T = ${fmt(sq,4)}`,`Real world: P(S<sub>T</sub> > X) = N([ln(S/X) + (μ − σ²/2)T]/(σ√T)) = N(${fmt(d2m,4)}) = ${fmtp(N(d2m))}`,`Risk-neutral: N(d<sub>2</sub>) with r instead of μ = N(${fmt(b.d2,4)}) = ${fmtp(b.Nd2)}`,`The probabilities differ because μ ≠ r. Only the risk-neutral one is used for pricing.`,`c = ${fmt(b.c,4)}`+(P.cm!=null?` vs market ${fmt(P.cm,2)}: the gap means implied σ ≠ ${rr(P.sig)}.`:'')],hint:'Probabilities in % (e.g. 23,4) or as a decimal (0,234). Weeks/52.'};
};

/* ---------- Greeks ---------- */
GEN['greeks.call']=fx=>{
 const P=draw(()=>{const S=R.r(10,120,2);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.88,1.12)),Tm:R.pick([1,2,3,6]),sig:R.r(0.2,0.5,2),r:R.r(0.01,0.06,3),put:Math.random()<0.5};},fx,P=>{P.b=BS(P.S,P.X,P.T,P.r,P.sig);return true;});
 const b=P.b,D=P.put?b.dp:b.dc,Th=(P.put?b.tp:b.tc)/365;
 return {title:`Greeks of a European ${P.put?'put':'call'}`,
  text:`<p>European ${P.put?'put':'call'} on ${P.name} (no dividends).</p>`+info([['S','€ '+fmt(P.S)],['X','€ '+fmt(P.X)],['T',tstr(P)],['σ',rr(P.sig)],['r (cont.)',rr(P.r)]]),
  parts:[num('Delta',D,'x'),num('Gamma',b.g,'g'),num('Theta per day (annual/365)',Th,'g')],
  sol:[`d<sub>1</sub> = ${fmt(b.d1,4)}, d<sub>2</sub> = ${fmt(b.d2,4)}, N'(d<sub>1</sub>) = ${fmt(npdf(b.d1),4)}`,P.put?`Δ<sub>put</sub> = N(d<sub>1</sub>) − 1 = ${fmt(D,4)}`:`Δ<sub>call</sub> = N(d<sub>1</sub>) = ${fmt(D,4)}`,`Γ = N'(d<sub>1</sub>)/(S·σ·√T) = ${fmt(b.g,4)}`,P.put?`Θ<sub>put</sub> = −S·N'(d<sub>1</sub>)·σ/(2√T) + rX·e<sup>−rT</sup>N(−d<sub>2</sub>) = ${fmt(b.tp,4)} per year → ${fmt(Th,5)} per day`:`Θ<sub>call</sub> = −S·N'(d<sub>1</sub>)·σ/(2√T) − rX·e<sup>−rT</sup>N(d<sub>2</sub>) = ${fmt(b.tc,4)} per year → ${fmt(Th,5)} per day`],hint:'Decimals (e.g. 0,034). Theta per calendar day = annual theta / 365.'};
};
GEN['greeks.table']=fx=>{
 const P=draw(()=>{const S=R.r(5,100,2);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.85,1.15)),Tm:R.pick([1,2,3,6]),sig:R.r(0.2,0.5,2),r:R.r(0.02,0.07,3),giveCall:Math.random()<0.6};},fx,P=>{P.b=BS(P.S,P.X,P.T,P.r,P.sig);return P.b.c>0.02&&P.b.p>0.02;});
 const b=P.b,rx=P.r*P.X*Math.exp(-P.r*P.T),PVX=P.X*Math.exp(-P.r*P.T);
 const g={price:round(P.giveCall?b.c:b.p,3),d:round(P.giveCall?b.dc:b.dp,3),gm:round(b.g,3),th:round((P.giveCall?b.tc:b.tp)/365,4)};
 const A=P.giveCall?{price:g.price-P.S+PVX,d:g.d-1,gm:g.gm,th:g.th+rx/365}:{price:g.price+P.S-PVX,d:g.d+1,gm:g.gm,th:g.th-rx/365};
 const o=P.giveCall?'Put':'Call',gv=P.giveCall?'Call':'Put';
 return {title:'Fill in the Greeks table',
  text:`<p>European options on ${P.name} (no dividends), S = € ${fmt(P.S)}, r = ${rr(P.r)}, σ = ${rr(P.sig)}. Both options have X = ${fmt(P.X)} and T = ${tstr(P)}. Complete the ${o.toLowerCase()} column without Black-Scholes, using parity relations.</p>`+grid(['',gv,o],[['Price',fmt(g.price,3),'?'],['Delta',fmt(g.d,3),'?'],['Gamma',fmt(g.gm,3),'?'],['Theta (daily)',fmt(g.th,4),'?']]),
  parts:[num(o+' price',A.price),num(o+' delta',A.d,'x'),num(o+' gamma',A.gm,'g'),num(o+' theta (daily)',A.th,'g')],
  sol:[`Price: c − p = S − X·e<sup>−rT</sup> = ${fmt(P.S-PVX,4)}`,`Delta: Δ<sub>put</sub> = Δ<sub>call</sub> − 1`,`Gamma: Γ<sub>put</sub> = Γ<sub>call</sub>`,`Theta: Θ<sub>put</sub> = Θ<sub>call</sub> + rX·e<sup>−rT</sup> (annual) → daily: + ${fmt(rx,4)}/365 = ${fmt(rx/365,5)}`],hint:'Decimals. Daily theta.'};
};
GEN['port.taylor']=fx=>{
 const P=draw(()=>{const S=R.r(5,100,2);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.9,1.15)),Tm:R.pick([1,2,3,6]),sig:R.r(0.2,0.5,2),r:R.r(0.01,0.06,3),put:Math.random()<0.4};},fx,P=>{P.b=BS(P.S,P.X,P.T,P.r,P.sig);if(P.dS==null)P.dS=round(R.sgn()*R.u(0.02,0.08)*P.S,2);return Math.abs(P.dS)>=0.05;});
 const b=P.b,f=P.f!=null?P.f:round(P.put?b.p:b.c,3),D=P.D!=null?P.D:round(P.put?b.dp:b.dc,3),G=P.G!=null?P.G:round(b.g,3),Th=P.Th!=null?P.Th:round(P.put?b.tp:b.tc,3);
 const v1=f+D*P.dS,v2=v1+0.5*G*P.dS*P.dS,v3=v2+Th/365;
 return {title:'Taylor approximation of an option value',
  text:`<p>A European ${P.put?'put':'call'} on ${P.name} has the following values today. Over the next 24 hours the share price moves from € ${fmt(P.S)} to € ${fmt(P.S+P.dS)} (σ and r unchanged).</p>`+grid(['Option','Price','Delta','Gamma','Theta (annual)'],[[`${P.put?'Put':'Call'} X = ${fmt(P.X)}, T = ${tstr(P)}`,fmt(f,3),fmt(D,3),fmt(G,3),fmt(Th,3)]]),
  parts:[num('New value, delta approximation',v1),num('New value, delta + gamma',v2),num('New value, delta + gamma + theta',v3)],
  sol:[`ΔS = ${fmt(P.dS,2)}, Δt = 1/365`,`Δ only: f + Δ·ΔS = ${fmt(v1,4)}`,`+ ½Γ·ΔS² = ${fmt(0.5*G*P.dS*P.dS,4)} → ${fmt(v2,4)}`,`+ Θ·Δt = ${fmt(Th,3)}/365 = ${fmt(Th/365,4)} → ${fmt(v3,4)}`],hint:HINT_EUR};
};

/* ---------- Portfolios & hedging ---------- */
GEN['port.greeks']=fx=>{
 const P=draw(()=>{const S=R.r(10,100,2);return {name:R.pick(CO),S,sig:R.r(0.2,0.45,2),r:R.r(0.02,0.06,3)};},fx,P=>{
  if(!P.legs){const used={};P.legs=[];while(P.legs.length<3){const l={t:R.pick(['C','P']),X:pickStrike(P.S,R.pick([0.85,0.9,1,1.1,1.15])),Tm:R.pick([1,2,3,6]),q:R.sgn()*R.i(1,30)*10};const k=l.t+l.X+'_'+l.Tm;if(used[k])continue;used[k]=1;P.legs.push(l);}}
  P.legs.forEach(l=>{const b=BS(P.S,l.X,l.Tm/12,P.r,P.sig);l.price=round(l.t==='C'?b.c:b.p,3);l.d=round(l.t==='C'?b.dc:b.dp,3);l.g=round(b.g,3);});
  return P.legs.every(l=>l.price>=0.005);});
 const V=P.legs.reduce((s,l)=>s+l.q*l.price,0),D=P.legs.reduce((s,l)=>s+l.q*l.d,0),G=P.legs.reduce((s,l)=>s+l.q*l.g,0);
 return {title:'Portfolio value, delta and gamma',
  text:`<p>A trader holds the following European options on ${P.name} (S = € ${fmt(P.S)}, one option on one share). Positive = long, negative = short.</p>`+grid(['Option','Position','Price','Delta','Gamma'],P.legs.map(l=>[`${l.t==='C'?'Call':'Put'} X = ${fmt(l.X)}, T = ${l.Tm} m`,(l.q>0?'+':'−')+Math.abs(l.q),fmt(l.price,3),fmt(l.d,3),fmt(l.g,3)])),
  parts:[num('Market value of the portfolio',V),num('Delta of the portfolio',D,'x'),num('Gamma of the portfolio',G,'g'),num('Shares to buy (negative = sell) to make it delta-neutral',-D,'sh')],
  sol:[`Value = Σ n·f = ${fmt(V,3)}`,`Delta = Σ n·Δ = ${fmt(D,3)}`,`Gamma = Σ n·Γ = ${fmt(G,3)}`,`Delta hedge: buy −Δ = ${fmt(-D,2)} shares (shares have Δ = 1, Γ = 0)`],hint:'Delta and gamma in shares-equivalents (no €).'};
};
GEN['port.dhedge']=fx=>{
 const P=draw(()=>({name:R.pick(CO),S:R.r(10,100,2),D:R.sgn()*R.i(50,600),G:R.r(-60,60,1),Th:R.r(-25,25,2)}),fx,P=>{if(P.dS==null)P.dS=round(R.sgn()*R.u(0.2,2),2);return Math.abs(P.G)>2;});
 const un=P.D*P.dS+0.5*P.G*P.dS*P.dS+P.Th,he=0.5*P.G*P.dS*P.dS+P.Th;
 return {title:'Delta hedge and 24-hour P&L',
  text:`<p>An option book on ${P.name} (S = € ${fmt(P.S)}) has the following Greeks. Over the next 24 hours the share price changes by € ${fmt(P.dS,2)}.</p>`+info([['Portfolio delta',fmt(P.D,0)],['Portfolio gamma',fmt(P.G,1)],['Portfolio theta (per day)','€ '+fmt(P.Th,2)]]),
  parts:[num('Shares to buy (negative = sell) for a delta hedge',-P.D,'sh'),num('Approx. change in value WITHOUT the hedge',un),num('Approx. change in value of the delta-hedged book',he)],
  sol:[`Delta hedge: buy −Δ = ${fmt(-P.D,0)} shares`,`Unhedged: Δ·ΔS + ½Γ·ΔS² + Θ = ${fmt(P.D*P.dS,2)} + ${fmt(0.5*P.G*P.dS*P.dS,3)} + ${fmt(P.Th,2)} = ${fmt(un,3)}`,`Hedged (Δ = 0): ½Γ·ΔS² + Θ = ${fmt(he,3)}`,P.G<0?'Negative gamma: any large move hurts the hedged book.':'Positive gamma: large moves help, theta costs money when the price stays still.'],hint:HINT_EUR};
};
GEN['port.dghedge']=fx=>{
 const P=draw(()=>{const put=Math.random()<0.6;return {name:R.pick(CO),N:R.i(2,20)*100,dc:R.r(0.2,0.8,2),gc:R.r(0.01,0.08,3),hType:put?'put':'call',dh:put?R.r(-0.6,-0.1,2):R.r(0.2,0.8,2),gh:R.r(0.01,0.08,3)};},fx);
 const Dp=-P.N*P.dc,Gp=-P.N*P.gc,nD=-Dp/P.dh,nG=-Gp/P.gh,sh=-(Dp+nG*P.dh);
 return {title:'Delta-gamma hedge',
  text:`<p>A bank has <b>sold ${P.N}</b> European calls on ${P.name} (Δ = ${fmt(P.dc,2)}, Γ = ${fmt(P.gc,3)} per call). It can hedge with traded ${P.hType}s (Δ = ${fmt(P.dh,2)}, Γ = ${fmt(P.gh,3)}) and with shares.</p>`,
  parts:[num(`Delta hedge with ${P.hType}s only: number of ${P.hType}s to buy (negative = sell)`,nD,'opt'),num('Delta hedge with shares only: shares to buy',-Dp,'sh'),num(`Delta + gamma hedge: ${P.hType}s to buy`,nG,'opt'),num('…and then shares to buy (negative = sell)',sh,'sh')],
  sol:[`Position: Δ = −${P.N}·${fmt(P.dc,2)} = ${fmt(Dp,1)}, Γ = −${P.N}·${fmt(P.gc,3)} = ${fmt(Gp,2)}`,`Delta with ${P.hType}s: n·${fmt(P.dh,2)} = ${fmt(-Dp,1)} → n = ${fmt(nD,1)}`+(P.hType==='put'?' (selling puts adds negative gamma, which makes the convexity worse)':''),`Delta with shares: ${fmt(-Dp,1)}`,`Gamma first (shares have Γ = 0): n = −Γ/Γ<sub>h</sub> = ${fmt(nG,1)}`,`New delta = ${fmt(Dp,1)} + ${fmt(nG,1)}·${fmt(P.dh,2)} = ${fmt(Dp+nG*P.dh,1)} → shares = ${fmt(sh,1)}`],hint:'Numbers of options/shares (fractions allowed).'};
};
GEN['hedge.sim']=fx=>{
 const P=draw(()=>{const S=R.r(20,80,2);return {name:R.pick(CO),N:R.i(5,30)*100,S0:S,X:pickStrike(S,R.u(0.95,1.08)),weeks:R.pick([3,4]),sig:R.r(0.2,0.5,2),r:R.r(0.02,0.08,3)};},fx,P=>{
  P.S1=round(P.S0*(1+R.u(-0.08,0.08)),2);const T0=P.weeks/52,T1=(P.weeks-1)/52;const b0=BS(P.S0,P.X,T0,P.r,P.sig),b1=BS(P.S1,P.X,T1,P.r,P.sig);
  P.c0=round(b0.c,3);P.c1=round(b1.c,3);P.d0=round(b0.dc,3);P.d1=round(b1.dc,3);return P.c0>0.05&&Math.abs(P.d1-P.d0)>0.02;});
 const g=Math.exp(P.r/52),sh0=P.N*P.d0,B0=P.N*P.c0-sh0*P.S0,tr=P.N*(P.d1-P.d0),B1=B0*g-tr*P.S1,V1=-P.N*P.c1+P.N*P.d1*P.S1+B1,U1=P.N*P.c0*g-P.N*P.c1;
 return {title:'Dynamic delta hedging (weekly)',
  text:`<p>A bank has <b>sold ${P.N}</b> European calls on ${P.name} (X = ${fmt(P.X)}, ${P.weeks} weeks to maturity, one call on one share) and delta-hedges weekly with shares. The premium is received at week 0. All cash is lent/borrowed at r = ${rr(P.r)} (cont.; one week = 1/52).</p>`+grid(['Week','S','Call price','Call delta'],[['0',fmt(P.S0),fmt(P.c0,3),fmt(P.d0,3)],['1',fmt(P.S1),fmt(P.c1,3),fmt(P.d1,3)]]),
  parts:[num('Shares bought at week 0',sh0,'sh'),num('Risk-free position at week 0 (premium − share purchase; negative = borrowing)',B0),num('Shares bought (negative = sold) at week 1',tr,'sh'),num('Risk-free position after rebalancing at week 1 (incl. interest)',B1),num('Value of the hedged position at week 1',V1),num('Value of the unhedged position at week 1 (premium + interest − call liability)',U1)],
  sol:[`Week 0: buy N·Δ<sub>0</sub> = ${fmt(sh0,1)} shares; B<sub>0</sub> = N·c<sub>0</sub> − shares·S<sub>0</sub> = ${fmt(P.N*P.c0,2)} − ${fmt(sh0*P.S0,2)} = ${fmt(B0,2)}`,`Week 1: B<sub>0</sub>·e<sup>r/52</sup> = ${fmt(B0*g,2)}; trade N·(Δ<sub>1</sub> − Δ<sub>0</sub>) = ${fmt(tr,1)} shares at ${fmt(P.S1)} → B<sub>1</sub> = ${fmt(B1,2)}`,`Hedged value = −N·c<sub>1</sub> + N·Δ<sub>1</sub>·S<sub>1</sub> + B<sub>1</sub> = ${fmt(-P.N*P.c1,2)} + ${fmt(P.N*P.d1*P.S1,2)} + ${fmt(B1,2)} = ${fmt(V1,2)}`,`Unhedged = N·c<sub>0</sub>·e<sup>r/52</sup> − N·c<sub>1</sub> = ${fmt(U1,2)}`,'The hedged value stays close to 0 (it is not exactly 0 because of gamma and discrete rebalancing).'],hint:HINT_EUR+' Shares as numbers (fractions allowed).'};
};

/* ---------- Payoffs ---------- */
const STRATS=[
 {n:'Bull spread with calls',l:(a,b,c)=>[{t:'C',K:a,q:1},{t:'C',K:b,q:-1}]},
 {n:'Bear spread with puts',l:(a,b,c)=>[{t:'P',K:b,q:1},{t:'P',K:a,q:-1}]},
 {n:'Bear spread with calls',l:(a,b,c)=>[{t:'C',K:a,q:-1},{t:'C',K:b,q:1}]},
 {n:'Bull spread with puts',l:(a,b,c)=>[{t:'P',K:a,q:1},{t:'P',K:b,q:-1}]},
 {n:'Long straddle',l:(a,b,c)=>[{t:'C',K:b,q:1},{t:'P',K:b,q:1}]},
 {n:'Short straddle',l:(a,b,c)=>[{t:'C',K:b,q:-1},{t:'P',K:b,q:-1}]},
 {n:'Long strangle',l:(a,b,c)=>[{t:'P',K:a,q:1},{t:'C',K:c,q:1}]},
 {n:'Butterfly spread with calls',l:(a,b,c)=>[{t:'C',K:a,q:1},{t:'C',K:b,q:-2},{t:'C',K:c,q:1}]},
 {n:'Butterfly spread with puts',l:(a,b,c)=>[{t:'P',K:a,q:1},{t:'P',K:b,q:-2},{t:'P',K:c,q:1}]},
 {n:'Strip',l:(a,b,c)=>[{t:'C',K:b,q:1},{t:'P',K:b,q:2}]},
 {n:'Strap',l:(a,b,c)=>[{t:'C',K:b,q:2},{t:'P',K:b,q:1}]},
 {n:'Protective put',l:(a,b,c)=>[{t:'S',K:0,q:1},{t:'P',K:a,q:1}]},
 {n:'Covered call',l:(a,b,c)=>[{t:'S',K:0,q:1},{t:'C',K:c,q:-1}]},
 {n:'Collar',l:(a,b,c)=>[{t:'S',K:0,q:1},{t:'P',K:a,q:1},{t:'C',K:c,q:-1}]}
];
GEN['payoff.strat']=fx=>{
 const P=draw(()=>{const S=R.r(30,120,2),step=S<60?5:10;const K2=Math.round(S/step)*step;return {name:R.pick(CO),S,K1:K2-step,K2,K3:K2+step,step,sig:R.r(0.22,0.4,2),r:R.r(0.02,0.05,3),Tm:3,st:R.pick(STRATS)};},fx,P=>{
  P.legs=P.st.l(P.K1,P.K2,P.K3);P.legs.forEach(l=>{if(l.t==='S'){l.prem=P.S;l.K=0;}else{const b=BS(P.S,l.K,P.T,P.r,P.sig);l.prem=round(l.t==='C'?b.c:b.p,2);}});
  return P.legs.every(l=>l.prem>=0.05);});
 const cost=costOf(P.legs),ks=kinks(P.legs),lo=ks[0],hi=ks[ks.length-1],sAt=R.i(lo-P.step,hi+P.step),bes=breakEvens(P.legs,cost);
 const parts=[num('Net cost today (paid +, received −)',cost),num(`Profit at maturity if S<sub>T</sub> = ${sAt}`,payAt(P.legs,sAt)-cost),num(`Slope of the profit line for S<sub>T</sub> < ${fmt(lo,0)}`,slopeAt(P.legs,lo-1),'x',0),num(`Slope of the profit line for S<sub>T</sub> > ${fmt(hi,0)}`,slopeAt(P.legs,hi+1),'x',0)];
 if(bes.length)parts.push(num('Lowest break-even share price',bes[0]));
 const sA=slopeAt(P.legs,hi+1),pts=[0,...ks].map(x=>payAt(P.legs,x)-cost),mx=sA>0?null:Math.max(...pts),mn=sA<0?null:Math.min(...pts),ext=[];
 if(mx!=null)ext.push(num('Maximum profit',mx));if(mn!=null)ext.push(num('Maximum loss (lowest possible profit, negative)',mn));
 if(ext.length)parts.push(R.pick(ext));
 return {title:'Payoff: '+P.st.n,
  text:`<p>${P.name} trades at € ${fmt(P.S)}. You set up a <b>${P.st.n.toLowerCase()}</b> with European options (T = 3 months). Ignore interest on the premiums.</p>`+grid(['Instrument','Position','Price today'],P.legs.map(l=>[legName(l),(l.q>0?'long ':'short ')+Math.abs(l.q),fmt(l.prem,2)])),
  parts,
  sol:[`Net cost = Σ n·price = ${fmt(cost,2)}`,`Profit(S<sub>T</sub>) = Σ n·payoff − cost; at ${sAt}: ${fmt(payAt(P.legs,sAt),2)} − ${fmt(cost,2)} = ${fmt(payAt(P.legs,sAt)-cost,2)}`,'Slope = Σ n over the options that are in the money in that region (call +1 above X, put −1 below X, share +1)',bes.length?'Break-evens: '+bes.map(x=>fmt(x,2)).join(', '):'No break-even',`Max profit: ${mx==null?'unlimited':fmt(mx,2)}; max loss: ${mn==null?'unlimited':fmt(mn,2)} (check the profit at S<sub>T</sub> = 0, at every strike and the slope above the highest strike)`],
  extra:plotSVG(P.legs,cost,'profit at T'),hint:'Slopes as numbers (e.g. −1, 0, 2). '+HINT_EUR};
};
GEN['payoff.slope']=fx=>{
 const P=draw(()=>{const S=R.r(20,120,2),step=S<60?5:10;const K1=Math.round(S*0.95/step)*step;return {name:R.pick(CO),S,K1,K2:K1+step*R.i(1,2)};},fx,P=>{
  if(!P.fixed){const insts=R.shuffle([{t:'C',K:P.K1},{t:'C',K:P.K2},{t:'P',K:P.K1},{t:'P',K:P.K2},{t:'S',K:0}]).slice(0,R.i(2,4));P.legs=insts.map(x=>({t:x.t,K:x.K,q:R.sgn()*R.i(1,3)}));}
  if(!P.legs.some(l=>l.t!=='S'))return false;const ks=kinks(P.legs);if(ks.length<2&&!P.fixed)return false;
  P.at=P.at!=null?P.at:R.i(Math.max(1,P.K1-6),P.K2+6);return true;});
 const ks=kinks(P.legs),regs=[];
 if(ks.length===1){regs.push([`S<sub>T</sub> < ${fmt(ks[0],0)}`,ks[0]-1],[`S<sub>T</sub> > ${fmt(ks[0],0)}`,ks[0]+1]);}
 else{regs.push([`S<sub>T</sub> < ${fmt(ks[0],0)}`,ks[0]-1]);for(let i=0;i<ks.length-1;i++)regs.push([`${fmt(ks[i],0)} < S<sub>T</sub> < ${fmt(ks[i+1],0)}`,(ks[i]+ks[i+1])/2]);regs.push([`S<sub>T</sub> > ${fmt(ks[ks.length-1],0)}`,ks[ks.length-1]+1]);}
 const parts=regs.map(r=>num('Slope of the payoff for '+r[0],slopeAt(P.legs,r[1]),'x',0));parts.push(num(`Payoff at maturity if S<sub>T</sub> = ${fmt(P.at,0)}`,payAt(P.legs,P.at)));
 return {title:'Payoff diagram: slopes and kinks',
  text:`<p>A trader holds the following positions on ${P.name} (European options, same maturity). Determine the slope of the payoff at maturity (no premiums) in each region.</p>`+grid(['Instrument','Position'],P.legs.map(l=>[legName(l),(l.q>0?'long ':'short ')+Math.abs(l.q)])),
  parts,
  sol:['Rule: long call +1 above X, long put −1 below X, share +1 everywhere (short positions flip the sign). Add up the slopes region by region.',...regs.map(r=>r[0]+': slope '+fmt(slopeAt(P.legs,r[1]),0)),`Payoff at ${fmt(P.at,0)} = `+P.legs.map(l=>`${l.q>0?'+':'−'}${Math.abs(l.q)}·${fmt(legPay(l,P.at),2)}`).join(' ')+` = ${fmt(payAt(P.legs,P.at),2)}`],
  extra:plotSVG(P.legs,0,'payoff at T'),hint:'Slopes as numbers. Payoff in €.'};
};


/* ---------- Dynamic hedging to maturity ---------- */
GEN['hedge.full']=fx=>{
 const P=draw(()=>{const S=R.r(20,80,2);return {name:R.pick(CO),N:R.i(5,30)*100,S0:S,X:pickStrike(S,R.u(0.95,1.06)),W:3,sig:R.r(0.25,0.5,2),r:R.r(0.02,0.08,3)};},fx,P=>{
  P.S=[P.S0];for(let k=1;k<=P.W;k++)P.S.push(round(P.S[k-1]*(1+R.u(-0.07,0.07)),2));
  P.c0=round(BS(P.S0,P.X,P.W/52,P.r,P.sig).c,3);P.d=[];for(let k=0;k<P.W;k++)P.d.push(round(BS(P.S[k],P.X,(P.W-k)/52,P.r,P.sig).dc,3));
  P.d.push(P.S[P.W]>P.X?1:0);return P.c0>0.05&&Math.abs(P.S[P.W]-P.X)>0.3;});
 const g=Math.exp(P.r/52),N=P.N,rows=[];let B=N*P.c0-N*P.d[0]*P.S0;rows.push([0,P.S[0],P.d[0],N*P.d[0],B]);
 const tr=[N*P.d[0]];for(let k=1;k<=P.W;k++){const t=N*(P.d[k]-P.d[k-1]);tr.push(t);B=B*g-t*P.S[k];rows.push([k,P.S[k],P.d[k],t,B]);}
 const ST=P.S[P.W],pay=Math.max(ST-P.X,0),V=-N*pay+N*P.d[P.W]*ST+B,U=N*P.c0*Math.pow(g,P.W)-N*pay;
 return {title:'Dynamic delta hedging until maturity',
  text:`<p>A bank has <b>sold ${N}</b> European calls on ${P.name} (X = ${fmt(P.X)}, maturity in ${P.W} weeks, one call on one share) at € ${fmt(P.c0,3)} each. It delta-hedges weekly with shares until maturity. All cash is lent/borrowed at r = ${rr(P.r)} (cont., one week = 1/52).</p>`+grid(['Week','S','Call delta'],P.S.map((x,k)=>[String(k),fmt(x),k<P.W?fmt(P.d[k],3):'?'])),
  parts:[num('Delta of the call at maturity (week '+P.W+')',P.d[P.W],'x',0),num('Shares bought (negative = sold) at week 2',tr[2],'sh'),num('Shares bought (negative = sold) at maturity',tr[P.W],'sh'),num('Risk-free position at maturity after the last trade',B),num('Final value of the hedged position (after settling the calls)',V),num('Final value of the unhedged position',U)],
  sol:[`At maturity Δ = 1 if S<sub>T</sub> > X, otherwise 0. S<sub>T</sub> = ${fmt(ST)} → Δ = ${P.d[P.W]}`,`Each week: shares traded = N·(Δ<sub>k</sub> − Δ<sub>k−1</sub>); B<sub>k</sub> = B<sub>k−1</sub>·e<sup>r/52</sup> − traded·S<sub>k</sub> (B<sub>0</sub> = premium − N·Δ<sub>0</sub>·S<sub>0</sub>)`,
   grid(['Week','S','Δ','Shares traded','Risk-free position'],rows.map(r=>[String(r[0]),fmt(r[1]),fmt(r[2],3),fmt(r[3],1),fmt(r[4],2)])),
   `Hedged = −N·max(S<sub>T</sub> − X, 0) + N·Δ<sub>T</sub>·S<sub>T</sub> + B<sub>T</sub> = ${fmt(-N*pay,2)} + ${fmt(N*P.d[P.W]*ST,2)} + ${fmt(B,2)} = ${fmt(V,2)}`,`Unhedged = N·c<sub>0</sub>·e<sup>r·${P.W}/52</sup> − N·max(S<sub>T</sub> − X, 0) = ${fmt(U,2)}`,'The hedged result is much closer to zero than the unhedged one. The remaining error comes from weekly (discrete) rebalancing and gamma.'],hint:HINT_EUR+' Shares as numbers (fractions allowed).'};
};

/* ---------- Cheapest butterfly ---------- */
GEN['payoff.fly']=fx=>{
 const P=draw(()=>{const S=R.r(15,100,2),step=S<40?2.5:5;const K2=Math.round(S/step)*step;return {name:R.pick(CO),S,K:[K2-step,K2,K2+step],Tm:R.pick([2,3,6]),r:R.r(0.02,0.07,3),sig:R.r(0.2,0.4,2)};},fx,P=>{
  P.c=P.K.map(k=>round(BS(P.S,k,P.T,P.r,P.sig).c+R.u(-0.06,0.06),2));P.p=P.K.map(k=>round(BS(P.S,k,P.T,P.r,P.sig).p+R.u(-0.06,0.06),2));
  P.bc=P.c[0]-2*P.c[1]+P.c[2];P.bp=P.p[0]-2*P.p[1]+P.p[2];return P.c.every(x=>x>0.05)&&P.p.every(x=>x>0.05)&&P.bc>0.02&&P.bp>0.02&&Math.abs(P.bc-P.bp)>0.02;});
 const corr=P.bc<P.bp?0:1;
 return {title:'Cheapest way to build a butterfly',
  text:`<p>European options on ${P.name} (S = € ${fmt(P.S)}), all with maturity ${tstr(P)}. You want a butterfly spread with strikes ${P.K.map(k=>fmt(k)).join(', ')}.</p>`+grid(['Strike','Call','Put'],P.K.map((k,i)=>[fmt(k),fmt(P.c[i]),fmt(P.p[i])])),
  parts:[num('Net cost of the butterfly with calls',P.bc),num('Net cost of the butterfly with puts',P.bp),num('Maximum payoff at maturity',P.K[1]-P.K[0]),mc('Which is the cheapest way to build it?',['With calls: long X<sub>1</sub>, short 2 × X<sub>2</sub>, long X<sub>3</sub>','With puts: long X<sub>1</sub>, short 2 × X<sub>2</sub>, long X<sub>3</sub>'],corr)],
  sol:[`Calls: c<sub>1</sub> − 2c<sub>2</sub> + c<sub>3</sub> = ${fmt(P.c[0])} − 2·${fmt(P.c[1])} + ${fmt(P.c[2])} = ${fmt(P.bc,2)}`,`Puts: p<sub>1</sub> − 2p<sub>2</sub> + p<sub>3</sub> = ${fmt(P.bp,2)}`,`Same payoff: 0 outside [X<sub>1</sub>, X<sub>3</sub>], maximum X<sub>2</sub> − X<sub>1</sub> = ${fmt(P.K[1]-P.K[0])} at S<sub>T</sub> = X<sub>2</sub>`,`Cheapest: ${corr?'puts':'calls'} (by parity both should cost the same, so the gap is an arbitrage: buy the cheap one, sell the expensive one)`],
  extra:plotSVG([{t:'C',K:P.K[0],q:1},{t:'C',K:P.K[1],q:-2},{t:'C',K:P.K[2],q:1}],Math.min(P.bc,P.bp),'profit at T (cheapest version)'),hint:HINT_EUR};
};

/* ---------- Futures & forwards (cycle mode only) ---------- */
GEN['fut.price']=fx=>{
 const P=draw(()=>({v:R.pick(['none','div','yield','comm']),S:R.r(20,120,2),Tm:R.pick([3,6,9,12]),r:R.r(0.01,0.06,3)}),fx);
 let F,txt,rows=[['Spot price S','€ '+fmt(P.S)],['T',tstr(P)],['r (cont.)',rr(P.r)]],parts=[],sol=[];
 if(P.v==='none'){F=P.S*Math.exp(P.r*P.T);txt=`a share of ${R.pick(CO)} that pays no dividends`;sol=[`F<sub>0</sub> = S·e<sup>rT</sup> = ${fmt(F,4)}`];}
 else if(P.v==='div'){P.D=R.r(0.5,Math.max(0.6,P.S*0.04),2);P.tDm=R.i(1,P.Tm-1);const PVD=P.D*Math.exp(-P.r*P.tDm/12);F=(P.S-PVD)*Math.exp(P.r*P.T);txt=`a share of ${R.pick(CO)} that pays a dividend of € ${fmt(P.D)} in ${P.tDm} month${P.tDm>1?'s':''}`;parts.push(num('PV of the dividend',PVD));sol=[`PV(D) = ${fmt(PVD,4)}`,`F<sub>0</sub> = (S − PV(D))·e<sup>rT</sup> = ${fmt(F,4)}`];}
 else if(P.v==='yield'){P.q=R.r(0.01,0.05,3);P.S=R.i(20,90)*100;rows[0]=['Index level S',fmt(P.S,0)];F=P.S*Math.exp((P.r-P.q)*P.T);txt=`the ${R.pick(IDX)} index (dividend yield ${rr(P.q)})`;sol=[`F<sub>0</sub> = S·e<sup>(r−q)T</sup> = ${fmt(F,2)}`,'A dividend yield above r gives F < S (backwardation).'];}
 else {P.u=R.r(0.01,0.06,3);P.y=R.r(0.0,0.08,3);F=P.S*Math.exp((P.r+P.u-P.y)*P.T);txt=`one ton of a commodity (storage cost ${rr(P.u)}, convenience yield ${rr(P.y)}, both cont. p.a.)`;sol=[`F<sub>0</sub> = S·e<sup>(r + u − y)T</sup> = ${fmt(F,4)}`,'Storage costs raise F, the convenience yield lowers it.'];}
 parts.push(num('Theoretical forward/futures price F<sub>0</sub>',F,P.v==='yield'?'x':'eur'));
 parts.push(mc('Is the market in contango or backwardation (F<sub>0</sub> vs. S)?',['Contango (F<sub>0</sub> > S)','Backwardation (F<sub>0</sub> < S)'],F>P.S?0:1));
 return {title:'Forward / futures price (cost of carry)',text:`<p>Determine the no-arbitrage forward price for ${txt}.</p>`+info(rows),parts,sol,hint:HINT_EUR};
};
GEN['fut.value']=fx=>{
 const P=draw(()=>{const S=R.r(15,100,2);return {name:R.pick(CO),S,Tm:R.pick([1,2,3,6]),r:R.r(0.01,0.06,3),K:round(S*R.u(0.85,1.15),2),size:R.pick([1,100]),lng:Math.random()<0.6};},fx);
 const F=P.S*Math.exp(P.r*P.T),f=(P.S-P.K*Math.exp(-P.r*P.T))*(P.lng?1:-1),sz=P.size;
 return {title:'Value of an existing forward contract',
  text:`<p>Some time ago you entered a <b>${P.lng?'long':'short'}</b> forward contract on ${sz===1?'one share':sz+' shares'} of ${P.name} (no dividends) with delivery price K = € ${fmt(P.K)}. Time left: ${tstr(P)}.</p>`+info([['S today','€ '+fmt(P.S)],['K','€ '+fmt(P.K)],['Remaining T',tstr(P)],['r (cont.)',rr(P.r)]]),
  parts:[num('Forward price for a new contract today (per share)',F),num(`Value of your ${P.lng?'long':'short'} position (whole contract)`,f*sz),num('Delta of your position (whole contract)',(P.lng?1:-1)*sz,'x',0)],
  sol:[`F<sub>0</sub> = S·e<sup>rT</sup> = ${fmt(F,4)}`,`Long value per share = (F<sub>0</sub> − K)·e<sup>−rT</sup> = S − K·e<sup>−rT</sup> = ${fmt(P.S-P.K*Math.exp(-P.r*P.T),4)}`+(P.lng?'':'; short = minus that'),`× ${sz} = ${fmt(f*sz,2)}`,`Delta: long forward = +1 per share (short −1), × ${sz} = ${(P.lng?1:-1)*sz}. A forward has no gamma.`],hint:HINT_EUR};
};
GEN['fut.arb']=fx=>{
 const P=draw(()=>{const S=R.r(15,120,2);return {name:R.pick(CO),S,Tm:R.pick([3,6,12]),r:R.r(0.01,0.07,3),hi:Math.random()<0.5};},fx,P=>{P.Fth=P.S*Math.exp(P.r*P.T);P.Fm=round(P.Fth*(1+(P.hi?1:-1)*R.u(0.01,0.04)),2);return Math.abs(P.Fm-P.Fth)>0.1;});
 const prof=Math.abs(P.Fm-P.Fth),hi=P.Fm>P.Fth;
 return {title:'Forward arbitrage (cash-and-carry)',
  text:`<p>${P.name} (no dividends) trades at € ${fmt(P.S)}. A forward contract on one share with maturity ${tstr(P)} is quoted at € ${fmt(P.Fm)}. You can borrow and lend at r = ${rr(P.r)} (cont.).</p>`,
  parts:[num('Theoretical forward price',P.Fth),pos('Positions that lock in an arbitrage today',[{name:'Share',ans:hi?'L':'S'},{name:'Forward contract',ans:hi?'S':'L'},{name:'Risk-free loan of S (long = invest, short = borrow)',ans:hi?'S':'L'}]),num('Riskless profit at maturity per share',prof)],
  sol:[`F<sub>th</sub> = S·e<sup>rT</sup> = ${fmt(P.Fth,4)}`,hi?`F<sub>market</sub> > F<sub>th</sub>: cash-and-carry. Borrow S, buy the share, short the forward. At T deliver the share for ${fmt(P.Fm)} and repay ${fmt(P.Fth,4)}.`:`F<sub>market</sub> < F<sub>th</sub>: reverse cash-and-carry. Short the share, invest S, go long the forward. At T receive ${fmt(P.Fth,4)}, buy the share back for ${fmt(P.Fm)}.`,`Profit at T = ${fmt(prof,4)}`],hint:HINT_EUR};
};
GEN['fut.hedge']=fx=>{
 const P=draw(()=>{const buy=Math.random()<0.5;return {buy,good:R.pick(['jet fuel','copper','wheat','heating oil','aluminium']),Q:R.pick([1000,5000,25000,42000]),rho:R.r(0.75,0.97,2),sS:R.r(0.15,0.4,3),sF:R.r(0.15,0.4,3)};},fx,P=>{P.Nunits=P.Q*R.i(10,200);return true;});
 const h=P.rho*P.sS/P.sF,n=h*P.Nunits/P.Q;
 return {title:'Hedging with futures (minimum variance)',
  text:`<p>A company will <b>${P.buy?'buy':'sell'}</b> ${fmt(P.Nunits,0)} units of ${P.good} in three months and hedges with futures on a closely related asset (one contract = ${fmt(P.Q,0)} units).</p>`+info([['σ of spot price changes',rr(P.sS)],['σ of futures price changes',rr(P.sF)],['Correlation ρ',fmt(P.rho,2)]]),
  parts:[num('Minimum-variance hedge ratio h*',h,'x'),num('Number of futures contracts',n,'opt'),mc('Which position in the futures?',['Long futures (long hedge)','Short futures (short hedge)'],P.buy?0:1)],
  sol:[`h* = ρ·σ<sub>S</sub>/σ<sub>F</sub> = ${fmt(P.rho,2)}·${fmt(P.sS,3)}/${fmt(P.sF,3)} = ${fmt(h,4)}`,`N* = h*·Q<sub>A</sub>/Q<sub>F</sub> = ${fmt(h,4)}·${fmt(P.Nunits,0)}/${fmt(P.Q,0)} = ${fmt(n,2)}`,P.buy?'Future purchase → protect against rising prices → long hedge.':'Future sale → protect against falling prices → short hedge.','The remaining risk is basis risk: the hedged asset and the futures underlying are not identical.'],hint:'Contracts as a number (fractions allowed).'};
};

/* =========================================================
   Variation layer v2 (same topics, more variants)
   ========================================================= */
function pickSub(arr,k){const idx=R.shuffle(arr.map((_,i)=>i)).slice(0,Math.min(k,arr.length)).sort((a,b)=>a-b);return idx.map(i=>arr[i]);}
const WHO=['A trader','An investor','Your client','A portfolio manager','The derivatives desk of Banco Atlântico','A hedge fund analyst','A risk manager'];

/* bounds: sometimes the time value is given instead of the price (PS1 Q4 style) */
(function(){const wrap=k=>{const base=GEN[k];GEN[k]=fx=>{const t=base(fx);const given=fx&&(fx.c!=null||fx.p!=null);
 if(!given&&Math.random()<0.4){const IV=t.parts[0].ans,TV=t.parts[1].ans,price=IV+TV;t.text=t.text.replace(/trades at € [−\d.,]+\./,`has a time value of € ${fmt(TV,3)}.`);
  t.parts=[num('Option price',price),t.parts[0],...t.parts.slice(2)];t.sol.unshift(`Price = intrinsic value + time value = ${fmt(IV,4)} + ${fmt(TV,4)} = ${fmt(price,4)}`);t.title+=' (time value given)';}
 t.text=t.text.replace(/^<p>/,'<p>'+R.pick(['','','Consider the following market data. ','You observe these quotes. ']));return t;};};wrap('bounds.call');wrap('bounds.put');})();

/* parity: solve for call, put or the implied interest rate */
GEN['pcp.nodiv']=fx=>{
 const P=draw(()=>{const S=R.r(10,150,2);return {name:R.pick(CO),S,X:pickStrike(S,R.u(0.85,1.15)),Tm:R.pick([1,2,3,6,9,12]),r:R.r(0.01,0.07,4),sig:R.r(0.15,0.5,2),v:R.pick(['call','put','put','implied'])};},fx,P=>{const b=BS(P.S,P.X,P.T,P.r,P.sig);P.c=round(b.c,3);P.p=round(b.p,3);return P.c>0.05&&P.p>0.05;});
 const PVX=P.X*Math.exp(-P.r*P.T),dat=[['S','€ '+fmt(P.S)],['X','€ '+fmt(P.X)],['T',tstr(P)]];
 if(P.v==='implied'){const pv=P.S-P.c+P.p,ri=-Math.log(pv/P.X)/P.T;
  return {title:'Put-call parity: implied interest rate',text:`<p>European call and put on ${P.name} (no dividends) with the same strike and maturity trade at € ${fmt(P.c,3)} and € ${fmt(P.p,3)}.</p>`+info(dat),
   parts:[num('Implied X·e<sup>−rT</sup>',pv),num('Implied continuously compounded rate r',ri*100,'pct')],
   sol:[`X·e<sup>−rT</sup> = S − c + p = ${fmt(pv,4)}`,`r = −ln(${fmt(pv,4)}/${fmt(P.X)})/T = ${fmtp(ri,3)}`],hint:'Rate in % or as a decimal.'};}
 const gc=P.v==='put',ans=gc?P.c-P.S+PVX:P.p+P.S-PVX;dat.push(['r (cont.)',rr(P.r)]);
 return {title:'Put-call parity (no income)',text:`<p>${R.pick(WHO)} looks at European options on ${P.name} (no dividends). The ${gc?'call':'put'} trades at € ${fmt(gc?P.c:P.p,3)}.</p>`+info(dat),
  parts:[num('X·e<sup>−rT</sup>',PVX),num(`No-arbitrage price of the ${gc?'put':'call'}`,ans),mc(`Which portfolio replicates the ${gc?'put':'call'}?`,gc?['Long call, short share, invest X·e<sup>−rT</sup>','Long call, long share, borrow X·e<sup>−rT</sup>','Short call, long share, invest X·e<sup>−rT</sup>','Long share, invest X·e<sup>−rT</sup>']:['Long put, long share, borrow X·e<sup>−rT</sup>','Long put, short share, invest X·e<sup>−rT</sup>','Short put, long share, borrow X·e<sup>−rT</sup>','Long share, borrow X·e<sup>−rT</sup>'],0)],
  sol:[`X·e<sup>−rT</sup> = ${fmt(PVX,4)}`,`c + X·e<sup>−rT</sup> = p + S`,gc?`p = c − S + X·e<sup>−rT</sup> = ${fmt(ans,4)} → synthetic put = call − share + bond`:`c = p + S − X·e<sup>−rT</sup> = ${fmt(ans,4)} → synthetic call = put + share − bond`],hint:HINT_EUR};
};

/* binomial: sigma or given u/d, random selection of what is asked, replication */
function binomEu2(put){return fx=>{
 const P=draw(()=>({name:R.pick(CO),S:R.i(20,150),Tm:R.pick([2,3,4,6,12]),sig:R.r(0.15,0.5,2),r:R.r(0.01,0.08,3),ud:Math.random()<0.3}),fx,P=>{
  if(P.X==null)P.X=pickStrike(P.S,R.u(0.88,1.12));
  if(P.ud){P.u=R.pick([1.05,1.08,1.1,1.12,1.15,1.2,1.25]);P.d=Math.random()<0.5?round(1/P.u,4):round(2-P.u,2);}
  P.t=tree(P.S,P.X,P.T,P.r,P.sig,{put,u:P.u,d:P.d});return P.t.v[0][0]>0.05&&P.t.p>0.03&&P.t.p<0.97;});
 const t=P.t,D0=t.delta(0,0),B0=D0*P.S-t.v[0][0],o=put?'put':'call';
 const pool=[];if(!P.ud)pool.push(num('u',t.u,'x'));pool.push(num('Risk-neutral probability p',t.p,'x'),num(`Value of the ${o} at the up node (t = Δt)`,t.v[1][0]),num(`Value of the ${o} at the down node (t = Δt)`,t.v[1][1]));
 const pool2=[num('Delta today',D0,'x'),num('Delta at the up node',t.delta(1,0),'x'),num('Delta at the down node',t.delta(1,1),'x'),put?num('Replicating portfolio today: amount lent at r',-B0):num('Replicating portfolio today: amount borrowed at r',B0)];
 const a=pickSub(pool,R.i(1,3)),b=pickSub(pool2,R.i(1,3));
 const dat=[['S','€ '+fmt(P.S,2)],['X','€ '+fmt(P.X,2)],['T',tstr(P)+', 2 steps']];if(P.ud)dat.push(['u, d per step',fmt(P.u,4)+', '+fmt(t.d,4)]);else dat.push(['σ',rr(P.sig)]);dat.push(['r (cont.)',rr(P.r)]);
 return {title:`Binomial tree: European ${o}`,
  text:`<p>${R.pick(WHO)} values a European ${o} on ${P.name} (no dividends) with a <b>2-step</b> binomial tree${P.ud?' (u and d given)':' (Cox-Ross-Rubinstein)'}.</p>`+info(dat),
  parts:[...a,num(`Value of the ${o} today`,t.v[0][0]),...b],
  sol:[P.ud?`u = ${fmt(t.u,4)}, d = ${fmt(t.d,4)} (given)`:`u = e<sup>σ√Δt</sup> = ${fmt(t.u,4)}, d = 1/u = ${fmt(t.d,4)}`,`p = (e<sup>rΔt</sup> − d)/(u − d) = ${fmt(t.p,4)}`,`Node value = e<sup>−rΔt</sup>[p·f<sub>u</sub> + (1−p)·f<sub>d</sub>]; delta = (f<sub>u</sub> − f<sub>d</sub>)/(S<sub>u</sub> − S<sub>d</sub>)`,
   put?`Replication: Δ = ${fmt(D0,4)} shares (short) + lend p − Δ·S = ${fmt(-B0,4)}`:`Replication: Δ = ${fmt(D0,4)} shares + borrow Δ·S − c = ${fmt(B0,4)}`],
  extra:treeHTML(t,o,true),hint:'Decimals for u, p and delta. '+HINT_EUR};
};}
GEN['binom.call']=binomEu2(false);GEN['binom.put']=binomEu2(true);

/* Black-Scholes: random selection from d1, d2, N(.), prices, deltas, probabilities */
GEN['bs.call']=fx=>{
 const P=draw(()=>{const S=R.r(5,150,2),tf=R.pick(['m','m','w','d']);const o={name:R.pick(CO),S,X:pickStrike(S,R.u(0.8,1.2)),sig:R.r(0.15,0.65,2),r:R.r(0.01,0.07,3)};if(tf==='m')o.Tm=R.pick([1,2,3,6,9,12]);else if(tf==='w')o.weeks=R.pick([3,6,8,13,26]);else o.days=R.pick([30,45,60,90,120,180]);return o;},fx,P=>{P.b=BS(P.S,P.X,P.T,P.r,P.sig);return P.b.c>0.01&&P.b.p>0.01;});
 const b=P.b,all=[num('d<sub>1</sub>',b.d1,'x'),num('d<sub>2</sub>',b.d2,'x'),num('N(d<sub>1</sub>)',b.Nd1,'x'),num('N(d<sub>2</sub>)',b.Nd2,'x'),num('Call value',b.c),num('Put value',b.p),num('Delta of the put',b.dp,'x'),num('Risk-neutral probability that the call is exercised',b.Nd2*100,'pct'),num('Risk-neutral probability that the put is exercised',(1-b.Nd2)*100,'pct')];
 let parts;if(fx&&fx.name==='ALMOSTBROKE')parts=[all[0],all[1],all[4],all[5]];else{parts=pickSub(all,4);if(!parts.some(x=>x.q==='Call value'||x.q==='Put value'))parts[parts.length-1]=R.pick([all[4],all[5]]);parts=all.filter(x=>parts.indexOf(x)>=0);}
 return {title:'Black-Scholes',
  text:`<p>${R.pick(WHO)} prices European options on ${P.name} (no dividends).</p>`+info([['S','€ '+fmt(P.S)],['X','€ '+fmt(P.X)],['T',tstr(P)],['σ',rr(P.sig)],['r (cont.)',rr(P.r)]]),
  parts,
  sol:[`${tconv(P)}; σ√T = ${fmt(P.sig*Math.sqrt(P.T),4)}`,`d<sub>1</sub> = [ln(S/X) + (r + σ²/2)T]/(σ√T) = ${fmt(b.d1,4)}, d<sub>2</sub> = d<sub>1</sub> − σ√T = ${fmt(b.d2,4)}`,`N(d<sub>1</sub>) = ${fmt(b.Nd1,4)}, N(d<sub>2</sub>) = ${fmt(b.Nd2,4)}`,`c = S·N(d<sub>1</sub>) − X·e<sup>−rT</sup>·N(d<sub>2</sub>) = ${fmt(b.c,4)}; p = X·e<sup>−rT</sup>·N(−d<sub>2</sub>) − S·N(−d<sub>1</sub>) = ${fmt(b.p,4)}`,`Δ<sub>put</sub> = N(d<sub>1</sub>) − 1 = ${fmt(b.dp,4)}; P*(call exercised) = N(d<sub>2</sub>), P*(put exercised) = N(−d<sub>2</sub>)`],hint:HINT_EUR+' Exact N(·). Probabilities in % or decimal.'};
};

/* Greeks table: 1 or 2 strike/maturity pairs, random hidden cells (PS2 Q1 / Q7 style) */
GEN['greeks.table']=fx=>{
 const P=draw(()=>{const S=R.r(5,100,2),n=R.i(1,2),pairs=[],used={};while(pairs.length<n){const X=pickStrike(S,R.pick([0.85,0.9,1,1.1,1.15])),Tm=R.pick([1,2,3,6]);if(used[X+'_'+Tm])continue;used[X+'_'+Tm]=1;pairs.push({X,Tm});}return {name:R.pick(CO),S,sig:R.r(0.2,0.5,2),r:R.r(0.02,0.07,3),pairs};},fx,P=>{
  P.pairs.forEach(q=>{const b=BS(P.S,q.X,q.Tm/12,P.r,P.sig);q.v={C:{price:round(b.c,3),delta:round(b.dc,3),gamma:round(b.g,3),theta:round(b.tc/365,4)},P:{price:round(b.p,3),delta:round(b.dp,3),gamma:round(b.g,3),theta:round(b.tp/365,4)}};q.pv=q.X*Math.exp(-P.r*q.Tm/12);q.rx=P.r*q.pv/365;});
  return P.pairs.every(q=>q.v.C.price>0.005&&q.v.P.price>0.005);});
 const rows=['price','delta','gamma','theta'],RN={price:'Price',delta:'Delta',gamma:'Gamma',theta:'Theta (daily)'};
 let hide=P.hide;if(!hide){hide={};let cnt=0;for(let a=0;a<50&&cnt<3;a++){hide={};cnt=0;rows.forEach(r=>{hide[r]=P.pairs.map(()=>{if(Math.random()<0.45){cnt++;return R.pick(['C','P']);}return null;});});}}
 const cols=[];P.pairs.forEach((q,i)=>{cols.push([i,'C']);cols.push([i,'P']);});
 const head=['',...cols.map(c=>`${c[1]==='C'?'Call':'Put'} X = ${fmt(P.pairs[c[0]].X)}, ${P.pairs[c[0]].Tm} m`)];
 const body=rows.map(r=>[RN[r],...cols.map(c=>hide[r][c[0]]===c[1]?'?':fmt(P.pairs[c[0]].v[c[1]][r],r==='theta'?4:3))]);
 const parts=[],sol=[];
 rows.forEach(r=>P.pairs.forEach((q,i)=>{const h=hide[r][i];if(!h)return;const o=h==='C'?'P':'C',g=q.v[o][r];let ans;
  if(r==='price')ans=h==='C'?g+P.S-q.pv:g-P.S+q.pv;else if(r==='delta')ans=h==='C'?g+1:g-1;else if(r==='gamma')ans=g;else ans=h==='C'?g-q.rx:g+q.rx;
  parts.push(num(`${h==='C'?'Call':'Put'} X = ${fmt(q.X)}, ${q.Tm} m: ${RN[r].toLowerCase()}`,ans,r==='price'?'eur':r==='delta'?'x':'g'));}));
 return {title:'Fill in the Greeks table',
  text:`<p>European options on ${P.name} (no dividends), S = € ${fmt(P.S)}, r = ${rr(P.r)}. Fill in the missing values using parity relations only.</p>`+grid(head,body),
  parts,sol:['Price: c − p = S − X·e<sup>−rT</sup>','Delta: Δ<sub>put</sub> = Δ<sub>call</sub> − 1','Gamma: Γ<sub>put</sub> = Γ<sub>call</sub>','Theta: Θ<sub>put</sub> = Θ<sub>call</sub> + rX·e<sup>−rT</sup> per year, so daily: + rX·e<sup>−rT</sup>/365',...P.pairs.map(q=>`X = ${fmt(q.X)}, ${q.Tm} m: X·e<sup>−rT</sup> = ${fmt(q.pv,4)}, rX·e<sup>−rT</sup>/365 = ${fmt(q.rx,5)}`)],hint:'Decimals. Daily theta.'};
};

/* Portfolio: 2-4 positions incl. shares, random questions */
GEN['port.greeks']=fx=>{
 const P=draw(()=>{const S=R.r(10,100,2);return {name:R.pick(CO),S,sig:R.r(0.2,0.45,2),r:R.r(0.02,0.06,3),dS:round(R.sgn()*R.u(0.2,1.5),2)};},fx,P=>{
  if(!P.legs){const used={};P.legs=[];const n=R.i(2,4),withS=Math.random()<0.35;while(P.legs.length<n){if(withS&&!P.legs.some(l=>l.t==='S')){P.legs.push({t:'S',q:R.sgn()*R.i(1,30)*10});continue;}const l={t:R.pick(['C','P']),X:pickStrike(P.S,R.pick([0.85,0.9,1,1.1,1.15])),Tm:R.pick([1,2,3,6]),q:R.sgn()*R.i(1,30)*10};const k=l.t+l.X+'_'+l.Tm;if(used[k])continue;used[k]=1;P.legs.push(l);}}
  P.legs.forEach(l=>{if(l.t==='S'){l.price=P.S;l.d=1;l.g=0;l.th=0;return;}const b=BS(P.S,l.X,l.Tm/12,P.r,P.sig);l.price=round(l.t==='C'?b.c:b.p,3);l.d=round(l.t==='C'?b.dc:b.dp,3);l.g=round(b.g,3);l.th=round((l.t==='C'?b.tc:b.tp)/365,4);});
  return P.legs.every(l=>l.price>=0.005);});
 const sum=k=>P.legs.reduce((s,l)=>s+l.q*l[k],0),V=sum('price'),D=sum('delta'in P.legs[0]?'d':'d'),G=sum('g'),Th=sum('th'),chg=D*P.dS+0.5*G*P.dS*P.dS+Th;
 const all=[num('Market value of the portfolio',V),num('Delta of the portfolio',D,'x'),num('Gamma of the portfolio',G,'g'),num('Theta of the portfolio (per day)',Th),num('Shares to buy (negative = sell) to make it delta-neutral',-D,'sh'),num(`Approx. change in value over one day if S changes by € ${fmt(P.dS,2)} (Δ, Γ and Θ)`,chg)];
 let parts=pickSub(all,4);if(!parts.some(x=>x===all[1]||x===all[4]))parts=all.filter(x=>x===all[1]||parts.indexOf(x)>=0).slice(0,4);
 return {title:'Portfolio of options',
  text:`<p>${R.pick(WHO)} holds the following positions on ${P.name} (S = € ${fmt(P.S)}, one option on one share). Positive = long, negative = short.</p>`+grid(['Instrument','Position','Price','Delta','Gamma','Theta/day'],P.legs.map(l=>[l.t==='S'?'Share':`${l.t==='C'?'Call':'Put'} X = ${fmt(l.X)}, T = ${l.Tm} m`,(l.q>0?'+':'−')+Math.abs(l.q),fmt(l.price,l.t==='S'?2:3),fmt(l.d,3),fmt(l.g,3),fmt(l.th,4)])),
  parts,
  sol:[`Value = Σ n·f = ${fmt(V,3)}; Delta = Σ n·Δ = ${fmt(D,3)}; Gamma = Σ n·Γ = ${fmt(G,3)}; Theta = Σ n·Θ = ${fmt(Th,4)}`,`Delta hedge: buy −Δ = ${fmt(-D,2)} shares (shares: Δ = 1, Γ = 0)`,`ΔΠ ≈ Δ·ΔS + ½Γ·ΔS² + Θ = ${fmt(D*P.dS,3)} + ${fmt(0.5*G*P.dS*P.dS,3)} + ${fmt(Th,4)} = ${fmt(chg,3)}`],hint:'Delta/gamma in share equivalents; values in €.'};
};

/* Delta hedge variants */
GEN['port.dhedge']=fx=>{
 const P=draw(()=>({name:R.pick(CO),S:R.r(10,100,2),D:R.sgn()*R.i(50,600),G:R.r(-60,60,1),Th:R.r(-25,25,2),v:R.pick(['shares','calls','rebal']),dh:R.r(0.3,0.75,2),gh:R.r(0.01,0.08,3),dS:round(R.sgn()*R.u(0.2,2),2)}),fx,P=>Math.abs(P.G)>2);
 const dat=[['Portfolio delta',fmt(P.D,0)],['Portfolio gamma',fmt(P.G,1)],['Portfolio theta (per day)','€ '+fmt(P.Th,2)]];
 if(P.v==='calls'){const n=-P.D/P.dh,G2=P.G+n*P.gh,ch=0.5*G2*P.dS*P.dS;
  return {title:'Delta hedge with traded calls',text:`<p>An option book on ${P.name} has the Greeks below. The trader delta-hedges with traded calls (Δ = ${fmt(P.dh,2)}, Γ = ${fmt(P.gh,3)} per call) instead of shares.</p>`+info(dat),
   parts:[num('Calls to buy (negative = sell)',n,'opt'),num('Gamma of the hedged book',G2,'g'),num(`Approx. change in value of the hedged book if S moves by € ${fmt(P.dS,2)} (ignore theta)`,ch)],
   sol:[`n·${fmt(P.dh,2)} + ${fmt(P.D,0)} = 0 → n = ${fmt(n,2)}`,`New gamma = ${fmt(P.G,1)} + n·${fmt(P.gh,3)} = ${fmt(G2,3)}`,`ΔΠ ≈ ½Γ·ΔS² = ${fmt(ch,3)}`,'Hedging with options changes gamma as well; shares would leave gamma unchanged.'],hint:HINT_EUR};}
 if(P.v==='rebal'){const nd=P.G*P.dS,pl=0.5*P.G*P.dS*P.dS+P.Th;
  return {title:'Rebalancing a delta-neutral book',text:`<p>An option book on ${P.name} was made delta-neutral yesterday with shares. Its gamma is ${fmt(P.G,1)} and its theta is € ${fmt(P.Th,2)} per day. Today the share price changed by € ${fmt(P.dS,2)}.</p>`,
   parts:[num('Approximate new delta of the book',nd,'x'),num('Shares to buy (negative = sell) to restore delta-neutrality',-nd,'sh'),num('Approximate P&L of the book over the day',pl)],
   sol:[`New delta ≈ Γ·ΔS = ${fmt(P.G,1)}·${fmt(P.dS,2)} = ${fmt(nd,2)}`,`Trade −Γ·ΔS = ${fmt(-nd,2)} shares`,`P&L ≈ ½Γ·ΔS² + Θ = ${fmt(pl,3)}`,P.G<0?'Short gamma: after a rise you must buy, after a fall you must sell (buy high, sell low).':'Long gamma: you sell after rises and buy after falls.'],hint:HINT_EUR};}
 const un=P.D*P.dS+0.5*P.G*P.dS*P.dS+P.Th,he=0.5*P.G*P.dS*P.dS+P.Th;
 return {title:'Delta hedge and 24-hour P&L',text:`<p>An option book on ${P.name} (S = € ${fmt(P.S)}) has the following Greeks. Over the next 24 hours the share price changes by € ${fmt(P.dS,2)}.</p>`+info(dat),
  parts:[num('Shares to buy (negative = sell) for a delta hedge',-P.D,'sh'),num('Approx. change in value WITHOUT the hedge',un),num('Approx. change in value of the delta-hedged book',he)],
  sol:[`Delta hedge: buy −Δ = ${fmt(-P.D,0)} shares`,`Unhedged: Δ·ΔS + ½Γ·ΔS² + Θ = ${fmt(un,3)}`,`Hedged (Δ = 0): ½Γ·ΔS² + Θ = ${fmt(he,3)}`],hint:HINT_EUR};
};

/* Payoff strategies: more strategies, random questions */
const STRATS2=STRATS.concat([
 {n:'Long call',l:(a,b,c)=>[{t:'C',K:b,q:1}]},{n:'Long put',l:(a,b,c)=>[{t:'P',K:b,q:1}]},{n:'Short put',l:(a,b,c)=>[{t:'P',K:b,q:-1}]},{n:'Short call',l:(a,b,c)=>[{t:'C',K:b,q:-1}]},
 {n:'Short butterfly with calls',l:(a,b,c)=>[{t:'C',K:a,q:-1},{t:'C',K:b,q:2},{t:'C',K:c,q:-1}]},
 {n:'Short strangle',l:(a,b,c)=>[{t:'P',K:a,q:-1},{t:'C',K:c,q:-1}]},
 {n:'Ratio call spread (long 1, short 2)',l:(a,b,c)=>[{t:'C',K:a,q:1},{t:'C',K:b,q:-2}]},
 {n:'Ratio put spread (long 1, short 2)',l:(a,b,c)=>[{t:'P',K:c,q:1},{t:'P',K:b,q:-2}]},
 {n:'Long condor with calls',l:(a,b,c,d)=>[{t:'C',K:a,q:1},{t:'C',K:b,q:-1},{t:'C',K:c,q:-1},{t:'C',K:d,q:1}]},
 {n:'Long share + long straddle hedge? no',skip:true}
].filter(x=>!x.skip));
GEN['payoff.strat']=fx=>{
 const P=draw(()=>{const S=R.r(30,120,2),step=S<60?5:10;const K2=Math.round(S/step)*step;return {name:R.pick(CO),S,K1:K2-step,K2,K3:K2+step,K4:K2+2*step,step,sig:R.r(0.22,0.4,2),r:R.r(0.02,0.05,3),Tm:R.pick([2,3,6]),st:R.pick(STRATS2)};},fx,P=>{
  P.legs=P.st.l(P.K1,P.K2,P.K3,P.K4);P.legs.forEach(l=>{if(l.t==='S'){l.prem=P.S;l.K=0;}else{const b=BS(P.S,l.K,P.T,P.r,P.sig);l.prem=round(l.t==='C'?b.c:b.p,2);}});
  return P.legs.every(l=>l.prem>=0.05);});
 const cost=costOf(P.legs),ks=kinks(P.legs),lo=ks[0],hi=ks[ks.length-1],bes=breakEvens(P.legs,cost);
 const sAt=R.i(Math.max(1,lo-P.step),hi+P.step),sAt2=R.i(Math.max(1,lo-P.step),hi+P.step);
 const sB=slopeAt(P.legs,lo-1e-6-0.5),sA=slopeAt(P.legs,hi+0.5),pts=[0,...ks].map(x=>payAt(P.legs,x)-cost),mx=sA>0?null:Math.max(...pts),mn=sA<0?null:Math.min(...pts);
 const opt=[num(`Profit at maturity if S<sub>T</sub> = ${sAt}`,payAt(P.legs,sAt)-cost),num(`Payoff at maturity (without premiums) if S<sub>T</sub> = ${sAt2}`,payAt(P.legs,sAt2))];
 if(ks.length>1){opt.push(num(`Slope for S<sub>T</sub> < ${fmt(lo,0)}`,sB,'x',0));const i=R.i(0,ks.length-2);opt.push(num(`Slope for ${fmt(ks[i],0)} < S<sub>T</sub> < ${fmt(ks[i+1],0)}`,slopeAt(P.legs,(ks[i]+ks[i+1])/2),'x',0));opt.push(num(`Slope for S<sub>T</sub> > ${fmt(hi,0)}`,sA,'x',0));}
 else{opt.push(num(`Slope for S<sub>T</sub> < ${fmt(lo,0)}`,sB,'x',0),num(`Slope for S<sub>T</sub> > ${fmt(hi,0)}`,sA,'x',0));}
 if(bes.length)opt.push(num('Lowest break-even share price',bes[0]));if(bes.length>1)opt.push(num('Highest break-even share price',bes[bes.length-1]));
 if(mx!=null)opt.push(num('Maximum profit',mx));if(mn!=null)opt.push(num('Maximum loss (lowest possible profit, negative)',mn));
 const parts=[num('Net cost today (paid +, received −)',cost),...pickSub(opt,R.i(3,4))];
 return {title:'Payoff: '+P.st.n,
  text:`<p>${R.pick(WHO)} sets up a <b>${P.st.n.toLowerCase()}</b> on ${P.name} (S = € ${fmt(P.S)}) with European options maturing in ${tstr(P)}. Ignore interest on the premiums.</p>`+grid(['Instrument','Position','Price today'],P.legs.map(l=>[legName(l),(l.q>0?'long ':'short ')+Math.abs(l.q),fmt(l.prem,2)])),
  parts,
  sol:[`Net cost = Σ n·price = ${fmt(cost,2)}`,`Profit(S<sub>T</sub>) = Σ n·payoff − cost`,'Slope = Σ n over the options in the money in that region (call +1 above X, put −1 below X, share +1)',bes.length?'Break-evens: '+bes.map(x=>fmt(x,2)).join(', '):'No break-even',`Max profit: ${mx==null?'unlimited':fmt(mx,2)}; max loss: ${mn==null?'unlimited':fmt(mn,2)}`],
  extra:plotSVG(P.legs,cost,'profit at T'),hint:'Slopes as numbers (e.g. −1, 0, 2). '+HINT_EUR};
};

/* Arbitrage across strikes */
GEN['strat.strike']=fx=>{
 const P=draw(()=>{const S=R.r(20,120,2),step=S<60?5:10;const X2=Math.round(S/step)*step;return {name:R.pick(CO),S,X1:X2-step,X2,X3:X2+step,Tm:R.pick([2,3,6]),r:R.r(0.02,0.07,3),sig:R.r(0.2,0.45,2),sc:R.pick(['mono','monoP','spread','convex','putUB'])};},fx,P=>{
  const c=[P.X1,P.X2,P.X3].map(x=>BS(P.S,x,P.T,P.r,P.sig).c),pp=[P.X1,P.X2,P.X3].map(x=>BS(P.S,x,P.T,P.r,P.sig).p),pv=x=>x*Math.exp(-P.r*P.T);
  if(P.sc==='mono'){P.c1=round(c[1]-R.u(0.05,0.4),2);P.c2=round(c[1],2);P.profit=P.c2-P.c1;P.ok=P.c1>0.05&&P.c1<P.c2;}
  else if(P.sc==='monoP'){P.p1=round(pp[1],2);P.p2=round(pp[1]-R.u(0.05,0.4),2);P.profit=P.p1-P.p2;P.ok=P.p2>0.05&&P.p2<P.p1;}
  else if(P.sc==='spread'){P.c1=round(c[1]+pv(P.X2-P.X1)+R.u(0.05,0.4),2);P.c2=round(c[1],2);P.profit=P.c1-P.c2-pv(P.X2-P.X1);P.ok=P.c2>0.05&&P.profit>0.01;}
  else if(P.sc==='convex'){P.c1=round(c[0],2);P.c3=round(c[2],2);P.c2=round((P.c1+P.c3)/2+R.u(0.05,0.4),2);P.profit=-(P.c1-2*P.c2+P.c3);P.ok=P.c3>0.05&&P.profit>0.01;}
  else {P.p=round(pv(P.X2)+R.u(0.05,0.5),2);P.profit=P.p-pv(P.X2);P.ok=true;}
  return P.ok;});
 const pv=x=>x*Math.exp(-P.r*P.T);let quotes,rows,why;
 if(P.sc==='mono'){quotes=[[`Call X = ${fmt(P.X1)}`,fmt(P.c1)],[`Call X = ${fmt(P.X2)}`,fmt(P.c2)]];rows=[[`Call X = ${fmt(P.X1)}`,'L'],[`Call X = ${fmt(P.X2)}`,'S'],['Risk-free bond','0']];why=`A call with a lower strike must be worth at least as much: c(${fmt(P.X1)}) ≥ c(${fmt(P.X2)}). Buy the cheap low-strike call, sell the high-strike call (bull spread for a negative price).`;}
 else if(P.sc==='monoP'){quotes=[[`Put X = ${fmt(P.X1)}`,fmt(P.p1)],[`Put X = ${fmt(P.X2)}`,fmt(P.p2)]];rows=[[`Put X = ${fmt(P.X1)}`,'S'],[`Put X = ${fmt(P.X2)}`,'L'],['Risk-free bond','0']];why=`A put with a higher strike must be worth at least as much: p(${fmt(P.X2)}) ≥ p(${fmt(P.X1)}). Buy the high-strike put, sell the low-strike put.`;}
 else if(P.sc==='spread'){quotes=[[`Call X = ${fmt(P.X1)}`,fmt(P.c1)],[`Call X = ${fmt(P.X2)}`,fmt(P.c2)]];rows=[[`Call X = ${fmt(P.X1)}`,'S'],[`Call X = ${fmt(P.X2)}`,'L'],[`Risk-free bond, PV of X<sub>2</sub> − X<sub>1</sub> (long = invest)`,'L']];why=`c<sub>1</sub> − c<sub>2</sub> = ${fmt(P.c1-P.c2,2)} > (X<sub>2</sub> − X<sub>1</sub>)·e<sup>−rT</sup> = ${fmt(pv(P.X2-P.X1),4)}. Sell the bull spread (short c<sub>1</sub>, long c<sub>2</sub>) and invest the PV of X<sub>2</sub> − X<sub>1</sub>: at T you owe at most X<sub>2</sub> − X<sub>1</sub>.`;}
 else if(P.sc==='convex'){quotes=[[`Call X = ${fmt(P.X1)}`,fmt(P.c1)],[`Call X = ${fmt(P.X2)}`,fmt(P.c2)],[`Call X = ${fmt(P.X3)}`,fmt(P.c3)]];rows=[[`Call X = ${fmt(P.X1)} (1 unit)`,'L'],[`Call X = ${fmt(P.X2)} (2 units)`,'S'],[`Call X = ${fmt(P.X3)} (1 unit)`,'L']];why=`c<sub>1</sub> − 2c<sub>2</sub> + c<sub>3</sub> = ${fmt(-P.profit,2)} < 0: the butterfly has a negative cost but a payoff ≥ 0. Buy the butterfly.`;}
 else {quotes=[[`Put X = ${fmt(P.X2)} (European)`,fmt(P.p)]];rows=[[`Put X = ${fmt(P.X2)}`,'S'],['Risk-free bond, PV = X·e<sup>−rT</sup> (long = invest)','L'],['Share','0']];why=`p > X·e<sup>−rT</sup> = ${fmt(pv(P.X2),4)}: sell the put and invest X·e<sup>−rT</sup>; at T you have X, which covers the maximum payout.`;}
 return {title:'Arbitrage across strikes',
  text:`<p>European options on ${P.name} (S = € ${fmt(P.S)}), all with maturity ${tstr(P)}, r = ${rr(P.r)} (cont.). Find the arbitrage.</p>`+info(quotes),
  parts:[pos('Positions (— = not used)',rows.map(r=>({name:r[0],ans:r[1]}))),num('Riskless profit today',P.profit)],
  sol:[why,`Profit today = ${fmt(P.profit,4)}`],hint:'Long = buy/invest, Short = sell/borrow. '+HINT_EUR};
};

/* Generated theory: comparative statics and Greek signs */
GEN['th.stat']=()=>{
 if(Math.random()<0.6){
  const F=[['the share price S increases',{c:'+',p:'-',C:'+',P:'-'}],['the strike X increases',{c:'-',p:'+',C:'-',P:'+'}],['the time to maturity increases (no dividends)',{c:'+',p:'?',C:'+',P:'+'}],['the volatility σ increases',{c:'+',p:'+',C:'+',P:'+'}],['the risk-free rate r increases',{c:'+',p:'-',C:'+',P:'-'}],['the expected dividend increases',{c:'-',p:'+',C:'-',P:'+'}]];
  const O={c:'European call',p:'European put',C:'American call',P:'American put'};const f=R.pick(F),o=R.pick(['c','p','C','P']);
  const opts=['It increases','It decreases','It can go either way','It does not change'],m={'+':0,'-':1,'?':2};
  return {title:'Theory · Comparative statics',text:'',parts:[mc(`What happens to the value of a <b>${O[o]}</b> if ${f[0]}, everything else equal?`,opts,m[f[1][o]])],
   sol:[f[1][o]==='?'?'A European put can lose value with more time: deep in the money, waiting delays receiving X.':`Direction: ${opts[m[f[1][o]]].toLowerCase()}. Intuition: S and X work through the payoff, σ through the option-like asymmetry, r through the PV of X, dividends through the expected drop in S.`],hint:''};}
 const pos=R.pick(['long','short']),ty=R.pick(['call','put']),gk=R.pick(ty==='call'?['delta','gamma','vega','theta']:['delta','gamma','vega']);
 let sg={delta:ty==='call'?1:-1,gamma:1,vega:1,theta:-1}[gk];if(pos==='short')sg=-sg;
 return {title:'Theory · Greek signs',text:'',parts:[mc(`Sign of the <b>${gk}</b> of a <b>${pos} ${ty}</b> (European, no dividends)?`,['Positive','Negative','Zero'],sg>0?0:1)],
  sol:[`Long call: Δ > 0, Γ > 0, vega > 0, Θ < 0. Long put: Δ < 0, Γ > 0, vega > 0 (Θ usually < 0). A short position flips every sign.`],hint:''};
};


/* ---------- Problem set originals ---------- */
GEN['ps.1q1']=()=>{const v=R.pick([{X:160,days:11,r:0.0516,c:6},{X:170,days:45,r:0.055,c:3.25},{X:155,days:100,r:0.0588,c:12.2}]);const t=GEN['bounds.call'](Object.assign({name:'XPTO',S:165.125,amer:true},v));t.orig=`Original: PS1 Q1A, call X = ${v.X}, T = ${v.days} days`;return t;};
GEN['ps.1q3']=()=>{const v=R.pick(['divd','div']);const t=v==='divd'?GEN['binom.divd']({S:80,X:90,Tm:6,D:5,tDm:3,sig:0.25,r:0.06,name:'the asset'}):GEN['bounds.div']({S:80,X:90,Tm:6,D:5,tDm:3,r:0.06,name:'The asset'});t.orig='Original: PS1 Q3 (S = 80, X = 90, income of 5 in 3 months)';return t;};
GEN['ps.1q4']=()=>{const v=R.i(0,2);let t;
 if(v===0)t=GEN['bounds.put']({name:'Santander',S:22,X:25,Tm:3,r:0.05,p:round(0.443-22+25*Math.exp(-0.05*0.25),4)});
 else if(v===1)t=GEN['bounds.call']({name:'Santander',S:22,X:20,Tm:3,r:0.05,c:2.15});
 else t=GEN['payoff.slope']({name:'Santander',S:22,K1:20,K2:25,fixed:true,at:22,legs:[{t:'C',K:20,q:3},{t:'C',K:20,q:-5},{t:'P',K:25,q:2}]});
 t.orig='Original: PS1 Q4 (Santander, S = 22, r = 5 %)'+(v===0?'. Put price from parity with the call X = 25 (TV 0,443).':v===1?', part B':', parts D–E');return t;};
GEN['ps.1q5']=()=>{const put=Math.random()<0.5;const t=GEN['binom.yield']({name:'EuroStoxx-50',S:3700,X:put?3600:3800,put,Tm:2,sig:0.3,q:0.03,r:0.04});t.orig='Original: PS1 Q5 '+(put?'D':'C');return t;};
GEN['ps.1q6']=()=>{const t=GEN['bs.prob']({name:'GEO Corp',S:11,X:12,weeks:3,mu:0.2,sig:0.4,r:0.1,cm:0.13});t.orig='Original: PS1 Q6 A–C';return t;};
GEN['ps.1q9']=()=>{const d=Math.random()<0.5;const t=d?GEN['bs.div']({name:'ALMOSTBROKE',S:5,X:10,Tm:2,sig:0.6,r:0.04,D:0.6,tDm:1}):GEN['bs.call']({name:'ALMOSTBROKE',S:5,X:10,Tm:2,sig:0.6,r:0.04});t.orig='Original: PS1 Q9 '+(d?'C':'A–B');return t;};
GEN['ps.2q1']=()=>{const v=R.i(0,1);let t;
 if(v===0)t=GEN['port.greeks']({name:'Nokia',S:20,sig:0.3,r:0.05,legs:[{t:'C',X:16,Tm:3,q:200},{t:'C',X:20,Tm:1,q:-124},{t:'P',X:16,Tm:3,q:-90}]});
 else t=GEN['greeks.table']({name:'Nokia',S:20,sig:0.3,r:0.05,pairs:[{X:16,Tm:3},{X:20,Tm:1}],hide:{price:[null,'C'],delta:[null,'C'],gamma:['P','P'],theta:['C',null]}});
 t.orig='Original: PS2 Q1 (Nokia, S = 20, σ = 30 %, r = 5 %)';return t;};
GEN['ps.2q3']=()=>{const t=GEN['port.dghedge']({name:'AZT',N:1000,dc:0.29,gc:0.049,hType:'put',dh:-0.15,gh:0.042});t.orig='Original: PS2 Q3 parts 1 and 4';return t;};
GEN['ps.2q7']=()=>{const v=R.i(0,1);let t;
 if(v===0)t=GEN['pcp.arb']({name:'Vinci',S:5,X:5,Tm:3,r:0.05,c:0.372,p:0.25});
 else t=GEN['port.taylor']({name:'Vinci',S:5,X:5,Tm:3,r:0.05,sig:0.35,put:false,dS:1,f:0.372,D:0.558,G:0.451,Th:-0.73});
 t.orig='Original: PS2 Q7 '+(v===0?'part 2 (put at 0,25)':'part 4 (S rises to 6 after one day, table values)');return t;};

/* =========================================================
   Theory pool (multiple choice)
   ========================================================= */
const PV='X·e<sup>−rT</sup>';
const TH=[
// ---- bounds & arbitrage
['arb',`Lower bound of a European call on a non-dividend-paying share?`,`max(S − ${PV}, 0)`,[`max(S − X, 0)`,`max(${PV} − S, 0)`,`S − ${PV}, which can be negative`,`${PV}`],`Call + cash ${PV} is worth max(S<sub>T</sub>, X) ≥ S<sub>T</sub>, so c ≥ S − ${PV}; and c ≥ 0.`],
['arb',`Upper bound of a call option (European or American)?`,`S`,[`X`,`${PV}`,`S − ${PV}`,`There is no upper bound`],`The share pays S<sub>T</sub> ≥ max(S<sub>T</sub> − X, 0), so the call can never be worth more than the share.`],
['arb',`Upper bound of a European put?`,`${PV}`,[`X`,`S`,`max(X − S, 0)`,`S − ${PV}`],`At best (S<sub>T</sub> = 0) the European put pays X at T, worth ${PV} today.`],
['arb',`Upper bound of an American put?`,`X`,[`${PV}`,`S`,`X − S`,`S + X`],`It can be exercised immediately, receiving at most X.`],
['arb',`Lower bound of a European put on a non-dividend-paying share?`,`max(${PV} − S, 0)`,[`max(X − S, 0)`,`max(S − ${PV}, 0)`,`${PV}`,`0 only`],`Put + share is worth max(X, S<sub>T</sub>) ≥ X at T, so p + S ≥ ${PV}.`],
['arb',`Lower bound of an American put?`,`max(X − S, 0)`,[`max(${PV} − S, 0)`,`${PV}`,`S − X`,`0 only`],`Immediate exercise gives X − S, so P ≥ X − S.`],
['arb',`Put-call parity for European options on a non-dividend-paying share:`,`c + ${PV} = p + S`,[`c + S = p + ${PV}`,`c − p = X − S`,`c + X = p + S`,`c = p for at-the-money options`],`Fiduciary call (call + bond) and protective put (put + share) both pay max(S<sub>T</sub>, X).`],
['arb',`Put-call parity with known dividends of present value D:`,`c + D + ${PV} = p + S`,[`c + ${PV} = p + S + D`,`c + ${PV} = p + S − D·e<sup>rT</sup>`,`c − D + ${PV} = p + S`,`Dividends do not change the parity`],`The share in the protective put loses D, so you replace S by S − D: c + ${PV} = p + S − D.`],
['arb',`Put-call parity with a continuous dividend yield q:`,`c + ${PV} = p + S·e<sup>−qT</sup>`,[`c + X·e<sup>−qT</sup> = p + S`,`c + ${PV} = p + S·e<sup>qT</sup>`,`c + ${PV} = p + S − q`,`c·e<sup>−qT</sup> + ${PV} = p + S`],`Holding e<sup>−qT</sup> shares today grows to exactly one share at T when the dividends are reinvested.`],
['arb',`For American options on a non-dividend-paying share, which relation holds?`,`S − X ≤ C − P ≤ S − ${PV}`,[`C − P = S − ${PV}`,`S − ${PV} ≤ C − P ≤ S − X`,`C − P ≥ S`,`C − P = S − X`],`The parity only holds as an inequality for American options because of the early exercise of the put.`],
['arb',`A European call trades below S − ${PV}. How do you exploit it?`,`Buy the call, short the share, invest ${PV}`,[`Sell the call, buy the share, borrow ${PV}`,`Buy the call and buy the share`,`Sell the call, short the share, invest ${PV}`,`No arbitrage is possible with European options`],`You receive S − c − ${PV} > 0 today. At T you buy back the share for min(S<sub>T</sub>, X) and keep max(X − S<sub>T</sub>, 0) ≥ 0.`],
['arb',`A European put trades below ${PV} − S. How do you exploit it?`,`Buy the put, buy the share, borrow ${PV}`,[`Sell the put, short the share, invest ${PV}`,`Buy the put and invest ${PV}`,`Sell the put and buy the share`,`Exercise the put immediately`],`Today: ${PV} − S − p > 0. At T: max(S<sub>T</sub>, X) − X ≥ 0.`],
['arb',`Market prices give c − p > S − ${PV}. The arbitrage is:`,`Sell the call, buy the put, buy the share, borrow ${PV}`,[`Buy the call, sell the put, short the share, lend ${PV}`,`Buy the call and the put`,`Sell the call and the put, lend ${PV}`,`No arbitrage: only the sign of c − p matters`],`The call is expensive relative to the put: sell the "expensive" side (fiduciary call) and buy the "cheap" side (protective put).`],
['arb',`Market prices give c − p < S − ${PV}. The arbitrage is:`,`Buy the call, sell the put, short the share, invest ${PV}`,[`Sell the call, buy the put, buy the share, borrow ${PV}`,`Buy the put and the share`,`Sell the call and lend ${PV}`,`Buy the call and borrow ${PV}`],`The fiduciary call (c + ${PV}) is cheap relative to the protective put (p + S): buy it and sell the protective put.`],
['arb',`After exploiting a call lower-bound violation (long call, short share, invested ${PV}), the payoff at T is:`,`max(X − S<sub>T</sub>, 0) ≥ 0`,[`Exactly 0 in all states`,`S<sub>T</sub> − X`,`Negative if S<sub>T</sub> > X`,`X − S<sub>T</sub>, which can be negative`],`If S<sub>T</sub> > X: exercise, use the share to close the short: 0. If S<sub>T</sub> ≤ X: buy the share for S<sub>T</sub> with X: X − S<sub>T</sub>.`],
['arb',`The time value of an option is:`,`Option price − intrinsic value`,[`Intrinsic value − option price`,`Option price − lower bound`,`Option price discounted at r`,`The theta of the option`],`Intrinsic value = value if exercised now; the rest is time value.`],
['arb',`For two European calls with X<sub>1</sub> < X<sub>2</sub> (same T), which must hold?`,`0 ≤ c<sub>1</sub> − c<sub>2</sub> ≤ (X<sub>2</sub> − X<sub>1</sub>)·e<sup>−rT</sup>`,[`c<sub>1</sub> ≤ c<sub>2</sub>`,`c<sub>1</sub> − c<sub>2</sub> ≥ X<sub>2</sub> − X<sub>1</sub>`,`c<sub>1</sub> − c<sub>2</sub> = X<sub>2</sub> − X<sub>1</sub>`,`c<sub>1</sub> + c<sub>2</sub> ≤ S`],`A bull spread pays between 0 and X<sub>2</sub> − X<sub>1</sub>, so its price lies between 0 and the PV of X<sub>2</sub> − X<sub>1</sub>.`],
['arb',`Three equally spaced strikes X<sub>1</sub> < X<sub>2</sub> < X<sub>3</sub>. Convexity requires:`,`c<sub>2</sub> ≤ ½(c<sub>1</sub> + c<sub>3</sub>)`,[`c<sub>2</sub> ≥ ½(c<sub>1</sub> + c<sub>3</sub>)`,`c<sub>2</sub> = c<sub>1</sub> − c<sub>3</sub>`,`c<sub>1</sub> ≤ c<sub>2</sub> ≤ c<sub>3</sub>`,`No restriction exists`],`Otherwise the butterfly (long c<sub>1</sub>, short 2 c<sub>2</sub>, long c<sub>3</sub>) would cost less than zero while paying ≥ 0.`],
['arb',`Which statement about maturity is always true?`,`An American option with a longer maturity is worth at least as much as an otherwise identical shorter one`,[`A longer European put is always worth more`,`A longer European option is always worth less`,`Maturity does not affect option values`,`Only puts gain value with maturity`],`The longer American option includes all exercise opportunities of the shorter one. A deep ITM European put can be worth less with more time.`],
['arb',`A box spread (bull call spread + bear put spread with X<sub>1</sub> < X<sub>2</sub>) should cost:`,`(X<sub>2</sub> − X<sub>1</sub>)·e<sup>−rT</sup>`,[`X<sub>2</sub> − X<sub>1</sub>`,`0`,`c<sub>1</sub> − p<sub>2</sub>`,`It depends on the volatility`],`The payoff is X<sub>2</sub> − X<sub>1</sub> in every state: a riskless bond.`],
// ---- American options
['amer',`When is it optimal to exercise an American call on a non-dividend-paying share early?`,`Never`,[`When it is deep in the money`,`Just before maturity`,`When interest rates are high`,`When volatility falls`],`C ≥ S − ${PV} > S − X: selling the call is always worth more than exercising it.`],
['amer',`An American call on a dividend-paying share can be optimally exercised early:`,`Just before an ex-dividend date`,[`Never`,`Right after the ex-dividend date`,`At any time when S > X`,`Only when r = 0`],`Exercising captures the dividend; the share price drops on the ex-date.`],
['amer',`Why can early exercise of an American put on a non-dividend-paying share be optimal?`,`Deep in the money, receiving X now and earning interest on it beats waiting`,[`Because puts always have negative time value`,`Because the put price can exceed X`,`Because volatility is irrelevant for puts`,`It is never optimal`],`The maximum remaining gain is limited (S can fall at most to 0), while the interest on X is certain.`],
['amer',`Why can a European put have a <b>negative</b> time value?`,`Deep in the money its value approaches ${PV} − S, which is below X − S, and it cannot be exercised now`,[`Because European puts can be exercised early`,`Because of dividends only`,`Because volatility is negative`,`It cannot; time value is always ≥ 0`],`Waiting delays receiving X, which costs interest. An American put cannot have negative time value.`],
['amer',`Can an American put have a negative time value?`,`No, because P ≥ X − S at all times`,[`Yes, deep in the money`,`Yes, when r is high`,`Only shortly before maturity`,`Yes, when dividends are paid`],`If P < X − S, buy the put and the share and exercise immediately: arbitrage.`],
['amer',`Can a European call on a non-dividend-paying share have a negative time value?`,`No, because c ≥ S − ${PV} ≥ S − X`,[`Yes, deep in the money`,`Yes, when r is high`,`Yes, just before maturity`,`Yes, when volatility is low`],`With dividends it can, because then c ≥ S − D − ${PV}, which may be below S − X.`],
['amer',`How do you value an American option in a binomial tree?`,`At each node take max(exercise value, discounted risk-neutral expected value)`,[`Value it like a European option and add the intrinsic value`,`Use the real-world probabilities`,`Only check exercise at maturity`,`Take the minimum of exercise and continuation value`],`Work backwards; replace the continuation value by the exercise value where it is higher.`],
['amer',`Which factor makes early exercise of an American put MORE attractive?`,`A higher interest rate`,[`A higher volatility`,`A larger expected dividend`,`A higher share price`,`A longer time to maturity combined with high volatility`],`Higher r raises the gain from receiving X early. Volatility and dividends raise the value of waiting.`],
['amer',`The relation between an American and a European put (same X, T) is:`,`P ≥ p; the difference is the early exercise premium`,[`P = p always`,`P ≤ p`,`P = p + X − S`,`P − p = ${PV}`],`The right to exercise early can only add value.`],
['amer',`For a non-dividend-paying share, the American call price equals:`,`The European call price`,[`The European put price`,`The intrinsic value`,`The European call price + X − ${PV}`,`S − X`],`It is never exercised early, so it is effectively European.`],
['amer',`An American put trades below X − S. The arbitrage is:`,`Buy the put and the share, exercise immediately`,[`Sell the put and short the share`,`Buy the put and wait until maturity`,`Sell the put and invest X`,`There is no arbitrage with American options`],`Profit = X − S − P > 0 immediately.`],
// ---- income
['inc',`Effect of a higher expected dividend on option values:`,`Calls fall, puts rise`,[`Calls rise, puts fall`,`Both rise`,`Both fall`,`No effect`],`The share price drops by the dividend on the ex-date, and option holders do not receive it.`],
['inc',`In Black-Scholes, a known discrete dividend is handled by:`,`Replacing S by S − PV(dividends)`,[`Replacing r by r − D`,`Adding PV(D) to X`,`Increasing σ`,`Ignoring it`],`Only the risky part S − PV(D) follows the lognormal process.`],
['inc',`In Black-Scholes-Merton with a continuous dividend yield q:`,`Replace S by S·e<sup>−qT</sup>`,[`Replace r by r + q`,`Replace X by X·e<sup>−qT</sup>`,`Replace σ by σ − q`,`Add q to d<sub>2</sub> only`],`c = S·e<sup>−qT</sup>N(d<sub>1</sub>) − ${PV}·N(d<sub>2</sub>), with r − q in d<sub>1</sub>.`],
['inc',`Lower bound of a European call when dividends with PV D are paid:`,`max(S − D − ${PV}, 0)`,[`max(S − ${PV}, 0)`,`max(S + D − ${PV}, 0)`,`max(S − X − D, 0)`,`S − D`],`Same argument as without dividends, using S − D.`],
['inc',`Lower bound of a European put when dividends with PV D are paid:`,`max(D + ${PV} − S, 0)`,[`max(${PV} − S, 0)`,`max(${PV} − S − D, 0)`,`D + X − S`,`${PV}`],`The put holder benefits from the dividend-induced fall in S.`],
['inc',`Risk-neutral up-probability in a binomial tree for an index with dividend yield q:`,`p = (e<sup>(r−q)Δt</sup> − d)/(u − d)`,[`p = (e<sup>rΔt</sup> − d)/(u − d)`,`p = (e<sup>(r+q)Δt</sup> − d)/(u − d)`,`p = (1 − d)/(u − d)`,`p = (u − e<sup>−qΔt</sup>)/(u − d)`],`The index is expected to grow at r − q in a risk-neutral world.`],
['inc',`For options on futures in a binomial tree, the risk-neutral probability is:`,`p = (1 − d)/(u − d)`,[`p = (e<sup>rΔt</sup> − d)/(u − d)`,`p = (e<sup>(r−q)Δt</sup> − d)/(u − d)`,`p = 0.5`,`p = u/(u + d)`],`A futures contract costs nothing to enter, so it behaves like an asset with q = r.`],
['inc',`Delta of a European call on an asset with dividend yield q:`,`e<sup>−qT</sup>·N(d<sub>1</sub>)`,[`N(d<sub>1</sub>)`,`N(d<sub>2</sub>)`,`e<sup>−rT</sup>·N(d<sub>1</sub>)`,`e<sup>−qT</sup>·N(d<sub>2</sub>)`],`Differentiate S·e<sup>−qT</sup>N(d<sub>1</sub>) − ${PV}N(d<sub>2</sub>) with respect to S.`],
['inc',`Dividends and early exercise:`,`Dividends make early exercise of calls more likely and of puts less likely`,[`Dividends make early exercise of puts more likely`,`Dividends never affect early exercise`,`Dividends make early exercise of both less likely`,`With dividends, American = European`],`The call holder wants to capture the dividend; the put holder wants to wait for the price drop.`],
['inc',`In the binomial model with a known dollar dividend (S* method), the tree is built for:`,`S* = S − PV(dividends), with the same u and d`,[`S + PV(dividends)`,`S with u and d reduced by the dividend`,`The dividend only, not the share`,`S, ignoring the dividend`],`The risky component S* is assumed to follow the binomial process; PV(D) is added back at nodes before the ex-date.`],
['inc',`For a currency option, the foreign risk-free rate plays the role of:`,`The dividend yield q`,[`The domestic rate r`,`The volatility`,`The strike`,`Nothing, it is irrelevant`],`Holding foreign currency earns r<sub>f</sub>, like a continuous dividend.`],
// ---- binomial
['binom',`In the Cox-Ross-Rubinstein tree, u and d are:`,`u = e<sup>σ√Δt</sup>, d = 1/u`,[`u = 1 + σ, d = 1 − σ`,`u = e<sup>rΔt</sup>, d = e<sup>−rΔt</sup>`,`u = e<sup>σΔt</sup>, d = e<sup>−σΔt</sup>`,`u = σ√Δt, d = −σ√Δt`],`This choice matches the volatility of the share over Δt.`],
['binom',`The risk-neutral probability of an up move (no dividends):`,`p = (e<sup>rΔt</sup> − d)/(u − d)`,[`p = (u − e<sup>rΔt</sup>)/(u − d)`,`p = (e<sup>μΔt</sup> − d)/(u − d)`,`p = 0.5`,`p = (1 − d)/(u − d)`],`Chosen so that the expected share return equals r.`],
['binom',`Why do the real-world probabilities not matter for the option value in the binomial model?`,`The option can be replicated with shares and bonds, so no-arbitrage pins down its price`,[`Because investors are risk-neutral in reality`,`Because the real probability is always 0.5`,`Because the share price is not random`,`They matter; the model uses them`],`Risk preferences are already reflected in the share price.`],
['binom',`The delta at a node of a binomial tree is:`,`(f<sub>u</sub> − f<sub>d</sub>)/(S<sub>u</sub> − S<sub>d</sub>)`,[`(S<sub>u</sub> − S<sub>d</sub>)/(f<sub>u</sub> − f<sub>d</sub>)`,`f<sub>u</sub>/S<sub>u</sub>`,`p·f<sub>u</sub> + (1 − p)·f<sub>d</sub>`,`(f<sub>u</sub> − f<sub>d</sub>)/S`],`Number of shares that makes Δ shares − 1 option riskless over the next step.`],
['binom',`The replicating portfolio of a call in a one-step tree consists of:`,`Δ > 0 shares and borrowing`,[`Δ < 0 shares and lending`,`Only shares`,`Only bonds`,`A put and a bond`],`Calls = leveraged long share position; puts = short shares + lending.`],
['binom',`What condition rules out arbitrage in a binomial tree?`,`d < e<sup>rΔt</sup> < u`,[`u > 1 only`,`p = 0.5`,`u·d = 1`,`d < u < e<sup>rΔt</sup>`],`Otherwise the share would dominate the bond (or vice versa) in every state.`],
['binom',`At the last step before maturity, a European call that ends in the money in both states has delta:`,`1`,[`0`,`0.5`,`N(d<sub>1</sub>)`,`It depends on p`],`f<sub>u</sub> − f<sub>d</sub> = (S<sub>u</sub> − X) − (S<sub>d</sub> − X) = S<sub>u</sub> − S<sub>d</sub>.`],
['binom',`At the same node of a tree (European, same X, no income), put and call deltas satisfy:`,`Δ<sub>put</sub> = Δ<sub>call</sub> − 1`,[`Δ<sub>put</sub> = −Δ<sub>call</sub>`,`Δ<sub>put</sub> = 1 − Δ<sub>call</sub>`,`Δ<sub>put</sub> = Δ<sub>call</sub>`,`No relation`],`From parity c − p = S − ${PV}: the derivative with respect to S is 1.`],
['binom',`The value at a node of a binomial tree is:`,`e<sup>−rΔt</sup>[p·f<sub>u</sub> + (1 − p)·f<sub>d</sub>]`,[`p·f<sub>u</sub> + (1 − p)·f<sub>d</sub>`,`e<sup>−μΔt</sup>[p·f<sub>u</sub> + (1 − p)·f<sub>d</sub>]`,`max(f<sub>u</sub>, f<sub>d</sub>)`,`(f<sub>u</sub> + f<sub>d</sub>)/2`],`Risk-neutral expected value discounted at r.`],
['binom',`As the number of steps increases, the binomial value of a European option:`,`Converges to the Black-Scholes value`,[`Diverges`,`Converges to the intrinsic value`,`Converges to S`,`Does not change`],`The binomial share price process converges to a lognormal process.`],
// ---- Black-Scholes
['bs',`N(d<sub>2</sub>) in the Black-Scholes formula is:`,`The risk-neutral probability that the call is exercised`,[`The delta of the call`,`The real-world exercise probability`,`The probability that the put is exercised`,`The gamma of the call`],`P*(S<sub>T</sub> > X) = N(d<sub>2</sub>).`],
['bs',`How do you get the real-world probability that a call is exercised?`,`Use μ instead of r in d<sub>2</sub>`,[`Use N(d<sub>1</sub>)`,`Use N(−d<sub>2</sub>)`,`It equals N(d<sub>2</sub>)`,`Use σ = 0`],`P(S<sub>T</sub> > X) = N([ln(S/X) + (μ − σ²/2)T]/(σ√T)).`],
['bs',`d<sub>1</sub> in Black-Scholes is:`,`[ln(S/X) + (r + σ²/2)T]/(σ√T)`,[`[ln(S/X) + (r − σ²/2)T]/(σ√T)`,`[ln(X/S) + (r + σ²/2)T]/(σ√T)`,`[ln(S/X) + rT]/σ`,`(S − X)/(σ√T)`],`d<sub>2</sub> = d<sub>1</sub> − σ√T.`],
['bs',`Which is NOT a Black-Scholes assumption?`,`The volatility changes randomly over time`,[`The share price is lognormal`,`Trading is continuous without transaction costs`,`r is constant and known`,`There are no riskless arbitrage opportunities`],`BS assumes constant σ and r.`],
['bs',`Implied volatility is:`,`The σ that makes the Black-Scholes price equal to the market price`,[`The historical standard deviation of returns`,`σ√T`,`The volatility of the option price`,`The volatility under the real-world measure`],`If implied σ > historical σ, the option looks expensive relative to history.`],
['bs',`Under the lognormal model, ln S<sub>T</sub> is distributed as:`,`N(ln S + (μ − σ²/2)T, σ²T)`,[`N(ln S + μT, σ²T)`,`N(ln S, σ²)`,`N(S·e<sup>μT</sup>, σ²T)`,`N(ln S + (μ + σ²/2)T, σT)`],`Expected value of S<sub>T</sub> = S·e<sup>μT</sup>.`],
['bs',`Why does the expected return μ not appear in Black-Scholes?`,`The option can be hedged with the share, so valuation is risk-neutral`,[`Because μ = r in reality`,`Because μ is always 0`,`Because σ already includes μ`,`Because options do not depend on the share`],`A riskless delta-hedged portfolio must earn r, whatever μ is.`],
['bs',`An increase in volatility (everything else equal):`,`Raises both call and put values`,[`Raises calls, lowers puts`,`Lowers both`,`Has no effect on European options`,`Raises puts only`],`Vega is positive for long calls and puts.`],
['bs',`An increase in r (everything else equal):`,`Raises calls and lowers puts`,[`Lowers calls and raises puts`,`Raises both`,`Lowers both`,`No effect`],`The PV of the strike falls.`],
['bs',`The Black-Scholes put formula is:`,`p = ${PV}·N(−d<sub>2</sub>) − S·N(−d<sub>1</sub>)`,[`p = S·N(−d<sub>1</sub>) − ${PV}·N(−d<sub>2</sub>)`,`p = ${PV}·N(d<sub>2</sub>) − S·N(d<sub>1</sub>)`,`p = c + S − ${PV}`,`p = X·N(−d<sub>1</sub>) − S·N(−d<sub>2</sub>)`],`Follows from put-call parity.`],
['bs',`Under the risk-neutral measure, E*[S<sub>T</sub>] equals:`,`S·e<sup>rT</sup>`,[`S·e<sup>μT</sup>`,`S`,`X`,`S·e<sup>σT</sup>`],`In a risk-neutral world every asset grows at r.`],
// ---- Greeks
['greeks',`Delta of a European call / put (no dividends):`,`N(d<sub>1</sub>) / N(d<sub>1</sub>) − 1`,[`N(d<sub>2</sub>) / N(d<sub>2</sub>) − 1`,`N(d<sub>1</sub>) / −N(d<sub>1</sub>)`,`N(d<sub>1</sub>) / 1 − N(d<sub>1</sub>)`,`d<sub>1</sub> / d<sub>2</sub>`],`Call delta between 0 and 1, put delta between −1 and 0.`],
['greeks',`Gamma of a call vs. gamma of a put (same X, T):`,`They are equal`,[`Put gamma = −call gamma`,`Put gamma = 1 − call gamma`,`Put gamma = call gamma − 1`,`Put gamma is always 0`],`c − p = S − ${PV} is linear in S, so second derivatives coincide.`],
['greeks',`Gamma is highest for options that are:`,`At the money and close to maturity`,[`Deep in the money with long maturity`,`Deep out of the money`,`Long-dated at the money`,`Gamma is the same for all options`],`Delta changes fastest around the strike when little time is left.`],
['greeks',`Theta of long options is usually negative. An exception is:`,`A deep in-the-money European put`,[`An at-the-money call`,`A deep OTM call`,`A long straddle`,`There is no exception`],`Its value moves towards ${PV} − S, which rises as time passes.`],
['greeks',`Relation between put and call theta (European, no dividends, annual):`,`Θ<sub>put</sub> = Θ<sub>call</sub> + rX·e<sup>−rT</sup>`,[`Θ<sub>put</sub> = Θ<sub>call</sub> − rX·e<sup>−rT</sup>`,`Θ<sub>put</sub> = −Θ<sub>call</sub>`,`Θ<sub>put</sub> = Θ<sub>call</sub>`,`Θ<sub>put</sub> = Θ<sub>call</sub> + X`],`Time derivative of the parity: d(${PV})/dt = rX·e<sup>−rT</sup>.`],
['greeks',`Delta and gamma of one share:`,`Δ = 1, Γ = 0`,[`Δ = 0, Γ = 1`,`Δ = 1, Γ = 1`,`Δ = N(d<sub>1</sub>), Γ = 0`,`Δ = 0, Γ = 0`],`That is why shares can fix delta but not gamma.`],
['greeks',`Delta of a long forward contract on a non-dividend-paying share:`,`1`,[`0`,`e<sup>rT</sup>`,`N(d<sub>1</sub>)`,`−1`],`Value of a long forward = S − K·e<sup>−rT</sup>, so dV/dS = 1.`],
['greeks',`The delta of a portfolio is:`,`The sum of position × delta of each instrument`,[`The average of the deltas`,`The delta of the largest position`,`The product of the deltas`,`Always 0 for options portfolios`],`Greeks are additive.`],
['greeks',`Second-order approximation of the change in a portfolio value:`,`ΔΠ ≈ Θ·Δt + Δ·ΔS + ½Γ·(ΔS)²`,[`ΔΠ ≈ Δ·ΔS + Γ·(ΔS)²`,`ΔΠ ≈ Θ + Δ + Γ`,`ΔΠ ≈ Δ·ΔS − ½Γ·ΔS`,`ΔΠ ≈ Γ·ΔS + ½Δ·(ΔS)²`],`Taylor expansion in S and t.`],
['greeks',`For a delta-neutral portfolio, the Black-Scholes PDE implies:`,`Θ + ½σ²S²Γ = rΠ`,[`Θ = Γ`,`Θ + Γ = 0 always`,`Θ = rΠ + Γ`,`Δ = Γ`],`Large positive gamma usually comes with large negative theta.`],
['greeks',`Vega of a long option is:`,`Positive and highest near the money`,[`Negative`,`Highest deep out of the money`,`Zero for European options`,`Equal to gamma`],`Long options gain from higher volatility.`],
['greeks',`A long at-the-money straddle has approximately:`,`Δ ≈ 0, Γ > 0, Θ < 0`,[`Δ ≈ 1, Γ < 0, Θ > 0`,`Δ ≈ 0, Γ < 0, Θ > 0`,`Δ ≈ −1, Γ = 0`,`Δ ≈ 0, Γ = 0, Θ = 0`],`Call delta + put delta ≈ 0.5 − 0.5; both gammas are positive.`],
// ---- hedging
['hedge',`To delta-hedge a SHORT position in N calls with delta Δ you:`,`Buy N·Δ shares`,[`Sell N·Δ shares`,`Buy N shares`,`Buy N·Γ shares`,`Buy N/Δ shares`],`Short calls have delta −N·Δ.`],
['hedge',`Why must a delta hedge be rebalanced?`,`Delta changes with S and with time (gamma, charm)`,[`Because the share pays dividends`,`Because delta is constant`,`Because r changes daily`,`It does not need to be rebalanced`],`Delta-neutral only holds locally.`],
['hedge',`To make a portfolio gamma-neutral you must use:`,`Traded options (non-linear instruments), then adjust delta with shares`,[`Shares only`,`Forwards only`,`Bonds`,`Shares first, then options, never re-adjusting delta`],`Shares and forwards have Γ = 0. The options used for the gamma hedge change delta, so shares come last.`],
['hedge',`Number of traded options needed for gamma neutrality:`,`−Γ<sub>portfolio</sub>/Γ<sub>option</sub>`,[`Γ<sub>portfolio</sub>/Γ<sub>option</sub>`,`−Δ<sub>portfolio</sub>/Γ<sub>option</sub>`,`−Γ<sub>option</sub>/Γ<sub>portfolio</sub>`,`−Δ<sub>portfolio</sub>`],`n·Γ<sub>option</sub> + Γ<sub>portfolio</sub> = 0.`],
['hedge',`A delta-hedged SHORT option position (short gamma) over 24 hours:`,`Gains from theta if S barely moves, loses after large moves`,[`Gains after large moves in either direction`,`Is completely riskless`,`Loses only if S falls`,`Is unaffected by S`],`½Γ(ΔS)² < 0 for negative gamma.`],
['hedge',`A delta-hedged LONG option position:`,`Gains after large moves, loses theta when S stays still`,[`Gains only if S rises`,`Gains from theta`,`Has negative gamma`,`Has zero value change`],`Long gamma, negative theta.`],
['hedge',`Dynamic delta hedging of a short call means you tend to:`,`Buy shares after price rises and sell after price falls`,[`Sell after rises and buy after falls`,`Never trade`,`Only buy shares`,`Only trade at maturity`],`The "buy high, sell low" cost is, on average, the option premium.`],
['hedge',`A bank short calls delta-hedges by SELLING puts instead of buying shares. Compared with the share hedge:`,`Gamma becomes more negative, so the hedge performs worse for large moves`,[`Gamma becomes zero`,`The hedge becomes perfect`,`Gamma becomes positive`,`There is no difference`],`Short calls and short puts both have negative gamma.`],
['hedge',`Increasing the rebalancing frequency of a delta hedge:`,`Improves the hedge but raises transaction costs`,[`Has no effect`,`Makes the hedge worse`,`Removes the need for gamma`,`Eliminates transaction costs`],`In the limit (continuous) the hedge is perfect under BS assumptions.`],
['hedge',`At maturity, a delta-hedged short call that ends deep in the money holds:`,`About one share per call (delta → 1)`,[`No shares`,`Half a share`,`A short share position`,`Two shares`],`Delta → 1 for ITM calls at maturity; the shares are delivered.`],
// ---- payoffs & strategies
['pay',`Slope of the payoff of a long call: below X / above X?`,`0 / +1`,[`+1 / 0`,`−1 / 0`,`0 / −1`,`+1 / +1`],`Payoff max(S<sub>T</sub> − X, 0).`],
['pay',`Slope of the payoff of a long put: below X / above X?`,`−1 / 0`,[`+1 / 0`,`0 / −1`,`0 / +1`,`−1 / −1`],`Payoff max(X − S<sub>T</sub>, 0).`],
['pay',`Slope of the payoff of a short put below X?`,`+1`,[`−1`,`0`,`−2`,`It depends on the premium`],`Short put payoff = −max(X − S<sub>T</sub>, 0).`],
['pay',`Break-evens of a long straddle with strike X and total premium P:`,`X − P and X + P`,[`X only`,`X ± P/2`,`X + P only`,`P − X and P + X`],`You need the move to cover the premium in either direction.`],
['pay',`A long strangle (put X<sub>1</sub>, call X<sub>2</sub>, X<sub>1</sub> < X<sub>2</sub>) compared with a straddle:`,`It is cheaper but needs a larger move to profit`,[`It is more expensive with a smaller required move`,`It has unlimited downside`,`It is a bet on low volatility`,`It has the same payoff`],`Both legs are out of the money.`],
['pay',`A butterfly with calls (long X<sub>1</sub>, short 2 X<sub>2</sub>, long X<sub>3</sub>) is a bet that:`,`S<sub>T</sub> stays close to X<sub>2</sub> (low volatility)`,[`S<sub>T</sub> moves a lot`,`S<sub>T</sub> rises strongly`,`S<sub>T</sub> falls strongly`,`Interest rates rise`],`Maximum payoff X<sub>2</sub> − X<sub>1</sub> at S<sub>T</sub> = X<sub>2</sub>.`],
['pay',`Maximum payoff of a bull spread with calls X<sub>1</sub> < X<sub>2</sub>:`,`X<sub>2</sub> − X<sub>1</sub>`,[`Unlimited`,`X<sub>1</sub>`,`c<sub>1</sub> − c<sub>2</sub>`,`X<sub>2</sub>`],`Above X<sub>2</sub> the short call caps the gain.`],
['pay',`A bear spread with puts consists of:`,`Long put with the higher strike, short put with the lower strike`,[`Long put with the lower strike, short put with the higher strike`,`Two long puts`,`Long call and long put`,`Short put and long share`],`Profits if the price falls; gain capped at X<sub>2</sub> − X<sub>1</sub>.`],
['pay',`Payoff of a protective put (long share + long put X):`,`max(S<sub>T</sub>, X)`,[`min(S<sub>T</sub>, X)`,`max(S<sub>T</sub> − X, 0)`,`S<sub>T</sub> + X`,`X − S<sub>T</sub>`],`By parity it equals a call plus a bond paying X.`],
['pay',`A covered call (long share + short call) has the same payoff as:`,`A short put plus a bond paying X`,[`A long put plus a bond`,`A long call`,`A long straddle`,`A short share`],`S + (−c) = −p + ${PV} by parity.`],
['pay',`The slope of a portfolio payoff in a region between strikes equals:`,`The sum of the slopes of all positions in that region`,[`The slope of the largest position`,`Always +1 or −1`,`The number of options held`,`Zero`],`Add +1 per long ITM call, −1 per long ITM put, +1 per share (signs flip for shorts).`],
['pay',`Strip vs. strap:`,`Strip = 1 call + 2 puts (bearish volatility bet); strap = 2 calls + 1 put (bullish)`,[`Strip = 2 calls + 1 put; strap = 1 call + 2 puts`,`Both are spreads`,`Both have limited upside`,`They are the same as a straddle`],`Same strike and maturity for all legs.`],
['pay',`A portfolio of 3 long calls and 5 short calls (same X): slope above X?`,`−2`,[`+2`,`+8`,`−5`,`0`],`3·(+1) + 5·(−1) = −2.`],
['pay',`A butterfly can be built with calls or with puts. The cheapest way to build it is found by:`,`Comparing the net costs of both versions at market prices (they should be equal without arbitrage)`,[`Always using calls`,`Always using puts`,`Choosing the version with the higher gamma`,`Using the version with more legs`],`By parity both versions have the same payoff, so any price difference is an arbitrage.`],
['pay',`To bet on a large move of the underlying in either direction, a trader buys:`,`A straddle (or strangle)`,[`A butterfly`,`A bull spread`,`A covered call`,`A short straddle`],`Long volatility position.`],
['fut',`No-arbitrage forward price on a non-dividend-paying share:`,`F<sub>0</sub> = S·e<sup>rT</sup>`,[`F<sub>0</sub> = S·e<sup>−rT</sup>`,`F<sub>0</sub> = S`,`F<sub>0</sub> = S·e<sup>μT</sup>`,`F<sub>0</sub> = E[S<sub>T</sub>]`],`Buying the share with borrowed money and delivering it at T costs S·e<sup>rT</sup>.`],
['fut',`Main difference between futures and forwards:`,`Futures are exchange-traded, standardised and marked to market daily; forwards are OTC and settled at maturity`,[`Forwards are marked to market daily`,`Futures have no counterparty and no margin`,`Forwards can only be cash-settled`,`There is no difference`],`Daily settlement through the clearing house almost eliminates credit risk.`],
['fut',`The value of a forward contract when it is entered into is:`,`Zero`,[`F<sub>0</sub>`,`S`,`F<sub>0</sub> − S`,`S·e<sup>rT</sup>`],`K is set equal to F<sub>0</sub>, so nothing is paid upfront.`],
['fut',`Value today of a long forward with delivery price K (no income):`,`(F<sub>0</sub> − K)·e<sup>−rT</sup> = S − K·e<sup>−rT</sup>`,[`F<sub>0</sub> − K`,`K − S`,`(K − F<sub>0</sub>)·e<sup>−rT</sup>`,`S − K`],`Difference between the current forward price and your locked-in price, discounted.`],
['fut',`Contango means:`,`The futures price is above the spot price`,[`The futures price is below the spot price`,`Futures and spot are equal`,`The futures price is falling`,`Volatility is high`],`Typical when carrying costs (r + storage) exceed income/convenience yield. The opposite is backwardation.`],
['fut',`As the delivery date approaches, the futures price:`,`Converges to the spot price`,[`Converges to zero`,`Moves away from the spot price`,`Stays at the initial F<sub>0</sub>`,`Converges to S·e<sup>rT</sup> of the initial date`],`Otherwise there would be an arbitrage on the delivery date.`],
['fut',`Basis risk arises because:`,`The hedged asset or hedge horizon differs from the futures underlying or maturity`,[`Futures are marked to market`,`Interest rates are constant`,`The hedge ratio is always 1`,`Forwards have counterparty risk`],`Basis = spot − futures price at the close-out date is uncertain.`],
['fut',`An airline that will buy jet fuel in 6 months should:`,`Take a long futures position (long hedge)`,[`Take a short futures position`,`Buy put options only`,`Do nothing, futures cannot hedge fuel`,`Short-sell jet fuel today`],`A future purchase is hedged with a long hedge against rising prices.`],
['fut',`A farmer who will sell wheat after the harvest should:`,`Take a short futures position (short hedge)`,[`Take a long futures position`,`Buy call options`,`Buy wheat today`,`Enter a long forward`],`A future sale is hedged with a short hedge against falling prices.`],
['fut',`The convenience yield of a commodity:`,`Lowers the forward price; it is the benefit of holding the physical good`,[`Raises the forward price`,`Is the same as the storage cost`,`Only exists for financial assets`,`Equals the risk-free rate`],`F<sub>0</sub> = S·e<sup>(r + u − y)T</sup>.`],
['fut',`Forward price of an index with continuous dividend yield q:`,`F<sub>0</sub> = S·e<sup>(r−q)T</sup>`,[`F<sub>0</sub> = S·e<sup>(r+q)T</sup>`,`F<sub>0</sub> = S·e<sup>qT</sup>`,`F<sub>0</sub> = (S − q)·e<sup>rT</sup>`,`F<sub>0</sub> = S·e<sup>−qT</sup>`],`The income from holding the index reduces the cost of carry.`],
['fut',`If F<sub>market</sub> > S·e<sup>rT</sup> (no income), the arbitrage is:`,`Borrow S, buy the asset, short the forward (cash-and-carry)`,[`Short the asset, invest S, go long the forward`,`Buy the forward and the asset`,`Sell the forward and short the asset`,`No arbitrage is possible`],`At T: deliver at F<sub>market</sub>, repay S·e<sup>rT</sup>.`],
['fut',`If F<sub>market</sub> < S·e<sup>rT</sup> (no income), the arbitrage is:`,`Short the asset, invest the proceeds, go long the forward (reverse cash-and-carry)`,[`Borrow S, buy the asset, short the forward`,`Sell the forward only`,`Buy the asset only`,`No arbitrage is possible`],`At T: receive S·e<sup>rT</sup>, buy the asset at F<sub>market</sub> and close the short.`],
['fut',`Delta of a long forward contract on one share (no income):`,`1`,[`0`,`N(d<sub>1</sub>)`,`e<sup>−rT</sup>`,`−1`],`Value = S − K·e<sup>−rT</sup>; the gamma is 0.`],
['fut',`A margin call occurs when:`,`The margin account falls below the maintenance margin; it must be topped up to the initial margin`,[`The futures price rises for a long position`,`The contract reaches maturity`,`The initial margin is paid`,`The basis becomes zero`],`Losses are settled daily through the margin account.`],
['fut',`Minimum-variance hedge ratio:`,`h* = ρ·σ<sub>S</sub>/σ<sub>F</sub>`,[`h* = σ<sub>F</sub>/σ<sub>S</sub>`,`h* = ρ`,`h* = 1 always`,`h* = ρ·σ<sub>F</sub>/σ<sub>S</sub>`],`Number of contracts N* = h*·Q<sub>A</sub>/Q<sub>F</sub>.`],
['fut',`To reduce the beta of an equity portfolio with index futures you:`,`Short (β − β*)·P/(F·multiplier) contracts`,[`Go long (β − β*)·P/F contracts`,`Buy call options on the index`,`Sell the shares`,`Short P/F contracts regardless of beta`],`Shorting β·P/F contracts makes the portfolio beta zero.`],
['fut',`With constant interest rates, forward and futures prices for the same maturity are:`,`Equal`,[`Always different`,`Forward higher by r`,`Futures always lower`,`Unrelated`],`Daily settlement only matters when rates are random (and correlated with the asset).`],
['fut',`Payoff of a long forward at maturity:`,`S<sub>T</sub> − K (linear, slope +1, can be negative)`,[`max(S<sub>T</sub> − K, 0)`,`K − S<sub>T</sub>`,`max(K − S<sub>T</sub>, 0)`,`Always positive`],`No premium is paid, so losses are possible, unlike with a call.`],
['fut',`A long call plus a short put with the same strike K and maturity equals:`,`A long forward with delivery price K`,[`A long straddle`,`A short forward`,`A bull spread`,`A risk-free bond`],`max(S<sub>T</sub> − K, 0) − max(K − S<sub>T</sub>, 0) = S<sub>T</sub> − K. This is put-call parity again.`]
];
/* More hand-written theory */
TH.push(
['arb',`Which portfolio replicates a long European put?`,`Long call, short share, invest ${PV}`,[`Long call, long share, borrow ${PV}`,`Short call, long share, invest ${PV}`,`Long share, borrow ${PV}`],`p = c − S + ${PV} (parity).`],
['arb',`Which portfolio replicates a long European call?`,`Long put, long share, borrow ${PV}`,[`Long put, short share, invest ${PV}`,`Short put, long share, invest ${PV}`,`Long share, invest ${PV}`],`c = p + S − ${PV}.`],
['arb',`A synthetic short share position can be built as:`,`Short call, long put, borrow ${PV}`,[`Long call, short put, invest ${PV}`,`Long call, long put`,`Short call, short put, invest ${PV}`],`−S = −c + p − ${PV}.`],
['arb',`If X = S·e<sup>rT</sup> (strike equal to the forward price), European call and put prices satisfy:`,`c = p`,[`c > p`,`c < p`,`c + p = S`],`c − p = S − ${PV} = 0.`],
['arb',`Market prices violate parity by € 0.03 per share, but round-trip transaction costs are € 0.05. Then:`,`There is no exploitable arbitrage`,[`There is still a riskless profit of € 0.03`,`You should do the trade in larger size`,`The options must be American`],`Arbitrage bounds widen by transaction costs (bid/ask).`],
['arb',`With bid and ask quotes, to check an arbitrage you buy at the:`,`Ask and sell at the bid`,[`Bid and sell at the ask`,`Mid price on both sides`,`Last traded price`],`That is why PS1 Q2 asks for bid and ask intervals.`],
['amer',`In a binomial tree, early exercise of an American put is optimal at a node when:`,`X − S exceeds the discounted risk-neutral expected value of continuing`,[`S is below X at that node`,`The delta is −0.5`,`p > 0.5`],`Compare the exercise value and the continuation value at every node.`],
['amer',`Which American option on a non-dividend-paying share can have an early-exercise premium?`,`The put only`,[`The call only`,`Both`,`Neither`],`C = c, but P ≥ p.`],
['amer',`If the interest rate were zero (no dividends), early exercise of an American put would be:`,`Never optimal`,[`Always optimal`,`Optimal at the money`,`Optimal right before maturity only`],`Without interest there is no benefit from receiving X earlier.`],
['inc',`In the put-call parity with dividends, D is:`,`The present value of the dividends paid during the life of the option`,[`The sum of all future dividends`,`The dividend yield`,`The last dividend paid`],`Only dividends before maturity affect the option holders.`],
['inc',`A large dividend is announced to be paid during the life of a European call. Its lower bound:`,`Decreases`,[`Increases`,`Does not change`,`Becomes S`],`c ≥ S − D − ${PV}.`],
['binom',`In a one-step tree, the replicating portfolio of a put consists of:`,`A short position in |Δ| shares and lending`,[`A long position in Δ shares and borrowing`,`Only lending`,`A long call and a bond`],`Put delta is negative; the proceeds from the short sale plus the put price are lent.`],
['binom',`Why must the replicating portfolio be rebalanced in a 2-step tree?`,`The delta differs from node to node`,[`Because p changes every step`,`Because r changes`,`It does not need rebalancing`],`Self-financing rebalancing at each node keeps the replication exact.`],
['binom',`A recombining tree with n steps has how many terminal nodes?`,`n + 1`,[`2<sup>n</sup>`,`n`,`2n`],`Paths recombine because u·d = 1 (or ud constant).`],
['binom',`With d = 1/u, a higher u (higher σ) makes a call:`,`More valuable`,[`Less valuable`,`Unchanged`,`Worthless`],`More dispersion raises the value of the option payoff.`],
['bs',`For a call, N(d<sub>1</sub>) is:`,`The delta (hedge ratio)`,[`The exercise probability`,`The gamma`,`The time value`],`N(d<sub>2</sub>) is the risk-neutral exercise probability; N(d<sub>1</sub>) is the delta.`],
['bs',`A deep in-the-money European call is worth approximately:`,`S − ${PV}`,[`S − X`,`S`,`0`],`N(d<sub>1</sub>) ≈ N(d<sub>2</sub>) ≈ 1.`],
['bs',`As σ → 0, the Black-Scholes call value tends to:`,`max(S − ${PV}, 0)`,[`max(S − X, 0)`,`0`,`S`],`The share then grows at r for sure.`],
['bs',`Historical volatility is estimated as:`,`Standard deviation of ln(S<sub>t</sub>/S<sub>t−1</sub>) × √(periods per year)`,[`Average of ln(S<sub>t</sub>/S<sub>t−1</sub>) × number of periods`,`Standard deviation of prices`,`Range of prices / mean`],`Weekly data: ×√52; daily: ×√252.`],
['bs',`If weekly log returns have a standard deviation of 3 %, the annual volatility is about:`,`3 % × √52 ≈ 21.6 %`,[`3 % × 52 = 156 %`,`3 %`,`3 % / √52`],`Variance scales with time, standard deviation with √time.`],
['greeks',`Delta of a deep out-of-the-money call / deep in-the-money put:`,`≈ 0 / ≈ −1`,[`≈ 1 / ≈ 0`,`≈ 0.5 / ≈ −0.5`,`≈ 0 / ≈ 0`],`Far from the strike, the option is either insensitive or behaves like ±1 share.`],
['greeks',`A portfolio has delta −290. If the share rises by € 1, the portfolio value changes by roughly:`,`−€ 290`,[`+€ 290`,`€ 0`,`−€ 1`],`ΔΠ ≈ Δ·ΔS.`],
['greeks',`Annual theta is −0.73. The approximate one-day change from time decay is:`,`−0.73/365 ≈ −0.0020`,[`−0.73`,`−0.73/12`,`−0.73 × 365`],`Theta per calendar day = annual / 365 (or /252 per trading day).`],
['greeks',`A delta-neutral portfolio with positive gamma typically has:`,`Negative theta`,[`Positive theta`,`Zero theta`,`Negative vega`],`From Θ + ½σ²S²Γ = rΠ.`],
['hedge',`After a delta hedge with shares, the main remaining risk is:`,`Gamma (and vega)`,[`Delta`,`Interest rate risk only`,`None`],`Shares neutralise delta but not curvature or volatility risk.`],
['hedge',`A bank short calls adds LONG calls of another strike as hedge. This:`,`Reduces its negative gamma`,[`Makes gamma more negative`,`Leaves gamma unchanged`,`Removes the need for any delta hedge`],`Long options add positive gamma.`],
['hedge',`The weekly delta-hedged value of a short call position at maturity is not exactly zero because of:`,`Discrete rebalancing (gamma) and realised volatility ≠ implied volatility`,[`Rounding only`,`The put-call parity`,`The option being European`],`Perfect replication requires continuous rebalancing at the BS volatility.`],
['pay',`A short straddle has a maximum loss that is:`,`Unlimited`,[`The premium received`,`X`,`Zero`],`If S<sub>T</sub> rises without limit, the short call loses without limit.`],
['pay',`A bull spread with puts (long low strike, short high strike) has an initial cash flow that is:`,`Positive (a premium is received)`,[`Negative (a premium is paid)`,`Zero`,`Unlimited`],`The higher-strike put is more expensive.`],
['pay',`A ratio call spread (long 1 call X<sub>1</sub>, short 2 calls X<sub>2</sub>) has a slope above X<sub>2</sub> of:`,`−1`,[`+1`,`0`,`−2`],`+1 − 2 = −1.`],
['pay',`Compared with a butterfly, a condor (four strikes) has:`,`A flat maximum over a wider range`,[`Unlimited profit`,`A higher maximum payoff for the same width`,`Negative payoff everywhere`],`The maximum is reached between the two middle strikes.`],
['pay',`Payoff at maturity of a bull call spread when S<sub>T</sub> > X<sub>2</sub>:`,`X<sub>2</sub> − X<sub>1</sub>`,[`S<sub>T</sub> − X<sub>1</sub>`,`0`,`S<sub>T</sub> − X<sub>2</sub>`],`Both calls are exercised.`]
);
const TOPIC={arb:'Bounds & arbitrage',amer:'American options & early exercise',inc:'Income (dividends)',binom:'Binomial model',bs:'Black-Scholes',greeks:'Greeks',hedge:'Hedging',pay:'Payoffs & strategies'};
function makeTh(tp,label){return ()=>{
 const pool=TH.map((q,i)=>[q,i]).filter(x=>x[0][0]===tp);let recent=(typeof ST!=='undefined'&&ST.recent)||[];
 let cand=pool.filter(x=>recent.indexOf(x[1])<0);if(!cand.length)cand=pool;const [q,id]=R.pick(cand);
 if(typeof ST!=='undefined'){ST.recent=[id,...recent].slice(0,40);}
 const opts=R.shuffle([q[2],...R.shuffle(q[3]).slice(0,3)]);
 return {title:'Theory · '+label,text:'',parts:[mc(q[1],opts,opts.indexOf(q[2]))],sol:[q[4]],hint:''};
};}
Object.keys(TOPIC).forEach(tp=>{GEN['th.'+tp]=makeTh(tp,TOPIC[tp]);});
GEN['fut.th']=makeTh('fut','Futures & forwards');

/* =========================================================
   Families
   ========================================================= */
const FAM=[
 {id:'bounds',name:'Bounds, intrinsic & time value',subs:[['bounds.call','European call: IV, TV, bounds, arbitrage'],['bounds.put','European put: negative time value'],['bounds.amput','American put below intrinsic value'],['bounds.div','Bounds with a known dividend']]},
 {id:'pcp',name:'Put-call parity',subs:[['pcp.nodiv','Parity without income'],['pcp.div','Parity with a discrete dividend'],['pcp.yield','Parity with a dividend yield'],['pcp.arb','Parity violation & arbitrage']]},
 {id:'strat',name:'Strategy builder',subs:[['strat.arb','Exploit an arbitrage (positions)'],['strat.strike','Arbitrage across strikes'],['strat.view','Build a strategy from a view']]},
 {id:'binom',name:'Binomial model',subs:[['binom.call','European call, deltas in the tree'],['binom.put','European put, deltas in the tree'],['binom.amput','American put (early exercise)'],['binom.yield','Index option with dividend yield'],['binom.divd','Known dividend (S* tree)']]},
 {id:'bs',name:'Black-Scholes',subs:[['bs.call','d1, d2, call and put'],['bs.yield','Dividend yield (Merton)'],['bs.div','Known discrete dividend'],['bs.prob','Exercise probabilities (real vs. risk-neutral)']]},
 {id:'greeks',name:'Greeks',subs:[['greeks.call','Delta, gamma, theta'],['greeks.table','Fill in the table (parity relations)'],['port.taylor','Taylor approximation (Δ, Γ, Θ)']]},
 {id:'port',name:'Portfolios & hedging',subs:[['port.greeks','Portfolio value, delta, gamma'],['port.dhedge','Delta hedge & 24h P&L'],['port.dghedge','Delta-gamma hedge'],['hedge.sim','Dynamic hedging (first week)'],['hedge.full','Dynamic hedging until maturity']]},
 {id:'payoff',name:'Payoff diagrams',subs:[['payoff.strat','Strategy: cost, profit, slopes, break-even'],['payoff.slope','Slopes & payoff of a portfolio'],['payoff.fly','Cheapest butterfly (calls vs. puts)']]},
 {id:'fut',name:'Futures & forwards (cycle only)',cycleOnly:true,subs:[['fut.price','Forward price (cost of carry)'],['fut.value','Value & delta of a forward'],['fut.arb','Cash-and-carry arbitrage'],['fut.hedge','Hedging with futures'],['fut.th','Theory: futures & forwards']]},
 {id:'th',name:'Theory (multiple choice)',subs:Object.keys(TOPIC).map(k=>['th.'+k,TOPIC[k]]).concat([['th.stat','Comparative statics & Greek signs (generated)']])},
 {id:'ps',name:'Problem set originals',subs:[['ps.1q1','PS1 Q1 · XPTO bounds'],['ps.1q3','PS1 Q3 · income of 5'],['ps.1q4','PS1 Q4 · Santander'],['ps.1q5','PS1 Q5 · EuroStoxx-50 tree'],['ps.1q6','PS1 Q6 · GEO probabilities'],['ps.1q9','PS1 Q9 · ALMOSTBROKE'],['ps.2q1','PS2 Q1 · Nokia'],['ps.2q3','PS2 Q3 · AZT hedge'],['ps.2q7','PS2 Q7 · Vinci']]}
];
const ALL=[],SUBNAME={},SUBFAM={};FAM.forEach(f=>f.subs.forEach(s=>{ALL.push(s[0]);SUBNAME[s[0]]=s[1];SUBFAM[s[0]]=f.id;}));
const MOCK=[['TH',1],['TH',1],['TH',1],['TH',1],[['bounds.call','bounds.put','pcp.arb','strat.arb','strat.strike','bounds.div','pcp.nodiv'],3],[['binom.call','binom.put','binom.amput','binom.yield','binom.divd'],4],[['bs.call','bs.yield','bs.div','bs.prob'],3],[['port.greeks','port.dhedge','port.dghedge','greeks.table','port.taylor','hedge.sim'],3],[['payoff.strat','payoff.slope','payoff.fly'],3]];

/* =========================================================
   State & UI
   ========================================================= */

export { GEN, FAM, ALL, SUBFAM, MOCK, parseNum, isOk };

const SHELL = `<div class="wrap"><nav class="tabs"><button type="button" data-act="practice" id="navPractice">Practice</button><button type="button" data-act="cycle">Cycle</button><button type="button" data-act="mock">Mock exam</button><button type="button" data-act="cheat">Cheat sheet</button><button type="button" data-act="stats">Statistics</button><button type="button" data-act="settings">Settings</button></nav><div class="ov" id="ov"><div class="ovh"><h2 id="ovTitle"></h2><button type="button" class="linkbtn" data-act="close">Close</button></div><div id="ovBody"></div></div><main id="main"></main></div>`;

/** Renders the app into `root`; listeners sit on the shadow root, so dropping the root removes them. */
export function mount(root: ShadowRoot): () => void {
root.innerHTML = `<style>${EXTRA_CSS}${CSS}</style>` + SHELL;
let ST={stats:{},en:{},mocks:[],score:{c:0,n:0},recent:[]};
function load(){let s=null;try{s=JSON.parse(localStorage.getItem(KEY));}catch(e){}s=s||{};s.stats=s.stats||{};s.en=s.en||{};s.mocks=s.mocks||[];s.score=s.score||{c:0,n:0};s.recent=s.recent||[];return s;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(ST));}catch(e){}}
function isEn(sub){if(SUBFAM[sub]==='fut')return false;return ST.en[sub]!=null?ST.en[sub]:SUBFAM[sub]!=='ps';}
let cur=null,mode='practice',cyc=null,mock=null,taskNo=0,lastSub=null,checked=false;

function weightedPick(subs){const w=subs.map(s=>1+3*((ST.stats[s]&&ST.stats[s].ema!=null)?ST.stats[s].ema:0.5));let t=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<subs.length;i++){t-=w[i];if(t<=0)return subs[i];}return subs[subs.length-1];}
function nextSub(){
 if(mode==='cycle'){if(cyc.i>=cyc.bag.length){let b=R.shuffle(cyc.subs);if(b.length>1&&b[0]===lastSub){b.push(b.shift());}cyc.bag=b;cyc.i=0;cyc.round++;cyc.rc=0;cyc.rn=0;}return cyc.bag[cyc.i++];}
 if(mode==='mock'){const m=MOCK[mock.i];return m[0]==='TH'?R.pick(ALL.filter(s=>SUBFAM[s]==='th')):R.pick(m[0]);}
 let subs=ALL.filter(isEn);if(!subs.length)subs=ALL.filter(s=>SUBFAM[s]!=='ps'&&SUBFAM[s]!=='fut');if(subs.length>1)subs=subs.filter(s=>s!==lastSub);return weightedPick(subs);
}
function newTask(){
 const sub=nextSub();let t=null;for(let k=0;k<5&&!t;k++){try{t=GEN[sub]();}catch(e){console.error(e);}}
 cur=Object.assign(t,{sub});cur.parts.forEach(p=>{if(p.k==='pos')p.sel=p.rows.map(()=> '0');});
 lastSub=sub;taskNo++;checked=false;render();
}
const $=s=>root.querySelector(s);
const UNIT={eur:'€',pct:'%',x:'',g:'',sh:'shares',opt:'options'};
function ansStr(p){const dp=p.dp!=null?p.dp:p.unit==='pct'?2:p.unit==='g'?4:p.unit==='x'?4:p.unit==='sh'||p.unit==='opt'?1:3;return fmt(p.ans,dp)+(p.unit==='pct'?' %':p.unit==='eur'?' €':'');}
function render(){
 let left=`Task ${taskNo} · ${SUBNAME[cur.sub]}`,right=`${ST.score.c} / ${ST.score.n} correct`;
 if(mode==='cycle'){left=`Task ${cyc.i} of ${cyc.bag.length} · ${SUBNAME[cur.sub]}`;right=`Round ${cyc.round}: ${cyc.rc} / ${cyc.rn}`;}
 if(mode==='mock'){left=`Mock exam · Task ${mock.i+1} of ${MOCK.length} · ${MOCK[mock.i][1]} pt${MOCK[mock.i][1]>1?'s':''}`;right=`${fmt(mock.pts,1)} / ${fmt(mock.max,0)} pts`;}
 let h=`<div class="meta"><div class="tname">${left}</div><div class="score">${right}</div></div><div class="prompt"><p style="font-weight:600;margin-bottom:.2em">${cur.title}</p>${cur.orig?`<p class="orig">${cur.orig}</p>`:''}${cur.text}</div><div class="parts">`;
 cur.parts.forEach((p,i)=>{const L=String.fromCharCode(97+i)+')';
  if(p.k==='num')h+=`<div class="part"><span class="lab">${L}</span><span class="q">${p.q}</span><span class="inp"><input class="num" id="in${i}" data-i="${i}" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><span class="unit">${UNIT[p.unit]||''}</span></span><span class="corr" id="co${i}"></span></div>`;
  else if(p.k==='mc')h+=`<div class="part block"><div class="q">${cur.parts.length>1?`<span class="lab">${L}</span>`:''}${p.q}</div><ul class="opts choice-list" id="mc${i}">${p.opts.map((o,j)=>`<li data-p="${i}" data-o="${j}"><span class="ol letter">${String.fromCharCode(65+j)}</span><span>${o}</span></li>`).join('')}</ul></div>`;
  else h+=`<div class="part block"><div class="q"><span class="lab">${L}</span>${p.q}</div>${p.rows.map((r,j)=>`<div class="posrow" id="pr${i}_${j}"><span class="rname">${r.name}<span class="want" id="pw${i}_${j}"></span></span><span class="seg">${SEG3.map(v=>`<button type="button" data-p="${i}" data-r="${j}" data-v="${v}" class="${p.sel[j]===v?'on':''}">${v==='L'?'Long':v==='S'?'Short':'—'}</button>`).join('')}</span></div>`).join('')}</div>`;
 });
 h+=`</div>${cur.hint?`<p class="hint">${cur.hint}</p>`:''}<div class="actions"><button class="btn" id="checkBtn" data-act="check">Check</button><button class="skip" data-act="skip">Skip</button></div><div id="solBox"></div>`;
 $('#main').innerHTML=h;const f=$('input.num');if(f)f.focus();
}
function check(){
 if(checked){advance();return;}
 let nc=0;
 cur.parts.forEach((p,i)=>{let ok=false;
  if(p.k==='num'){const el=$('#in'+i);ok=isOk(p.ans,p.unit,parseNum(el.value));el.classList.add(ok?'ok':'bad');el.readOnly=true;if(!ok)$('#co'+i).innerHTML='→ '+ansStr(p);}
  else if(p.k==='mc'){ok=p.sel===p.correct;root.querySelectorAll(`#mc${i} li`).forEach((li,j)=>{li.classList.remove('sel');if(j===p.correct)li.classList.add('right');else if(j===p.sel)li.classList.add('wrong');});}
  else{ok=true;p.rows.forEach((r,j)=>{const g=p.sel[j]===r.ans;if(!g)ok=false;$(`#pr${i}_${j}`).classList.add(g?'ok':'bad');if(!g)$(`#pw${i}_${j}`).textContent='→ '+(r.ans==='L'?'Long':r.ans==='S'?'Short':'—');});}
  p.ok=ok;if(ok)nc++;});
 const n=cur.parts.length,st=ST.stats[cur.sub]||(ST.stats[cur.sub]={n:0,c:0,pn:0,pc:0,ema:0.5});
 st.n++;if(nc===n)st.c++;st.pn+=n;st.pc+=nc;st.ema=0.7*st.ema+0.3*(1-nc/n);
 ST.score.c+=nc;ST.score.n+=n;
 if(mode==='cycle'){cyc.rc+=nc;cyc.rn+=n;}
 if(mode==='mock'){const w=MOCK[mock.i][1];mock.pts+=w*nc/n;mock.max+=w;}
 save();checked=true;
 const btn=$('#checkBtn');btn.textContent=mode==='mock'&&mock.i===MOCK.length-1?'Finish':'Next';
 $('#solBox').innerHTML=`<div class="sol"><h3>Solution</h3><ol>${cur.sol.map(s=>`<li>${s}</li>`).join('')}</ol>${cur.extra||''}</div>`;
 const meta=root.querySelector('.score');if(meta)meta.textContent=mode==='cycle'?`Round ${cyc.round}: ${cyc.rc} / ${cyc.rn}`:mode==='mock'?`${fmt(mock.pts,1)} / ${fmt(mock.max,0)} pts`:`${ST.score.c} / ${ST.score.n} correct`;
 btn.focus();
}
function advance(){
 if(mode==='mock'){mock.i++;if(mock.i>=MOCK.length){finishMock();return;}}
 newTask();window.scrollTo(0,0);
}
function finishMock(){
 const total=MOCK.reduce((s,m)=>s+m[1],0),pts=mock.pts,g=pts/total*20;
 ST.mocks.unshift({d:new Date().toISOString().slice(0,16).replace('T',' '),pts:round(pts,1),total,g:round(g,1)});ST.mocks=ST.mocks.slice(0,20);save();
 openOv('Mock exam result',`<p class="big">${fmt(pts,1)} / ${total} points</p><p>Grade equivalent: <b>${fmt(g,1)} / 20</b></p><p class="muted">Points are shared equally between the sub-questions of each task. Theory 4 pts, bounds/parity 3, binomial 4, Black-Scholes 3, Greeks/portfolio 3, payoff 3.</p><div class="actions"><button class="btn" data-act="mock">New mock exam</button><button class="btn ghost" data-act="practice">Back to practice</button></div>`);
 mode='practice';mock=null;
}
function setMode(m,opt){
 mode=m;if(m==='cycle'){const f=FAM.find(x=>x.id===opt);cyc={fam:opt,subs:f.subs.map(s=>s[0]),bag:[],i:0,round:0,rc:0,rn:0};}
 if(m==='mock')mock={i:0,pts:0,max:0};
 taskNo=0;closeOv();newTask();
}

/* ---------- overlays ---------- */
function openOv(title,html){$('#ovTitle').textContent=title;$('#ovBody').innerHTML=html;$('#ov').classList.add('open');window.scrollTo(0,0);}
function closeOv(){$('#ov').classList.remove('open');}
function cycleOv(){openOv('Cycle mode','<p class="muted">Each round contains every task type of the family exactly once, in random order.</p><div class="cyc">'+FAM.map(f=>`<button data-act="cyc" data-f="${f.id}">${f.name} <span class="muted">(${f.subs.length}×)</span></button>`).join('')+'</div>');}
function statsOv(){
 let rows=[];FAM.forEach(f=>f.subs.forEach(s=>{const st=ST.stats[s[0]];if(st&&st.n)rows.push([f.name+' · '+s[1],st.n,st.c,fmt(st.pc/st.pn*100,0)+' %']);}));
 let h=`<p>Total: ${ST.score.c} / ${ST.score.n} sub-questions correct${ST.score.n?` (${fmt(ST.score.c/ST.score.n*100,0)} %)`:''}.</p>`;
 h+=rows.length?grid(['Task type','Tasks','Fully right','Sub-q. rate'],rows):'<p class="muted">No answers yet.</p>';
 h+='<h4 style="font-variant:small-caps;font-weight:normal;letter-spacing:.06em">Last mock exams</h4>'+(ST.mocks.length?grid(['Date','Points','Grade /20'],ST.mocks.map(m=>[m.d,fmt(m.pts,1)+' / '+m.total,fmt(m.g,1)])):'<p class="muted">None yet.</p>');
 h+='<div class="actions"><button class="btn ghost" id="resetBtn" data-act="reset">Reset statistics</button></div>';
 openOv('Statistics',h);
}
let resetArm=0;
function settingsOv(){
 let h='<div class="set">';
 FAM.filter(f=>!f.cycleOnly).forEach(f=>{const all=f.subs.every(s=>isEn(s[0]));h+=`<div class="fam"><label><input type="checkbox" data-fam="${f.id}" ${all?'checked':''}> ${f.name}</label><div class="subs">${f.subs.map(s=>`<label><input type="checkbox" data-sub="${s[0]}" ${isEn(s[0])?'checked':''}> ${s[1]}</label>`).join('')}</div></div>`;});
 h+=`</div><div class="cs"><h4>Grading</h4><p>An answer counts as correct within ±2 % (relative), with a minimum absolute tolerance of ±0,011 (Greeks such as gamma/theta: ±0,0011; percentages: ±0,05 percentage points). Percentages can be typed as 12,5 or 0,125. Comma and point are both accepted as decimal separators.</p><h4>Conventions</h4><p>Continuous compounding throughout. Days/365, weeks/52, months/12. Theta per day = annual theta/365. Binomial trees: Cox-Ross-Rubinstein, u = e<sup>σ√Δt</sup>, d = 1/u. Payoff profits ignore interest on premiums.</p><p class="muted">Practice mode mixes all ticked types and shows types with more mistakes more often. Problem set originals are off by default in the mix (they repeat); use Cycle mode for them. Futures & forwards are only available in Cycle mode (not in practice or the mock exam).</p></div>`;
 openOv('Settings',h);
}
function cheatOv(){
 openOv('Cheat sheet',`<div class="cs">
<h4>Bounds (no dividends)</h4><p>Call: max(S − ${PV}, 0) ≤ c ≤ S &nbsp;·&nbsp; American call = European call</p><p>European put: max(${PV} − S, 0) ≤ p ≤ ${PV} &nbsp;·&nbsp; American put: max(X − S, 0) ≤ P ≤ X</p><p>With dividends (PV = D): c ≥ max(S − D − ${PV}, 0), p ≥ max(D + ${PV} − S, 0)</p><p>Intrinsic value: call max(S − X, 0), put max(X − S, 0) · Time value = price − IV (European put can be negative)</p>
<h4>Put-call parity</h4><p>c + ${PV} = p + S &nbsp;·&nbsp; with dividends: c + D + ${PV} = p + S &nbsp;·&nbsp; yield q: c + ${PV} = p + S·e<sup>−qT</sup></p><p>American: S − X ≤ C − P ≤ S − ${PV}</p><p>c − p too high → sell call, buy put, buy share, borrow ${PV}. Too low → reverse.</p>
<h4>Binomial (CRR)</h4><p>u = e<sup>σ√Δt</sup>, d = 1/u, p = ${FR('e<sup>(r−q)Δt</sup> − d','u − d')} (futures: a = 1)</p><p>f = e<sup>−rΔt</sup>[p·f<sub>u</sub> + (1 − p)·f<sub>d</sub>] · Δ = ${FR('f<sub>u</sub> − f<sub>d</sub>','S<sub>u</sub> − S<sub>d</sub>')} · American: max(exercise, continuation)</p><p>Known dividend: tree on S* = S − PV(D), same σ.</p>
<h4>Black-Scholes-Merton</h4><p>d<sub>1</sub> = ${FR('ln(S/X) + (r − q + σ²/2)T','σ√T')}, d<sub>2</sub> = d<sub>1</sub> − σ√T</p><p>c = S·e<sup>−qT</sup>N(d<sub>1</sub>) − ${PV}N(d<sub>2</sub>) &nbsp;·&nbsp; p = ${PV}N(−d<sub>2</sub>) − S·e<sup>−qT</sup>N(−d<sub>1</sub>)</p><p>Risk-neutral P(exercise call) = N(d<sub>2</sub>) · real world: replace r by μ · ln S<sub>T</sub> ~ N(ln S + (μ − σ²/2)T, σ²T)</p>
<h4>Greeks (q = 0)</h4><p>Δ<sub>c</sub> = N(d<sub>1</sub>), Δ<sub>p</sub> = N(d<sub>1</sub>) − 1 · Γ = ${FR("N'(d<sub>1</sub>)",'S·σ·√T')} (same for call & put) · N'(x) = ${FR('e<sup>−x²/2</sup>','√(2π)')}</p><p>Θ<sub>c</sub> = −${FR("S·N'(d<sub>1</sub>)·σ",'2√T')} − rX·e<sup>−rT</sup>N(d<sub>2</sub>) &nbsp;·&nbsp; Θ<sub>p</sub> = Θ<sub>c</sub> + rX·e<sup>−rT</sup> (annual; /365 per day)</p><p>Share: Δ = 1, Γ = 0 · Long forward: Δ = 1 · Vega = S·√T·N'(d<sub>1</sub>)</p>
<h4>Portfolios & hedging</h4><p>Π: sum of n·f, n·Δ, n·Γ · ΔΠ ≈ Θ·Δt + Δ·ΔS + ½Γ·ΔS²</p><p>Delta hedge: buy −Δ<sub>Π</sub> shares · Gamma hedge: n = −Γ<sub>Π</sub>/Γ<sub>opt</sub>, then shares −(Δ<sub>Π</sub> + n·Δ<sub>opt</sub>)</p><p>Hedged book over a day: ½Γ·ΔS² + Θ·Δt</p>
<h4>Futures & forwards</h4><p>F<sub>0</sub> = S·e<sup>rT</sup> · dividends: (S − D)·e<sup>rT</sup> · yield: S·e<sup>(r−q)T</sup> · commodity: S·e<sup>(r+u−y)T</sup></p><p>Long forward value = (F<sub>0</sub> − K)·e<sup>−rT</sup> = S − K·e<sup>−rT</sup> · Δ = 1, Γ = 0 · F > S: contango, F < S: backwardation</p><p>F<sub>mkt</sub> > F<sub>th</sub>: borrow, buy spot, short forward · F<sub>mkt</sub> < F<sub>th</sub>: short spot, invest, long forward · h* = ρσ<sub>S</sub>/σ<sub>F</sub>, N* = h*·Q<sub>A</sub>/Q<sub>F</sub></p>
<h4>Payoff slopes</h4><p>Long call: 0 below X, +1 above · Long put: −1 below X, 0 above · Share: +1 · Short positions: flip the sign</p><p>Straddle BE: X ± P · Bull spread max: X<sub>2</sub> − X<sub>1</sub> · Butterfly: long X<sub>1</sub>, short 2·X<sub>2</sub>, long X<sub>3</sub></p></div>`);
}

/* ---------- events ---------- */
function init(){
 ST=load();
 root.addEventListener('click',e=>{
  const li=e.target.closest('ul.opts li');if(li&&!checked){const p=cur.parts[+li.dataset.p];p.sel=+li.dataset.o;li.parentNode.querySelectorAll('li').forEach(x=>x.classList.remove('sel'));li.classList.add('sel');return;}
  const sb=e.target.closest('.seg button');if(sb&&!checked){const p=cur.parts[+sb.dataset.p];p.sel[+sb.dataset.r]=sb.dataset.v;sb.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===sb));return;}
  const cb=e.target.closest('input[type=checkbox]');
  if(cb){if(cb.dataset.fam){const f=FAM.find(x=>x.id===cb.dataset.fam);f.subs.forEach(s=>{ST.en[s[0]]=cb.checked;});root.querySelectorAll(`input[data-sub]`).forEach(x=>{if(SUBFAM[x.dataset.sub]===f.id)x.checked=cb.checked;});}
   else if(cb.dataset.sub){ST.en[cb.dataset.sub]=cb.checked;const fid=SUBFAM[cb.dataset.sub],f=FAM.find(x=>x.id===fid);const fc=root.querySelector(`input[data-fam="${fid}"]`);if(fc)fc.checked=f.subs.every(s=>isEn(s[0]));}
   save();return;}
  const a=e.target.closest('[data-act]');if(!a)return;const act=a.dataset.act;
  if(act==='check')check();
  else if(act==='skip'){if(mode==='mock'&&!checked){const w=MOCK[mock.i][1];mock.max+=w;}if(mode==='cycle'&&!checked){cyc.rn+=cur.parts.length;}advance();}
  else if(act==='practice')setMode('practice');
  else if(act==='cycle')cycleOv();
  else if(act==='cyc')setMode('cycle',a.dataset.f);
  else if(act==='mock')setMode('mock');
  else if(act==='cheat')cheatOv();
  else if(act==='stats')statsOv();
  else if(act==='settings')settingsOv();
  else if(act==='close')closeOv();
  else if(act==='reset'){const now=Date.now();if(now-resetArm<2500){ST.stats={};ST.mocks=[];ST.score={c:0,n:0};save();statsOv();}else{resetArm=now;a.textContent='Tap again to confirm reset';}}
 });
 root.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('#ov').classList.contains('open')){closeOv();return;}
  if(e.key!=='Enter')return;if($('#ov').classList.contains('open'))return;
  const t=e.target;
  if(t.classList&&t.classList.contains('num')&&!checked){e.preventDefault();const ins=[...root.querySelectorAll('input.num')];const k=ins.indexOf(t);if(k<ins.length-1)ins[k+1].focus();else check();return;}
  if(t.tagName==='BUTTON')return;
  e.preventDefault();check();
 });
 newTask();
}
init();
/* Mark the tab of what is showing: an overlay (cheat sheet, statistics, settings, cycle choice) or the current mode. */
const OV_TAB = { 'Cheat sheet': 'cheat', 'Statistics': 'stats', 'Settings': 'settings', 'Cycle mode': 'cycle', 'Mock exam result': 'mock' };
const markTab = () => {
  const open = $('#ov').classList.contains('open');
  const on = open ? OV_TAB[$('#ovTitle').textContent] : mode;
  root.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.act === on));
};
root.addEventListener('click', markTab);
root.addEventListener('keydown', () => setTimeout(markTab));
markTab();
return () => {};
}
