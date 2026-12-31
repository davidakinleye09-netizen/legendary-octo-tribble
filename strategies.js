function ema(a,n){const k=2/(n+1);let e=a[0];return a.map(v=>e=v*k+e*(1-k))}
function atr(c,n=14){return ema(c.map((x,i)=>i?Math.max(x.high-x.low,Math.abs(x.high-c[i-1].close),Math.abs(x.low-c[i-1].close)):x.high-x.low),n)}
function rsi(a,n=14){let g=0,l=0;return a.map((v,i)=>{if(!i)return 50;const d=v-a[i-1];g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;return g+l?100*g/(g+l):50})}
const hi=(c,a,b)=>Math.max(...c.slice(a,b).map(x=>x.high)),lo=(c,a,b)=>Math.min(...c.slice(a,b).map(x=>x.low));
const cross=(a,b,i)=>a[i]>b[i]&&a[i-1]<=b[i-1]?1:a[i]<b[i]&&a[i-1]>=b[i-1]?-1:0;
const each=(c,from,f)=>c.map((x,i)=>i<from?0:f(x,i));

// Each returns 1 (buy), -1 (sell) or 0 per candle, using only that candle and earlier ones.
const strategies={
 'Trend (EMA 20/50 pullback)':(c,d)=>each(c,50,(x,i)=>d.e20[i]>d.e50[i]&&x.low<=d.e20[i]&&x.close>d.e20[i]&&x.close>x.open?1:d.e20[i]<d.e50[i]&&x.high>=d.e20[i]&&x.close<d.e20[i]&&x.close<x.open?-1:0),
 'Fibonacci 50–61.8% retracement':c=>each(c,50,(x,i)=>{const w=c.slice(i-50,i),H=hi(w,0,50),L=lo(w,0,50),r=H-L,up=w.findIndex(k=>k.low===L)<w.findIndex(k=>k.high===H);return up&&x.low<=H-.5*r&&x.low>=H-.618*r&&x.close>x.open?1:!up&&x.high>=L+.5*r&&x.high<=L+.618*r&&x.close<x.open?-1:0}),
 'ICT fair value gap':(c,d)=>each(c,50,(x,i)=>{for(let j=i-1;j>i-12;j--){const a=c[j-2],b=c[j];if(d.e20[i]>d.e50[i]&&b.low-a.high>d.atr[j]*.25&&x.low<=b.low&&x.close>a.high&&x.close>x.open)return 1;if(d.e20[i]<d.e50[i]&&a.low-b.high>d.atr[j]*.25&&x.high>=b.high&&x.close<a.low&&x.close<x.open)return -1}return 0}),
 'ICT liquidity sweep':c=>each(c,21,(x,i)=>{const L=lo(c,i-20,i),H=hi(c,i-20,i);return x.low<L&&x.close>L?1:x.high>H&&x.close<H?-1:0}),
 'Market structure break':c=>each(c,21,(x,i)=>{const H=hi(c,i-20,i),L=lo(c,i-20,i),p=c[i-1].close;return x.close>H&&p<=H?1:x.close<L&&p>=L?-1:0}),
 'Price action engulfing':(c,d)=>each(c,50,(x,i)=>{const p=c[i-1];return x.close>d.e50[i]&&p.close<p.open&&x.close>p.open&&x.open<=p.close?1:x.close<d.e50[i]&&p.close>p.open&&x.close<p.open&&x.open>=p.close?-1:0}),
 'Moving average 9/21':(c,d)=>each(c,21,(x,i)=>cross(d.e9,d.e21,i)),
 'MACD 12/26/9':(c,d)=>each(c,35,(x,i)=>cross(d.macd,d.macdSignal,i)),
 'RSI 14 reversal':(c,d)=>each(c,15,(x,i)=>d.rsi[i]>30&&d.rsi[i-1]<=30?1:d.rsi[i]<70&&d.rsi[i-1]>=70?-1:0),
 'Bollinger mean reversion':(c,d)=>each(c,20,(x,i)=>{const w=d.close.slice(i-19,i+1),m=w.reduce((a,b)=>a+b)/20,s=2*Math.sqrt(w.reduce((a,b)=>a+(b-m)**2,0)/20);return x.close<m-s?1:x.close>m+s?-1:0}),
 // Last opposite candle before a strong move, entered when price first comes back to it.
 'ICT order block':(c,d)=>each(c,50,(x,i)=>{for(let j=i-3;j>i-20;j--){const o=c[j],n=c[j+2],mid=c.slice(j+3,i);
  if(o.close<o.open&&n.close-o.high>d.atr[j]&&mid.every(k=>k.low>o.high)&&x.low<=o.high&&x.close>o.high&&x.close>x.open)return 1;
  if(o.close>o.open&&o.low-n.close>d.atr[j]&&mid.every(k=>k.high<o.low)&&x.high>=o.low&&x.close<o.low&&x.close<x.open)return -1}return 0}),
 'ICT optimal trade entry 62–79%':(c,d)=>each(c,50,(x,i)=>{const w=c.slice(i-30,i),H=hi(w,0,30),L=lo(w,0,30),r=H-L,up=w.findIndex(k=>k.low===L)<w.findIndex(k=>k.high===H);
  return up&&d.e50[i]>d.e50[i-10]&&x.low<=H-.62*r&&x.low>=H-.79*r&&x.close>x.open?1:!up&&d.e50[i]<d.e50[i-10]&&x.high>=L+.62*r&&x.high<=L+.79*r&&x.close<x.open?-1:0}),
 // Liquidity sweep during London (07-10 UTC) or New York (12-15 UTC) only. Intraday candles up to 1h.
 'ICT kill zone sweep':c=>each(c,21,(x,i)=>{const t=new Date(x.time),h=t.getUTCHours();if(t-new Date(c[i-1].time)>36e5||!(h>=7&&h<10||h>=12&&h<15))return 0;const L=lo(c,i-20,i),H=hi(c,i-20,i);return x.low<L&&x.close>L?1:x.high>H&&x.close<H?-1:0}),
 'Price action pin bar':(c,d)=>each(c,50,(x,i)=>{const r=x.high-x.low,low=Math.min(x.open,x.close)-x.low,up=x.high-Math.max(x.open,x.close);return r>d.atr[i]*.8&&low>r*.6&&d.e20[i]>d.e50[i]?1:r>d.atr[i]*.8&&up>r*.6&&d.e20[i]<d.e50[i]?-1:0}),
 'Price action inside bar breakout':(c,d)=>each(c,50,(x,i)=>{const m=c[i-2],n=c[i-1];if(!(n.high<m.high&&n.low>m.low))return 0;return x.close>m.high&&d.e20[i]>d.e50[i]?1:x.close<m.low&&d.e20[i]<d.e50[i]?-1:0}),
 'Price action break and retest':c=>each(c,35,(x,i)=>{const H=hi(c,i-30,i-8),L=lo(c,i-30,i-8),w=c.slice(i-8,i);return w.some(k=>k.close>H)&&x.low<=H&&x.close>H&&x.close>x.open?1:w.some(k=>k.close<L)&&x.high>=L&&x.close<L&&x.close<x.open?-1:0}),
 'Support and resistance bounce':(c,d)=>each(c,55,(x,i)=>{const S=lo(c,i-50,i-3),R=hi(c,i-50,i-3),z=d.atr[i]*.3;return Math.abs(x.low-S)<=z&&x.close>S+z&&x.close>x.open?1:Math.abs(x.high-R)<=z&&x.close<R-z&&x.close<x.open?-1:0}),
 'Turtle breakout 55':c=>each(c,56,(x,i)=>x.close>hi(c,i-55,i)&&c[i-1].close<=hi(c,i-56,i-1)?1:x.close<lo(c,i-55,i)&&c[i-1].close>=lo(c,i-56,i-1)?-1:0),
 'RSI 2 trend pullback':(c,d)=>{const r=rsi(d.close,2);return each(c,200,(x,i)=>x.close>d.e200[i]&&r[i]<10?1:x.close<d.e200[i]&&r[i]>90?-1:0)}
};

