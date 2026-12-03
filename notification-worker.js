/* Desktop notifications contain status only, never chat text or titles. */
(() => {
  const PREFIX='cc-reply:',KEY='cc-notification-links';let queue=Promise.resolve();
  const valid=sender=>Number.isInteger(sender.tab?.id)&&/^https:\/\/chatgpt\.com\//.test(sender.url||'');
  async function process(m,sender){
    if(!valid(sender))throw Error('通知仅支持 ChatGPT 页面');
    if(m.action==='watch'){
      const name=PREFIX+sender.tab.id;
      if(m.active)await chrome.alarms.create(name,{periodInMinutes:.5});else await chrome.alarms.clear(name);
      return {ok:true};
    }
    if(!['finished','test'].includes(m.action))throw Error('未知通知操作');
    const prefs=await chrome.storage.local.get('chatContinueNotify');
    if(m.action!=='test'&&prefs.chatContinueNotify?.enabled===false)return {ok:true,skipped:true};
    if(await chrome.notifications.getPermissionLevel()!=='granted')throw Error('桌面通知未获允许，请检查浏览器和 Windows 通知设置');
    const token=String(m.event||'').slice(0,100);
    if(m.action==='finished'&&!/^[\w-]{1,100}$/.test(token))throw Error('无效通知事件');
    const data=await chrome.storage.session.get(KEY),links=data[KEY]||{};
    const dedupe=sender.tab.id+':'+(sender.documentId||'')+':'+token;
    if(m.action==='finished'&&Object.values(links).some(x=>x.event===dedupe))return {ok:true,skipped:true};
    const id=PREFIX+sender.tab.id;
    links[id]={tabId:sender.tab.id,event:dedupe,at:Date.now()};
    for(const [key,v] of Object.entries(links))if(Date.now()-v.at>86400000)delete links[key];
    await chrome.notifications.create(id,{type:'basic',iconUrl:chrome.runtime.getURL('assets/baili/astrolabe.png'),title:'当前对话已完成',message:m.action==='test'?'这是一条测试通知。点击返回对应聊天页。':'当前对话已停止运行，正在等待你的输入。点击返回聊天页。',priority:0});
    await chrome.storage.session.set({[KEY]:links});return {ok:true};
  }
  chrome.runtime.onMessage.addListener((m,sender,reply)=>{
    if(m?.namespace!=='chat-continue-notify')return;
    queue=queue.catch(()=>{}).then(()=>process(m,sender));queue.then(reply,e=>reply({ok:false,error:e.message}));return true;
  });
  chrome.notifications.onClicked.addListener(async id=>{
    if(!id.startsWith(PREFIX))return;
    const data=await chrome.storage.session.get(KEY),record=data[KEY]?.[id];if(!record)return;
    try{const tab=await chrome.tabs.get(record.tabId);if(tab.url&&!/^https:\/\/chatgpt\.com\//.test(tab.url))return;await chrome.tabs.update(tab.id,{active:true});await chrome.windows.update(tab.windowId,{focused:true});await chrome.notifications.clear(id);}catch{}
  });
  chrome.alarms.onAlarm.addListener(async alarm=>{
    if(!alarm.name.startsWith(PREFIX))return;
    try{const r=await chrome.tabs.sendMessage(Number(alarm.name.slice(PREFIX.length)),{namespace:'chat-continue-notify-poll'});if(!r?.watching)await chrome.alarms.clear(alarm.name);}catch{await chrome.alarms.clear(alarm.name);}
  });
  chrome.tabs.onRemoved.addListener(id=>chrome.alarms.clear(PREFIX+id));
})();
