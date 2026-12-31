// Watches every market in the background and announces each new BUY or SELL once.
const {TIMEFRAME_MS}=require('./signals');
// 1m and 5m are left out: fees and delay eat too much of such small moves.
const ALERT_TIMEFRAMES=['15m','1h','4h','1d'];

function startAlerts(io,getSignal,symbols,onAlert=()=>{}){
  const sent=new Map(); // "symbol|timeframe" -> alert
  const nextCheck=new Map();
  let running=false;
  const fresh=a=>Date.now()<a.expires;

  async function scan(){
    if(running)return;
    running=true;
    try{
      for(const tf of ALERT_TIMEFRAMES)for(const symbol of symbols){
        const key=`${symbol}|${tf}`,ms=TIMEFRAME_MS[tf];
        if(Date.now()<(nextCheck.get(key)||0))continue;
        try{
          const {signal,marketStatus}=await getSignal(symbol,tf);
          const closedAt=marketStatus.lastClosed+ms;
          // Look again when the next candle should have finished; retry soon if the data is late.
          const due=closedAt+ms+20000;
          nextCheck.set(key,Math.max(due,Date.now()+5*60000));
          if(!signal.plan||sent.get(key)?.candle===marketStatus.lastClosed)continue;
          const alert={id:`${key}|${marketStatus.lastClosed}`,symbol,timeframe:tf,action:signal.action,candle:marketStatus.lastClosed,
            entry:signal.plan.entry,stop:signal.plan.stop,target:signal.plan.tp2,strategy:signal.best.name,
            winRate:signal.best.winRate,trades:signal.best.trades,avgR:signal.best.avgR,expires:closedAt+ms};
          sent.set(key,alert);
          if(fresh(alert)){io.emit('signal',alert);onAlert(alert);console.log(`ALERT ${alert.action} ${symbol} ${tf}`)}
        }catch(e){
          nextCheck.set(key,Date.now()+5*60000);
          console.error(`${key} scan failed:`,e.message);
        }
      }
    }finally{running=false}
  }
  // Someone who opens the page late still gets signals that are still current.
  io.on('connection',socket=>{for(const a of sent.values())if(fresh(a))socket.emit('signal',a)});
  scan();
  return setInterval(scan,60000);
}
module.exports={startAlerts};