const STOP=1.5; // stop = 1.5 ATR
// Targets are a multiple of the stop. Nothing below 1: a small target wins often by chance and still loses money.
const TARGETS=[1,1.5,2];
// A strategy must make money after fees in BOTH periods, with enough trades that luck is an unlikely explanation.
const MIN_PAST=30,MIN_RECENT=12,MIN_SCORE=3;
function backtest(c,d,sig,from,to,fee,reward){const R=[];for(let i=from;i<to;i++){const s=sig[i];if(!s)continue;const e=c[i].close,risk=STOP*d.atr[i];if(!risk)continue;for(let j=i+1;j<to;j++){const stop=s>0?c[j].low<=e-risk:c[j].high>=e+risk,win=s>0?c[j].high>=e+risk*reward:c[j].low<=e-risk*reward;if(stop||win){R.push((stop?-1:reward)-fee/100*e/risk);i=j;break}}}
 const n=R.length,wins=R.filter(x=>x>0).length,mean=n?R.reduce((a,b)=>a+b,0)/n:0,sd=n>1?Math.sqrt(R.reduce((a,x)=>a+(x-mean)**2,0)/(n-1)):0;
 // score = how many standard errors the average result sits above zero (a t-statistic).
 return{trades:n,wins,winRate:n?Math.floor(100*wins/n):0,avgR:+mean.toFixed(2),score:sd?+(mean/(sd/Math.sqrt(n))).toFixed(2):0}}

