// Shows notifications sent by the server, and opens the dashboard when one is tapped.
self.addEventListener('push',event=>{
  const m=event.data?event.data.json():{title:'Signal Desk',body:'A new signal is ready.'};
  event.waitUntil(self.registration.showNotification(m.title,{body:m.body,tag:m.tag,icon:'/icon.png'}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>list.length?list[0].focus():clients.openWindow('/')));
});
