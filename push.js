// Web Push: delivers signals to phones and computers even when the dashboard is closed.
const fs=require('fs'),path=require('path'),webpush=require('web-push');
const dir=process.env.DATA_DIR||__dirname;
const read=(file,fallback)=>{try{return JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'))}catch(e){return fallback}};
const write=(file,data)=>{try{fs.writeFileSync(path.join(dir,file),JSON.stringify(data))}catch(e){console.error('Could not save '+file+':',e.message)}};

let keys={publicKey:process.env.VAPID_PUBLIC_KEY,privateKey:process.env.VAPID_PRIVATE_KEY};
if(!keys.publicKey||!keys.privateKey){
  keys=read('.vapid.json');
  if(!keys){keys=webpush.generateVAPIDKeys();write('.vapid.json',keys);console.log('Created new push keys in .vapid.json')}
}
webpush.setVapidDetails(process.env.VAPID_SUBJECT||'mailto:admin@example.com',keys.publicKey,keys.privateKey);

const subs=new Map(read('subscriptions.json',[]).map(s=>[s.endpoint,s]));
const save=()=>write('subscriptions.json',[...subs.values()]);

function subscribe(s){
  if(!String(s?.endpoint).startsWith('https://')||!s.keys?.p256dh||!s.keys?.auth)throw Error('Invalid subscription.');
  if(!subs.has(s.endpoint)){subs.set(s.endpoint,s);save()}
}
async function send(message,seconds,targets=[...subs.values()]){
  await Promise.all(targets.map(async s=>{
    try{await webpush.sendNotification(s,JSON.stringify(message),{TTL:Math.max(60,Math.floor(seconds)),urgency:'high',timeout:10000})}
    catch(e){
      if(e.statusCode===404||e.statusCode===410){subs.delete(s.endpoint);save()} // device unsubscribed
      else console.error('Push failed:',e.statusCode||e.message);
    }
  }));
}
function sendSignal(a){
  const price=v=>Number(v).toLocaleString('en-US',{maximumFractionDigits:v>=100?2:5});
  return send({title:`${a.action} ${a.symbol} (${a.timeframe})`,tag:a.id,
    body:`Entry ${price(a.entry)} | Stop ${price(a.stop)} | Target ${price(a.target)}\nPast test: ${a.winRate}% wins, ${a.trades} trades. Not a guarantee.`},
    (a.expires-Date.now())/1000);
}
// The delay gives you time to close the app and see the notification arrive from outside.
function test(endpoint){
  const s=subs.get(endpoint);if(!s)throw Error('This device is not subscribed.');
  setTimeout(()=>send({title:'Signal Desk is ready',body:'Notifications work while the app is closed.',tag:'test'},300,[s]),15000);
}
module.exports={publicKey:keys.publicKey,subscribe,sendSignal,test};
