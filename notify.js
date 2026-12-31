// Signal alerts: a button to switch them on, a phone/desktop notification, a beep and an on-page card.
(()=>{
  const supported='Notification' in window&&'serviceWorker' in navigator;
  const registration=supported?navigator.serviceWorker.register('/sw.js').catch(()=>null):null;
  const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
  const seen=new Set((store.get('sdSeen')||'').split(',').filter(Boolean));
  let audio=null;

  const box=document.createElement('div');
  box.style.cssText='position:fixed;right:12px;bottom:12px;z-index:99999;display:flex;flex-direction:column;align-items:flex-end;gap:8px;max-width:calc(100vw - 24px);max-height:70vh;overflow:auto;font:14px system-ui';
  const button=document.createElement('button');
  button.type='button';
  button.style.cssText='border:0;border-radius:999px;background:#d7b66d;color:#080b12;font:700 13px system-ui;padding:11px 16px;cursor:pointer';
  box.append(button);document.body.append(box);

  const label=()=>{button.textContent=!supported?'Alerts: on this page only':Notification.permission==='granted'?'Signal alerts ON (tap to test)':Notification.permission==='denied'?'Alerts blocked in browser settings':'Enable signal alerts'};
  label();

  function beep(){
    if(!audio)return;
    const o=audio.createOscillator(),g=audio.createGain();
    o.frequency.value=880;g.gain.value=.08;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.3);
  }
  async function notify(title,body,tag){
    if(!supported||Notification.permission!=='granted')return;
    const reg=await registration;
    if(reg){await navigator.serviceWorker.ready;reg.showNotification(title,{body,tag})}
    else try{new Notification(title,{body,tag})}catch(e){}
  }
  function card(title,body){
    const el=document.createElement('div');
    el.style.cssText='background:#111722;color:#edf3f8;border:1px solid #d7b66d;border-radius:10px;padding:10px 12px;width:290px;max-width:100%;white-space:pre-line;cursor:pointer';
    const head=document.createElement('strong');head.textContent=title;
    el.append(head,document.createTextNode('\n'+body+'\n(tap to close)'));
    el.onclick=()=>el.remove();
    box.insertBefore(el,button);
    while(box.children.length>(innerWidth<600?3:5))box.firstChild.remove(); // the button plus the newest 2 (phone) or 4
  }
  button.onclick=async()=>{
    // Browsers only allow sound and permission prompts after a tap.
    try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();await audio.resume()}catch(e){}
    if(supported&&Notification.permission==='default')await Notification.requestPermission();
    label();beep();
    notify('Signal Desk','Alerts are working. Keep this page open.','test');
  };

  const price=v=>Number(v).toLocaleString('en-US',{maximumFractionDigits:v>=100?2:5});
  function connect(){
    window.io().on('signal',a=>{
      if(seen.has(a.id)||Date.now()>=a.expires)return;
      seen.add(a.id);store.set('sdSeen',[...seen].slice(-200).join(','));
      const title=`${a.action} ${a.symbol} (${a.timeframe})`;
      const body=`Entry ${price(a.entry)} | Stop ${price(a.stop)} | Target ${price(a.target)}\n${a.strategy}\nPast test: ${a.winRate}% wins, ${a.trades} trades. Not a guarantee.`;
      card(title,body);beep();notify(title,body,a.id);
    });
  }
  if(window.io)connect();
  else{const s=document.createElement('script');s.src='/socket.io/socket.io.js';s.onload=connect;document.body.append(s)}
})();
