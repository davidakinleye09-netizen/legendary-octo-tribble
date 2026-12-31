// Run on your own computer: npm run report
// Tests every strategy on every market with real candles and lists the ones that pass.
process.env.SIGNAL_DESK_NO_SERVER='1';
const {candles,SYMBOLS}=require('./server');
const {analyse}=require('./strategies');
const {TIMEFRAME_MS}=require('./signals');
(async()=>{
  const lines=['market,timeframe,strategy,target_R,trades,win_percent,avg_R'],tally={};
  let tested=0;
  for(const tf of ['15m','1h','4h','1d'])for(const sym of SYMBOLS){
    try{
      const c=(await candles(sym,tf)).filter(k=>k.time+TIMEFRAME_MS[tf]<=Date.now());
      if(c.length<220)continue;
      tested++;
      for(const s of analyse(c,sym.endsWith('USDT')?0.2:0.03).list){
        tally[s.name]=tally[s.name]||0;
        if(s.proven){tally[s.name]++;lines.push([sym,tf,s.name,s.reward,s.trades,s.winRate,s.avgR].join(','))}
      }
      process.stdout.write('.');
    }catch(e){console.log(`\n${sym} ${tf}: ${e.message}`)}
  }
  require('fs').writeFileSync('report.csv',lines.join('\n'));
  console.log(`\nTested ${tested} market/timeframe pairs. Times each strategy passed:`);
  console.table(tally);
  console.log('Details saved to report.csv');
})();
