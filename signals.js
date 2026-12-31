// One shared place that decides what the signal is, used by the dashboard, the chat and the alerts.
const {analyse}=require('./strategies');
const TIMEFRAME_MS={'1m':6e4,'5m':3e5,'15m':9e5,'1h':36e5,'4h':144e5,'1d':864e5};

function createSignals(candles,marketStatus){
  return async function getSignal(sym,tf){
    const ms=TIMEFRAME_MS[tf];if(!ms)throw Error('Unknown candle size.');
    const [status,history]=await Promise.all([marketStatus(sym,tf),candles(sym,tf)]);
    const c=history.filter(k=>k.time+ms<=Date.now()); // finished candles only
    if(c.length<220)throw Error('Not enough completed candle history for this market and timeframe.');
    const lastClosed=c.at(-1).time,maxAge=ms*2,dataAge=Date.now()-lastClosed,stale=dataAge>maxAge;
    const state=status.state==='OPEN'&&!stale?'OPEN':status.state==='CLOSED'||stale?'CLOSED':'UNKNOWN';
    const signal=analyse(c,sym.endsWith('USDT')?0.2:0.03);
    if(state!=='OPEN'){
      signal.action='WAIT';signal.plan=null;
      signal.why=state==='UNKNOWN'?'Market-session status is unavailable; no new trading signal is shown.':status.state==='CLOSED'?`${status.label}; no trading signal is shown for the closed session.`:'Data is stale; no new trading signal is shown.';
    }
    return{candles:c.slice(-90),signal,marketStatus:{...status,state,lastClosed,maxAge,stale,dataAge}};
  };
}
module.exports={createSignals,TIMEFRAME_MS};