function analyse(c,fee=0){const close=c.map(x=>x.close),m12=ema(close,12),m26=ema(close,26),macd=m12.map((v,i)=>v-m26[i]);
 const d={close,atr:atr(c),rsi:rsi(close),e9:ema(close,9),e20:ema(close,20),e21:ema(close,21),e50:ema(close,50),e200:ema(close,200),macd,macdSignal:ema(macd,9)};
 const last=c.length-1,split=Math.floor(c.length*.7);
 // Callers must pass finished candles only, so the newest one is the signal candle.
 const closed=last;
 const list=Object.entries(strategies).map(([name,fn])=>{const sig=fn(c,d);
  // The target is chosen on the older 70% only, then checked on the newer 30%.
  const tries=TARGETS.map(reward=>({reward,past:backtest(c,d,sig,50,split,fee,reward)})).sort((a,b)=>b.past.score-a.past.score);
  const {reward,past}=tries[0],recent=backtest(c,d,sig,split,c.length,fee,reward),all=backtest(c,d,sig,50,c.length,fee,reward);
  return{name,...all,reward,recent,state:sig[closed],proven:past.trades>=MIN_PAST&&recent.trades>=MIN_RECENT&&past.avgR>0&&recent.avgR>0&&all.score>=MIN_SCORE}});
 const buys=list.filter(x=>x.state==1),sells=list.filter(x=>x.state==-1);
 const pb=buys.filter(x=>x.proven),ps=sells.filter(x=>x.proven),side=pb.length&&!ps.length?1:ps.length&&!pb.length?-1:0;
 const proven=(side>0?pb:side<0?ps:[]).sort((a,b)=>b.avgR-a.avgR),best=proven[0]||null;
 const action=side>0?'BUY':side<0?'SELL':'WAIT',count=list.filter(x=>x.proven).length;
 const why=best?`${best.name} just signalled. Past test: won ${best.winRate}% of ${best.trades} trades, average ${best.avgR}R after estimated fees. This is history, not a probability for this trade.`:pb.length&&ps.length?'Qualified strategies disagree, so stay out.':count?`${count} ${count===1?'strategy passes':'strategies pass'} the profit test here, but none has a fresh signal.`:'No strategy passes the profit test on this market and timeframe right now.';
 const price=close[last],risk=STOP*d.atr[last],target=best&&price+side*risk*best.reward;
 return{action,why,price,buys:buys.length,sells:sells.length,best,plan:best?{entry:price,stop:price-side*risk,tp1:target,tp2:target,reward:best.reward}:null,rsi:d.rsi[last],atr:d.atr[last],trend:d.e20[last]>d.e50[last]&&price>d.e200[last]?'Up':d.e20[last]<d.e50[last]&&price<d.e200[last]?'Down':'Mixed',ema:{20:d.e20.slice(-90),50:d.e50.slice(-90),200:d.e200.slice(-90)},list}}
module.exports={analyse};